#!/usr/bin/env python3
"""
Executor local do MÁXIMO: recebe pedidos da página (cópia local) e roda o scan no seu computador.

- Escuta somente em 127.0.0.1 (não fica acessível pela rede).
- Aceita apenas URLs http/https. Não lê arquivos locais nem executa comandos enviados pela página.
- Reutiliza scan.py (mesmas regras: páginas públicas, robots.txt, até 4 páginas).

Uso:  python3 collector/rodar_local.py        (porta 8765; use --port para mudar)
"""
from __future__ import annotations

import argparse
import json
import sys
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import scan as scanner  # noqa: E402

MAX_BODY = 4096


class Handler(BaseHTTPRequestHandler):
    server_version = "MaxRodarLocal/0.1"

    def _send(self, status: int, payload: dict) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self) -> None:  # noqa: N802 - nome exigido pelo http.server
        self._send(204, {})

    def do_GET(self) -> None:  # noqa: N802
        if self.path.rstrip("/") == "/ping":
            self._send(200, {"ok": True, "versao": "0.1"})
        else:
            self._send(404, {"erro": "não encontrado"})

    def do_POST(self) -> None:  # noqa: N802
        if self.path.rstrip("/") != "/scan":
            return self._send(404, {"erro": "não encontrado"})
        try:
            length = int(self.headers.get("Content-Length") or 0)
            if length <= 0 or length > MAX_BODY:
                return self._send(400, {"erro": "corpo inválido"})
            req = json.loads(self.rfile.read(length).decode("utf-8"))
            url = str(req.get("url") or "").strip()
            name = str(req.get("name") or "").strip()[:120] or None
            parts = urllib.parse.urlsplit(url)
            if parts.scheme not in ("http", "https") or not parts.netloc:
                return self._send(400, {"erro": "URL deve começar com http:// ou https://"})
            result = scanner.scan(url, name, None)
            return self._send(200, result)
        except ValueError as exc:
            return self._send(400, {"erro": str(exc)})
        except Exception as exc:  # noqa: BLE001 - devolve o erro à página
            return self._send(500, {"erro": f"falha no scan: {exc}"[:300]})

    def log_message(self, fmt, *args):  # log simples no terminal
        sys.stderr.write("[rodar-local] " + (fmt % args) + "\n")


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Executor local do scan para a cópia local do MÁXIMO.")
    ap.add_argument("--port", type=int, default=8765)
    args = ap.parse_args(argv)
    server = ThreadingHTTPServer(("127.0.0.1", args.port), Handler)
    print(f"Executor local pronto em http://127.0.0.1:{args.port}. Deixe esta janela aberta e use a página.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nExecutor encerrado.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
