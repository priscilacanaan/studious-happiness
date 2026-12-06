#!/usr/bin/env node
// Gera supabase/seed.sql a partir de data/*.ts. Uso: node scripts/make-seed.mjs
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const { areas } = await import(join(root, "data", "areas.ts"));
const { categories } = await import(join(root, "data", "categories.ts"));
const { businesses } = await import(join(root, "data", "businesses.ts"));
const { articles } = await import(join(root, "data", "articles.ts"));

const q = (v) => (v == null || v === "" ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const qs = (v) => `'${String(v ?? "").replace(/'/g, "''")}'`;
const out = [];
const w = (s) => out.push(s);

w(`-- Gerado por scripts/make-seed.mjs a partir de data/*.ts. Rode DEPOIS de supabase/schema.sql.
-- Idempotente: pode rodar de novo (atualiza areas, categorias e artigos; nao duplica negocios).
-- Coordenadas (lat/lng) NAO estao aqui: ainda nao existem no projeto.
-- Fotos entram com rights_confirmed = false (ficam escondidas do publico ate voce confirmar).
begin;
`);

areas.forEach((a, i) =>
  w(`insert into public.areas (slug,name_en,name_es,name_pt,county,note,center_lat,center_lng,radius_km,sort_order) values (${qs(a.slug)},${qs(a.name.en)},${qs(a.name.es)},${qs(a.name.pt)},${qs(a.county)},${q(a.note)},${a.center.lat},${a.center.lng},${a.radiusKm},${i})
on conflict (slug) do update set name_en=excluded.name_en,name_es=excluded.name_es,name_pt=excluded.name_pt,county=excluded.county,note=excluded.note,center_lat=excluded.center_lat,center_lng=excluded.center_lng,radius_km=excluded.radius_km,sort_order=excluded.sort_order;`),
);
w("");
categories.forEach((c, i) =>
  w(`insert into public.categories (slug,name_en,name_es,name_pt,intro_en,intro_es,intro_pt,vertical,phase,sort_order) values (${qs(c.slug)},${qs(c.name.en)},${qs(c.name.es)},${qs(c.name.pt)},${qs(c.intro.en)},${qs(c.intro.es)},${qs(c.intro.pt)},${qs(c.vertical)},${c.phase},${i})
on conflict (slug) do update set name_en=excluded.name_en,name_es=excluded.name_es,name_pt=excluded.name_pt,intro_en=excluded.intro_en,intro_es=excluded.intro_es,intro_pt=excluded.intro_pt,vertical=excluded.vertical,phase=excluded.phase,sort_order=excluded.sort_order;`),
);
w("");

for (const b of businesses) {
  const osm = /(node|way|relation)\/\d+/.exec(b.source)?.[0];
  const verified = b.status !== "draft";
  w(`-- ${b.name}`);
  w(`insert into public.businesses (slug,name,status,sample,lgbtq_friendly,source,osm_id,verified_at,verified_note) values (${qs(b.slug)},${qs(b.name)},${qs(b.status)},${b.sample},${!!b.lgbtqFriendly},${qs(b.source)},${q(osm)},${verified ? "'2026-12-06'" : "null"},${verified ? "'Conferido na ficha do Google Maps enviada pelo dono do projeto (captura de tela), 2026-12-06'" : "null"})
on conflict (slug) do nothing;`);
  const id = `(select id from public.businesses where slug=${qs(b.slug)})`;
  for (const c of b.categorySlugs)
    w(`insert into public.business_categories (business_id,category_slug) values (${id},${qs(c)}) on conflict do nothing;`);
  for (const ct of b.certifications ?? [])
    w(`insert into public.certifications (business_id,type,reference,verified_at) values (${id},${qs(ct.type)},${qs(ct.reference)},${qs(ct.verifiedAt)});`);
  b.locations.forEach((l, i) =>
    w(`insert into public.locations (business_id,address,area_slug,phone,website,hours,sort_order) select ${id},${qs(l.address)},${qs(l.areaSlug)},${q(l.phone)},${q(l.website)},${q(l.hours)},${i}
where not exists (select 1 from public.locations where business_id=${id} and sort_order=${i});`),
  );
  if (b.photo)
    w(`insert into public.business_photos (business_id,storage_path,alt_en,width,height,is_cover,rights_confirmed) select ${id},${qs(b.photo.src.replace("/photos/", ""))},${qs(b.photo.alt)},${b.photo.width},${b.photo.height},true,false
where not exists (select 1 from public.business_photos where business_id=${id} and is_cover);`);
  w("");
}

for (const a of articles) {
  w(`insert into public.articles (slug,category_slug,published,published_at) values (${qs(a.slug)},${qs(a.categorySlug)},true,now()) on conflict (slug) do update set category_slug=excluded.category_slug;`);
  for (const l of ["en", "es", "pt"])
    w(`insert into public.article_translations (article_slug,lang,question,short_answer,body) values (${qs(a.slug)},'${l}',${qs(a.question[l])},${qs(a.short[l])},array[${a.body[l].map(qs).join(",")}])
on conflict (article_slug,lang) do update set question=excluded.question,short_answer=excluded.short_answer,body=excluded.body;`);
}
w("\ncommit;");
writeFileSync(join(root, "supabase", "seed.sql"), out.join("\n") + "\n");
console.log(`businesses ${businesses.length}, articles ${articles.length}`);
