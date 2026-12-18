#!/usr/bin/env python3
"""Servidor HTTPS mínim per obrir l'experiència a unes ulleres VR de la mateixa xarxa Wi-Fi.

WebXR només funciona en pàgines segures (https). Aquest servidor fa servir un certificat
autosignat: les ulleres mostraran un avís; cal triar «Opcions avançades» > «Continua».
Ús: python3 servidor_https.py [port]
"""
import http.server
import os
import socket
import ssl
import subprocess
import sys

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8443
HERE = os.path.dirname(os.path.abspath(__file__))
DIST = os.path.join(HERE, "dist")
CERT_DIR = os.path.join(HERE, ".certificat")
CERT, KEY = os.path.join(CERT_DIR, "cert.pem"), os.path.join(CERT_DIR, "key.pem")


def local_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.255.255.255", 1))
        return s.getsockname()[0]
    except OSError:
        return "127.0.0.1"
    finally:
        s.close()


def ensure_cert():
    if os.path.exists(CERT) and os.path.exists(KEY):
        return
    os.makedirs(CERT_DIR, exist_ok=True)
    subprocess.run(["openssl", "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", KEY, "-out", CERT,
                    "-days", "30", "-subj", "/CN=tothom-a-bord"], check=True, capture_output=True)


class Handler(http.server.SimpleHTTPRequestHandler):
    extensions_map = {**http.server.SimpleHTTPRequestHandler.extensions_map,
                      ".glb": "model/gltf-binary", ".js": "text/javascript", ".mjs": "text/javascript",
                      ".css": "text/css", ".png": "image/png", ".json": "application/json"}

    def __init__(self, *a, **kw):
        super().__init__(*a, directory=DIST, **kw)

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    if not os.path.isdir(DIST):
        sys.exit("No trobo la carpeta dist/. Executa primer: npm run build")
    ensure_cert()
    ctx = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
    ctx.load_cert_chain(CERT, KEY)
    httpd = http.server.ThreadingHTTPServer(("0.0.0.0", PORT), Handler)
    httpd.socket = ctx.wrap_socket(httpd.socket, server_side=True)
    ip = local_ip()
    print("\n  Tothom a bord · experiència VR")
    print(f"  En aquest ordinador:  https://localhost:{PORT}")
    print(f"  A les ulleres VR:     https://{ip}:{PORT}   (mateixa Wi-Fi)")
    print("  Accepta l'avís del certificat i prem «Entrar en realitat virtual».  Ctrl+C per aturar.\n")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass
