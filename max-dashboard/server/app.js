import express from 'express';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { openDatabase } from './db.js';
import { TIERS, CONFIDENCE, SECTION_TYPES, normalizeSections, renderReport, suggestSections } from './report.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const DOC_TYPES = ['relatorio', 'anuncio', 'concorrente', 'site', 'reputacao', 'preco', 'tendencia', 'snapshot', 'outro'];
export const ENTITY_KINDS = ['cliente', 'concorrente'];
const TEXT_MIMES = ['text/plain', 'text/csv', 'text/markdown', 'application/json', 'text/html'];
const ALLOWED_MIMES = [...TEXT_MIMES, 'application/pdf', 'image/png', 'image/jpeg'];
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const MAX_TEXT_CHARS = 1_000_000;

/** Escapa curingas do LIKE para que a busca seja literal. */
const likeEscape = (s) => s.replace(/[\\%_]/g, (m) => `\\${m}`);
const like = (q) => `%${likeEscape(q)}%`;

const parseTags = (raw) =>
  String(raw ?? '')
    .split(',')
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 20)
    .join(',');

const asId = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};

/**
 * Cria a aplicação Express.
 * @param {{ dbFile?: string, dataDir?: string }} opts  use ':memory:' em testes.
 */
export function createApp({ dbFile, dataDir } = {}) {
  const dataRoot = dataDir ?? path.join(__dirname, 'data');
  const uploadDir = path.join(dataRoot, 'uploads');
  fs.mkdirSync(uploadDir, { recursive: true });
  const db = openDatabase(dbFile ?? path.join(dataRoot, 'max.db'));

  const upload = multer({
    storage: multer.diskStorage({
      destination: uploadDir,
      filename: (_req, file, cb) => cb(null, `${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`),
    }),
    limits: { fileSize: MAX_UPLOAD_BYTES },
    fileFilter: (_req, file, cb) => {
      if (ALLOWED_MIMES.includes(file.mimetype)) return cb(null, true);
      cb(Object.assign(new Error(`Tipo não permitido: ${file.mimetype}`), { status: 415 }));
    },
  });

  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // ---------- helpers de consulta ----------
  const getEntity = (id) => db.prepare('SELECT * FROM entities WHERE id = ?').get(id);
  const getDocument = (id) => db.prepare('SELECT id, title, doc_type, tags, original_name, mime, size, source_url, created_at FROM documents WHERE id = ?').get(id);

  const linkedEntities = (docId) =>
    db.prepare(`SELECT e.id, e.kind, e.name, e.domain FROM entities e
                JOIN links l ON l.entity_id = e.id WHERE l.document_id = ? ORDER BY e.name`).all(docId);

  const validateEntityIds = (ids) => {
    const clean = [...new Set((Array.isArray(ids) ? ids : [ids]).map(asId).filter(Boolean))];
    return clean.filter((id) => getEntity(id));
  };

  const linkDocument = (docId, entityIds) => {
    const stmt = db.prepare('INSERT OR IGNORE INTO links (document_id, entity_id) VALUES (?, ?)');
    for (const eid of entityIds) stmt.run(docId, eid);
  };

  // ---------- saúde ----------
  app.get('/api/health', (_req, res) => res.json({ ok: true, time: new Date().toISOString() }));

  app.get('/api/stats', (_req, res) => {
    const count = (sql) => db.prepare(sql).get().n;
    res.json({
      documentos: count('SELECT COUNT(*) AS n FROM documents'),
      clientes: count("SELECT COUNT(*) AS n FROM entities WHERE kind = 'cliente'"),
      concorrentes: count("SELECT COUNT(*) AS n FROM entities WHERE kind = 'concorrente'"),
      vinculos: count('SELECT COUNT(*) AS n FROM links'),
      por_tipo: db.prepare('SELECT doc_type, COUNT(*) AS n FROM documents GROUP BY doc_type ORDER BY n DESC').all(),
    });
  });

  // ---------- entidades (clientes e concorrentes) ----------
  app.get('/api/entities', (req, res) => {
    const kind = ENTITY_KINDS.includes(req.query.kind) ? req.query.kind : null;
    const rows = kind
      ? db.prepare('SELECT * FROM entities WHERE kind = ? ORDER BY name').all(kind)
      : db.prepare('SELECT * FROM entities ORDER BY kind, name').all();
    res.json(rows);
  });

  app.post('/api/entities', (req, res) => {
    const { kind, name, domain } = req.body ?? {};
    if (!ENTITY_KINDS.includes(kind)) return res.status(400).json({ error: 'kind deve ser cliente ou concorrente' });
    if (!name || typeof name !== 'string' || name.trim().length < 2) return res.status(400).json({ error: 'name é obrigatório' });
    const info = db.prepare('INSERT INTO entities (kind, name, domain) VALUES (?, ?, ?)').run(kind, name.trim(), domain ? String(domain).trim() : null);
    res.status(201).json(getEntity(Number(info.lastInsertRowid)));
  });

  app.delete('/api/entities/:id', (req, res) => {
    const id = asId(req.params.id);
    if (!id || !getEntity(id)) return res.status(404).json({ error: 'não encontrado' });
    db.prepare('DELETE FROM entities WHERE id = ?').run(id);
    res.status(204).end();
  });

  // ---------- documentos ----------
  app.get('/api/documents', (req, res) => {
    const { type, entity_id: entityId } = req.query;
    const where = [];
    const params = [];
    if (type && DOC_TYPES.includes(type)) { where.push('d.doc_type = ?'); params.push(type); }
    if (asId(entityId)) {
      where.push('d.id IN (SELECT document_id FROM links WHERE entity_id = ?)');
      params.push(asId(entityId));
    }
    const sql = `SELECT d.id, d.title, d.doc_type, d.tags, d.original_name, d.size, d.source_url, d.created_at,
                        (SELECT COUNT(*) FROM links l WHERE l.document_id = d.id) AS vinculos
                 FROM documents d ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
                 ORDER BY d.created_at DESC, d.id DESC LIMIT 200`;
    res.json(db.prepare(sql).all(...params));
  });

  // Upload de arquivo (multipart) + vínculo opcional a entidades.
  app.post('/api/documents', (req, res) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : err.status ?? 400;
        return res.status(status).json({ error: err.message });
      }
      if (!req.file) return res.status(400).json({ error: 'arquivo "file" é obrigatório' });

      const body = req.body ?? {};
      const docType = DOC_TYPES.includes(body.doc_type) ? body.doc_type : 'outro';
      const title = (body.title || req.file.originalname).toString().trim().slice(0, 200);
      const filePath = path.join(uploadDir, req.file.filename);

      let contentText = '';
      if (TEXT_MIMES.includes(req.file.mimetype)) {
        contentText = fs.readFileSync(filePath, 'utf8').slice(0, MAX_TEXT_CHARS);
      }

      const entityIds = validateEntityIds(body.entity_ids ?? []);
      const info = db.prepare(`INSERT INTO documents
        (title, doc_type, tags, original_name, stored_name, mime, size, content_text)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`).run(
        title, docType, parseTags(body.tags), req.file.originalname, req.file.filename,
        req.file.mimetype, req.file.size, contentText,
      );
      const docId = Number(info.lastInsertRowid);
      linkDocument(docId, entityIds);
      res.status(201).json({ ...getDocument(docId), vinculos: entityIds.length });
    });
  });

  // Ingestão de texto/JSON (usada pelo coletor Python de dados públicos).
  app.post('/api/documents/text', (req, res) => {
    const { title, doc_type: docTypeRaw, tags, content_text: content = '', source_url: sourceUrl, entity_ids: entityIdsRaw } = req.body ?? {};
    if (!title || typeof title !== 'string') return res.status(400).json({ error: 'title é obrigatório' });
    const docType = DOC_TYPES.includes(docTypeRaw) ? docTypeRaw : 'snapshot';
    const text = typeof content === 'string' ? content : JSON.stringify(content);
    const entityIds = validateEntityIds(entityIdsRaw ?? []);
    const info = db.prepare(`INSERT INTO documents
      (title, doc_type, tags, mime, size, content_text, source_url)
      VALUES (?, ?, ?, 'application/json', ?, ?, ?)`).run(
      title.trim().slice(0, 200), docType, parseTags(tags), Buffer.byteLength(text), text.slice(0, MAX_TEXT_CHARS),
      sourceUrl ? String(sourceUrl).slice(0, 500) : null,
    );
    const docId = Number(info.lastInsertRowid);
    linkDocument(docId, entityIds);
    res.status(201).json({ ...getDocument(docId), vinculos: entityIds.length });
  });

  app.get('/api/documents/:id', (req, res) => {
    const id = asId(req.params.id);
    const doc = id && getDocument(id);
    if (!doc) return res.status(404).json({ error: 'não encontrado' });
    const full = db.prepare('SELECT content_text FROM documents WHERE id = ?').get(id);
    res.json({ ...doc, preview: (full.content_text || '').slice(0, 5000), entidades: linkedEntities(id) });
  });

  app.get('/api/documents/:id/file', (req, res) => {
    const id = asId(req.params.id);
    const row = id && db.prepare('SELECT stored_name, original_name, mime FROM documents WHERE id = ?').get(id);
    if (!row || !row.stored_name) return res.status(404).json({ error: 'arquivo não encontrado' });
    res.type(row.mime).download(path.join(uploadDir, row.stored_name), row.original_name);
  });

  app.patch('/api/documents/:id', (req, res) => {
    const id = asId(req.params.id);
    if (!id || !getDocument(id)) return res.status(404).json({ error: 'não encontrado' });
    const { title, doc_type: docType, tags } = req.body ?? {};
    db.prepare(`UPDATE documents SET
        title = COALESCE(?, title),
        doc_type = COALESCE(?, doc_type),
        tags = COALESCE(?, tags)
      WHERE id = ?`).run(
      title ? String(title).trim().slice(0, 200) : null,
      DOC_TYPES.includes(docType) ? docType : null,
      tags !== undefined ? parseTags(tags) : null,
      id,
    );
    res.json(getDocument(id));
  });

  app.delete('/api/documents/:id', (req, res) => {
    const id = asId(req.params.id);
    const row = id && db.prepare('SELECT stored_name FROM documents WHERE id = ?').get(id);
    if (!row) return res.status(404).json({ error: 'não encontrado' });
    db.prepare('DELETE FROM documents WHERE id = ?').run(id);
    if (row.stored_name) fs.rm(path.join(uploadDir, row.stored_name), { force: true }, () => {});
    res.status(204).end();
  });

  // ---------- vínculos ----------
  app.post('/api/links', (req, res) => {
    const docId = asId(req.body?.document_id);
    const entityId = asId(req.body?.entity_id);
    if (!docId || !getDocument(docId)) return res.status(404).json({ error: 'documento não encontrado' });
    if (!entityId || !getEntity(entityId)) return res.status(404).json({ error: 'entidade não encontrada' });
    linkDocument(docId, [entityId]);
    res.status(201).json({ document_id: docId, entidades: linkedEntities(docId) });
  });

  app.delete('/api/links', (req, res) => {
    const docId = asId(req.query.document_id);
    const entityId = asId(req.query.entity_id);
    if (!docId || !entityId) return res.status(400).json({ error: 'document_id e entity_id são obrigatórios' });
    db.prepare('DELETE FROM links WHERE document_id = ? AND entity_id = ?').run(docId, entityId);
    res.json({ document_id: docId, entidades: linkedEntities(docId) });
  });

  // ---------- relatórios (construtor) ----------
  const reportOut = (row) => row && { ...row, sections: JSON.parse(row.sections || '[]') };
  const getReport = (id) => db.prepare(`SELECT r.*, e.name AS entity_name FROM reports r JOIN entities e ON e.id = r.entity_id WHERE r.id = ?`).get(id);
  const cleanTier = (t) => (TIERS.includes(t) ? t : null);

  app.get('/api/reports', (req, res) => {
    const entityId = asId(req.query.entity_id);
    const rows = db.prepare(`SELECT r.id, r.entity_id, r.title, r.tier, r.periodo, r.updated_at, e.name AS entity_name
      FROM reports r JOIN entities e ON e.id = r.entity_id ${entityId ? 'WHERE r.entity_id = ?' : ''}
      ORDER BY r.updated_at DESC, r.id DESC`).all(...(entityId ? [entityId] : []));
    res.json(rows);
  });

  app.post('/api/reports', (req, res) => {
    const { entity_id: entityIdRaw, title, tier: tierRaw, periodo, sections } = req.body ?? {};
    const entityId = asId(entityIdRaw);
    if (!entityId || !getEntity(entityId)) return res.status(400).json({ error: 'entity_id inválido' });
    const tier = cleanTier(tierRaw) ?? 'minimo';
    const cleanTitle = String(title ?? '').trim().slice(0, 160);
    if (cleanTitle.length < 3) return res.status(400).json({ error: 'título é obrigatório (mín. 3 caracteres)' });
    const norm = normalizeSections(sections ?? [], tier);
    const info = db.prepare('INSERT INTO reports (entity_id, title, tier, periodo, sections) VALUES (?, ?, ?, ?, ?)')
      .run(entityId, cleanTitle, tier, String(periodo ?? '').slice(0, 80), JSON.stringify(norm));
    res.status(201).json(reportOut(getReport(Number(info.lastInsertRowid))));
  });

  app.get('/api/reports/:id', (req, res) => {
    const id = asId(req.params.id);
    const row = id && getReport(id);
    if (!row) return res.status(404).json({ error: 'relatório não encontrado' });
    res.json(reportOut(row));
  });

  app.patch('/api/reports/:id', (req, res) => {
    const id = asId(req.params.id);
    const row = id && getReport(id);
    if (!row) return res.status(404).json({ error: 'relatório não encontrado' });
    const b = req.body ?? {};
    const tier = cleanTier(b.tier) ?? row.tier;
    const title = b.title !== undefined ? String(b.title).trim().slice(0, 160) : row.title;
    if (title.length < 3) return res.status(400).json({ error: 'título é obrigatório (mín. 3 caracteres)' });
    const sections = b.sections !== undefined ? normalizeSections(b.sections, tier) : JSON.parse(row.sections);
    if (b.tier !== undefined || b.sections !== undefined) normalizeSections(sections, tier); // revalida ao trocar de plano
    const periodo = b.periodo !== undefined ? String(b.periodo).slice(0, 80) : row.periodo;
    db.prepare("UPDATE reports SET title = ?, tier = ?, periodo = ?, sections = ?, updated_at = datetime('now') WHERE id = ?")
      .run(title, tier, periodo, JSON.stringify(sections), id);
    res.json(reportOut(getReport(id)));
  });

  app.delete('/api/reports/:id', (req, res) => {
    const id = asId(req.params.id);
    if (!id || !getReport(id)) return res.status(404).json({ error: 'relatório não encontrado' });
    db.prepare('DELETE FROM reports WHERE id = ?').run(id);
    res.status(204).end();
  });

  app.get('/api/reports/:id/html', (req, res) => {
    const id = asId(req.params.id);
    const row = id && getReport(id);
    if (!row) return res.status(404).json({ error: 'relatório não encontrado' });
    res.type('html').send(renderReport(db, reportOut(row)));
  });

  // Rascunho sugerido para preencher o construtor (o usuário revisa antes de salvar).
  app.get('/api/entities/:id/suggestions', (req, res) => {
    const id = asId(req.params.id);
    if (!id || !getEntity(id)) return res.status(404).json({ error: 'entidade não encontrada' });
    const tier = cleanTier(req.query.tier) ?? 'minimo';
    res.json({ tier, sections: suggestSections(db, id, tier) });
  });

  app.get('/api/section-types', (_req, res) => {
    res.json({ tiers: TIERS, confidence: CONFIDENCE, types: SECTION_TYPES });
  });

  // ---------- busca ----------
  app.get('/api/search', (req, res) => {
    const q = String(req.query.q ?? '').trim().slice(0, 200);
    if (q.length < 2) return res.json({ q, documentos: [], entidades: [] });
    const pattern = like(q);
    const docs = db.prepare(`SELECT id, title, doc_type, tags, source_url, created_at,
        substr(content_text, max(1, instr(lower(content_text), lower(?)) - 60), 160) AS trecho
      FROM documents
      WHERE title LIKE ? ESCAPE '\\' OR tags LIKE ? ESCAPE '\\' OR content_text LIKE ? ESCAPE '\\'
      ORDER BY created_at DESC LIMIT 50`).all(q, pattern, pattern, pattern);
    const entities = db.prepare(`SELECT id, kind, name, domain FROM entities
      WHERE name LIKE ? ESCAPE '\\' OR domain LIKE ? ESCAPE '\\' ORDER BY name LIMIT 50`).all(pattern, pattern);
    res.json({ q, documentos: docs, entidades: entities });
  });

  // ---------- frontend em produção ----------
  const clientDist = path.join(__dirname, '..', 'client', 'dist');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get(/^\/(?!api\/).*/, (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
  }

  // ---------- erros ----------
  app.use((err, _req, res, _next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'JSON inválido' });
    console.error(err);
    res.status(err.status ?? 500).json({ error: err.expose ? err.message : 'erro interno' });
  });

  app.locals.db = db;
  return app;
}
