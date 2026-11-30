// Preenche o dashboard com dados de demonstração (clientes e concorrentes fictícios).
// Uso: node scripts/seed-demo.mjs [--base http://localhost:3001] [--force]
// Sem --force, não grava se já houver cadastros.

const args = process.argv.slice(2);
const base = args.includes('--base') ? args[args.indexOf('--base') + 1] : 'http://localhost:3001';
const force = args.includes('--force');

const call = async (method, path, body) => {
  const res = await fetch(base + path, {
    method,
    headers: body ? { 'content-type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status}: ${data?.error ?? 'erro'}`);
  return data;
};

const upload = async ({ name, text, type, mime, title, docType, tags, entityIds }) => {
  const form = new FormData();
  form.append('file', new Blob([text], { type: mime }), name);
  form.append('title', title);
  form.append('doc_type', docType);
  form.append('tags', tags);
  entityIds.forEach((id) => form.append('entity_ids', String(id)));
  const res = await fetch(`${base}/api/documents`, { method: 'POST', body: form });
  if (!res.ok) throw new Error(`upload ${name} → ${res.status}`);
  return res.json();
};

const stats = await call('GET', '/api/stats');
if ((stats.clientes + stats.concorrentes) > 0 && !force) {
  console.log('Já há cadastros no dashboard. Use --force para adicionar os dados de demonstração mesmo assim.');
  process.exit(0);
}

// Cliente e concorrentes (fictícios)
const cliente = await call('POST', '/api/entities', { kind: 'cliente', name: 'Cafeteria Aroma do Vale (demo)', domain: 'aromadovale.exemplo' });
const rival1 = await call('POST', '/api/entities', { kind: 'concorrente', name: 'Rival Forno Artesanal (demo)', domain: 'rivalforno.exemplo' });
const rival2 = await call('POST', '/api/entities', { kind: 'concorrente', name: 'Café Central Premium (demo)', domain: 'cafecentral.exemplo' });

// Snapshots de site (formato do coletor) em dois momentos, para o comparativo histórico
const snap = (over) => JSON.stringify({
  url: 'https://aromadovale.exemplo', http_status: 200, title: 'Aroma do Vale · Cafés especiais',
  meta_description: '', h1: ['Cafés que despertam', 'Entrega em Curitiba'], links: 38, scripts: 14,
  imagens: 22, imagens_sem_alt: 9, ctas_detectados: ['assine o clube'], coletado_em: '2026-09-30T10:00:00Z', ...over,
}, null, 2);
await call('POST', '/api/documents/text', { title: 'Snapshot do site · set/2026', doc_type: 'site', content_text: snap({}), source_url: 'https://aromadovale.exemplo', entity_ids: [cliente.id] });
await call('POST', '/api/documents/text', {
  title: 'Snapshot do site · nov/2026', doc_type: 'site', source_url: 'https://aromadovale.exemplo', entity_ids: [cliente.id],
  content_text: snap({ tempo_resposta_ms: 1260, meta_description: 'Cafés especiais torrados em Curitiba com entrega em 24h', h1: ['Cafés que despertam'], imagens_sem_alt: 4, ctas_detectados: ['assine o clube', 'fale conosco', 'comprar agora'], coletado_em: '2026-11-30T10:00:00Z' }),
});
await call('POST', '/api/documents/text', { title: 'Snapshot do site · Rival Forno', doc_type: 'site', source_url: 'https://rivalforno.exemplo', entity_ids: [rival1.id], content_text: snap({ url: 'https://rivalforno.exemplo', tempo_resposta_ms: 640, meta_description: 'Pães e cafés artesanais', imagens_sem_alt: 0, ctas_detectados: ['comprar', 'assine'] }) });

// Arquivos enviados pelo upload (CSV e TXT)
await upload({
  name: 'precos-rival-out.csv', mime: 'text/csv', title: 'Tabela de preços Rival · out/2026', docType: 'preco', tags: 'promo,assinatura', entityIds: [rival1.id],
  text: 'produto,preco,condicao\nCafé 250g,39.90,à vista\nAssinatura mensal,89.90,12 meses\nCombo café + pão,54.00,promo\n',
});
await upload({
  name: 'anuncios-central.txt', mime: 'text/plain', title: 'Anúncios ativos · Café Central', docType: 'anuncio', tags: 'meta,ads', entityIds: [rival2.id],
  text: 'Campanha A: cafés de origem com frete grátis (ativa desde out/2026)\nCampanha B: kit degustação com 20% de desconto (ativa)\nCampanha C: assinatura trimestral (pausada)\n',
});
await upload({
  name: 'reputacao-rival.txt', mime: 'text/plain', title: 'Reputação · Rival Forno (demo)', docType: 'reputacao', tags: 'reviews,reclame-aqui', entityIds: [rival1.id, cliente.id],
  text: 'Nota média 7,8 em 12 avaliações. Temas recorrentes: atraso na entrega, pães frescos, atendimento rápido.\n',
});

const final = await call('GET', '/api/stats');
console.log('Dados de demonstração criados:', JSON.stringify(final));
console.log(`Cliente id ${cliente.id} · concorrentes ${rival1.id} e ${rival2.id}. Abra o dashboard e teste o construtor de relatórios com o cliente demo.`);
