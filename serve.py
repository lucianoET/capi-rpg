#!/usr/bin/env python3
"""Servidor de desenvolvimento do CAPI: arquivos estáticos sem cache (os módulos ES mudam a cada edição)."""
import http.server, sys

class SemCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()

porta = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
http.server.ThreadingHTTPServer(('127.0.0.1', porta), SemCache).serve_forever()
