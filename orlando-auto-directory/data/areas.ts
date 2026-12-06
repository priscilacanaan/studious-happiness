import type { Area } from "@/lib/types";

export const areas: Area[] = [
  {
    slug: "kissimmee-us192",
    name: "Kissimmee / US-192",
    county: "Osceola",
    note:
      "Concentração de comunidade brasileira segundo a Florida Realtors (via KSL). Validar com dados do Censo por setor censitário.",
    // Centro e raio aproximados: validar no mapa antes de importar.
    center: { lat: 28.3, lng: -81.45 },
    radiusKm: 9,
  },
  {
    slug: "south-hiawassee",
    name: "South Hiawassee Road",
    county: "Orange",
    note:
      "Corredor com comércio de famílias brasileiras, segundo corretor local (fonte comercial). Validar contagem de oficinas e condado.",
    // Centro e raio aproximados: validar no mapa antes de importar.
    center: { lat: 28.5, lng: -81.465 },
    radiusKm: 6,
  },
];
