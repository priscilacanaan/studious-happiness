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
    name: { en: "Hiawassee Road", es: "Hiawassee Road", pt: "Hiawassee Road" },
    county: "Orange",
    note: "Corridor with Brazilian family businesses per a local realtor (commercial source). Validate shop count and county.",
    // Approximate center and radius: validate on the map before importing.
    center: { lat: 28.5, lng: -81.465 },
    // Expanded from 6 to 10 km at the owner's request (covers N Hiawassee Rd / Park Promenade).
    radiusKm: 10,
  },
  {
    slug: "st-cloud",
    name: { en: "St. Cloud", es: "St. Cloud", pt: "St. Cloud" },
    county: "Osceola",
    note: "East end of US-192, about 20 km from Kissimmee. Added for manually verified listings; no OSM query covers it yet.",
    center: { lat: 28.2461, lng: -81.2602 },
    radiusKm: 7,
  },
  {
    slug: "winter-park",
    name: { en: "Winter Park", es: "Winter Park", pt: "Winter Park" },
    county: "Orange",
    note: "North of downtown Orlando, about 14 km from Hiawassee Road. Added for manually supplied listings; no OSM query covers it yet. Center taken from the first listing (Lee Rd).",
    center: { lat: 28.606, lng: -81.386 },
    radiusKm: 5,
  },
];
