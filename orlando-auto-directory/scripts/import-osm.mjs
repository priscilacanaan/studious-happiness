#!/usr/bin/env node
// Importa um arquivo JSON da Overpass API (OpenStreetMap) e gera data/businesses.ts.
// Uso: node scripts/import-osm.mjs caminho/para/osm.json
//
// Data: © OpenStreetMap contributors, ODbL license (https://www.openstreetmap.org/copyright).
// Every imported listing gets status "draft" and keeps its OSM id as the source.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const input = process.argv[2];
if (!input) {
  console.error("Uso: node scripts/import-osm.mjs caminho/para/osm.json");
  process.exit(1);
}

// Áreas (centro e raio) vêm de data/areas.ts, a mesma fonte do site.
const { areas } = await import(join(root, "data", "areas.ts"));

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

// OSM entries that are not passenger-vehicle services.
const excluded = new Map([
  ["node/8048031690", "aircraft repair shop, not a vehicle shop"],
]);

function categoriesFor(tags) {
  const set = new Set();
  if (tags.shop === "tyres" || yes(tags["service:vehicle:tyres"])) set.add("tires");
  if (yes(tags["service:vehicle:brakes"])) set.add("brakes");
  if (yes(tags["service:vehicle:air_conditioning"])) set.add("ac-repair");
  if (yes(tags["service:vehicle:oil_change"])) set.add("oil-change");
  if (yes(tags["service:vehicle:body_repair"]) || yes(tags["service:vehicle:painting"])) {
    set.add("body-paint");
  }
  if (yes(tags["service:vehicle:suspension"])) set.add("suspension");
  if (yes(tags["service:vehicle:glass"])) set.add("auto-glass");

  // Name hints, for brands such as Jiffy Lube or Express Oil.
  const name = (tags.name ?? "").toLowerCase();
  const hinted = new Set();
  if (/\b(oil|lube)\b/.test(name)) hinted.add("oil-change");
  if (/\b(tires?|tyres?)\b/.test(name)) hinted.add("tires");
  if (/\b(collision|body shop|paint)\b/.test(name)) hinted.add("body-paint");
  if (/\b(brakes?)\b/.test(name)) hinted.add("brakes");
  if (/\b(towing|tow)\b/.test(name)) hinted.add("towing");
  if (/\b(glass|windshield)\b/.test(name)) hinted.add("auto-glass");
  hinted.forEach((c) => set.add(c));

  // General repair only when the name does not already imply a specialty.
  const isRepair = tags.amenity === "car_repair" || tags.shop === "car_repair";
  if (isRepair && (hinted.size === 0 || set.size > hinted.size)) set.add("general-repair");
  return [...set];
}

function addressOf(tags) {
  const street = [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ");
  const city = [tags["addr:city"], tags["addr:state"], tags["addr:postcode"]]
    .filter(Boolean)
    .join(" ");
  const full = [street, city].filter(Boolean).join(", ");
  return full;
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

// Manual corrections keyed by OSM id (data/overrides.json), kept across re-imports.
const overrides = JSON.parse(readFileSync(join(root, "data", "overrides.json"), "utf8"));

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
  const fix = overrides[`${el.type}/${el.id}`] ?? {};
  const address = fix.address ?? addressOf(tags);
  const key = `${name.toLowerCase()}|${address.toLowerCase()}`;
  if (seen.has(key)) {
    skippedDuplicate++;
    continue;
  }
  seen.add(key);

  const location = { address, areaSlug };
  const phone = fix.phone ?? tags.phone ?? tags["contact:phone"];
  const website = fix.website ?? tags.website ?? tags["contact:website"];
  const hours = fix.hours ?? tags.opening_hours;
  if (phone) location.phone = phone;
  if (website) location.website = website;
  if (hours) location.hours = hours;

  out.push({
    slug: `${slugify(name)}-${el.type}-${el.id}`,
    name,
    status: fix.status ?? "draft",
    sample: false,
    categorySlugs,
    certifications: [],
    locations: [location, ...(fix.extraLocations ?? [])],
    ...(fix.photo ? { photo: fix.photo } : {}),
    ...(fix.lgbtqFriendly ? { lgbtqFriendly: true } : {}),
    source:
      `OpenStreetMap (© OpenStreetMap contributors, ODbL), ${el.type}/${el.id}` +
      (fix.sourceExtra ? `; details: ${fix.sourceExtra}` : ""),
  });
}

// Listings that are not in OpenStreetMap, added by hand in data/manual.json.
const manual = JSON.parse(readFileSync(join(root, "data", "manual.json"), "utf8"));
for (const m of manual) out.push({ certifications: [], sample: false, status: "draft", ...m });

out.sort((a, b) => a.name.localeCompare(b.name));

const header = `import type { Business } from "@/lib/types";

/**
 * Generated by scripts/import-osm.mjs. Do not edit by hand: run the script again.
 * Data: © OpenStreetMap contributors, ODbL license (https://www.openstreetmap.org/copyright).
 * Everything is imported as "draft" until verified.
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
