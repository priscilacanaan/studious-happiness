# Planejamento: Supabase para o Orlando Auto Directory

Este documento diz **quais tabelas e campos** o banco precisa, como o site usa cada um e em que ordem migrar.
O SQL pronto para colar no **SQL Editor** do Supabase está em [`supabase/schema.sql`](../supabase/schema.sql).

## 1. Por que migrar e o que muda

Hoje os dados vivem em arquivos: `data/businesses.ts` (gerado pelo importador), `data/overrides.json`
(correções por ID do OSM), `data/manual.json` (anúncios fora do OSM), `data/areas.ts`, `data/categories.ts`
e `data/articles.ts`. Cada verificação feita por captura de tela exige editar código, rodar o build e publicar.

Com o Supabase:

- A verificação, as fotos e os textos passam a ser editados no banco (Supabase Studio ou uma tela de admin), sem mexer em código.
- Reivindicações ("Claim your business") e contatos de anunciantes (media kit) viram registros, em vez de e-mails soltos.
- O "mais perto de mim" fica possível: o banco calcula a distância (PostGIS).
- `overrides.json` e `manual.json` deixam de existir: tudo é uma linha numa tabela.

O que **não** muda: o site continua em Next.js, gerado estaticamente. No build, ele lê o Supabase com a chave pública (anon).
As páginas continuam rápidas e indexáveis.

## 2. De onde vem cada dado de hoje

| Hoje | Vira |
|---|---|
| `data/areas.ts` | tabela `areas` |
| `data/categories.ts` | tabela `categories` |
| `Business` em `data/businesses.ts` | `businesses` + `business_categories` + `locations` + `business_photos` + `certifications` |
| `overrides.json` e `manual.json` | linhas editadas direto nas tabelas acima |
| `data/articles.ts` | `articles` + `article_translations` |
| e-mail do botão "Reivindicar" | tabela `claims` |
| e-mail do media kit | tabela `ad_inquiries` |
| `public/photos/*.webp` | Supabase Storage, bucket `business-photos` |

## 3. Tabelas e campos

### `areas`: áreas de atuação
`slug` (chave), `name_en`, `name_es`, `name_pt`, `county`, `note` (nota interna), `center_lat`, `center_lng`,
`radius_km`, `sort_order`, `active`, `created_at`, `updated_at`.

### `categories`: categorias de serviço
`slug` (chave), `name_en/es/pt`, `intro_en/es/pt`, `vertical` (`services`, `sales`, `parts`), `phase` (1 ou 2),
`sort_order`, `active`, datas.

### `businesses`: o negócio
| Campo | Para quê |
|---|---|
| `id` (uuid), `slug` (único) | identificador e endereço da página |
| `name` | nome exibido |
| `status` | `draft`, `verified` ou `claimed` |
| `verified_at`, `verified_note` | quando e **como** foi verificado (obrigatória data se não for rascunho) |
| `published` | esconde sem apagar |
| `sample` | dado de exemplo, nunca visível ao público |
| `lgbtq_friendly` | selo, só quando a ficha do próprio negócio indica |
| `source` | origem do dado (OSM, Google Maps enviado pelo dono, etc.) |
| `osm_id` (único) | chave das reimportações do OSM, ex.: `node/5918673841` |
| `created_at`, `updated_at` | controle |

### `locations`: unidades (um negócio pode ter várias)
`id`, `business_id`, `address` (vazio quando a fonte não tem), `area_slug`, `phone`, `website`,
`hours` (formato do OSM, ex.: `Mo-Fr 08:00-18:00; Sa 08:00-17:00`), **`lat`, `lng`**, `coordinate_source`
(`osm`, `plus_code`, `google_maps`, `geocoder`, `manual`), `geog` (calculado a partir de lat/lng, com índice espacial), `sort_order`.

> **Lacuna importante:** hoje o projeto **não guarda coordenadas**. Sem `lat`/`lng` não há mapa nem "mais perto de mim".
> Caminhos: (1) buscar do OSM pelo `osm_id` (o Overpass está inacessível deste ambiente); (2) decodificar o código curto
> do Google Maps que aparece nas suas capturas (ex.: `8HRP+89 Kissimmee`), que dá cerca de 14 m de precisão; (3) copiar do Google Maps.
> O campo `coordinate_source` registra qual foi usado.

### `business_categories`: negócio x categoria
`business_id`, `category_slug` (chave composta).

### `business_photos`: fotos
`id`, `business_id`, `storage_path`, `alt_en/es/pt`, `width`, `height`, `is_cover` (só uma por negócio),
**`rights_confirmed`** (só fotos com direito confirmado aparecem ao público), `credit`, `sort_order`.
Isso resolve a dúvida sobre fotos que parecem de divulgação (AAMCO, Safelite, Tire Kingdom): ficam no banco, mas escondidas até você confirmar o direito.

### `certifications`
`id`, `business_id`, `type` (`ASE` ou `state-license`), `reference`, `verified_at`.

### `claims`: reivindicações
`id`, `business_id` (nulo = negócio ainda não listado), `business_name`, `address`, `requester_name`, `requester_role`,
`requester_email`, `requester_phone`, `evidence_url` (ficha do Google Maps ou site), `message`, `lang`,
`status` (`pending`, `approved`, `rejected`), `reviewed_by`, `reviewed_at`, `internal_note`, `created_at`.

### `ad_inquiries`: contatos de anunciantes
`id`, `company`, `contact_name`, `email`, `phone`, `interest` (`display`, `sponsorship`, `other`), `placement`,
`desired_start`, `message`, `lang`, `status` (`new`, `contacted`, `won`, `lost`), `internal_note`, `created_at`.

### `articles` e `article_translations`: blog
`articles`: `slug`, `category_slug`, `published`, `published_at`, datas.
`article_translations`: `article_slug`, `lang`, `question`, `short_answer`, `body` (lista de parágrafos),
**`native_review`** (marca se um falante nativo revisou a tradução), `updated_at`.

### `admin_users` e `audit_log`
`admin_users`: `user_id` (do Supabase Auth), `role` (`admin` ou `editor`).
`audit_log`: histórico automático de quem mudou o quê em negócios, unidades, fotos, certificações e reivindicações (valor antigo e novo).

## 4. Segurança (RLS)

Todas as tabelas têm RLS ligado.

- **Público (chave anon):** só lê negócios `published` e que não sejam `sample`, com suas unidades e categorias;
  fotos só com `rights_confirmed`; artigos só publicados.
- **Reivindicações e contatos de anunciantes:** o visitante **só consegue enviar** (insert). Não lê, não altera.
  Ele não consegue enviar já como "approved" nem com `internal_note`. E-mail e tamanhos são validados no banco.
- **Administradores** (`admin_users`): leem e escrevem tudo, inclusive `claims`, `ad_inquiries` e `audit_log`.
- **Storage:** o bucket `business-photos` é de leitura pública; só admin envia ou apaga.
- A chave `service_role` **nunca** vai para o navegador nem para o repositório.

Detalhe de uso: ao enviar um formulário, **não** encadeie `.select()` depois do `.insert()` no supabase-js. O visitante não tem permissão de leitura, e a chamada falharia.

## 5. Fluxos

- **Verificar um negócio:** admin edita `status = 'verified'`, preenche `verified_at` e `verified_note` ("conferido na ficha do Google Maps enviada pelo dono em 06/12/2026"). O `audit_log` guarda quem fez.
- **Reivindicar:** o formulário da página `/claim` grava em `claims`. Você aprova no painel; depois edita o negócio e marca `status = 'claimed'` ou `'verified'`.
- **Anunciar:** o formulário de `/advertise` grava em `ad_inquiries`; você acompanha o funil pelo `status`.
- **Mais perto de mim:** o navegador pede a localização, o site chama `rpc('nearest_locations', { p_lat, p_lng, p_limit, p_category })` e recebe as unidades ordenadas por distância em metros. Se a pessoa negar a localização, a lista segue normal.
- **Importar do OSM:** o importador faz *upsert* por `osm_id`. **Regra proposta:** nunca sobrescrever linhas que já não sejam `draft`, assim nenhuma verificação é perdida.

## 6. Ordem de migração

1. **Projeto de teste.** Crie um projeto Supabase só para desenvolvimento e rode `supabase/schema.sql` no SQL Editor. Crie seu usuário (Auth) e insira o `id` dele em `admin_users`.
2. **Carga inicial.** Rode `supabase/seed.sql` no SQL Editor, depois do `schema.sql`. Ele traz 4 áreas, 11 categorias, 19 negócios (15 verificados) com unidades, 14 fotos e 13 artigos nos 3 idiomas. Para gerar de novo após mudar `data/*.ts`: `node scripts/make-seed.mjs`. Envie os arquivos de `public/photos/` ao bucket `business-photos` com o mesmo nome. As fotos entram liberadas (`rights_confirmed = true`), por sua decisão; para esconder uma, mude para false.
3. **Site lendo o banco.** Trocar os imports de `data/*.ts` por consultas ao Supabase no build; manter os arquivos antigos como cópia de segurança por um tempo.
4. **Formulários.** Ligar `/claim` e `/advertise` ao banco, com captcha (Turnstile ou hCaptcha) e aviso por e-mail ao receber um registro (Edge Function ou webhook do banco).
5. **Coordenadas, mapa e "mais perto de mim".** Preencher `lat`/`lng`, depois criar o mapa e o botão.
6. **Painel de edição.** Começar pelo Supabase Studio. Se for preciso, fazer uma tela `/admin` simples depois.
7. **Atualização do site.** Disparar um novo build quando os dados mudarem (webhook do banco para a hospedagem).
8. **Medição.** Adicionar analytics para ter números reais no media kit (hoje o kit diz que não há dados).

## 7. Decisões que dependem de você

1. **Hospedagem do site.** Define como disparar rebuild e onde ficam as chaves. Com o site estático (por exemplo GitHub Pages), os formulários podem falar direto com o Supabase pelo navegador.
2. **E-mails reais** de reivindicação e de anunciantes (hoje são `claims@example.com` e `ads@example.com`).
3. **Quem pode editar:** por enquanto só você, pelo painel do Supabase, sem login no site. `admin_users` fica vazio até existir uma tela `/admin` ou outros editores.
4. **Dono edita o próprio negócio?** Isso pede uma tabela `business_owners` e regras para o dono editar só o que é dele. Fica para uma segunda fase.
5. **Direito das fotos:** quais fotos você pode usar? Só essas ficarão públicas.
6. **Captcha e limite de envios** nos formulários (recomendado desde o início).

## 8. O que foi testado

O `schema.sql` foi executado em um PostgreSQL 16 com PostGIS, com simulações mínimas do Supabase (`auth.users`, `auth.uid()`, `storage` e os papéis `anon` e `authenticated`). Verificado:

- roda sem erro e roda de novo (idempotente);
- leitura pública só mostra negócios publicados e que não são exemplo, e esconde os ocultos;
- visitante envia reivindicação e contato, mas não lê; não consegue forjar `approved`; e-mail inválido é recusado;
- visitante não altera nem apaga dados do diretório;
- `nearest_locations` retorna distância correta e filtra por categoria;
- administrador altera dados e a alteração entra no `audit_log`; quem não é admin não altera.

**Não foi testado** num projeto Supabase real. Rode primeiro num projeto de teste, não no de produção.
