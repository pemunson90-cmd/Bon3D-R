"""Temporary loopback preview of only the new approved WP-NR1 artifact."""
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import urlsplit
import sys

ARTIFACT = Path(__file__).resolve().parents[1] / 'build/Bon3D-R-Connected-Necropolis-Return-20261202.html'

class Preview(BaseHTTPRequestHandler):
    def do_GET(self):
        path = urlsplit(self.path).path
        if path not in ['/', '/fixture']:
            self.send_error(404)
            return
        data = (Path(__file__).with_name('wp-nr1-fixture.html') if path == '/fixture' else ARTIFACT).read_bytes()
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(data)

if __name__ == '__main__':
    HTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 18744), Preview).serve_forever()
