import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createApp } from '../app.js';

let server;
let base;
let tmp;

before(async () => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'max-test-'));
  const app = createApp({ dbFile: ':memory:', dataDir: tmp });
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(() => {
  server.close();
  fs.rmSync(tmp, { recursive: true, force: true });
});

const json = async (method, url, body) => {
  const res = await fetch(base + url, {
    method,
    headers: body ? { 'content-type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: res.status === 204 ? null : await res.json().catch(() => null) };
};

test('health responde ok', async () => {
  const r = await json('GET', '/api/health');
  assert.equal(r.status, 200);
  assert.equal(r.body.ok, true);
});

test('cria cliente e concorrente, rejeita kind inválido', async () => {
  const c = await json('POST', '/api/entities', { kind: 'cliente', name: 'Padaria Exemplo', domain: 'padaria.example' });
  assert.equal(c.status, 201);
  const k = await json('POST', '/api/entities', { kind: 'concorrente', name: 'Rival Forno' });
  assert.equal(k.status, 201);
  const bad = await json('POST', '/api/entities', { kind: 'fornecedor', name: 'X' });
  assert.equal(bad.status, 400);
});

let docId;
test('upload de arquivo texto grava, extrai conteúdo e vincula entidade', async () => {
  const ents = await json('GET', '/api/entities?kind=concorrente');
  const form = new FormData();
  form.append('file', new Blob(['preço promocional de cafè premium em abril'], { type: 'text/plain' }), 'precos.txt');
  form.append('title', 'Tabela de preços Rival');
  form.append('doc_type', 'preco');
  form.append('tags', 'Promo, cafe , ');
  form.append('entity_ids', String(ents.body[0].id));
  const res = await fetch(`${base}/api/documents`, { method: 'POST', body: form });
  const body = await res.json();
  assert.equal(res.status, 201);
  assert.equal(body.tags, 'promo,cafe');
  assert.equal(body.vinculos, 1);
  docId = body.id;
});

test('detalhe do documento traz preview e entidades vinculadas', async () => {
  const r = await json('GET', `/api/documents/${docId}`);
  assert.equal(r.status, 200);
  assert.match(r.body.preview, /promocional/);
  assert.equal(r.body.entidades.length, 1);
  assert.equal(r.body.entidades[0].kind, 'concorrente');
});

test('busca encontra por conteúdo, título e entidade; ignora curingas', async () => {
  const byContent = await json('GET', '/api/search?q=promocional');
  assert.equal(byContent.body.documentos.length, 1);
  const byTitle = await json('GET', '/api/search?q=Tabela%20de%20pre');
  assert.equal(byTitle.body.documentos.length, 1);
  const byEntity = await json('GET', '/api/search?q=Rival');
  assert.equal(byEntity.body.entidades.length, 1);
  const wildcard = await json('GET', '/api/search?q=%25');
  assert.equal(wildcard.body.documentos.length, 0, '% deve ser tratado literalmente');
});

test('desvincula e revincula documento', async () => {
  const ents = await json('GET', '/api/entities?kind=cliente');
  const linked = await json('POST', '/api/links', { document_id: docId, entity_id: ents.body[0].id });
  assert.equal(linked.status, 201);
  assert.equal(linked.body.entidades.length, 2);
  const unlinked = await json('DELETE', `/api/links?document_id=${docId}&entity_id=${ents.body[0].id}`);
  assert.equal(unlinked.body.entidades.length, 1);
});

test('ingestão de texto (coletor) cria snapshot com source_url', async () => {
  const r = await json('POST', '/api/documents/text', {
    title: 'Snapshot rival.example',
    doc_type: 'site',
    content_text: '{"title":"Rival"}',
    source_url: 'https://rival.example',
  });
  assert.equal(r.status, 201);
  assert.equal(r.body.doc_type, 'site');
  const list = await json('GET', '/api/documents?type=site');
  assert.equal(list.body.length, 1);
});

test('rejeita tipo de arquivo não permitido', async () => {
  const form = new FormData();
  form.append('file', new Blob(['MZ'], { type: 'application/x-msdownload' }), 'virus.exe');
  const res = await fetch(`${base}/api/documents`, { method: 'POST', body: form });
  assert.equal(res.status, 415);
});

test('download devolve o arquivo original', async () => {
  const res = await fetch(`${base}/api/documents/${docId}/file`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-disposition'), /precos\.txt/);
  assert.match(await res.text(), /promocional/);
});

test('remove documento e arquivo do disco', async () => {
  const r = await json('DELETE', `/api/documents/${docId}`);
  assert.equal(r.status, 204);
  const gone = await json('GET', `/api/documents/${docId}`);
  assert.equal(gone.status, 404);
});
