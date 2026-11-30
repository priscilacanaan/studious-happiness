/**
 * Gerador do relatório por entidade (cliente ou concorrente), em HTML para impressão/PDF.
 * Níveis: minimo (isca), medio (relatório pago), maximo (inteligência contínua).
 * Cada insight leva um nível de confiança: alto (dado observado), médio (inferência), baixo (estimativa).
 */

export const TIERS = ['minimo', 'medio', 'maximo'];
const TIER_LABEL = { minimo: 'Diagnóstico (isca)', medio: 'Relatório trimestral', maximo: 'Inteligência contínua' };

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = (s) => (s ? new Date(s.replace(' ', 'T') + 'Z').toLocaleDateString('pt-BR') : '—');

/** Lê um snapshot salvo pelo coletor; devolve null se não for JSON de snapshot. */
function parseSnapshot(doc) {
  if (!doc.content_text || (doc.doc_type !== 'site' && doc.doc_type !== 'snapshot')) return null;
  try {
    const s = JSON.parse(doc.content_text);
    return s && typeof s === 'object' && 'url' in s ? s : null;
  } catch {
    return null;
  }
}

/** Regras determinísticas de diagnóstico sobre um snapshot de site. Cada regra tem confiança observada (alta). */
export function siteFindings(s) {
  const out = [];
  if (s.tempo_resposta_ms > 1000) out.push({ nivel: 'alto', texto: `Resposta do servidor de ${s.tempo_resposta_ms} ms (acima de 1 s).`, acao: 'Revisar cache, CDN e peso da página inicial.' });
  if ((s.ctas_detectados ?? []).length < 2) out.push({ nivel: 'alto', texto: `Poucos chamadas para ação visíveis (${(s.ctas_detectados ?? []).length} detectadas).`, acao: 'Repetir CTA principal no topo, meio e rodapé.' });
  if (s.imagens_sem_alt > 0) out.push({ nivel: 'alto', texto: `${s.imagens_sem_alt} de ${s.imagens} imagens sem texto alternativo.`, acao: 'Preencher alt em imagens de produto e destaque (SEO e acessibilidade).' });
  if (!s.meta_description) out.push({ nivel: 'alto', texto: 'Página sem meta description.', acao: 'Escrever descrição de 120 a 155 caracteres com benefício e palavra-chave.' });
  if ((s.h1 ?? []).length !== 1) out.push({ nivel: 'alto', texto: `${(s.h1 ?? []).length} H1 encontrados na página inicial (ideal: 1).`, acao: 'Manter um único H1 com a proposta de valor.' });
  return out;
}

const tierAtLeast = (tier, min) => TIERS.indexOf(tier) >= TIERS.indexOf(min);

/**
 * @param {import('node:sqlite').DatabaseSync} db
 * @param {number} entityId
 * @param {{ tier?: string, periodo?: string }} opts
 */
export function buildReport(db, entityId, { tier = 'minimo', periodo } = {}) {
  if (!TIERS.includes(tier)) throw Object.assign(new Error('tier deve ser minimo, medio ou maximo'), { status: 400, expose: true });
  const entity = db.prepare('SELECT * FROM entities WHERE id = ?').get(entityId);
  if (!entity) throw Object.assign(new Error('entidade não encontrada'), { status: 404, expose: true });

  const docs = db.prepare(`SELECT d.* FROM documents d JOIN links l ON l.document_id = d.id
    WHERE l.entity_id = ? ORDER BY d.created_at DESC`).all(entityId);
  const snapshots = docs.map((d) => ({ doc: d, snap: parseSnapshot(d) })).filter((x) => x.snap);
  const latest = snapshots[0];
  const competitors = tier === 'minimo' ? [] : db.prepare(`SELECT e.name, e.domain, COUNT(l.document_id) AS docs
    FROM entities e LEFT JOIN links l ON l.entity_id = e.id
    WHERE e.kind = 'concorrente' AND e.id != ? GROUP BY e.id ORDER BY docs DESC, e.name LIMIT 8`).all(entityId);
  const porTipo = docs.reduce((acc, d) => ((acc[d.doc_type] = (acc[d.doc_type] || 0) + 1), acc), {});
  const findings = latest ? siteFindings(latest.snap) : [];
  const hoje = new Date().toLocaleDateString('pt-BR');
  const periodoLabel = periodo || `Trimestre até ${hoje}`;

  const section = (title, body) => `<section class="sec"><h2>${esc(title)}</h2>${body}</section>`;

  const resumo = section('1. Resumo executivo', `
    <p>Monitoramos <strong>${esc(entity.name)}</strong>${entity.domain ? ` (${esc(entity.domain)})` : ''} com ${docs.length} documento(s) vinculado(s). ${
      findings.length
        ? `O diagnóstico da página principal identificou <strong>${findings.length} ponto(s) de atenção</strong>.`
        : 'Ainda não há snapshot de site para diagnóstico.'}</p>
    <ul class="kpis">${Object.entries(porTipo).map(([t, n]) => `<li><span>${esc(t)}</span><b>${n}</b></li>`).join('') || '<li>Nenhum documento</li>'}</ul>`);

  const diagnostico = section('2. Diagnóstico do site', latest
    ? `<p class="muted">Fonte: ${esc(latest.snap.url)} · coletado em ${esc(fmtDate(latest.doc.created_at))} · confiança: alta (observado)</p>
       <table><tr><th>Sinal</th><th>Valor</th></tr>
       <tr><td>Título</td><td>${esc(latest.snap.title) || '—'}</td></tr>
       <tr><td>Meta description</td><td>${esc(latest.snap.meta_description) || '<em>ausente</em>'}</td></tr>
       <tr><td>H1</td><td>${esc((latest.snap.h1 ?? []).join(' | ')) || '—'}</td></tr>
       <tr><td>Tempo de resposta</td><td>${latest.snap.tempo_resposta_ms} ms</td></tr>
       <tr><td>CTAs detectados</td><td>${(latest.snap.ctas_detectados ?? []).length}</td></tr>
       <tr><td>Imagens sem alt</td><td>${latest.snap.imagens_sem_alt} de ${latest.snap.imagens}</td></tr></table>`
    : '<p class="muted">Nenhum snapshot de site vinculado. Rode o coletor para gerar o diagnóstico.</p>');

  const gargalos = section('3. Gargalos de conversão e SEO', findings.length
    ? `<ol>${findings.map((f) => `<li><strong>${esc(f.texto)}</strong><br><span class="muted">Ação: ${esc(f.acao)}</span> <span class="conf">confiança ${f.nivel}</span></li>`).join('')}</ol>`
    : '<p class="muted">Nenhum gargalo identificado nas regras atuais.</p>');

  const blocks = [resumo, diagnostico, gargalos];

  if (tierAtLeast(tier, 'medio')) {
    const linhas = docs.slice(0, 30).map((d) => `<tr><td>${esc(d.title)}</td><td>${esc(d.doc_type)}</td><td>${esc(d.tags) || '—'}</td><td>${esc(fmtDate(d.created_at))}</td></tr>`).join('');
    blocks.push(section('4. Evidências coletadas', `<table><tr><th>Documento</th><th>Tipo</th><th>Tags</th><th>Data</th></tr>${linhas || '<tr><td colspan="4">Nenhum</td></tr>'}</table>`));
    blocks.push(section('5. Mapa competitivo', competitors.length
      ? `<table><tr><th>Concorrente</th><th>Domínio</th><th>Documentos monitorados</th></tr>${competitors.map((c) => `<tr><td>${esc(c.name)}</td><td>${esc(c.domain) || '—'}</td><td>${c.docs}</td></tr>`).join('')}</table>
         <p class="muted">Share of voice completo exige coleta de anúncios e menções (próxima etapa). Confiança: média.</p>`
      : '<p class="muted">Nenhum concorrente cadastrado.</p>'));
  }

  if (tier === 'maximo') {
    const serie = snapshots.slice(0, 12).reverse().map((x) => `<tr><td>${esc(fmtDate(x.doc.created_at))}</td><td>${x.snap.tempo_resposta_ms} ms</td><td>${(x.snap.ctas_detectados ?? []).length}</td><td>${x.snap.imagens_sem_alt}</td></tr>`).join('');
    blocks.push(section('6. Comparativo histórico', serie
      ? `<table><tr><th>Coleta</th><th>Resposta</th><th>CTAs</th><th>Imagens sem alt</th></tr>${serie}</table>`
      : '<p class="muted">Histórico insuficiente: são necessárias ao menos duas coletas.</p>'));
    const plano = [
      ['0 a 30 dias', findings.slice(0, 2).map((f) => f.acao)],
      ['31 a 60 dias', ['Testar variações de CTA e oferta (A/B)', 'Revisar anúncios ativos e promessas de preço']],
      ['61 a 90 dias', ['Calendário de conteúdo com as lacunas de palavra-chave', 'Resposta padrão para reviews e Reclame Aqui']],
    ];
    blocks.push(section('7. Plano de ação 30/60/90', plano.map(([t, items]) =>
      `<h3>${esc(t)}</h3><ul>${(items.length ? items : ['Sem ação pendente']).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`).join('')));
    blocks.push(section('8. Cenários e próximo ciclo', `<ul>
      <li>Cenário base: manter o ritmo atual de publicação e coleta.</li>
      <li>Cenário de oportunidade: aplicar os ajustes de 0 a 30 dias e medir a resposta do site no próximo ciclo. <span class="conf">confiança baixa (estimativa)</span></li>
      <li>Cenário de risco: concorrente com campanha ativa no mesmo período. Monitorar alertas.</li></ul>`));
  }

  const css = `
    body{font-family:Inter,system-ui,Arial,sans-serif;color:#1e293b;margin:0;padding:40px;max-width:900px;margin:auto}
    header{background:linear-gradient(90deg,#2e1065,#6d28d9);color:#fff;padding:28px 32px;border-radius:14px}
    header small{letter-spacing:.2em;text-transform:uppercase;opacity:.7}
    h1{margin:6px 0 4px;font-size:26px} h2{color:#5b21b6;border-bottom:2px solid #ede9fe;padding-bottom:6px;margin-top:28px;font-size:18px}
    h3{font-size:14px;margin:14px 0 4px;color:#334155}
    table{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px}
    th,td{text-align:left;padding:7px 8px;border-bottom:1px solid #e2e8f0;vertical-align:top}
    th{background:#f8fafc;font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#64748b}
    .kpis{display:flex;gap:12px;list-style:none;padding:0;flex-wrap:wrap}
    .kpis li{background:#f5f3ff;border-radius:10px;padding:10px 14px;min-width:110px}
    .kpis b{display:block;font-size:22px;color:#6d28d9}.kpis span{font-size:11px;text-transform:uppercase;color:#64748b}
    .muted{color:#64748b;font-size:13px} .conf{font-size:11px;background:#f1f5f9;border-radius:6px;padding:1px 6px;color:#475569}
    .sec{page-break-inside:avoid} footer{margin-top:36px;font-size:11px;color:#94a3b8;border-top:1px solid #e2e8f0;padding-top:10px}
    @media print{body{padding:0}.noprint{display:none}}`;

  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<title>Relatório · ${esc(entity.name)} · ${esc(TIER_LABEL[tier])}</title><style>${css}</style></head>
<body>
<header><small>MÁXIMO · ${esc(TIER_LABEL[tier])}</small><h1>${esc(entity.name)}</h1><div>${esc(entity.kind)} · ${esc(periodoLabel)}</div></header>
${blocks.join('\n')}
<footer>Gerado em ${hoje}. Coleta apenas de fontes públicas, sem acesso a contas ou dados privados. Confiança: alta = observado; média = inferência; baixa = estimativa.</footer>
</body></html>`;
}
