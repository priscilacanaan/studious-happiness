/**
 * Construtor de relatórios: o usuário monta as seções; este módulo valida, sugere rascunho e renderiza HTML.
 * Níveis de plano liberam tipos de seção: minimo < medio < maximo.
 * Confiança por seção: alta (observado), media (inferido), baixa (estimado).
 */

export const TIERS = ['minimo', 'medio', 'maximo'];
export const CONFIDENCE = ['alta', 'media', 'baixa'];
export const CONFIDENCE_LABEL = { alta: 'observado', media: 'inferido', baixa: 'estimado' };
export const TIER_LABEL = { minimo: 'Diagnóstico (isca)', medio: 'Relatório trimestral', maximo: 'Inteligência contínua' };

export const SECTION_TYPES = {
  resumo: { label: 'Resumo executivo', tier: 'minimo', uses: 'texto' },
  texto: { label: 'Texto livre', tier: 'minimo', uses: 'texto' },
  diagnostico: { label: 'Diagnóstico de site', tier: 'minimo', uses: 'snapshot' },
  gargalos: { label: 'Gargalos e ações', tier: 'minimo', uses: 'snapshot' },
  documentos: { label: 'Evidências (documentos)', tier: 'medio', uses: 'documentos' },
  concorrentes: { label: 'Mapa competitivo', tier: 'medio', uses: 'entidades' },
  historico: { label: 'Comparativo histórico', tier: 'maximo', uses: 'snapshots' },
  plano: { label: 'Plano de ação 30/60/90', tier: 'maximo', uses: 'texto' },
  cenarios: { label: 'Cenários e próximo ciclo', tier: 'maximo', uses: 'texto' },
};

export const MAX_SECTIONS = 40;
const MAX_TEXT = 20000;

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtDate = (s) => (s ? new Date(s.replace(' ', 'T') + 'Z').toLocaleDateString('pt-BR') : '—');
export const tierAllows = (tier, type) => TIERS.indexOf(tier) >= TIERS.indexOf(SECTION_TYPES[type].tier);

/** Lê o JSON de um snapshot gerado pelo coletor. Devolve null se não for snapshot. */
export function parseSnapshot(doc) {
  if (!doc.content_text || (doc.doc_type !== 'site' && doc.doc_type !== 'snapshot')) return null;
  try {
    const s = JSON.parse(doc.content_text);
    return s && typeof s === 'object' && 'url' in s ? s : null;
  } catch {
    return null;
  }
}

/** Regras determinísticas sobre um snapshot de site. Usadas como sugestão, o usuário edita. */
export function siteFindings(s) {
  const out = [];
  if (s.tempo_resposta_ms > 1000) out.push({ texto: `Resposta do servidor de ${s.tempo_resposta_ms} ms (acima de 1 s).`, acao: 'Revisar cache, CDN e peso da página inicial.' });
  if ((s.ctas_detectados ?? []).length < 2) out.push({ texto: `Poucos chamadas para ação visíveis (${(s.ctas_detectados ?? []).length} detectadas).`, acao: 'Repetir o CTA principal no topo, meio e rodapé.' });
  if (s.imagens_sem_alt > 0) out.push({ texto: `${s.imagens_sem_alt} de ${s.imagens} imagens sem texto alternativo.`, acao: 'Preencher alt em imagens de produto e destaque.' });
  if (!s.meta_description) out.push({ texto: 'Página sem meta description.', acao: 'Escrever descrição de 120 a 155 caracteres com benefício e palavra-chave.' });
  if ((s.h1 ?? []).length !== 1) out.push({ texto: `${(s.h1 ?? []).length} H1 na página inicial (ideal: 1).`, acao: 'Manter um único H1 com a proposta de valor.' });
  return out;
}

/** Valida e normaliza a lista de seções. Lança erro 400 com mensagem clara. */
export function normalizeSections(input, tier) {
  if (!Array.isArray(input)) throw httpError(400, 'sections deve ser uma lista');
  if (input.length > MAX_SECTIONS) throw httpError(400, `máximo de ${MAX_SECTIONS} seções`);
  return input.map((raw, i) => {
    const type = raw?.type;
    if (!SECTION_TYPES[type]) throw httpError(400, `seção ${i + 1}: tipo inválido`);
    if (!tierAllows(tier, type)) throw httpError(400, `seção ${i + 1}: "${SECTION_TYPES[type].label}" não está disponível no plano ${tier}`);
    const ids = (v, max) => [...new Set((Array.isArray(v) ? v : []).map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, max);
    return {
      id: String(raw.id || `s${i}-${type}`).slice(0, 64),
      type,
      title: String(raw.title || SECTION_TYPES[type].label).slice(0, 120),
      confianca: CONFIDENCE.includes(raw.confianca) ? raw.confianca : 'alta',
      text: String(raw.text ?? '').slice(0, MAX_TEXT),
      document_ids: ids(raw.document_ids, 200),
      entity_ids: ids(raw.entity_ids, 50),
    };
  });
}

export function httpError(status, message) {
  return Object.assign(new Error(message), { status, expose: true });
}

/** Documentos que pertencem à entidade do relatório (evita puxar dado de outra entidade). */
function linkedDocs(db, entityId, ids) {
  if (!ids.length) return [];
  const ph = ids.map(() => '?').join(',');
  return db.prepare(`SELECT d.* FROM documents d JOIN links l ON l.document_id = d.id
    WHERE l.entity_id = ? AND d.id IN (${ph}) ORDER BY d.created_at, d.id`).all(entityId, ...ids);
}

function linkedCompetitors(db, entityId, ids) {
  if (!ids.length) return [];
  const ph = ids.map(() => '?').join(',');
  return db.prepare(`SELECT e.id, e.name, e.domain, (SELECT COUNT(*) FROM links l WHERE l.entity_id = e.id) AS docs
    FROM entities e WHERE e.kind = 'concorrente' AND e.id IN (${ph}) ORDER BY e.name`).all(...ids);
}

/** Sugestão de rascunho a partir dos dados da entidade. O usuário revisa antes de salvar. */
export function suggestSections(db, entityId, tier) {
  const docs = db.prepare(`SELECT d.* FROM documents d JOIN links l ON l.document_id = d.id
    WHERE l.entity_id = ? ORDER BY d.created_at DESC, d.id DESC`).all(entityId);
  const snaps = docs.map((d) => ({ doc: d, snap: parseSnapshot(d) })).filter((x) => x.snap);
  const latest = snaps[0];
  const findings = latest ? siteFindings(latest.snap) : [];
  const competitors = tier === 'minimo' ? [] : db.prepare(`SELECT e.id FROM entities e
    JOIN links l ON l.entity_id = e.id WHERE e.kind='concorrente' AND e.id != ? GROUP BY e.id ORDER BY COUNT(*) DESC LIMIT 8`).all(entityId);
  const entity = db.prepare('SELECT name FROM entities WHERE id = ?').get(entityId);

  const draft = [
    { type: 'resumo', text: `Monitoramos ${entity.name} com ${docs.length} documento(s) vinculado(s). ${findings.length ? `O diagnóstico identificou ${findings.length} ponto(s) de atenção.` : 'Ainda não há diagnóstico de site.'}` },
  ];
  if (latest) {
    draft.push({ type: 'diagnostico', confianca: 'alta', document_ids: [latest.doc.id] });
    draft.push({ type: 'gargalos', confianca: 'alta', document_ids: [latest.doc.id], text: findings.map((f) => `- ${f.texto} Ação: ${f.acao}`).join('\n') });
  }
  if (tier !== 'minimo') {
    draft.push({ type: 'documentos', confianca: 'alta', document_ids: docs.slice(0, 30).map((d) => d.id) });
    draft.push({ type: 'concorrentes', confianca: 'media', entity_ids: competitors.map((c) => c.id), text: 'Share of voice completo depende de coleta de anúncios e menções.' });
  }
  if (tier === 'maximo') {
    draft.push({ type: 'historico', confianca: 'alta', document_ids: snaps.slice(0, 12).map((x) => x.doc.id).reverse() });
    draft.push({ type: 'plano', confianca: 'media', text: ['0 a 30 dias', ...findings.slice(0, 2).map((f) => `- ${f.acao}`), '31 a 60 dias', '- Testar variações de CTA e oferta (A/B)', '61 a 90 dias', '- Calendário com as lacunas de palavra-chave'].join('\n') });
    draft.push({ type: 'cenarios', confianca: 'baixa', text: '- Cenário base: manter o ritmo atual.\n- Oportunidade: aplicar os ajustes de 30 dias e medir no próximo ciclo.\n- Risco: concorrente com campanha ativa no mesmo período.' });
  }
  return draft
    .filter((s) => tierAllows(tier, s.type))
    .map((s, i) => ({ id: `sug-${i}-${s.type}`, title: SECTION_TYPES[s.type].label, confianca: 'alta', text: '', document_ids: [], entity_ids: [], ...s }));
}

/** Converte texto simples (linhas com "- " viram lista) em HTML seguro. */
function textBlock(text) {
  const lines = String(text ?? '').split('\n');
  let html = '';
  let inList = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { if (inList) { html += '</ul>'; inList = false; } continue; }
    if (line.startsWith('- ')) {
      if (!inList) { html += '<ul>'; inList = true; }
      html += `<li>${esc(line.slice(2))}</li>`;
    } else {
      if (inList) { html += '</ul>'; inList = false; }
      html += `<p>${esc(line)}</p>`;
    }
  }
  if (inList) html += '</ul>';
  return html;
}

/** Renderiza uma seção conforme o tipo, usando somente dados ligados à entidade do relatório. */
function renderSection(db, report, s) {
  const confLabel = `<span class="conf">confiança ${esc(s.confianca)} · ${CONFIDENCE_LABEL[s.confianca] ?? ''}</span>`;
  const docs = linkedDocs(db, report.entity_id, s.document_ids);
  let body = '';
  switch (s.type) {
    case 'resumo':
    case 'texto':
    case 'plano':
    case 'cenarios':
      body = textBlock(s.text) || '<p class="muted">Sem conteúdo.</p>';
      break;
    case 'diagnostico':
    case 'gargalos': {
      const snap = docs.map((d) => ({ d, snap: parseSnapshot(d) })).find((x) => x.snap);
      if (!snap) { body = '<p class="muted">Selecione um snapshot de site para este bloco.</p>'; break; }
      const v = snap.snap;
      if (s.type === 'diagnostico') {
        body = `<p class="muted">Fonte: ${esc(v.url)} · coleta de ${esc(fmtDate(snap.d.created_at))}</p>
          <table><tr><th>Sinal</th><th>Valor</th></tr>
          <tr><td>Título</td><td>${esc(v.title) || '—'}</td></tr>
          <tr><td>Meta description</td><td>${esc(v.meta_description) || '<em>ausente</em>'}</td></tr>
          <tr><td>H1</td><td>${esc((v.h1 ?? []).join(' | ')) || '—'}</td></tr>
          <tr><td>Tempo de resposta</td><td>${esc(v.tempo_resposta_ms)} ms</td></tr>
          <tr><td>CTAs detectados</td><td>${(v.ctas_detectados ?? []).length}</td></tr>
          <tr><td>Imagens sem alt</td><td>${esc(v.imagens_sem_alt)} de ${esc(v.imagens)}</td></tr></table>`;
      } else {
        const f = siteFindings(v);
        body = (f.length ? `<ol>${f.map((x) => `<li><strong>${esc(x.texto)}</strong><br><span class="muted">Ação: ${esc(x.acao)}</span></li>`).join('')}</ol>` : '<p class="muted">Nenhum gargalo nas regras atuais.</p>')
          + textBlock(s.text);
      }
      break;
    }
    case 'documentos':
      body = docs.length
        ? `<table><tr><th>Documento</th><th>Tipo</th><th>Tags</th><th>Data</th></tr>${docs.map((d) => `<tr><td>${esc(d.title)}</td><td>${esc(d.doc_type)}</td><td>${esc(d.tags) || '—'}</td><td>${esc(fmtDate(d.created_at))}</td></tr>`).join('')}</table>`
        : '<p class="muted">Nenhum documento selecionado.</p>';
      break;
    case 'historico': {
      const snaps = docs.map((d) => ({ d, snap: parseSnapshot(d) })).filter((x) => x.snap);
      body = snaps.length >= 1
        ? `<table><tr><th>Coleta</th><th>Resposta</th><th>CTAs</th><th>Imagens sem alt</th></tr>${snaps.map((x) => `<tr><td>${esc(fmtDate(x.d.created_at))}</td><td>${esc(x.snap.tempo_resposta_ms)} ms</td><td>${(x.snap.ctas_detectados ?? []).length}</td><td>${esc(x.snap.imagens_sem_alt)}</td></tr>`).join('')}</table>`
        : '<p class="muted">Selecione ao menos um snapshot.</p>';
      break;
    }
    case 'concorrentes': {
      const comps = linkedCompetitors(db, report.entity_id, s.entity_ids);
      body = comps.length
        ? `<table><tr><th>Concorrente</th><th>Domínio</th><th>Documentos monitorados</th></tr>${comps.map((c) => `<tr><td>${esc(c.name)}</td><td>${esc(c.domain) || '—'}</td><td>${c.docs}</td></tr>`).join('')}</table>`
        : '<p class="muted">Nenhum concorrente selecionado.</p>';
      body += textBlock(s.text);
      break;
    }
    default:
      body = '';
  }
  return `<section class="sec"><h2>${esc(s.title || SECTION_TYPES[s.type].label)}</h2>${confLabel}${body}</section>`;
}

/** Renderiza o relatório salvo como HTML imprimível (Ctrl+P → Salvar como PDF). */
export function renderReport(db, report) {
  const sections = Array.isArray(report.sections) ? report.sections : [];
  const entity = db.prepare('SELECT name, kind, domain FROM entities WHERE id = ?').get(report.entity_id);
  const css = `
    body{font-family:Inter,system-ui,Arial,sans-serif;color:#1e293b;max-width:900px;margin:40px auto;padding:0 24px}
    header{background:linear-gradient(90deg,#2e1065,#6d28d9);color:#fff;padding:28px 32px;border-radius:14px}
    header small{letter-spacing:.2em;text-transform:uppercase;opacity:.7}
    h1{margin:6px 0 4px;font-size:26px} h2{color:#5b21b6;border-bottom:2px solid #ede9fe;padding-bottom:6px;margin-top:28px;font-size:18px}
    table{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px}
    th,td{text-align:left;padding:7px 8px;border-bottom:1px solid #e2e8f0;vertical-align:top}
    th{background:#f8fafc;font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#64748b}
    p,li{font-size:14px;line-height:1.5} .muted{color:#64748b;font-size:13px}
    .conf{font-size:11px;background:#f1f5f9;border-radius:6px;padding:1px 6px;color:#475569}
    .sec{page-break-inside:avoid} footer{margin-top:36px;font-size:11px;color:#94a3b8;border-top:1px solid #e2e8f0;padding-top:10px}
    @media print{body{margin:0;padding:0}}`;
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<title>${esc(report.title)}</title><style>${css}</style></head>
<body>
<header><small>MÁXIMO · ${esc(TIER_LABEL[report.tier] ?? report.tier)}</small><h1>${esc(report.title)}</h1>
<div>${esc(entity?.name ?? '')}${entity?.domain ? ` · ${esc(entity.domain)}` : ''} · ${esc(report.periodo || '')}</div></header>
${sections.map((s) => renderSection(db, report, s)).join('\n')}
<footer>Fontes públicas e dados fornecidos pelo cliente. Confiança: alta = observado; média = inferido; baixa = estimado.</footer>
</body></html>`;
}
