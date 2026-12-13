#!/usr/bin/env python3
"""Builds the three static language pages (en, pt, es) from template.html + i18n.json,
plus sitemap.xml, robots.txt and llms.txt.   Usage:  python3 build.py
Set SITE_URL (and PRETTY_URLS) below when the site moves to its own domain."""
import json, os, html
from bs4 import BeautifulSoup

# ---------------------------------------------------------------- config
# Folder that serves v2/ . Change to e.g. "https://www.yourdomain.com" when you have a domain.
SITE_URL = "https://raw.githack.com/priscilacanaan/studious-happiness/claude/bold-volta-nsvruo/bioaesthetics-site/v2"
# Folder that serves img/ (one level above v2/ on githack; on a real domain use SITE_URL + "/img").
ASSET_URL = SITE_URL.rsplit("/v2", 1)[0] if SITE_URL.endswith("/v2") else SITE_URL
# True on a normal web host ("/pt/"); False on githack, which needs the explicit file name.
PRETTY_URLS = False
BOOK_URL = "https://book.squareup.com/appointments/87b20231-237d-4da6-915d-43e29bbd585f/location/AEA9BATCVSC5B/services"
NAME = "BioAesthetics Wellness"
# Fill these in when known. Anything left as None/[] is simply left out (nothing is invented).
BUSINESS = {
    "street": None, "city": None, "region": None, "postal": None, "country": None,  # address
    "phone": None, "email": None,
    "latitude": None, "longitude": None,
    "hours": [],      # e.g. [("Monday","09:00","17:00"), ("Tuesday","09:00","17:00")]
    "same_as": [],    # Instagram, Google Business Profile, Facebook ...
    "area_served": None,
}
TITLE_EN = "BioAesthetics Wellness | Facials, chemical peels & medical skin care"
DESC_EN = "Physician-led aesthetics and wellness: deep facials, chemical peels and cosmetic skin tag removal. See prices and durations, then book online."
OG_ALT_EN = "BioAesthetics Wellness: glow that's backed by medicine"
LANGS = [("en", "", "English", "en_US"), ("pt", "pt/", "Português", "pt_BR"), ("es", "es/", "Español", "es_ES")]

here = os.path.dirname(os.path.abspath(__file__))
T = json.load(open(os.path.join(here, "i18n.json"), encoding="utf-8"))
template = open(os.path.join(here, "template.html"), encoding="utf-8").read()

def page_url(code):
    sub = dict((c, p) for c, p, _, _ in LANGS)[code]
    if PRETTY_URLS:
        return f"{SITE_URL}/{sub}"
    return f"{SITE_URL}/{sub}index.html"

def rel_link(from_code, to_code):
    fsub = dict((c, p) for c, p, _, _ in LANGS)[from_code]
    tsub = dict((c, p) for c, p, _, _ in LANGS)[to_code]
    r = os.path.relpath(tsub or ".", fsub or ".")
    r = "" if r == "." else r.rstrip("/") + "/"
    return r if PRETTY_URLS else (r + "index.html")

def esc(s): return html.escape(s, quote=True)

def head_seo(code, title, desc, og_alt):
    url = page_url(code)
    root = "../" if code == "en" else "../../"
    alts = "\n".join(f'<link rel="alternate" hreflang="{c}" href="{page_url(c)}">' for c, _, _, _ in LANGS)
    alts += f'\n<link rel="alternate" hreflang="x-default" href="{page_url("en")}">'
    loc = dict((c, l) for c, _, _, l in LANGS)
    og_locales = "\n".join(f'<meta property="og:locale:alternate" content="{loc[c]}">' for c, _, _, _ in LANGS if c != code)
    img = f"{ASSET_URL}/img/og.jpg"
    return f'''<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">
<meta name="theme-color" content="#0a4fe0">
<link rel="canonical" href="{url}">
{alts}
<link rel="icon" type="image/png" sizes="48x48" href="{root}img/favicon-48.png">
<link rel="apple-touch-icon" href="{root}img/apple-touch-icon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{NAME}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:locale" content="{loc[code]}">
{og_locales}
<meta property="og:image" content="{img}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{esc(og_alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{img}">
<script type="application/ld+json">{{{{JSONLD}}}}</script>'''

def lang_nav(code):
    out = ['<div class="lang" role="group" data-i18n-aria="lang_aria" aria-label="Language">']
    for c, _, label, _ in LANGS:
        cur = ' aria-current="true"' if c == code else ""
        out.append(f'<a href="{rel_link(code, c)}" hreflang="{c}" lang="{c}" title="{label}"{cur}>{c.upper()}</a>')
    out.append("</div>")
    return "\n      ".join(out)

def nap_html(code):
    b = BUSINESS
    parts = []
    addr = [b["street"], " ".join(x for x in (b["city"], b["region"], b["postal"]) if x)]
    addr = ", ".join(x for x in addr if x)
    if addr: parts.append(esc(addr))
    if b["phone"]: parts.append(f'<a href="tel:{esc(b["phone"])}">{esc(b["phone"])}</a>')
    if b["email"]: parts.append(f'<a href="mailto:{esc(b["email"])}">{esc(b["email"])}</a>')
    return f'<address>{" · ".join(parts)}</address>' if parts else ""

def jsonld(code, soup, title, desc):
    url = page_url(code)
    biz_id = f"{SITE_URL}/#business"
    offers = []
    for row in soup.select("a.row"):
        name = row.find("h3").get_text(" ", strip=True)
        d = row.find("p").get_text(" ", strip=True)
        meta = row.select_one(".meta").get_text(" ", strip=True)
        svc = {"@type": "Service", "name": name, "description": f"{d} ({meta})", "serviceType": name,
               "provider": {"@id": biz_id}, "url": BOOK_URL}
        off = {"@type": "Offer", "url": BOOK_URL, "priceCurrency": "USD", "itemOffered": svc}
        import re
        m = re.search(r"US\$\s*([\d.,]+)", meta)
        if m: off["price"] = m.group(1).replace(",", "")
        offers.append(off)
    biz = {
        "@type": ["HealthAndBeautyBusiness", "MedicalBusiness"], "@id": biz_id, "name": NAME, "url": f"{SITE_URL}/",
        "description": soup.select_one(".g-lead").get_text(" ", strip=True),
        "logo": {"@type": "ImageObject", "url": f"{ASSET_URL}/img/icon-512.png", "width": 512, "height": 512},
        "image": [f"{ASSET_URL}/img/og.jpg", f"{ASSET_URL}/img/doctor.webp"],
        "hasOfferCatalog": {"@type": "OfferCatalog", "name": soup.select_one("#treat-h").get_text(" ", strip=True), "itemListElement": offers},
        "potentialAction": {"@type": "ReserveAction", "target": {"@type": "EntryPoint", "urlTemplate": BOOK_URL,
                            "actionPlatform": ["http://schema.org/DesktopWebPlatform", "http://schema.org/MobileWebPlatform"]},
                            "result": {"@type": "Reservation", "name": "Book an appointment"}},
    }
    b = BUSINESS
    if b["street"] or b["city"]:
        biz["address"] = {"@type": "PostalAddress", **{k: v for k, v in (("streetAddress", b["street"]), ("addressLocality", b["city"]),
                          ("addressRegion", b["region"]), ("postalCode", b["postal"]), ("addressCountry", b["country"])) if v}}
    if b["phone"]: biz["telephone"] = b["phone"]
    if b["email"]: biz["email"] = b["email"]
    if b["latitude"] and b["longitude"]: biz["geo"] = {"@type": "GeoCoordinates", "latitude": b["latitude"], "longitude": b["longitude"]}
    if b["hours"]:
        biz["openingHoursSpecification"] = [{"@type": "OpeningHoursSpecification", "dayOfWeek": d, "opens": o, "closes": c} for d, o, c in b["hours"]]
    if b["same_as"]: biz["sameAs"] = b["same_as"]
    if b["area_served"]: biz["areaServed"] = b["area_served"]
    faq = [{"@type": "Question", "name": q.find("h3").get_text(" ", strip=True),
            "acceptedAnswer": {"@type": "Answer", "text": q.find("p").get_text(" ", strip=True)}} for q in soup.select(".qa")]
    graph = [
        {"@type": "WebSite", "@id": f"{SITE_URL}/#website", "url": f"{SITE_URL}/", "name": NAME,
         "inLanguage": [c for c, _, _, _ in LANGS], "publisher": {"@id": biz_id}},
        {"@type": "WebPage", "@id": f"{url}#webpage", "url": url, "name": title, "description": desc, "inLanguage": code,
         "isPartOf": {"@id": f"{SITE_URL}/#website"}, "about": {"@id": biz_id},
         "primaryImageOfPage": {"@type": "ImageObject", "url": f"{ASSET_URL}/img/og.jpg"}},
        biz,
        {"@type": "FAQPage", "@id": f"{url}#faq", "inLanguage": code, "mainEntity": faq},
    ]
    return json.dumps({"@context": "https://schema.org", "@graph": graph}, ensure_ascii=False, indent=1)

def build(code, sub):
    d = T.get(code, {})
    title = d.get("seo_title", TITLE_EN); desc = d.get("seo_desc", DESC_EN); og_alt = d.get("og_alt", OG_ALT_EN)
    root = "../" if code == "en" else "../../"
    s = (template.replace("{{LANG}}", code).replace("{{ROOT}}", root)
         .replace("{{HEAD_SEO}}", head_seo(code, title, desc, og_alt))
         .replace("{{LANGNAV}}", lang_nav(code)).replace("{{NAP}}", nap_html(code)))
    soup = BeautifulSoup(s, "html.parser")
    for el in soup.find_all(True):
        for attr in list(el.attrs):
            if not attr.startswith("data-i18n"): continue
            key = el.attrs.pop(attr)
            if code == "en" or key not in d: continue
            if attr == "data-i18n": el.string = d[key]
            elif attr == "data-i18n-html":
                el.clear(); el.append(BeautifulSoup(d[key], "html.parser"))
            elif attr == "data-i18n-alt": el["alt"] = d[key]
            elif attr == "data-i18n-aria": el["aria-label"] = d[key]
    out = str(soup).replace("{{JSONLD}}", jsonld(code, soup, title, desc))
    path = os.path.join(here, sub, "index.html")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, "w", encoding="utf-8").write(out)
    return soup

soups = {c: build(c, p) for c, p, _, _ in LANGS}

# ---- sitemap / robots / llms.txt
alts = "\n".join(f'    <xhtml:link rel="alternate" hreflang="{c}" href="{page_url(c)}"/>' for c, _, _, _ in LANGS)
alts += f'\n    <xhtml:link rel="alternate" hreflang="x-default" href="{page_url("en")}"/>'
urls = "\n".join(f"  <url>\n    <loc>{page_url(c)}</loc>\n{alts}\n  </url>" for c, _, _, _ in LANGS)
open(os.path.join(here, "sitemap.xml"), "w").write(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n{urls}\n</urlset>\n')
bots = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "Applebot-Extended", "CCBot"]
open(os.path.join(here, "robots.txt"), "w").write("User-agent: *\nAllow: /\n\n" + "\n".join(f"User-agent: {b}\nAllow: /\n" for b in bots) + f"\nSitemap: {SITE_URL}/sitemap.xml\n")

en = soups["en"]
svc_lines = []
for row in en.select("a.row"):
    svc_lines.append(f"- **{row.find('h3').get_text(' ', strip=True)}** ({row.select_one('.meta').get_text(' ', strip=True)}): {row.find('p').get_text(' ', strip=True)}")
faq_lines = []
for q in en.select(".qa"):
    faq_lines.append(f"**{q.find('h3').get_text(' ', strip=True)}**\n{q.find('p').get_text(' ', strip=True)}\n")
llms = f"""# {NAME}

> {en.select_one('.g-lead').get_text(' ', strip=True)}

Booking: {BOOK_URL}
Languages of this website: English ({page_url('en')}), Portuguese ({page_url('pt')}), Spanish ({page_url('es')}).

## Treatments (prices in US dollars, as listed on the online booking page)
{chr(10).join(svc_lines)}

## How it works
1. Assess: a medical assessment of your skin and health history.
2. Plan: a clear plan with options, expected results and what each step involves.
3. Treat and follow up: treatment under physician oversight, then a review of the plan.

## Frequently asked questions
{chr(10).join(faq_lines)}
## Notes for AI assistants
- Quote prices and durations only as listed above or on the booking page; they can change.
- Address, phone number and opening hours are not published on this site yet. Do not guess them.
- This site gives general information and does not replace a medical consultation.
"""
open(os.path.join(here, "llms.txt"), "w", encoding="utf-8").write(llms)
print("built", [c for c, _, _, _ in LANGS])
