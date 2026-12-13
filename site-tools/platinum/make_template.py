"""One-off: turn the current English index.html into home.tpl.html with {{tokens}}.
Also writes en_ui.json with the English value of every token."""
import re, json
SRC='/home/user/studious-happiness/platinum-yacht-charters/index.html'
s=open(SRC).read()
EN={}

# (key, before, value-prefix, after, expected_count)
PAIRS=[
('nav_fleet','<a href="#fleet">','Fleet','</a>',1),
('nav_about','<a href="#about">','About','</a>',1),
('nav_exp','<a href="#experiences">','Experiences','</a>',1),
('nav_faq','<a href="#faq">','FAQ','</a>',1),
('nav_book','<a href="#contact" class="btn">','Book Now','</a>',1),
('aria_menu','aria-label="','Menu','"',1),
('hero_alt','alt="','Luxury motor yacht','"',1),
('hero_eyebrow','<p class="eyebrow fade">','Miami','</p>',1),
('hero_sr','<span class="sr">','Luxury yacht charters','</span>',1),
('h1_1','<span class="line"><span>','Unparalleled','</span></span>',1),
('h1_2','<span class="line"><span>','<em>Luxury</em>','</span></span>',1),
('h1_3','<span class="line"><span>','open water.','</span></span>',1),
('hero_p','<p class="fade">','A hand-selected fleet','</p>',1),
('hero_cta1','class="btn solid">','Request Availability','</a>',1),
('hero_cta2','<a href="#fleet" class="btn">','Explore the Fleet','</a>',1),
('scroll','<div class="scroll">','Scroll','</div>',1),
('fleet_eyebrow','<div class="eyebrow">','The Fleet','</div>',1),
('fleet_h2','<h2>','Hand-selected <em>','</h2>',1),
('fleet_lead','<p class="lead">','Eight exceptional yachts','</p>',1),
('f_all','data-f="all">','All','</button>',1),
('f_s','data-f="s">','Up to 75ft','</button>',1),
('f_m','data-f="m">','76–110ft','</button>',1),
('f_l','data-f="l">','120ft+','</button>',1),
('fleet_note','<p class="note">','Photos shown','</p>',1),
('about_alt','alt="','Vladimir Naskovski, Founder','"',1),
('about_role','<b>Vladimir Naskovski</b><span>','Founder','</span>',1),
('badge','<div class="badge"><b>6</b><span>','Years of<br>','</span>',1),
('about_eyebrow','<div class="eyebrow">','About Us','</div>',1),
('about_h2','<h2>','More than a','</h2>',1),
('about_p1','<p>','Platinum Yacht Charters is dedicated','</p>',1),
('about_p2','<p>','Our focus on details','</p>',1),
('about_p3','<p>','Founded by former airline pilot','</p>',1),
('st_yachts','<span>','Yachts','</span>',1),
('st_miami','<span>','Years in Miami','</span>',1),
('st_years','<span>','Years','</span>',1),
('exp_eyebrow','<div class="eyebrow">','Nautical Escape','</div>',1),
('exp_h2','<h2>','The City of <em>','</h2>',1),
('exp_lead','<p class="lead rv" style="--d:.1s">','Set sail on an exclusive','</p>',1),
('band_alt','alt="','Sundeck with jacuzzi','"',1),
('ex1_t','<h3>','Culinary Quest','</h3>',1),
('ex1_d','<p>','A master sushi chef','</p></article>',1),
('ex2_t','<h3>','Tranquil Touch','</h3>',1),
('ex2_d','<p>','Skilled therapists','</p></article>',1),
('ex3_t','<h3>','Bar Alchemy','</h3>',1),
('ex3_d','<p>','A talented mixologist','</p></article>',1),
('ex4_t','<h3>','Curated Vibes','</h3>',1),
('ex4_d','<p>',"A professional DJ from Miami's",'</p></article>',1),
('quote','<blockquote>','The entire process','</blockquote>',1),
('offers_eyebrow','<div class="eyebrow">','Exclusive Offers','</div>',1),
('offers_h2','<h2>','Complimentary <em>','</h2>',1),
('o1_alt','alt="','Pink and gold balloon','"',1),
('o1_small','<small>','Celebrations','</small>',1),
('o1_h3','<h3>','$349 value','</h3>',1),
('o1_p','<p style="color:var(--mute);margin:-8px 0 26px">','For birthdays','</p>',1),
('o2_alt','alt="','Couple on a jet ski','"',1),
('o2_small','<small>','With any charter','</small>',1),
('o2_h3','<h3>','Free jet ski rental','</h3>',1),
('o2_p','<p style="color:var(--mute);margin:-8px 0 26px">','Included with','</p>',1),
('o_link','<a href="#contact">','Click here','</a>',2),
('contact_eyebrow','<div class="eyebrow">','Contact Us','</div>',1),
('contact_h2','<h2>','Plan your <em>','</h2>',1),
('contact_lead','<p class="lead">','Complete this short form','</p>',1),
('l_dates','for="d">','Requested Dates','</label>',1),
('l_name','for="n">','Name','</label>',1),
('l_phone','for="p">','Phone','</label>',1),
('l_email','for="e">','Email','</label>',1),
('l_hours','for="h">','Hours','</label>',1),
('l_exp','<label class="t">','Add Experiences','</label>',1),
('ph_name','placeholder="','Full Name','"',1),
('ph_phone','placeholder="','Phone Number','"',1),
('ph_email','placeholder="','Email','"',1),
('sel_hours','<option value="">','Select Hours','</option>',1),
('c_chef','<span>','Private Chef','</span>',1),
('c_mix','<span>','Mixologist','</span>',1),
('c_dj','<span>','DJ','</span>',1),
('c_massage','<span>','Massage Therapy','</span>',1),
('c_balloon','<span>','Balloon Decor','</span>',1),
('send','style="justify-content:center">','Send via WhatsApp','</button>',1),
('footer','</span></a>\n  ','Copyright 2026','\n</footer>',1),
('ok_msg',"textContent='",'Thank you!',"'",1),
]
# marquee first (so "Private Chef" etc. are unique afterwards)
m=re.search(r'(<div class="marq" aria-hidden="true"><div>)(.*?)(</div></div>)',s,re.S)
EN['MARQ_RAW']=m.group(2)
s=s[:m.start(2)]+'{{MARQ}}'+s[m.end(2):]
# generated regions
s=re.sub(r'<div class="grid" id="grid">.*?</div>\n<p class="note">','<div class="grid" id="grid">\n{{GRID}}\n</div>\n    <p class="note">',s,count=1,flags=re.S) if '<p class="note">' in s else s
a=s.index('<div class="grid" id="grid">'); b=s.index('<p class="note">')
s=s[:a]+'<div class="grid" id="grid">\n{{GRID}}\n</div>\n    '+s[b:]
s=re.sub(r'<section class="faq".*?</section>\n','{{FAQ}}\n',s,count=1,flags=re.S)
s=re.sub(r'<section class="blogsec".*?</section>\n','{{BLOGSEC}}\n',s,count=1,flags=re.S)
# head
a=s.index('<title>'); b=s.index('</script>',s.index('application/ld+json'))+len('</script>')
s=s[:a]+'{{HEAD}}'+s[b:]
for key,before,prefix,after,n in PAIRS:
    needle=before+prefix
    assert s.count(needle)>=1,(key,'missing')
    if n==1:
        assert s.count(needle)==1,(key,s.count(needle))
        i=s.index(needle)+len(before); j=s.index(after,i)
        EN[key]=s[i:j]; s=s[:i]+'{{'+key+'}}'+s[j:]
    else:
        assert s.count(needle)==n,(key,s.count(needle))
        i=s.index(needle)+len(before); j=s.index(after,i); EN[key]=s[i:j]
        s=s.replace(before+s[i:j]+after,before+'{{'+key+'}}'+after)
# path prefix token
for a_ in ('href="assets/','src="img/','href="img/'):
    s=s.replace(a_,a_[:-len(a_.split('"')[1])]+'{{R}}'+a_.split('"')[1])
# language in the WhatsApp message
old="boat?`Yacht: ${boat}`:''"
assert s.count(old)==1
s=s.replace(old,"`Website language: {{LANGNAME}}`,"+old)
s=s.replace('<html lang="en">','<html lang="{{HTMLLANG}}">')
# nav: language switcher before the Book Now button
sw='<a href="#contact" class="btn">{{nav_book}}</a>'
assert s.count(sw)==1
s=s.replace(sw,'{{SWITCHER}}\n      '+sw)
open('home.tpl.html','w').write(s)
json.dump(EN,open('en_ui.json','w'),ensure_ascii=False,indent=1)
print(len(EN),'tokens; template',len(s),'bytes')
