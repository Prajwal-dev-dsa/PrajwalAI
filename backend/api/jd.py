import asyncio
import logging
import time
from io import BytesIO
from pathlib import Path
from typing import Annotated

from fastapi import (
    APIRouter,
    File,
    Form,
    HTTPException,
    Request,
    UploadFile,
)

from backend.models.jd import (
    ParsedDocument,
    JDAnalysis,
)

from backend.parsers.docx_parser import (
    extract_docx_text,
)

from backend.parsers.pdf_parser import (
    extract_pdf_text,
)

from backend.parsers.txt_parser import (
    extract_txt_text,
)

from backend.services.jd_service import (
    JD_OVERALL_DEADLINE_SECONDS,
    JDConfigurationError,
    JDProviderUnavailableError,
    JDTimeoutError,
    JDUpstreamError,
    compare_jd_with_profile,
    extract_jd_requirements,
    preprocess_jd_text,
)

from backend.services.rate_limiter import (
    enforce_rate_limit,
)


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/jd",
    tags=["Job Description"],
)


ALLOWED_EXTENSIONS = {
    ".pdf",
    ".docx",
    ".txt",
}

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


def _get_client_id(request: Request) -> str:
    if request.client:
        return request.client.host

    return "unknown"


def _enforce_rate_limit(
    request: Request,
    bucket: str,
    max_requests: int,
) -> None:
    client_id = _get_client_id(request)

    try:
        enforce_rate_limit(
            client_id=client_id,
            bucket=bucket,
            max_requests=max_requests,
        )
    except ValueError as error:
        raise HTTPException(
            status_code=429,
            detail=str(error),
        ) from error


def _validate_file_signature(
    contents: bytes,
    extension: str,
) -> None:
    """
    Lightweight content-signature checks.

    This does not replace real parsing; it only catches obvious
    extension/content mismatches early.
    """
    if extension == ".pdf":
        if not contents.startswith(b"%PDF-"):
            raise HTTPException(
                status_code=422,
                detail="The uploaded PDF appears to be invalid.",
            )

    elif extension == ".docx":
        # DOCX is a ZIP-based Open XML package.
        if not contents.startswith(b"PK"):
            raise HTTPException(
                status_code=422,
                detail="The uploaded DOCX appears to be invalid.",
            )


UPLOAD_READ_CHUNK_SIZE = 1024 * 1024  # 1 MiB bounded read chunks


async def _read_file(
    file: UploadFile,
) -> tuple[str, str, bytes]:
    filename = file.filename or ""
    extension = Path(filename).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        await file.close()
        raise HTTPException(
            status_code=400,
            detail=(
                "Unsupported file type. "
                "Only PDF, DOCX, and TXT files are allowed."
            ),
        )

    chunks: list[bytes] = []
    total_bytes = 0
    try:
        while True:
            chunk = await file.read(UPLOAD_READ_CHUNK_SIZE)
            if not chunk:
                break
            total_bytes += len(chunk)
            if total_bytes > MAX_FILE_SIZE:
                raise HTTPException(
                    status_code=413,
                    detail="File is too large. Maximum size is 10 MB.",
                )
            chunks.append(chunk)
    finally:
        await file.close()

    contents = b"".join(chunks)

    if not contents:
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is empty.",
        )

    _validate_file_signature(
        contents,
        extension,
    )

    return filename, extension, contents


def _extract_text(
    contents: bytes,
    extension: str,
) -> str:
    try:
        with BytesIO(contents) as file_stream:
            if extension == ".pdf":
                extracted_text = extract_pdf_text(
                    file_stream
                )

            elif extension == ".docx":
                extracted_text = extract_docx_text(
                    file_stream
                )

            else:
                extracted_text = extract_txt_text(
                    file_stream
                )

    except Exception as error:
        logger.exception(
            "[JD PARSE ERROR] %s",
            type(error).__name__,
        )

        raise HTTPException(
            status_code=422,
            detail=(
                "The file could not be parsed. "
                "Please make sure it is a valid "
                "PDF, DOCX, or TXT file."
            ),
        ) from error

    extracted_text = (extracted_text or "").strip()

    if not extracted_text:
        raise HTTPException(
            status_code=422,
            detail=(
                "No readable text could be extracted "
                "from this document."
            ),
        )

    return extracted_text


@router.post(
    "/parse",
    response_model=ParsedDocument,
)
async def parse_job_description(
    request: Request,
    file: Annotated[
        UploadFile,
        File(description="Job description file"),
    ],
) -> ParsedDocument:

    _enforce_rate_limit(
        request,
        bucket="jd-parse",
        max_requests=20,
    )

    filename, extension, contents = await _read_file(
        file
    )

    extracted_text = _extract_text(
        contents,
        extension,
    )

    return ParsedDocument(
        filename=filename,
        file_type=extension.lstrip(".").upper(),
        character_count=len(extracted_text),
        text=extracted_text,
    )


@router.post(
    "/analyze",
    response_model=JDAnalysis,
)
async def analyze_job_description(
    request: Request,
    file: Annotated[
        UploadFile,
        File(description="Job description file"),
    ],
    message: Annotated[
        str | None,
        Form(),
    ] = None,
) -> JDAnalysis:

    _enforce_rate_limit(
        request,
        bucket="jd-analysis",
        max_requests=10,
    )

    filename, extension, contents = await _read_file(
        file
    )

    extracted_text = _extract_text(
        contents,
        extension,
    )

    try:
        overall_deadline = time.monotonic() + JD_OVERALL_DEADLINE_SECONDS
        logger.info(
            "[JD ANALYZE] Extracting requirements for file=%s",
            filename,
        )

        requirements = await extract_jd_requirements(
            extracted_text,
            deadline=overall_deadline,
        )

        logger.info(
            "[JD ANALYZE] Requirement extraction successful."
        )

        logger.info(
            "[JD ANALYZE] Comparing with profile."
        )

        analysis = await compare_jd_with_profile(
            requirements,
            user_message=message,
            deadline=overall_deadline,
        )

        logger.info(
            "[JD ANALYZE] Profile comparison successful."
        )

        normalized_excerpt = preprocess_jd_text(extracted_text)[:4000].strip()

        return analysis.model_copy(
            update={
                "filename": Path(filename).name[:260] if filename else None,
                "extracted_text": normalized_excerpt or None,
                "requirements": requirements,
            }
        )

    except HTTPException:
        raise

    except asyncio.CancelledError:
        raise

    except ValueError as error:
        raise HTTPException(
            status_code=422,
            detail=str(error),
        ) from error

    except JDTimeoutError as error:
        logger.warning(
            "[JD ANALYZE TIMEOUT] %s",
            type(error).__name__,
        )

        raise HTTPException(
            status_code=504,
            detail="The AI analysis timed out while waiting for the provider. Please try again.",
        ) from error

    except JDProviderUnavailableError as error:
        logger.warning(
            "[JD ANALYZE UNAVAILABLE] %s",
            type(error).__name__,
        )

        raise HTTPException(
            status_code=503,
            detail="The AI analysis service is temporarily unavailable. Please try again in a moment.",
        ) from error

    except JDUpstreamError as error:
        logger.warning(
            "[JD ANALYZE UPSTREAM ERROR] %s",
            type(error).__name__,
        )

        raise HTTPException(
            status_code=502,
            detail="The AI service returned an unusable response. Please try again.",
        ) from error

    except (JDConfigurationError, RuntimeError) as error:
        logger.exception(
            "[JD ANALYZE ERROR] %s",
            type(error).__name__,
        )

        raise HTTPException(
            status_code=500,
            detail="JD analysis failed. Please try again.",
        ) from error

    except Exception as error:
        logger.exception(
            "[JD ANALYZE ERROR] %s",
            type(error).__name__,
        )

        raise HTTPException(
            status_code=502,
            detail="Unable to analyze the job description.",
        ) from error
