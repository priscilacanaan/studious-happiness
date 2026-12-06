import type { Area } from "@/lib/types";

export const areas: Area[] = [
  {
    slug: "kissimmee-us192",
    name: { en: "Kissimmee / US-192", es: "Kissimmee / US-192", pt: "Kissimmee / US-192" },
    county: "Osceola",
    note: "Concentration of the Brazilian community per Florida Realtors (via KSL). Validate with Census tract data.",
    // Approximate center and radius: validate on the map before importing.
    center: { lat: 28.3, lng: -81.45 },
    radiusKm: 9,
  },
  {
    slug: "south-hiawassee",
    name: { en: "South Hiawassee Road", es: "South Hiawassee Road", pt: "South Hiawassee Road" },
    county: "Orange",
    note: "Corridor with Brazilian family businesses per a local realtor (commercial source). Validate shop count and county.",
    // Approximate center and radius: validate on the map before importing.
    center: { lat: 28.5, lng: -81.465 },
    radiusKm: 6,
  },
  {
    slug: "orlando-other",
    name: {
      en: "Orlando · other areas",
      es: "Orlando · otras zonas",
      pt: "Orlando · demais bairros",
    },
    county: "Orange",
    note: "Covers the rest of the queried region: Orange Blossom Trail, Conway, Kirkman and east Orlando. Split into its own areas once a neighborhood has volume.",
    center: { lat: 28.43, lng: -81.4 },
    radiusKm: 16,
  },
  {
    slug: "st-cloud",
    name: { en: "St. Cloud", es: "St. Cloud", pt: "St. Cloud" },
    county: "Osceola",
    note: "East end of US-192, about 20 km from Kissimmee. Added for manually verified listings; no OSM query covers it yet.",
    center: { lat: 28.2461, lng: -81.2602 },
    radiusKm: 7,
  },
];
