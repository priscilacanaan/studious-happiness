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

test('construtor: cria relatório com seções do plano mínimo', async () => {
  const ent = await json('POST', '/api/entities', { kind: 'cliente', name: 'Cliente Builder', domain: 'builder.example' });
  const snap = JSON.stringify({ url: 'https://builder.example', tempo_resposta_ms: 1800, title: 'B', meta_description: '', h1: ['A', 'B'], ctas_detectados: ['x'], imagens: 4, imagens_sem_alt: 2 });
  const d = await json('POST', '/api/documents/text', { title: 'Snap builder', doc_type: 'site', content_text: snap, entity_ids: [ent.body.id] });
  const created = await json('POST', '/api/reports', {
    entity_id: ent.body.id,
    title: 'Diagnóstico Builder · nov',
    tier: 'minimo',
    sections: [
      { type: 'resumo', text: 'Parágrafo um\n- item de lista' },
      { type: 'diagnostico', document_ids: [d.body.id] },
      { type: 'gargalos', document_ids: [d.body.id], text: 'nota do analista' },
      { type: 'texto', title: 'Próximo passo', text: 'Call de 30 min' },
    ],
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.sections.length, 4);
  assert.equal(created.body.sections[0].confianca, 'alta');
  globalThis.reportId = created.body.id;
  globalThis.snapDocId = d.body.id;
  globalThis.entId = ent.body.id;
});

test('construtor: seção de plano superior é recusada no plano mínimo', async () => {
  const r = await json('POST', '/api/reports', {
    entity_id: globalThis.entId, title: 'Relatório inválido', tier: 'minimo',
    sections: [{ type: 'cenarios', text: 'x' }],
  });
  assert.equal(r.status, 400);
  assert.match(r.body.error, /não está disponível no plano minimo/);
});

test('construtor: rejeita tipo inexistente e título curto', async () => {
  const bad = await json('POST', '/api/reports', { entity_id: globalThis.entId, title: 'Ok titulo', sections: [{ type: 'script' }] });
  assert.equal(bad.status, 400);
  const short = await json('POST', '/api/reports', { entity_id: globalThis.entId, title: 'a', sections: [] });
  assert.equal(short.status, 400);
});

test('HTML do relatório renderiza texto, lista e diagnóstico do snapshot', async () => {
  const html = await (await fetch(`${base}/api/reports/${globalThis.reportId}/html`)).text();
  assert.match(html, /Parágrafo um/);
  assert.match(html, /<li>item de lista<\/li>/);
  assert.match(html, /Resposta|1800 ms/);
  assert.match(html, /Call de 30 min/);
  assert.doesNotMatch(html, /Plano de ação 30\/60\/90/);
});

test('documento de outra entidade não aparece no relatório', async () => {
  const other = await json('POST', '/api/entities', { kind: 'cliente', name: 'Outro Cliente' });
  const otherDoc = await json('POST', '/api/documents/text', { title: 'Segredo outro cliente', doc_type: 'site', content_text: '{"url":"https://x","title":"Segredo"}', entity_ids: [other.body.id] });
  const r = await json('PATCH', `/api/reports/${globalThis.reportId}`, {
    sections: [{ type: 'diagnostico', document_ids: [otherDoc.body.id] }],
  });
  assert.equal(r.status, 200);
  const html = await (await fetch(`${base}/api/reports/${globalThis.reportId}/html`)).text();
  assert.doesNotMatch(html, /x\.example|https:\/\/x/);
  assert.match(html, /Selecione um snapshot de site/);
});

test('PATCH troca de plano e revalida seções', async () => {
  const up = await json('PATCH', `/api/reports/${globalThis.reportId}`, { tier: 'maximo', sections: [{ type: 'cenarios', text: '- base' }] });
  assert.equal(up.status, 200);
  assert.equal(up.body.tier, 'maximo');
  const down = await json('PATCH', `/api/reports/${globalThis.reportId}`, { tier: 'minimo' });
  assert.equal(down.status, 400, 'não pode rebaixar mantendo seção de plano maior');
});

test('XSS: texto do usuário é escapado no HTML', async () => {
  const r = await json('POST', '/api/reports', { entity_id: globalThis.entId, title: 'Teste XSS', sections: [{ type: 'texto', text: '<script>alert(1)</script>' }] });
  const html = await (await fetch(`${base}/api/reports/${r.body.id}/html`)).text();
  assert.doesNotMatch(html, /<script>alert/);
  assert.match(html, /&lt;script&gt;/);
});

test('sugestões geram rascunho compatível com o plano', async () => {
  const mini = await json('GET', `/api/entities/${globalThis.entId}/suggestions?tier=minimo`);
  assert.ok(mini.body.sections.length >= 2);
  assert.ok(mini.body.sections.every((s) => ['resumo', 'diagnostico', 'gargalos'].includes(s.type)));
  const maxi = await json('GET', `/api/entities/${globalThis.entId}/suggestions?tier=maximo`);
  assert.ok(maxi.body.sections.some((s) => s.type === 'plano'));
  // o rascunho sugerido deve ser aceito pelo construtor
  const ok = await json('POST', '/api/reports', { entity_id: globalThis.entId, title: 'Rascunho aceito', tier: 'maximo', sections: maxi.body.sections });
  assert.equal(ok.status, 201);
});

test('lista e exclui relatórios', async () => {
  const list = await json('GET', `/api/reports?entity_id=${globalThis.entId}`);
  assert.ok(list.body.length >= 3);
  const del = await json('DELETE', `/api/reports/${globalThis.reportId}`);
  assert.equal(del.status, 204);
  assert.equal((await json('GET', `/api/reports/${globalThis.reportId}`)).status, 404);
});
