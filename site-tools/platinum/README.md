# Platinum site – gerador multilíngue

Gera `platinum-yacht-charters/` (EN na raiz; `es/ pt/ fr/ zh/` em subpastas).

    python3 build_i18n.py

- Textos da home: `en_ui.json` (inglês) e `tr_ui.py` (ES/PT/FR/ZH) + `home.tpl.html` (template com `{{tokens}}`).
- FAQ: `content.py` (EN) e `tr_faq.py`.
- Artigos: `content.py`/`content2.py` (EN) e `posts_es|pt|fr|zh.py`.
- Metas/JSON-LD/blog chrome: `i18n_meta.py`.
- `index_en_source.html` = home em inglês congelada (fonte da grade da frota e do JSON-LD base).
- Revise as traduções com falantes nativos antes de divulgar.
