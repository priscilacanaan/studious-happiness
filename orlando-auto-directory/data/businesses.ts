import type { Business } from "@/lib/types";

/**
 * DADOS DE EXEMPLO. Nenhum destes estabelecimentos existe.
 * Servem só para testar as páginas. Substitua por dados verificados
 * e remova `sample: true` apenas depois da verificação.
 */
export const businesses: Business[] = [
  {
    slug: "exemplo-ar-kissimmee",
    name: "[EXEMPLO] Oficina Ar Gelado",
    status: "rascunho",
    sample: true,
    categorySlugs: ["ar-condicionado", "manutencao-geral"],
    certifications: [],
    locations: [
      { address: "Endereço fictício, Kissimmee, FL", areaSlug: "kissimmee-us192" },
    ],
    source: "Exemplo de estrutura de dados",
  },
  {
    slug: "exemplo-oleo-kissimmee",
    name: "[EXEMPLO] Troca Rápida Modelo",
    status: "rascunho",
    sample: true,
    categorySlugs: ["troca-de-oleo"],
    certifications: [],
    locations: [
      { address: "Endereço fictício, Kissimmee, FL", areaSlug: "kissimmee-us192" },
    ],
    source: "Exemplo de estrutura de dados",
  },
  {
    slug: "exemplo-funilaria-hiawassee",
    name: "[EXEMPLO] Funilaria Modelo",
    status: "rascunho",
    sample: true,
    categorySlugs: ["funilaria-pintura", "freios"],
    certifications: [],
    locations: [
      { address: "Endereço fictício, Orlando, FL", areaSlug: "south-hiawassee" },
    ],
    source: "Exemplo de estrutura de dados",
  },
  {
    slug: "exemplo-pneus-multiunidade",
    name: "[EXEMPLO] Pneus Modelo (2 unidades)",
    status: "rascunho",
    sample: true,
    categorySlugs: ["pneus", "suspensao"],
    certifications: [],
    locations: [
      { address: "Endereço fictício 1, Orlando, FL", areaSlug: "south-hiawassee" },
      { address: "Endereço fictício 2, Kissimmee, FL", areaSlug: "kissimmee-us192" },
    ],
    source: "Exemplo de estrutura de dados (empresa com várias unidades)",
  },
];
