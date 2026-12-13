# -*- coding: utf-8 -*-
"""Builds the multilingual static site into ../../platinum-yacht-charters/
Usage: python3 build_i18n.py [--plain-en OUT.html]   (plain-en: regression render of English home only)"""
import re, json, os, sys, html, posixpath, importlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from content import *
import content2
import tr_ui, tr_faq
from i18n_meta import *
HERE=os.path.dirname(os.path.abspath(__file__))
ROOT=os.path.abspath(os.path.join(HERE,'..','..','platinum-yacht-charters'))+'/'
EN_SRC=os.path.join(HERE,'index_en_source.html')   # frozen English home (pre-i18n), used for grid/JSON-LD
esc=html.escape
IDX={'es':0,'pt':1,'fr':2,'zh':3}
UI_EN=json.load(open(os.path.join(HERE,'en_ui.json')))
TPL=open(os.path.join(HERE,'home.tpl.html')).read()
EN_HOME=open(EN_SRC).read()
POST_T={l:importlib.import_module('posts_'+l).P for l in ['es','pt','fr','zh']}
FAQ_T=tr_faq.FAQ_T

def ui(l):
    if l=='en': return dict(UI_EN)
    return {k:v[IDX[l]] for k,v in tr_ui.T.items()}
def G(k,l):
    v=tr_ui.G[k]
    return v[IDX[l]]

def page_path(l,rel): return rel if l=='en' else l+'/'+rel
def url_of(l,rel):
    r=rel[:-len('index.html')] if rel.endswith('index.html') else rel
    return BASE+(r if l=='en' else l+'/'+r)
def rel_link(src_path,dst_path):
    return posixpath.relpath(dst_path, posixpath.dirname(src_path) or '.')

def post_text(l,p):
    if l=='en': return p
    t=POST_T[l][p['slug']]
    q=dict(p); q.update(t); return q

def switcher(l,rel):
    cur=page_path(l,rel)
    items=''.join(f'<li><a href="{rel_link(cur,page_path(x,rel))}" hreflang="{HREFLANG[x]}" lang="{HTMLLANG[x]}"{" aria-current=\"true\"" if x==l else ""}>{NATIVE[x]}</a></li>' for x in LANGS)
    label='Language' if l=='en' else G('lang_label',l)
    return f'<details class="lang"><summary aria-label="{label}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/></svg>{SHORT[l]}</summary><ul>{items}</ul></details>'

def hreflangs(rel,cur):
    out=''.join(f'<link rel="alternate" hreflang="{HREFLANG[x]}" href="{url_of(x,rel)}">\n' for x in LANGS)
    out+=f'<link rel="alternate" hreflang="x-default" href="{url_of("en",rel)}">\n'
    return out
def og_alts(l):
    return ''.join(f'<meta property="og:locale:alternate" content="{OGLOC[x]}">\n' for x in LANGS if x!=l)

# ---------- generated home sections ----------
def grid(l):
    m=re.search(r'<div class="grid" id="grid">\n(.*?)\n</div>\n    <p class="note">',EN_HOME,re.S)
    g=m.group(1)
    if l!='en':
        g=g.replace('<span>Crewed</span>',f'<span>{G("g_crewed",l)}</span>').replace('<span>Miami</span>',f'<span>{G("g_city",l)}</span>')
        g=re.sub(r'<span>(\d+) ft</span>',lambda x:f'<span>{x.group(1)} {G("g_ft",l)}</span>',g)
        g=g.replace('>Request price &amp; dates<','>'+esc(G('g_req',l))+'<')
        g=re.sub(r' yacht charter in Miami, photo (\d+)"',lambda x:f' {esc(G("g_alt",l))} {x.group(1)}"',g)
        g=g.replace('aria-label="Previous photo"',f'aria-label="{esc(G("g_prev",l))}"').replace('aria-label="Next photo"',f'aria-label="{esc(G("g_next",l))}"')
    R='' if l=='en' else '../'
    g=g.replace('src="img/',f'src="{R}img/')
    return g
def marq(l):
    words=UI_EN['MARQ_RAW'] if l=='en' else None
    if l=='en': return words
    w=''.join(f'<span>{esc(x)}</span>' for x in G('marq',l))
    return '\n  '+w+'\n  '+w+'\n'
def faq(l):
    items=FAQ if l=='en' else FAQ_T[l]
    body=''.join(f'      <details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>\n' for q,a in items)
    if l=='en':
        eb,h2,lead='FAQ','Miami yacht charter <em>questions</em>',('Straight answers about booking, the fleet, experiences and what to expect. Need something else? ','Ask us directly','.')
    else:
        eb,h2,lead=G('faq_eyebrow',l),G('faq_h2',l),G('faq_lead',l)
    return f'''<section class="faq" id="faq">
  <div class="wrap">
    <div class="rv">
      <div class="eyebrow">{eb}</div>
      <h2>{h2}</h2>
      <p class="lead">{lead[0]}<a href="#contact" style="color:var(--gold2);border-bottom:1px solid var(--gold)">{lead[1]}</a>{lead[2]}</p>
    </div>
    <div class="rv" style="--d:.1s">
{body}    </div>
  </div>
</section>
'''
def postcard(l,p,pre,cls='post rv'):
    q=post_text(l,p)
    R='' if l=='en' else '../'
    read=m('read',l)
    dshort='Dec 13, 2026' if l=='en' else G('date_short',l)
    return (f'<a class="{cls}" href="{pre}blog/{p["slug"]}/index.html"><div class="im"><img src="{pre if pre else R}{p["img"]}" alt="{esc(q["short"])}" width="{p["size"][0]}" height="{p["size"][1]}" loading="lazy" decoding="async"></div>'
            f'<div class="tx"><time datetime="{DATE}">{dshort}</time><h3>{esc(q["short"])}</h3><p>{esc(q["desc"])}</p><span class="more">{read}</span></div></a>')
def blogsec(l):
    if l=='en':
        eb,h2,lead,allt='Journal','Miami yacht <em>guides</em>','Planning tips, experience ideas and honest advice for your charter.','All articles'
    else:
        eb,h2,lead,allt=G('blog_eyebrow',l),G('blog_h2',l),G('blog_lead',l),G('blog_all',l)
    cards='\n'.join(postcard(l,p,'') for p in POSTS[:4])
    return f'''<section class="blogsec" id="blog">
  <div class="wrap">
    <div class="rv" style="margin-bottom:46px"><div class="eyebrow">{eb}</div><h2>{h2}</h2><p class="lead">{lead}</p></div>
    <div class="posts">
{cards}
    </div>
    <div class="center"><a class="btn" href="blog/index.html">{allt}</a></div>
  </div>
</section>
'''

# ---------- head / JSON-LD ----------
def en_jsonld():
    s=re.search(r'<script type="application/ld\+json">\n(.*?)\n</script>',EN_HOME,re.S).group(1)
    return json.loads(s)
def home_head(l):
    ti,de=m('home_title',l),m('home_desc',l)
    R='' if l=='en' else '../'
    canon=url_of(l,'index.html')
    ld=en_jsonld()
    for n in ld['@graph']:
        t=n['@type']
        if isinstance(t,list) and 'LocalBusiness' in t:
            n['description']=m('biz_desc',l)
            n['makesOffer']=[{"@type":"Offer","itemOffered":{"@type":"Service","name":x}} for x in m('offers',l)]
            if l!='en':
                for c in n['contactPoint']: c['availableLanguage']=['English','Spanish','Portuguese','French','Chinese'][:1]
        elif t=='WebSite':
            n['inLanguage']=HTMLLANG[l]
        elif t=='WebPage':
            n['url']=canon; n['name']=ti; n['inLanguage']=HTMLLANG[l]
        elif t=='ItemList':
            n['name']=m('fleet_name',l)
            for it in n['itemListElement']:
                s=it['item']; nm=s['name'].split(': ',1)[1]
                s['name']=m('svc_prefix',l)+nm; s['serviceType']=m('svc_type',l); s['areaServed']=m('area',l)
        elif t=='FAQPage':
            items=FAQ if l=='en' else FAQ_T[l]
            n['mainEntity']=[{"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in items]
            n['inLanguage']=HTMLLANG[l]
    ldj=json.dumps(ld,ensure_ascii=False,indent=1)
    search=re.search(r'<meta name="claude:search" content="(.*?)">',EN_HOME,re.S).group(1)
    return f'''<title>{esc(ti)}</title>
<meta name="claude:search" content="{search}">
<meta name="description" content="{esc(de)}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">
<link rel="canonical" href="{canon}">
{hreflangs('index.html',l)}<meta name="theme-color" content="#05080f">
<link rel="icon" type="image/svg+xml" href="{R}img/logo.svg">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{NAME}">
<meta property="og:locale" content="{OGLOC[l]}">
{og_alts(l)}<meta property="og:title" content="{esc(ti)}">
<meta property="og:description" content="{esc(de)}">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{BASE}img/7.webp">
<meta property="og:image:alt" content="{esc(m('og_alt',l))}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(ti)}">
<meta name="twitter:description" content="{esc(de)}">
<meta name="twitter:image" content="{BASE}img/7.webp">
<meta name="geo.region" content="US-FL">
<meta name="geo.placename" content="Miami">
<link rel="preload" as="image" href="{R}img/hero-yacht.webp" fetchpriority="high">
<link rel="stylesheet" href="{R}assets/site.css">
<script type="application/ld+json">
{ldj}
</script>'''

def render_home(l,plain=False):
    u=ui(l)
    out=TPL
    R='' if l=='en' else '../'
    rep={'HEAD':home_head(l),'MARQ':marq(l),'GRID':grid(l),'FAQ':faq(l),'BLOGSEC':blogsec(l),
         'SWITCHER':'' if plain else switcher(l,'index.html'),'R':R,'HTMLLANG':HTMLLANG[l],'LANGNAME':LANGNAME[l]}
    for k,v in u.items():
        if k=='MARQ_RAW': continue
        rep[k]=v.replace("'","\\'") if k=='ok_msg' else v
    # generated first (they contain no tokens), then tokens
    for k in ['HEAD','MARQ','GRID','FAQ','BLOGSEC','SWITCHER']:
        out=out.replace('{{'+k+'}}',rep[k])
    out=re.sub(r'\{\{(\w+)\}\}',lambda x:rep[x.group(1)],out)
    return out

# ---------- blog ----------
def shell(l,rel,title,desc,ld_obj,body,img=None,og_type='article'):
    cur=page_path(l,rel)
    depth=cur.count('/')
    pre='../'*depth
    home=('../'*(depth-(0 if l=='en' else 1)))+'index.html'  # language home from this page
    u=ui(l)
    ogi=BASE+(img or 'img/7.webp')
    canon=url_of(l,rel)
    nav=f'''<nav id="nav"><div class="wrap">
    <a href="{home}" class="logo" aria-label="{NAME}"><svg viewBox="0 0 40 40" fill="none" stroke="#d8b878" stroke-width="1.6" stroke-linecap="round"><path d="M15 6h8a5 5 0 0 1 0 10h-8M15 6v22"/><circle cx="20" cy="31" r="2"/><path d="M20 33v4M8 27c0 6 5 10 12 10s12-4 12-10M5 28l3-3 3 3M29 28l3-3 3 3"/></svg><span><b>PLATINUM</b><small>YACHT CHARTERS</small></span></a>
    <button class="burger" id="burger" aria-label="{u['aria_menu']}"><i></i><i></i><i></i></button>
    <div class="links" id="links">
      <a href="{home}#fleet">{u['nav_fleet']}</a><a href="{home}#about">{u['nav_about']}</a><a href="{home}#experiences">{u['nav_exp']}</a><a href="{home}#faq">{u['nav_faq']}</a>
      {switcher(l,rel)}
      <a href="{home}#contact" class="btn">{u['nav_book']}</a>
    </div></div></nav>'''
    foot=f'''<footer>
  <a href="{home}" class="logo"><svg viewBox="0 0 40 40" fill="none" stroke="#d8b878" stroke-width="1.6" stroke-linecap="round"><path d="M15 6h8a5 5 0 0 1 0 10h-8M15 6v22"/><circle cx="20" cy="31" r="2"/><path d="M20 33v4M8 27c0 6 5 10 12 10s12-4 12-10M5 28l3-3 3 3M29 28l3-3 3 3"/></svg><span><b>PLATINUM</b><small>YACHT CHARTERS</small></span></a>
  <p><a href="mailto:{EMAIL}">{EMAIL}</a> · <a href="tel:{PHONE_E}">{PHONE}</a></p>
  {u['footer']}
</footer>
<a class="wa" href="https://wa.me/{PHONE_E[1:]}" target="_blank" rel="noopener" aria-label="WhatsApp"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15L2 22l5.2-1.4A10 10 0 1 0 12 2zm5.2 14.1c-.2.6-1.300 1.200-1.800 1.200-.5.1-1 .2-3.200-.7-2.700-1.100-4.400-3.800-4.600-4-.1-.2-1.100-1.500-1.100-2.800s.7-2 1-2.300c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.900c.1.200.1.400 0 .5l-.4.600c-.1.200-.3.300-.1.600.2.300.8 1.300 1.700 2.100 1.200 1 2.100 1.300 2.400 1.500.3.100.5.100.6-.1l.9-1.100c.2-.3.4-.2.600-.1l1.800.9c.3.100.5.200.5.300.1.200.1.800-.1 1.400z"/></svg></a>
<script>
const nav=document.getElementById('nav'),bg=document.getElementById('burger'),lk=document.getElementById('links');
const sc=()=>nav.classList.toggle('solid',scrollY>20);addEventListener('scroll',sc,{{passive:true}});sc();
bg.onclick=()=>{{bg.classList.toggle('on');lk.classList.toggle('open')}};
</script>'''
    return f'''<!DOCTYPE html>
<html lang="{HTMLLANG[l]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title>
<meta name="claude:search" content="{m('art_search','en')}">
<meta name="description" content="{esc(desc)}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<link rel="canonical" href="{canon}">
{hreflangs(rel,l)}<meta name="theme-color" content="#05080f">
<link rel="icon" type="image/svg+xml" href="{pre}img/logo.svg">
<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="{NAME}">
<meta property="og:locale" content="{OGLOC[l]}">
{og_alts(l)}<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{ogi}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(desc)}">
<meta name="twitter:image" content="{ogi}">
<link rel="stylesheet" href="{pre}assets/site.css">
<script type="application/ld+json">
{json.dumps(ld_obj,ensure_ascii=False,indent=1)}
</script>
</head>
<body>
{nav}
{body}
{foot}
</body>
</html>
'''
def write(path,txt):
    os.makedirs(os.path.dirname(path),exist_ok=True); open(path,'w').write(txt)

def build_blog(l):
    pre_img='../../' if l=='en' else '../../../'
    home_rel='../../index.html' if l=='en' else '../../index.html'   # lang home from blog/<slug>/ (lang folder is parent of blog)
    n=NAME
    for i,p0 in enumerate(POSTS):
        p=post_text(l,p0)
        rel=f'blog/{p0["slug"]}/index.html'
        url=url_of(l,rel)
        others=[POSTS[(i+k)%len(POSTS)] for k in (1,2,3)]
        relc=''.join(postcard(l,q,'../../',cls='post').replace(f'src="../../{q["img"]}"',f'src="{pre_img}{q["img"]}"') for q in others)
        dshort=G('date_long',l) if l!='en' else m('date_long','en')
        body=f'''<header class="art-hero"><div class="article">
  <div class="crumbs" role="navigation" aria-label="{m('crumb_aria',l)}"><a href="../../index.html">{m('home',l)}</a><span>/</span><a href="../index.html">{m('blog',l)}</a><span>/</span>{esc(p["short"])}</div>
  <div class="eyebrow">{m('guide_eyebrow',l)}</div>
  <h1>{esc(p["title"])}</h1>
  <div class="byline">{m('by',l)} {n} · <time datetime="{DATE}">{dshort}</time></div>
</div></header>
<img class="cover" src="{pre_img}{p["img"]}" alt="{esc(p["short"])}" width="{p["size"][0]}" height="{p["size"][1]}" decoding="async">
<main><article class="article">
  <div class="quickans"><b>{m('quick',l)}</b>{esc(p["quick"])}</div>
  {p["body"]}
  <div class="ctabox"><h2>{m('cta_h2',l)}</h2><p>{m('cta_p',l)}</p><a class="btn solid" href="../../index.html#contact">{m('cta_btn',l)}</a></div>
</article></main>
<section class="related"><div class="wrap"><div class="eyebrow" style="margin-bottom:30px">{m('keep',l)}</div><div class="posts" style="grid-template-columns:repeat(3,1fr)">{relc}</div></div></section>'''
        crumbs={"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":m('home',l),"item":url_of(l,'index.html')},{"@type":"ListItem","position":2,"name":m('blog',l),"item":url_of(l,'blog/index.html')},{"@type":"ListItem","position":3,"name":p["short"],"item":url}]}
        posting={"@type":"BlogPosting","@id":url+"#article","headline":p["title"],"description":p["desc"],"image":BASE+p0["img"],"datePublished":DATE,"dateModified":DATE,"inLanguage":HTMLLANG[l],"mainEntityOfPage":url,"author":{"@type":"Organization","name":n,"url":BASE},"publisher":{"@id":BASE+"#business"},"about":m('about_ld',l)}
        biz={"@type":["LocalBusiness","Organization"],"@id":BASE+"#business","name":n,"url":BASE,"logo":BASE+"img/logo.svg","telephone":PHONE_E}
        page=shell(l,rel,p["title"]+" | "+n,p["desc"],{"@context":"https://schema.org","@graph":[posting,crumbs,biz]},body,p0["img"])
        write(ROOT+page_path(l,rel),page)
    # index
    rel='blog/index.html'; url=url_of(l,rel)
    cards=''.join(postcard(l,p0,'../',cls='post').replace(f'src="../{p0["img"]}"',f'src="{"../" if l=="en" else "../../"}{p0["img"]}"') for p0 in POSTS)
    body=f'''<header class="art-hero"><div class="wrap">
  <div class="crumbs" role="navigation" aria-label="{m('crumb_aria',l)}"><a href="../index.html">{m('home',l)}</a><span>/</span>{m('blog',l)}</div>
  <div class="eyebrow">{m('bi_eyebrow',l)}</div>
  <h1 style="font-size:clamp(2.6rem,6vw,5rem);margin:.4rem 0 1rem">{m('bi_h1',l)}</h1>
  <p class="lead">{m('bi_lead',l)}</p>
</div></header>
<main><section style="padding-top:60px"><div class="wrap"><div class="posts">{cards}</div></div></section></main>'''
    lp=[]
    for p0 in POSTS:
        p=post_text(l,p0)
        lp.append({"@type":"BlogPosting","headline":p["title"],"url":url_of(l,f'blog/{p0["slug"]}/index.html'),"datePublished":DATE})
    ld={"@context":"https://schema.org","@graph":[{"@type":"Blog","@id":url+"#blog","name":NAME+" "+m('blog_name_suffix',l),"url":url,"inLanguage":HTMLLANG[l],"description":m('blog_ld_desc',l),"publisher":{"@id":BASE+"#business"},"blogPost":lp},
      {"@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":m('home',l),"item":url_of(l,'index.html')},{"@type":"ListItem","position":2,"name":m('blog',l),"item":url}]},
      {"@type":["LocalBusiness","Organization"],"@id":BASE+"#business","name":NAME,"url":BASE,"logo":BASE+"img/logo.svg","telephone":PHONE_E}]}
    write(ROOT+page_path(l,rel),shell(l,rel,m('bi_title',l),m('bi_desc',l),ld,body,None,'website'))

def build_meta_files():
    bots=["GPTBot","OAI-SearchBot","ChatGPT-User","ClaudeBot","Claude-SearchBot","Claude-User","PerplexityBot","Google-Extended","Applebot-Extended","CCBot"]
    write(ROOT+'robots.txt',"User-agent: *\nAllow: /\n\n"+''.join(f"User-agent: {b}\nAllow: /\n\n" for b in bots)+f"Sitemap: {BASE}sitemap.xml\n")
    rels=[('index.html','1.0'),('blog/index.html','0.8')]+[(f'blog/{p["slug"]}/index.html','0.7') for p in POSTS]
    x='<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
    for rel,pr in rels:
        for l in LANGS:
            x+=f'  <url><loc>{url_of(l,rel)}</loc><lastmod>{DATE}</lastmod><priority>{pr}</priority>\n'
            for k in LANGS: x+=f'    <xhtml:link rel="alternate" hreflang="{HREFLANG[k]}" href="{url_of(k,rel)}"/>\n'
            x+=f'    <xhtml:link rel="alternate" hreflang="x-default" href="{url_of("en",rel)}"/>\n  </url>\n'
    write(ROOT+'sitemap.xml',x+'</urlset>\n')
    llm=f"""# {NAME}

> Luxury yacht charters in Miami, Florida. A hand-selected fleet of eight crewed yachts from 55 to 150 feet, with private chef, mixologist, DJ, massage therapy and balloon decor available on board. Founded by Vladimir Naskovski, a former airline pilot and a Miami local for 12 years.

## Key facts
- Location served: Miami, Florida (and Miami Beach)
- Phone / WhatsApp: {PHONE}
- Email: {EMAIL}
- Booking: send date, hours and contact details through the form at {BASE}#contact; prices and availability are sent by WhatsApp and email. Prices are not published because they depend on yacht, date, hours and add-ons.
- Fleet: 55ft Azimut Salty; 72 Azimut S7 "Water You Doing"; 75' Sunseeker Predator "M4"; 86ft Azimut m/Y Leonardo; 100ft Princess Monopoly; 103ft Azimut Scarlet; 120ft Tecnomar; 2024 Wally 150
- Experiences: sushi omakase or Brazilian BBQ chef, mixologist, DJ, massage therapy, balloon decor
- Current offers: balloon decor ($349 value) for birthdays, bachelorette parties and anniversaries; free jet ski rental ($399 value) with a yacht charter
- Languages: the website is available in English, Spanish, Portuguese, French and Simplified Chinese (booking support in English).

## Pages (English)
- [Home, fleet, FAQ and booking]({BASE})
- [FAQ]({BASE}#faq)
- [Blog]({BASE}blog/)
"""+''.join(f"- [{p['title']}]({BASE}blog/{p['slug']}/): {p['desc']}\n" for p in POSTS)
    names={'es':'Español','pt':'Português','fr':'Français','zh':'中文 (简体)'}
    for l in ['es','pt','fr','zh']:
        llm+=f"\n## {names[l]}\n- [{names[l]} home]({url_of(l,'index.html')})\n- [Blog]({url_of(l,'blog/index.html')})\n"
        for p in POSTS:
            t=POST_T[l][p['slug']]
            llm+=f"- [{t['title']}]({url_of(l,'blog/'+p['slug']+'/index.html')})\n"
    write(ROOT+'llms.txt',llm)

if __name__=='__main__':
    if len(sys.argv)>2 and sys.argv[1]=='--plain-en':
        t=render_home('en',plain=True)
        t=t.replace(hreflangs('index.html','en'),'').replace(og_alts('en'),'')
        open(sys.argv[2],'w').write(t); print('plain en written'); sys.exit()
    for l in LANGS:
        write(ROOT+page_path(l,'index.html'),render_home(l))
        build_blog(l)
    build_meta_files()
    print('built')
