# MÁXIMO · Protótipo do dashboard de inteligência de mercado

Protótipo do plano **Máximo** (relatório contínuo + dashboard). Permite subir documentos, gravá-los em banco SQL, vincular a clientes e concorrentes, e pesquisar em títulos, tags, conteúdo e nomes.

## Stack

| Camada | Tecnologia | Por quê |
|---|---|---|
| API | **Node.js 22 + Express** | Simples, amplamente conhecido |
| Banco | **SQLite** via `node:sqlite` (nativo) | Zero dependência nativa, arquivo único, SQL padrão |
| Upload | **multer** (disco) | Limite de tamanho e filtro de MIME no servidor |
| Front | **React 18 + Vite + JavaScript** | Componentes e build rápido |
| Estilo | **Tailwind CSS 3** | Design system via `@apply` em `index.css` |
| Coletor | **Python 3** (só stdlib) | Coleta de sinais públicos, respeitando robots.txt |

## Estrutura

```
max-dashboard/
├── server/
│   ├── index.js        # sobe a API
│   ├── app.js          # rotas REST (documentos, entidades, vínculos, busca)
│   ├── db.js           # schema SQL e conexão
│   └── test/api.test.js
├── client/             # React + Vite + Tailwind
│   └── src/components/ # Upload, Entidades, Tabela, Busca, Detalhe
├── collector/
│   └── collect.py      # coletor de dados públicos → dashboard
└── package.json
```

## Modelo de dados

- **entities**: clientes e concorrentes (`kind`, `name`, `domain`)
- **documents**: arquivo ou snapshot (`title`, `doc_type`, `tags`, `content_text`, `source_url`, `stored_name`)
- **links**: N:N entre documentos e entidades

## Como rodar

Requer **Node.js 22.13 ou superior** (para `node:sqlite`).

```bash
cd max-dashboard
npm install
npm --prefix client install
npm run build:client      # gera client/dist, servido pela API
npm start                 # http://localhost:3001
# DATA_DIR=/caminho npm start   # banco e uploads em outro diretório
```

Desenvolvimento com hot reload:

```bash
npm run dev:server        # terminal 1: API em :3001
npm run dev:client        # terminal 2: Vite em :5173 (proxy /api)
```

Testes da API:

```bash
npm test
```

### Coletor de dados públicos

```bash
python3 collector/collect.py https://exemplo.com.br \
  --server http://localhost:3001 --type site --entity 1 --tags "snapshot,mensal"

# ver o snapshot sem gravar
python3 collector/collect.py https://exemplo.com.br --dry-run
```

## Construtor de relatórios

Na aba **Relatórios** o usuário monta cada relatório:

1. Escolhe o cliente ou concorrente, o plano e o título.
2. Adiciona seções pelos botões. Cada plano libera tipos diferentes:
   - **Mínimo**: resumo, texto livre, diagnóstico de site, gargalos e ações.
   - **Médio**: + evidências (documentos) e mapa competitivo.
   - **Máximo**: + comparativo histórico, plano 30/60/90 e cenários.
3. Em cada seção: escreve o texto (linhas com `- ` viram lista), marca os documentos ou concorrentes, define a confiança (alta, média ou baixa) e reordena.
4. Pode preencher com o **rascunho sugerido** e editar a partir dele.
5. Salva e abre o HTML para imprimir como PDF.

Segurança: uma seção só usa documentos vinculados à própria entidade do relatório, e o texto é escapado no HTML.

## Endpoints principais

| Método | Rota | Função |
|---|---|---|
| GET | `/api/stats` | contadores e documentos por tipo |
| GET / POST | `/api/entities` | listar / cadastrar cliente ou concorrente |
| DELETE | `/api/entities/:id` | remover cadastro (documentos são mantidos) |
| GET | `/api/documents?type=&entity_id=` | listar com filtros |
| POST | `/api/documents` | upload multipart (`file`, `title`, `doc_type`, `tags`, `entity_ids[]`) |
| POST | `/api/documents/text` | ingestão de texto/JSON (usada pelo coletor) |
| GET / PATCH / DELETE | `/api/documents/:id` | detalhe com prévia, editar, excluir |
| GET | `/api/documents/:id/file` | baixar o arquivo original |
| POST / DELETE | `/api/links` | vincular / desvincular documento e entidade |
| GET | `/api/search?q=` | busca em documentos e entidades |
| GET / POST | `/api/reports` | listar (`?entity_id=`) / criar relatório |
| GET / PATCH / DELETE | `/api/reports/:id` | abrir, editar (título, plano, período, seções), excluir |
| GET | `/api/reports/:id/html` | relatório renderizado (imprimir como PDF) |
| GET | `/api/entities/:id/suggestions?tier=` | rascunho de seções sugerido (o usuário revisa) |
| GET | `/api/section-types` | tipos de seção, planos e níveis de confiança |

## Segurança e limites do protótipo

- Upload aceita apenas tipos da allowlist (PDF, TXT, CSV, MD, JSON, HTML, PNG, JPG) e até 15 MB. Nomes de arquivo no disco são UUIDs; o nome original é preservado só como metadado.
- Consultas são parametrizadas. O termo de busca é escapado para não atuar como curinga `%`/`_`.
- Coletor: somente páginas públicas, sem login; respeita `robots.txt` e recusa a coleta na dúvida.
- **Não há autenticação.** Antes de expor na internet, adicionar login (sessão ou token) e controle de acesso por cliente.
- Busca usa `LIKE`. Para volume maior, migrar para **FTS5** do SQLite.
- Sem PDF/OCR nem extração de texto de PDF: o arquivo é gravado e baixável, mas a busca só alcança conteúdo de arquivos textuais.

## Próximos passos sugeridos

1. Autenticação e perfis (equipe interna × cliente com acesso somente leitura)
2. Extração de texto de PDF e OCR de imagens
3. Agendamento do coletor (cron) e histórico comparativo entre snapshots
4. Geração do relatório trimestral em PDF a partir dos documentos vinculados
5. Migração para PostgreSQL quando houver múltiplos usuários
