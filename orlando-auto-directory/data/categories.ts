import type { Category } from "@/lib/types";

export const categories: Category[] = [
  // Phase 1: services (MVP)
  {
    slug: "ac-repair",
    name: { en: "Auto A/C repair", es: "Aire acondicionado automotriz", pt: "Ar-condicionado automotivo" },
    vertical: "services",
    phase: 1,
    intro: {
      en: "Diagnosis, recharge and repair of vehicle air conditioning systems.",
      es: "Diagnóstico, recarga y reparación del aire acondicionado del vehículo.",
      pt: "Diagnóstico, recarga e reparo de sistemas de ar-condicionado do veículo.",
    },
  },
  {
    slug: "oil-change",
    name: { en: "Oil change", es: "Cambio de aceite", pt: "Troca de óleo" },
    vertical: "services",
    phase: 1,
    intro: {
      en: "Oil and filter changes, with a basic vehicle check.",
      es: "Cambio de aceite y filtros, con revisión básica del vehículo.",
      pt: "Troca de óleo e filtros, com revisão básica do veículo.",
    },
  },
  {
    slug: "general-repair",
    name: { en: "General auto repair", es: "Mecánica general", pt: "Mecânica geral" },
    vertical: "services",
    phase: 1,
    intro: {
      en: "Preventive and corrective maintenance for engine, transmission and general systems.",
      es: "Mantenimiento preventivo y correctivo de motor, transmisión y sistemas generales.",
      pt: "Manutenção preventiva e corretiva de motor, transmissão e sistemas gerais.",
    },
  },
  {
    slug: "brakes",
    name: { en: "Brakes", es: "Frenos", pt: "Freios" },
    vertical: "services",
    phase: 1,
    intro: {
      en: "Pad, rotor and drum replacement, and brake system inspection.",
      es: "Cambio de pastillas, discos y tambores, e inspección del sistema de frenos.",
      pt: "Troca de pastilhas, discos e tambores, e revisão do sistema de freios.",
    },
  },
  {
    slug: "suspension",
    name: { en: "Suspension & steering", es: "Suspensión y dirección", pt: "Suspensão e direção" },
    vertical: "services",
    phase: 1,
    intro: {
      en: "Repair of shocks, control arms, bushings and steering components.",
      es: "Reparación de amortiguadores, brazos de control, bujes y dirección.",
      pt: "Reparo de amortecedores, bandejas, buchas e sistema de direção.",
    },
  },
  {
    slug: "tires",
    name: {
      en: "Tires, alignment & balancing",
      es: "Llantas, alineación y balanceo",
      pt: "Pneus, alinhamento e balanceamento",
    },
    vertical: "services",
    phase: 1,
    intro: {
      en: "Tire sales, mounting, repair, alignment and balancing.",
      es: "Venta, montaje, reparación, alineación y balanceo de llantas.",
      pt: "Venda, troca, reparo, alinhamento e balanceamento de pneus.",
    },
  },
  {
    slug: "towing",
    name: { en: "Towing", es: "Grúa", pt: "Guincho" },
    vertical: "services",
    phase: 1,
    intro: {
      en: "Vehicle towing after a breakdown or accident.",
      es: "Remolque de vehículos tras una avería o un accidente.",
      pt: "Reboque de veículos em caso de pane ou acidente.",
    },
  },
  {
    slug: "body-paint",
    name: { en: "Body shop & paint", es: "Carrocería y pintura", pt: "Funilaria e pintura" },
    vertical: "services",
    phase: 1,
    intro: {
      en: "Collision repair, bodywork and automotive paint.",
      es: "Reparación de colisiones, carrocería y pintura automotriz.",
      pt: "Reparo de carroceria, funilaria e pintura automotiva.",
    },
  },
  {
    slug: "auto-glass",
    name: { en: "Auto glass", es: "Vidrios automotrices", pt: "Vidros automotivos" },
    vertical: "services",
    phase: 1,
    intro: {
      en: "Windshield and window replacement and repair.",
      es: "Reemplazo y reparación de parabrisas y vidrios del vehículo.",
      pt: "Troca e reparo de para-brisas e vidros do veículo.",
    },
  },
  // Phase 2: sales and parts (no pages generated yet)
  {
    slug: "dealerships",
    name: { en: "Dealerships", es: "Concesionarios", pt: "Concessionárias" },
    vertical: "sales",
    phase: 2,
    intro: {
      en: "New and used vehicle dealers, by brand.",
      es: "Vendedores de vehículos nuevos y usados, por marca.",
      pt: "Revendedores de veículos novos e usados, por marca.",
    },
  },
  {
    slug: "used-parts",
    name: { en: "Used parts & salvage", es: "Autopartes usadas", pt: "Desmanche e peças usadas" },
    vertical: "parts",
    phase: 2,
    intro: {
      en: "Used parts and salvage yards.",
      es: "Autopartes usadas y yonques.",
      pt: "Peças usadas e desmanche de veículos.",
    },
  },
];
