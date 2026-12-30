from __future__ import annotations

import os
from io import BytesIO
from unittest.mock import patch

import dotenv
from docx import Document

# Ensure automated tests never read .env from disk.
dotenv.load_dotenv = lambda *args, **kwargs: False

from backend.services import jd_service, llm_service, rate_limiter  # noqa: E402


def reset_runtime_state() -> None:
    """Clear cached loaders, Groq client, and in-memory rate limits between tests."""
    llm_service.load_profile.cache_clear()
    llm_service.load_system_prompt.cache_clear()
    llm_service.get_client.cache_clear()
    jd_service.build_jd_system_prompt.cache_clear()
    jd_service.load_candidate_context.cache_clear()
    rate_limiter._requests.clear()


def test_env_context(api_key: str | None = "test-synthetic-groq-key"):
    """Patch os.environ safely without leaking real credentials or reading .env."""
    env_updates: dict[str, str] = {}
    if api_key is not None:
        env_updates["GROQ_API_KEY"] = api_key
    return patch.dict(os.environ, env_updates, clear=False)


def build_synthetic_pdf(text: str) -> bytes:
    """Build a minimal valid single-page PDF containing the provided ASCII text."""
    escaped = (
        text.replace("\\", "\\\\")
        .replace("(", "\\(")
        .replace(")", "\\)")
    )
    stream_body = f"BT\n/F1 12 Tf\n72 720 Td\n({escaped}) Tj\nET\n".encode("latin-1")

    objects = [
        b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        (
            b"3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] "
            b"/Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n"
        ),
        b"4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
        (
            f"5 0 obj\n<< /Length {len(stream_body)} >>\nstream\n".encode("ascii")
            + stream_body
            + b"endstream\nendobj\n"
        ),
    ]

    buffer = BytesIO()
    buffer.write(b"%PDF-1.4\n")
    offsets: list[int] = [0]
    for obj in objects:
        offsets.append(buffer.tell())
        buffer.write(obj)

    xref_pos = buffer.tell()
    buffer.write(f"xref\n0 {len(objects) + 1}\n".encode("ascii"))
    buffer.write(b"0000000000 65535 f \n")
    for offset in offsets[1:]:
        buffer.write(f"{offset:010d} 00000 n \n".encode("ascii"))

    buffer.write(
        (
            f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\n"
            f"startxref\n{xref_pos}\n%%EOF\n"
        ).encode("ascii")
    )
    return buffer.getvalue()


def build_synthetic_docx(paragraphs: list[str], table_rows: list[list[str]] | None = None) -> bytes:
    """Build a valid in-memory DOCX document with paragraphs and optional table rows."""
    doc = Document()
    for paragraph in paragraphs:
        doc.add_paragraph(paragraph)

    if table_rows:
        table = doc.add_table(rows=len(table_rows), cols=len(table_rows[0]))
        for r_idx, row in enumerate(table_rows):
            for c_idx, cell_text in enumerate(row):
                table.cell(r_idx, c_idx).text = cell_text

    buffer = BytesIO()
    doc.save(buffer)
    return buffer.getvalue()
