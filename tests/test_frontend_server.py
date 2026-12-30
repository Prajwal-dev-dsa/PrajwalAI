import threading
import unittest
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from scripts.serve_frontend import create_server, is_static_resource_request, resolve_safe_path


REPO_ROOT = Path(__file__).resolve().parents[1]
FRONTEND_DIR = REPO_ROOT / "frontend"


class TestFrontendServerAndConfig(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.server = create_server(host="127.0.0.1", port=0, frontend_dir=FRONTEND_DIR)
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join(timeout=3)

    def _get(self, path: str, headers: dict[str, str] | None = None) -> tuple[int, str, str]:
        req = Request(f"http://127.0.0.1:{self.port}{path}", headers=headers or {}, method="GET")
        try:
            with urlopen(req, timeout=5) as resp:
                return resp.status, resp.headers.get("Content-Type", ""), resp.read().decode("utf-8", errors="replace")
        except HTTPError as err:
            body = err.read().decode("utf-8", errors="replace")
            return err.code, err.headers.get("Content-Type", ""), body

    def test_valid_static_routes_return_200(self) -> None:
        for path in [
            "/",
            "/projects/cortexai/",
            "/projects/saarthi/",
            "/projects/zestro/",
            "/projects/ai-virtual-assistant/",
            "/projects/youtube-clone/",
            "/projects/pixelshop/",
            "/projects/quicknotes/",
            "/hackathons/warmbridge/",
            "/recruiter/",
        ]:
            status, content_type, body = self._get(path)
            self.assertEqual(status, 200, f"Expected 200 for {path}")
            self.assertIn("text/html", content_type)
            self.assertIn("/js/app.js", body)

    def test_unknown_document_routes_return_404_with_custom_page(self) -> None:
        for path in [
            "/nonexistent-page/",
            "/projects/nonexistent-project/",
            "/hackathons/nonexistent-hackathon/",
            "/some/random/nested/path/",
            "/this-page-does-not-exist.html",
            "/nonexistent-page?ref=test",
        ]:
            status, content_type, body = self._get(path)
            self.assertEqual(status, 404, f"Expected HTTP 404 for {path}")
            self.assertIn("text/html", content_type)
            self.assertIn("Page Not Found | Prajwal Portfolio", body)
            self.assertIn("/js/app.js", body)
            self.assertIn("/styles/tokens.css", body)
            self.assertNotIn("Error code explanation: HTTPStatus.NOT_FOUND", body)

    def test_missing_static_resources_return_plain_404_not_html(self) -> None:
        for path in [
            "/js/does-not-exist.js",
            "/styles/missing.css",
            "/assets/missing.png",
            "/data/missing.json",
            "/assets/missing.pdf",
        ]:
            status, content_type, body = self._get(path)
            self.assertEqual(status, 404, f"Expected 404 for {path}")
            self.assertIn("text/plain", content_type)
            self.assertNotIn("<!doctype html>", body.lower())

        # Extensionless fetch/subresource request with Sec-Fetch-Dest: script/fetch stays plain 404
        status, content_type, body = self._get("/api-unknown", headers={"Sec-Fetch-Dest": "empty"})
        self.assertEqual(status, 404)
        self.assertIn("text/plain", content_type)
        self.assertNotIn("<!doctype html>", body.lower())

    def test_directory_boundary_blocks_traversal_and_hidden_files(self) -> None:
        for path in [
            "/../.env",
            "/%2e%2e/.env",
            "/../backend/main.py",
            "/.git/HEAD",
            "/.env",
            "/js/",  # directory without index.html must not leak directory listing
        ]:
            status, _, body = self._get(path)
            self.assertEqual(status, 404, f"Expected 404 for unsafe path {path}")
            self.assertNotIn("GROQ_API_KEY", body)
            self.assertNotIn("Directory listing for", body)

        resolved, _ = resolve_safe_path(FRONTEND_DIR, "/../../.env")
        self.assertIsNone(resolved)
        self.assertTrue(is_static_resource_request("/js/missing.js"))
        self.assertFalse(is_static_resource_request("/some/nested/path/"))

    def test_formspree_endpoint_configured_in_frontend_config(self) -> None:
        config_text = (FRONTEND_DIR / "js" / "config.js").read_text(encoding="utf-8")
        self.assertIn('CONTACT_FORM_ENDPOINT = "https://formspree.io/f/xyejvgke"', config_text)


if __name__ == "__main__":
    unittest.main()
