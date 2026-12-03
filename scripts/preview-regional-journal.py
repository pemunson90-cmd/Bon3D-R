"""Loopback only: exact journal candidate and labeled disposable acceptance fixture."""
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import json
import sys

ROOT = Path(__file__).resolve().parents[1]
ARTIFACT = ROOT / 'build/Bon3D-R-Regional-Journal-20261202.html'


class Preview(BaseHTTPRequestHandler):
    def do_GET(self):
        path = urlsplit(self.path).path
        if path not in ['/', '/fixture']:
            self.send_error(404)
            return
        data = (ROOT / 'scripts/regional-journal-fixture.html' if path == '/fixture' else ARTIFACT).read_bytes()
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        # The actual game cannot connect to any server or request an external asset.
        connection = "'self'" if path == '/fixture' else "'none'"
        self.send_header('Content-Security-Policy', "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline'; connect-src " + connection)
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        if self.path != '/evidence' or self.headers.get('Origin') != 'http://' + self.headers.get('Host', ''):
            self.send_error(403)
            return
        length = int(self.headers.get('Content-Length', '0'))
        if length < 1 or length > 100000:
            self.send_error(413)
            return
        evidence = json.loads(self.rfile.read(length))
        target = ROOT / 'docs/qa/regional-journal/browser-receipt.json'
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(json.dumps(evidence, indent=2), encoding='utf-8')
        self.send_response(204)
        self.end_headers()


if __name__ == '__main__':
    HTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 18762), Preview).serve_forever()
