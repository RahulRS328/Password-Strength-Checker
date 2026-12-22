import unittest

from app import app


class PageTests(unittest.TestCase):
    def setUp(self):
        self.client = app.test_client()

    def test_checker_is_local(self):
        for path in ("/", "/home"):
            page = self.client.get(path)
            self.assertEqual(page.status_code, 200)
            self.assertIn(b"zxcvbn.js", page.data)
            self.assertNotIn(b"<form", page.data)
            self.assertEqual(page.headers["Cache-Control"], "no-store")
            self.assertIn("form-action 'none'", page.headers["Content-Security-Policy"])
            self.assertEqual(self.client.post(path, data={"password": "example"}).status_code, 405)

    def test_assets_and_legacy_url(self):
        self.assertEqual(self.client.get("/login").status_code, 303)
        for file in ("app.mjs", "checker.mjs", "vendor/zxcvbn.js", "style.css"):
            with self.client.get("/static/" + file) as response:
                self.assertEqual(response.status_code, 200)
                if file.endswith(".mjs"):
                    self.assertIn("javascript", response.mimetype)
