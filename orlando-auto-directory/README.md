# Diretório Auto Orlando

Diretório online de serviços automotivos na região de Orlando (FL), com foco em Kissimmee e no corredor da South Hiawassee Road.

**Status:** esqueleto técnico com 17 estabelecimentos **reais** importados do OpenStreetMap (todos como `rascunho`, sem verificação). Muitos não têm endereço no OSM.

## Escopo do MVP

- **Fase 1 (serviços):** ar-condicionado, troca de óleo, mecânica geral, freios, suspensão e direção, pneus, guincho, funilaria e pintura.
- **Fase 2 (vendas e peças):** concessionárias por marca, desmanche e peças usadas. Já estão no modelo de dados, mas sem páginas geradas.

Decisões ainda em aberto:

- A categoria de inspeção veicular foi removida: as fontes consultadas indicam que a Flórida não exige teste de emissões para registro. Confirmar no DHSMV.
- Não há download público conhecido da base de revendedores licenciados do DHSMV. A verificação de licença é manual no lançamento.

## Como rodar

Requer Node.js 18.18 ou superior (testado com Node 22).

```bash
cd orlando-auto-directory
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build
```

## Importar dados reais (OpenStreetMap)

`data/businesses.ts` é gerado pelo importador. Para atualizar com uma nova exportação:

1. Rode a consulta de `scripts/overpass-query.ql` em https://overpass-turbo.eu/ e exporte o resultado em JSON (dados brutos), salvando como `osm.json`.
2. Importe:

```bash
node scripts/import-osm.mjs osm.json
```

O script atribui cada estabelecimento ao bairro mais próximo (centro e raio em `data/areas.ts`, aproximados e a validar), descarta entradas sem nome, fora das áreas, sem categoria reconhecida e duplicadas, e **sobrescreve `data/businesses.ts`**. Tudo entra como `rascunho` com a fonte e o id do OpenStreetMap.

Licença: dados © colaboradores do OpenStreetMap, ODbL. Mantenha a atribuição visível (já aparece em "Fonte dos dados" de cada listagem).

## Idiomas, design e anúncios

- **Idiomas:** inglês por padrão (`/` redireciona para `/en`), com alternância para espanhol (`/es`) e português (`/pt`). Textos em `lib/i18n.ts`; nomes de categorias e áreas em `data/`. Cada página declara as versões em outros idiomas (hreflang) e o sitemap lista as três.
- **Design system:** tokens (cores, espaçamento, raios, sombras) e componentes em `app/globals.css`. A ilustração do hero é um SVG original em `components/RoadHero.tsx`.
- **Busca:** `components/SearchBox.tsx` filtra por texto, serviço e área no navegador.
- **Anúncios:** `components/AdSlot.tsx` reserva caixas nos tamanhos padrão do AdSense (970×90, 728×90, 320×100, 320×50, 300×250, 336×280, 300×600, 160×600). São **placeholders**: nenhum script de anúncio roda. Para exibir anúncios reais é preciso conta aprovada no AdSense, o ID do editor e um ID de bloco por caixa. As políticas do AdSense não permitem anúncios em páginas sem conteúdo, por isso a barra lateral só aparece quando a página tem listagens.

## Estrutura

```
app/
  page.tsx                      início: combinações serviço × bairro
  [categoria]/[bairro]/page.tsx página de categoria por bairro (só indexa com 5+ listagens reais)
  listagem/[slug]/page.tsx      página da oficina, com JSON-LD AutomotiveBusiness por unidade
  sitemap.ts                    inclui só páginas indexáveis e listagens reais
data/
  categories.ts                 categorias e fase
  areas.ts                      bairros de lançamento e observações de validação
  businesses.ts                 gerado por scripts/import-osm.mjs (OpenStreetMap)
scripts/
  overpass-query.ql             consulta Overpass para oficinas e pneus
  import-osm.mjs                converte JSON da Overpass em data/businesses.ts
lib/
  types.ts                      modelo: categoria, bairro, empresa, unidade, certificação
  directory.ts                  consultas e regra de indexação
```

## Regras que o código já aplica

1. **Dados de exemplo nunca são indexados.** Eles têm `sample: true`, saem do sitemap e recebem `noindex`.
2. **Páginas finas não são indexadas.** Categoria + bairro só fica indexável com pelo menos `MIN_LISTINGS_TO_INDEX` (5) listagens reais.
3. **Uma empresa pode ter várias unidades.** Cada endereço é uma `Location`, e a página lista todas.
4. **Combinações desconhecidas retornam 404.** `dynamicParams = false` evita páginas geradas por URL arbitrária.

## Próximos passos

1. Validar os dois bairros (contagem de oficinas e dados do Censo por setor censitário).
2. Coletar listagens de fontes permitidas. Não fazer raspagem do Google Maps ou do Yelp, pelos termos de uso.
3. Verificar licenças e certificações (ASE) antes de marcar qualquer listagem como `verificado`.
4. Revisar o texto das categorias com conteúdo editorial próprio, já que a página indexada precisa de conteúdo original.
5. Adicionar formulário de orçamento e moderação antes do lançamento público.
6. Revisão jurídica: termos de uso, política de privacidade, regras de repasse de leads e contato por telefone ou SMS (TCPA).
