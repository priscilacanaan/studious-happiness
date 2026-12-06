#!/usr/bin/env node
// Importa um arquivo JSON da Overpass API (OpenStreetMap) e gera data/businesses.ts.
// Uso: node scripts/import-osm.mjs caminho/para/osm.json
//
// Dados: © colaboradores do OpenStreetMap, licença ODbL (https://www.openstreetmap.org/copyright).
// Toda listagem importada entra como status "rascunho" e mantém a fonte com o id do OSM.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const input = process.argv[2];
if (!input) {
  console.error("Uso: node scripts/import-osm.mjs caminho/para/osm.json");
  process.exit(1);
}

// Mantém em sincronia com data/areas.ts (centro e raio aproximados).
const areas = [
  { slug: "kissimmee-us192", center: { lat: 28.3, lng: -81.45 }, radiusKm: 9 },
  { slug: "south-hiawassee", center: { lat: 28.5, lng: -81.465 }, radiusKm: 6 },
];

const toRad = (d) => (d * Math.PI) / 180;
function distanceKm(a, b) {
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function areaFor(point) {
  let best = null;
  for (const a of areas) {
    const d = distanceKm(point, a.center);
    if (d <= a.radiusKm && (!best || d < best.d)) best = { slug: a.slug, d };
  }
  return best?.slug ?? null;
}

const yes = (v) => v === "yes";

// Entradas do OSM que não são serviço automotivo de passeio (ou ainda sem categoria no MVP).
const excluded = new Map([
  ["node/8048031690", "oficina de aeronaves, não de veículos"],
]);

function categoriesFor(tags) {
  const set = new Set();
  if (tags.shop === "tyres" || yes(tags["service:vehicle:tyres"])) set.add("pneus");
  if (yes(tags["service:vehicle:brakes"])) set.add("freios");
  if (yes(tags["service:vehicle:air_conditioning"])) set.add("ar-condicionado");
  if (yes(tags["service:vehicle:oil_change"])) set.add("troca-de-oleo");
  if (yes(tags["service:vehicle:body_repair"]) || yes(tags["service:vehicle:painting"])) {
    set.add("funilaria-pintura");
  }
  if (yes(tags["service:vehicle:suspension"])) set.add("suspensao");
  if (yes(tags["service:vehicle:glass"])) set.add("vidros");

  // Dicas pelo nome, para marcas como Jiffy Lube ou Express Oil.
  const name = (tags.name ?? "").toLowerCase();
  const hinted = new Set();
  if (/\b(oil|lube)\b/.test(name)) hinted.add("troca-de-oleo");
  if (/\b(tires?|tyres?)\b/.test(name)) hinted.add("pneus");
  if (/\b(collision|body shop|paint)\b/.test(name)) hinted.add("funilaria-pintura");
  if (/\b(brakes?)\b/.test(name)) hinted.add("freios");
  if (/\b(towing|tow)\b/.test(name)) hinted.add("guincho");
  if (/\b(glass|windshield)\b/.test(name)) hinted.add("vidros");
  hinted.forEach((c) => set.add(c));

  // Mecânica geral só quando não há uma especialidade clara só pelo nome.
  const isRepair = tags.amenity === "car_repair" || tags.shop === "car_repair";
  if (isRepair && (hinted.size === 0 || set.size > hinted.size)) set.add("manutencao-geral");
  return [...set];
}

function addressOf(tags) {
  const street = [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ");
  const city = [tags["addr:city"], tags["addr:state"], tags["addr:postcode"]]
    .filter(Boolean)
    .join(" ");
  const full = [street, city].filter(Boolean).join(", ");
  return full || "Endereço não informado no OpenStreetMap";
}

const slugify = (s) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

// Aceita JSON bruto da Overpass ({elements}) ou GeoJSON exportado do Overpass Turbo.
function fromGeoJson(fc) {
  const centroid = (g) => {
    const pts = [];
    const walk = (c) => (typeof c[0] === "number" ? pts.push(c) : c.forEach(walk));
    walk(g.coordinates);
    const n = pts.length || 1;
    return {
      lat: pts.reduce((s, p) => s + p[1], 0) / n,
      lon: pts.reduce((s, p) => s + p[0], 0) / n,
    };
  };
  return {
    elements: fc.features
      .filter((f) => f.geometry)
      .map((f) => {
        const { "@id": osmId = "", ...tags } = f.properties ?? {};
        const [type = "node", id = "0"] = String(osmId).split("/");
        return { type, id, center: centroid(f.geometry), tags };
      }),
  };
}

let data = JSON.parse(readFileSync(input, "utf8"));
if (data.type === "FeatureCollection") data = fromGeoJson(data);
if (!data.elements?.length) {
  console.error("O arquivo não contém nenhum estabelecimento. Rode a consulta de novo.");
  process.exit(1);
}
const seen = new Set();
const out = [];
let skippedNoName = 0;
let skippedOutside = 0;
let skippedNoCategory = 0;
let skippedDuplicate = 0;
let skippedExcluded = 0;

for (const el of data.elements ?? []) {
  const tags = el.tags ?? {};
  const name = tags.name?.trim();
  if (excluded.has(`${el.type}/${el.id}`)) {
    skippedExcluded++;
    continue;
  }
  if (!name) {
    skippedNoName++;
    continue;
  }
  const point =
    el.lat != null ? { lat: el.lat, lng: el.lon } : el.center ? { lat: el.center.lat, lng: el.center.lon } : null;
  const areaSlug = point && areaFor(point);
  if (!areaSlug) {
    skippedOutside++;
    continue;
  }
  const categorySlugs = categoriesFor(tags);
  if (categorySlugs.length === 0) {
    skippedNoCategory++;
    continue;
  }
  const address = addressOf(tags);
  const key = `${name.toLowerCase()}|${address.toLowerCase()}`;
  if (seen.has(key)) {
    skippedDuplicate++;
    continue;
  }
  seen.add(key);

  const location = { address, areaSlug };
  const phone = tags.phone ?? tags["contact:phone"];
  const website = tags.website ?? tags["contact:website"];
  if (phone) location.phone = phone;
  if (website) location.website = website;
  if (tags.opening_hours) location.hours = tags.opening_hours;

  out.push({
    slug: `${slugify(name)}-${el.type}-${el.id}`,
    name,
    status: "rascunho",
    sample: false,
    categorySlugs,
    certifications: [],
    locations: [location],
    source: `OpenStreetMap (© colaboradores do OpenStreetMap, ODbL), ${el.type}/${el.id}`,
  });
}

out.sort((a, b) => a.name.localeCompare(b.name));

const header = `import type { Business } from "@/lib/types";

/**
 * Gerado por scripts/import-osm.mjs. Não edite à mão: rode o script de novo.
 * Dados: © colaboradores do OpenStreetMap, licença ODbL (https://www.openstreetmap.org/copyright).
 * Tudo entra como "rascunho" até ser verificado.
 */
`;
writeFileSync(
  join(root, "data", "businesses.ts"),
  `${header}export const businesses: Business[] = ${JSON.stringify(out, null, 2)};\n`,
);

console.log(`Importadas: ${out.length}`);
console.log(
  `Ignoradas: sem nome ${skippedNoName}, fora das áreas ${skippedOutside}, sem categoria ${skippedNoCategory}, duplicadas ${skippedDuplicate}, excluídas à mão ${skippedExcluded}`,
);
