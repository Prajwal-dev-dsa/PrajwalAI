"""Local static frontend development server with automatic custom 404.html handling.

Serves static assets and clean-directory routes from `frontend/` on 127.0.0.1:5500.
Missing document navigation routes return HTTP 404 with `frontend/404.html` while
preserving the originally requested URL. Missing static resource requests (.js, .css,
images, JSON, PDF, fonts, etc.) return genuine missing-resource HTTP 404 responses
rather than HTML, preventing MIME-type confusion.
"""

from __future__ import annotations

import argparse
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit


REPO_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_FRONTEND_DIR = REPO_ROOT / "frontend"
DEFAULT_HOST = "127.0.0.1"
DEFAULT_PORT = 5500

STATIC_RESOURCE_EXTENSIONS = {
    ".js",
    ".mjs",
    ".cjs",
    ".css",
    ".map",
    ".json",
    ".png",
    ".jpg",
    ".jpeg",
    ".gif",
    ".webp",
    ".svg",
    ".ico",
    ".avif",
    ".pdf",
    ".txt",
    ".xml",
    ".woff",
    ".woff2",
    ".ttf",
    ".otf",
    ".eot",
    ".wasm",
    ".mp3",
    ".mp4",
    ".webm",
}


def resolve_safe_path(root_dir: Path, url_path: str) -> tuple[Path | None, str]:
    """Resolve a URL path strictly inside `root_dir`, rejecting traversal or hidden segments."""
    raw_path = urlsplit(url_path).path
    decoded = unquote(raw_path).replace("\\", "/")
    if "\x00" in decoded:
        return None, decoded

    parts = [part for part in decoded.split("/") if part and part != "."]
    if any(part == ".." or part.startswith(".") for part in parts):
        return None, decoded

    candidate = root_dir.joinpath(*parts).resolve()
    root_resolved = root_dir.resolve()
    if candidate != root_resolved and not candidate.is_relative_to(root_resolved):
        return None, decoded

    return candidate, decoded


def is_static_resource_request(clean_path: str, sec_fetch_dest: str | None = None) -> bool:
    """Return True when the missing path represents a non-HTML resource request."""
    suffix = Path(clean_path).suffix.lower()
    if suffix in STATIC_RESOURCE_EXTENSIONS:
        return True

    dest = (sec_fetch_dest or "").strip().lower()
    if dest and dest not in {"document", "iframe"}:
        return True

    return bool(suffix and suffix not in {".html", ".htm"})


def create_handler(frontend_dir: Path) -> type[SimpleHTTPRequestHandler]:
    root_dir = frontend_dir.resolve()

    class PortfolioFrontendHandler(SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(root_dir), **kwargs)

        def end_headers(self) -> None:
            self.send_header("X-Content-Type-Options", "nosniff")
            super().end_headers()

        def _serve_custom_404(self, *, head_only: bool) -> None:
            not_found_file = root_dir / "404.html"
            if not not_found_file.is_file():
                self.send_error(HTTPStatus.NOT_FOUND, "File not found")
                return

            body = not_found_file.read_bytes()
            self.send_response(HTTPStatus.NOT_FOUND)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            if not head_only:
                self.wfile.write(body)

        def _serve_missing_resource(self, *, head_only: bool) -> None:
            body = b"Not Found\n"
            self.send_response(HTTPStatus.NOT_FOUND)
            self.send_header("Content-Type", "text/plain; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            if not head_only:
                self.wfile.write(body)

        def _handle_request(self, *, head_only: bool) -> None:
            resolved, decoded_path = resolve_safe_path(root_dir, self.path)
            if resolved is None:
                self._serve_missing_resource(head_only=head_only)
                return

            if resolved.is_file():
                if head_only:
                    super().do_HEAD()
                else:
                    super().do_GET()
                return

            if resolved.is_dir():
                index_file = resolved / "index.html"
                if index_file.is_file():
                    if head_only:
                        super().do_HEAD()
                    else:
                        super().do_GET()
                    return
                # Never expose directory listings for folders without index.html
                if is_static_resource_request(decoded_path, self.headers.get("Sec-Fetch-Dest")):
                    self._serve_missing_resource(head_only=head_only)
                else:
                    self._serve_custom_404(head_only=head_only)
                return

            if is_static_resource_request(decoded_path, self.headers.get("Sec-Fetch-Dest")):
                self._serve_missing_resource(head_only=head_only)
            else:
                self._serve_custom_404(head_only=head_only)

        def do_GET(self) -> None:
            self._handle_request(head_only=False)

        def do_HEAD(self) -> None:
            self._handle_request(head_only=True)

    return PortfolioFrontendHandler


def create_server(
    host: str = DEFAULT_HOST,
    port: int = DEFAULT_PORT,
    frontend_dir: Path = DEFAULT_FRONTEND_DIR,
) -> ThreadingHTTPServer:
    handler_cls = create_handler(frontend_dir)
    return ThreadingHTTPServer((host, port), handler_cls)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Serve Prajwal Portfolio static frontend with custom 404.html support."
    )
    parser.add_argument("--host", default=DEFAULT_HOST)
    parser.add_argument("--port", type=int, default=DEFAULT_PORT)
    parser.add_argument("--directory", default=str(DEFAULT_FRONTEND_DIR))
    args = parser.parse_args()

    frontend_dir = Path(args.directory).resolve()
    server = create_server(args.host, args.port, frontend_dir)
    print(f"Serving {frontend_dir} at http://{args.host}:{args.port}/ (custom 404 enabled)")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
