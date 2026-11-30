#!/usr/bin/env python3
"""
Scan de presença e contatos de um site PÚBLICO.

Encontra: redes sociais, WhatsApp, e-mails (mailto e texto), telefones (tel:),
formulários de contato e páginas de contato. Gera um JSON para importar no dashboard MÁXIMO.

- Só lê páginas públicas, sem login. Respeita robots.txt (via collect.py).
- Limita a 4 páginas e pausa 1 s entre requisições.
- Anúncios: não consulta a Biblioteca de Anúncios da Meta nem o Google Ads Transparency
  automaticamente. Gera os links de verificação; o resultado é conferido manualmente.

Uso:
  python3 scan.py https://exemplo.com.br --name "Exemplo" --out scan-exemplo.json
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import time
import urllib.parse
from html.parser import HTMLParser
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from collect import CTA_WORDS, USER_AGENT, allowed_by_robots, fetch  # noqa: E402

MAX_PAGES = 4
PAUSE_S = 1.0
SOCIAL = {
    "instagram.com": "instagram", "facebook.com": "facebook", "fb.com": "facebook",
    "linkedin.com": "linkedin", "tiktok.com": "tiktok", "youtube.com": "youtube",
    "youtu.be": "youtube", "x.com": "x", "twitter.com": "x", "pinterest.com": "pinterest",
    "threads.net": "threads",
}
SOCIAL_IGNORE = ("/sharer", "/share", "/intent", "/plugins", "/dialog", "/tr", "/hashtag", "/p/")
CONTACT_HINT = re.compile(r"contato|contact|fale|atendimento|fale-conosco|sobre|about", re.I)
EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}")
EMAIL_NOISE = ("example.", "sentry", "wixpress", "@2x", ".png", ".jpg", ".webp", ".svg", "domain.com")


class Page(HTMLParser):
    def __init__(self, base: str) -> None:
        super().__init__(convert_charrefs=True)
        self.base = base
        self.anchors: list[tuple[str, str]] = []
        self.forms: list[dict] = []
        self.iframes: list[str] = []
        self.title = ""
        self.meta_description = ""
        self.h1: list[str] = []
        self.buttons: list[str] = []
        self.images = 0
        self.images_no_alt = 0
        self.scripts = 0
        self._h1_buf: list[str] | None = None
        self._btn_buf: list[str] | None = None
        self._form: dict | None = None
        self._a: str | None = None
        self._a_text: list[str] = []
        self._in_title = False

    def handle_starttag(self, tag, attrs):
        a = {k: (v or "") for k, v in attrs}
        if tag == "title":
            self._in_title = True
        elif tag == "meta" and a.get("name", "").lower() == "description":
            self.meta_description = a.get("content", "").strip()
        elif tag == "h1":
            self._h1_buf = []
        elif tag == "button":
            self._btn_buf = []
        elif tag == "img":
            self.images += 1
            if not a.get("alt", "").strip():
                self.images_no_alt += 1
        elif tag == "script":
            self.scripts += 1
        elif tag == "a" and a.get("href"):
            self._a = urllib.parse.urljoin(self.base, a["href"].strip())
            self._a_text = []
        elif tag == "iframe" and a.get("src"):
            self.iframes.append(urllib.parse.urljoin(self.base, a["src"]))
        elif tag == "form":
            self._form = {"action": urllib.parse.urljoin(self.base, a.get("action") or self.base),
                          "method": (a.get("method") or "get").upper(), "fields": []}
        elif tag in ("input", "textarea", "select") and self._form is not None:
            kind = (a.get("type") or tag).lower()
            if kind not in ("submit", "button", "hidden", "reset", "image"):
                self._form["fields"].append({"name": a.get("name") or a.get("id") or "", "type": kind})

    def handle_endtag(self, tag):
        if tag == "title":
            self._in_title = False
        elif tag == "h1" and self._h1_buf is not None:
            text = " ".join("".join(self._h1_buf).split())
            if text:
                self.h1.append(text[:120])
            self._h1_buf = None
        elif tag == "button" and self._btn_buf is not None:
            text = " ".join("".join(self._btn_buf).split())
            if text:
                self.buttons.append(text[:80])
            self._btn_buf = None
        elif tag == "a" and self._a:
            self.anchors.append((self._a, " ".join("".join(self._a_text).split())[:80]))
            self._a = None
        elif tag == "form" and self._form is not None:
            self.forms.append(self._form)
            self._form = None

    def handle_data(self, data):
        if self._in_title:
            self.title += data
        if self._a is not None:
            self._a_text.append(data)
        if self._h1_buf is not None:
            self._h1_buf.append(data)
        if self._btn_buf is not None:
            self._btn_buf.append(data)


def classify_social(url: str) -> dict | None:
    host = urllib.parse.urlsplit(url).netloc.lower().removeprefix("www.").removeprefix("m.")
    for dom, network in SOCIAL.items():
        if host == dom or host.endswith("." + dom):
            path = urllib.parse.urlsplit(url).path
            if any(path.startswith(p) for p in SOCIAL_IGNORE) or path in ("", "/"):
                return None
            handle = path.strip("/").split("/")[0]
            return {"network": network, "url": url.split("?")[0], "handle": handle}
    return None


def classify_whatsapp(url: str) -> dict | None:
    p = urllib.parse.urlsplit(url)
    host, qs = p.netloc.lower(), urllib.parse.parse_qs(p.query)
    number = None
    if host in ("wa.me", "www.wa.me"):
        number = p.path.strip("/").split("/")[0]
    elif host.endswith("whatsapp.com") and "send" in p.path:
        number = (qs.get("phone") or [""])[0]
    elif p.scheme == "whatsapp":
        number = (qs.get("phone") or [""])[0]
    if number is None:
        return None
    digits = re.sub(r"\D", "", number)
    return {"number": digits, "url": f"https://wa.me/{digits}"} if digits else None


def scan(url: str, name: str | None, out: Path | None) -> dict:
    parts = urllib.parse.urlsplit(url)
    if parts.scheme not in ("http", "https") or not parts.netloc:
        raise ValueError("URL inválida: use http ou https.")
    host = parts.netloc.lower().removeprefix("www.")
    result = {"schema": "max.scan.v1", "url": url, "host": host, "name": name or "",
              "scanned_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
              "pages": [], "social": [], "whatsapp": [], "emails": [], "phones": [],
              "forms": [], "contact_pages": [], "errors": [], "ads": {}, "site": None}
    seen_social: set[str] = set()
    seen_wa: set[str] = set()
    emails: set[str] = set()
    phones: set[str] = set()
    queue = [url]
    visited: set[str] = set()

    while queue and len(visited) < MAX_PAGES:
        page_url = queue.pop(0)
        if page_url in visited:
            continue
        visited.add(page_url)
        if not allowed_by_robots(page_url):
            result["errors"].append({"url": page_url, "erro": "robots.txt não permite a coleta"})
            continue
        try:
            status, html, elapsed_ms = fetch(page_url)
        except Exception as exc:  # noqa: BLE001 - registra e segue
            result["errors"].append({"url": page_url, "erro": str(exc)[:200]})
            continue
        result["pages"].append({"url": page_url, "http_status": status})
        p = Page(page_url)
        p.feed(html)
        if result["site"] is None:
            ctas = [t.lower() for _, t in p.anchors] + [b.lower() for b in p.buttons]
            result["site"] = {
                "url": page_url, "http_status": status, "tempo_resposta_ms": round(elapsed_ms),
                "title": " ".join(p.title.split())[:160], "meta_description": p.meta_description[:300],
                "h1": p.h1[:5], "imagens": p.images, "imagens_sem_alt": p.images_no_alt,
                "scripts": p.scripts, "links": len(p.anchors),
                "ctas_detectados": sorted({c[:80] for c in ctas if c and any(w in c for w in CTA_WORDS)})[:20],
            }
        if not result["name"] and p.title.strip():
            result["name"] = " ".join(p.title.split())[:120]

        for href, text in p.anchors + [(src, "") for src in p.iframes]:
            low = href.lower()
            if low.startswith("mailto:"):
                emails.add(urllib.parse.unquote(href[7:].split("?")[0]).strip().lower())
                continue
            if low.startswith("tel:"):
                phones.add(re.sub(r"[^\d+]", "", href[4:]))
                continue
            wa = classify_whatsapp(href)
            if wa and wa["number"] not in seen_wa:
                seen_wa.add(wa["number"])
                result["whatsapp"].append({**wa, "pagina": page_url, "texto": text})
                continue
            soc = classify_social(href)
            if soc and soc["url"] not in seen_social:
                seen_social.add(soc["url"])
                result["social"].append({**soc, "pagina": page_url})
                continue
            link = urllib.parse.urlsplit(href)
            if link.netloc.lower().removeprefix("www.") == host and CONTACT_HINT.search(link.path + " " + text):
                clean = urllib.parse.urlunsplit((link.scheme, link.netloc, link.path, "", ""))
                if clean not in result["contact_pages"] and len(result["contact_pages"]) < 3:
                    result["contact_pages"].append(clean)
                    queue.append(clean)

        for form in p.forms:
            names = {f["name"].lower() for f in form["fields"]}
            types = {f["type"] for f in form["fields"]}
            tipo = "contato" if ("email" in types or "e-mail" in names or "email" in names
                                 or "message" in names or "mensagem" in names or "textarea" in types) else "outro"
            result["forms"].append({"pagina": page_url, "action": form["action"], "method": form["method"],
                                    "campos": [f["name"] or f["type"] for f in form["fields"]][:20], "tipo": tipo})

        visible = re.sub(r"<script.*?</script>|<style.*?</style>", " ", html, flags=re.S | re.I)
        for m in EMAIL_RE.findall(visible):
            if not any(bad in m.lower() for bad in EMAIL_NOISE):
                emails.add(m.lower())

        time.sleep(PAUSE_S)

    result["emails"] = sorted(emails)[:30]
    result["phones"] = sorted(phones)[:20]
    result["social"].sort(key=lambda x: x["network"])
    hint = result["name"] or host
    handles = [s["handle"] for s in result["social"] if s["network"] in ("facebook", "instagram")]
    result["ads"] = {
        "status": "verificacao_manual",
        "observacao": ("A Biblioteca de Anúncios da Meta não expõe anúncios comerciais pela API no Brasil, "
                       "e o Google Ads Transparency não tem API pública. Abra os links e registre os anúncios "
                       "ativos na seção de anúncios do relatório."),
        "google_transparency": f"https://adstransparency.google.com/?region=BR&domain={host}",
        "meta_ad_library": ("https://www.facebook.com/ads/library/?active_status=active&ad_type=all&country=BR"
                            f"&q={urllib.parse.quote(handles[0] if handles else hint)}&search_type=keyword_unordered"),
    }

    text = json.dumps(result, ensure_ascii=False, indent=2)
    if out:
        out.write_text(text, encoding="utf-8")
    return result


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Scan de contatos e redes sociais de um site público.")
    ap.add_argument("url")
    ap.add_argument("--name", help="nome da marca (opcional)")
    ap.add_argument("--out", type=Path, help="arquivo JSON de saída (padrão: stdout)")
    args = ap.parse_args(argv)
    try:
        result = scan(args.url, args.name, args.out)
    except ValueError as exc:
        print(exc, file=sys.stderr)
        return 2
    summary = (f"{len(result['pages'])} página(s) · {len(result['social'])} rede(s) social · "
               f"{len(result['whatsapp'])} WhatsApp · {len(result['emails'])} e-mail(s) · "
               f"{len(result['forms'])} formulário(s)")
    if args.out:
        print(f"Scan gravado em {args.out}: {summary}")
    else:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
