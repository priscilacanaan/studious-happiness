import type { Category } from "@/lib/types";

export const categories: Category[] = [
  // Fase 1: serviços (MVP)
  {
    slug: "ar-condicionado",
    name: "Ar-condicionado automotivo",
    vertical: "servicos",
    phase: 1,
    intro: "Diagnóstico, recarga e reparo de sistemas de ar-condicionado do veículo.",
  },
  {
    slug: "troca-de-oleo",
    name: "Troca de óleo",
    vertical: "servicos",
    phase: 1,
    intro: "Troca de óleo e filtros, com revisão básica do veículo.",
  },
  {
    slug: "manutencao-geral",
    name: "Mecânica geral",
    vertical: "servicos",
    phase: 1,
    intro: "Manutenção preventiva e corretiva de motor, transmissão e sistemas gerais.",
  },
  {
    slug: "freios",
    name: "Freios",
    vertical: "servicos",
    phase: 1,
    intro: "Troca de pastilhas, discos, tambores e revisão do sistema de freios.",
  },
  {
    slug: "suspensao",
    name: "Suspensão e direção",
    vertical: "servicos",
    phase: 1,
    intro: "Reparo de amortecedores, bandejas, buchas e sistema de direção.",
  },
  {
    slug: "pneus",
    name: "Pneus, alinhamento e balanceamento",
    vertical: "servicos",
    phase: 1,
    intro: "Venda, troca, reparo, alinhamento e balanceamento de pneus.",
  },
  {
    slug: "guincho",
    name: "Guincho",
    vertical: "servicos",
    phase: 1,
    intro: "Reboque de veículos em caso de pane ou acidente.",
  },
  {
    slug: "funilaria-pintura",
    name: "Funilaria e pintura",
    vertical: "servicos",
    phase: 1,
    intro: "Reparo de carroceria, funilaria e pintura automotiva.",
  },
  {
    slug: "vidros",
    name: "Vidros automotivos",
    vertical: "servicos",
    phase: 1,
    intro: "Troca e reparo de para-brisas e vidros do veículo.",
  },
  // Fase 2: vendas e peças (ainda sem páginas geradas)
  {
    slug: "concessionarias",
    name: "Concessionárias",
    vertical: "vendas",
    phase: 2,
    intro: "Revendedores de veículos novos e usados, por marca.",
  },
  {
    slug: "desmanche",
    name: "Desmanche e peças usadas",
    vertical: "pecas",
    phase: 2,
    intro: "Peças usadas e desmanche de veículos.",
  },
];
