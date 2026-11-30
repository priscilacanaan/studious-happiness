#!/usr/bin/env python3
"""
Coletor de sinais PÚBLICOS para o dashboard MÁXIMO.

- Lê apenas páginas públicas (sem login, sem credenciais, sem contornar barreiras).
- Respeita robots.txt; se o site bloquear o coletor, o registro é recusado.
- Extrai sinais de site (título, meta description, H1, CTAs, links, scripts, tempo de resposta).
- Grava o snapshot no dashboard via POST /api/documents/text.

Uso:
  python3 collect.py https://exemplo.com.br --server http://localhost:3001 \
      --type site --entity 2 --tags "snapshot,mensal"

Somente stdlib: não precisa de pip install.
"""
from __future__ import annotations

import argparse
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
from html.parser import HTMLParser

USER_AGENT = "MaxCollector/0.1 (coleta de dados públicos; contato via operador)"
CTA_WORDS = ("comprar", "assine", "assinar", "fale", "contato", "orçamento", "orcamento",
             "agende", "cadastre", "teste grátis", "teste gratis", "whatsapp", "começar", "comecar")
TIMEOUT = 15


class PageParser(HTMLParser):
    """Parser leve: coleta sinais sem dependências externas."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.title = ""
        self.meta_description = ""
        self.h1: list[str] = []
        self.links = 0
        self.scripts = 0
        self.images_without_alt = 0
        self.images = 0
        self.cta_hits: list[str] = []
        self._stack: list[str] = []
        self._text_buf: list[str] = []
        self._capture: str | None = None  # 'title' | 'h1' | 'cta'
        self._cta_text: list[str] = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "title":
            self._capture = "title"
            self._text_buf = []
        elif tag == "h1":
            self._capture = "h1"
            self._text_buf = []
        elif tag == "meta" and (a.get("name") or "").lower() == "description":
            self.meta_description = (a.get("content") or "").strip()
        elif tag == "a":
            self.links += 1
            self._capture = "cta"
            self._cta_text = []
        elif tag == "button":
            self._capture = "cta"
            self._cta_text = []
        elif tag == "script":
            self.scripts += 1
        elif tag == "img":
            self.images += 1
            if not (a.get("alt") or "").strip():
                self.images_without_alt += 1

    def handle_endtag(self, tag):
        if tag == "title" and self._capture == "title":
            self.title = "".join(self._text_buf).strip()
            self._capture = None
        elif tag == "h1" and self._capture == "h1":
            text = "".join(self._text_buf).strip()
            if text:
                self.h1.append(text)
            self._capture = None
        elif tag in ("a", "button") and self._capture == "cta":
            text = " ".join("".join(self._cta_text).split()).lower()
            if text and any(w in text for w in CTA_WORDS):
                self.cta_hits.append(text[:80])
            self._capture = None

    def handle_data(self, data):
        if self._capture in ("title", "h1"):
            self._text_buf.append(data)
        elif self._capture == "cta":
            self._cta_text.append(data)


def allowed_by_robots(url: str) -> bool:
    parts = urllib.parse.urlsplit(url)
    robots_url = f"{parts.scheme}://{parts.netloc}/robots.txt"
    rp = urllib.robotparser.RobotFileParser()
    try:
        req = urllib.request.Request(robots_url, headers={"User-Agent": USER_AGENT})
        with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
            rp.parse(resp.read().decode("utf-8", errors="replace").splitlines())
    except urllib.error.HTTPError as exc:
        # 401/403 em robots.txt = acesso negado; 404 = sem restrições declaradas.
        if exc.code in (401, 403):
            return False
        return True
    except (urllib.error.URLError, TimeoutError):
        return False  # na dúvida, não coleta
    return rp.can_fetch(USER_AGENT, url)


def fetch(url: str) -> tuple[int, str, float]:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "text/html"})
    started = time.perf_counter()
    with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
        body = resp.read(2_000_000).decode("utf-8", errors="replace")
        elapsed_ms = (time.perf_counter() - started) * 1000
        return resp.status, body, elapsed_ms


def build_snapshot(url: str) -> dict:
    if not allowed_by_robots(url):
        raise PermissionError("robots.txt não permite a coleta desta URL; registro recusado.")
    status, html, elapsed_ms = fetch(url)
    parser = PageParser()
    parser.feed(html)
    snapshot = {
        "url": url,
        "http_status": status,
        "tempo_resposta_ms": round(elapsed_ms),
        "title": parser.title,
        "meta_description": parser.meta_description,
        "h1": parser.h1[:5],
        "links": parser.links,
        "scripts": parser.scripts,
        "imagens": parser.images,
        "imagens_sem_alt": parser.images_without_alt,
        "ctas_detectados": parser.cta_hits[:20],
        "coletado_em": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }
    return snapshot


def post_to_dashboard(server: str, title: str, snapshot: dict, args) -> dict:
    payload = {
        "title": title,
        "doc_type": args.type,
        "tags": args.tags,
        "content_text": json.dumps(snapshot, ensure_ascii=False, indent=2),
        "source_url": snapshot["url"],
        "entity_ids": [args.entity] if args.entity else [],
    }
    req = urllib.request.Request(
        server.rstrip("/") + "/api/documents/text",
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
        return json.loads(resp.read().decode("utf-8"))


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Coleta sinais públicos de um site e grava no dashboard MÁXIMO.")
    ap.add_argument("url", help="URL pública (http/https)")
    ap.add_argument("--server", default="http://localhost:3001", help="URL da API do dashboard")
    ap.add_argument("--type", default="site", help="doc_type (site, snapshot, anuncio, ...)")
    ap.add_argument("--entity", type=int, default=None, help="id da entidade (cliente/concorrente) a vincular")
    ap.add_argument("--tags", default="", help="tags separadas por vírgula")
    ap.add_argument("--dry-run", action="store_true", help="imprime o snapshot sem gravar")
    args = ap.parse_args(argv)

    parts = urllib.parse.urlsplit(args.url)
    if parts.scheme not in ("http", "https") or not parts.netloc:
        print("URL inválida: use http ou https.", file=sys.stderr)
        return 2

    try:
        snapshot = build_snapshot(args.url)
    except PermissionError as exc:
        print(f"Recusado: {exc}", file=sys.stderr)
        return 3
    except (urllib.error.URLError, TimeoutError) as exc:
        print(f"Falha ao acessar a página: {exc}", file=sys.stderr)
        return 4

    if args.dry_run:
        print(json.dumps(snapshot, ensure_ascii=False, indent=2))
        return 0

    title = f"Snapshot · {parts.netloc} · {time.strftime('%d/%m/%Y')}"
    try:
        saved = post_to_dashboard(args.server, title, snapshot, args)
    except urllib.error.URLError as exc:
        print(f"Não foi possível gravar no dashboard ({args.server}): {exc}", file=sys.stderr)
        return 5
    print(f"Gravado: documento #{saved['id']} · {saved['title']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
