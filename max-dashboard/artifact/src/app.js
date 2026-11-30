/* MÁXIMO · dashboard de inteligência de mercado (página do Claude).
 * Dados: capability `db` quando disponível (compartilhado, persistente);
 * fora do Claude, localStorage deste navegador (só para teste local).
 * Sem JSX: React.createElement direto, para o build não depender de Babel. */
(function () {
  'use strict';
  const e = React.createElement;
  const { useState, useEffect, useMemo, useCallback } = React;

  // ---------- constantes (espelham server/report.js) ----------
  const DOC_TYPES = ['relatorio', 'anuncio', 'concorrente', 'site', 'reputacao', 'preco', 'tendencia', 'snapshot', 'scan', 'outro'];
  const TIERS = ['minimo', 'medio', 'maximo'];
  const TIER_LABEL = { minimo: 'Mínimo (isca)', medio: 'Médio (trimestral)', maximo: 'Máximo (contínuo)' };
  const TIER_TITLE = { minimo: 'Diagnóstico (isca)', medio: 'Relatório trimestral', maximo: 'Inteligência contínua' };
  const CONF = { alta: 'observado', media: 'inferido', baixa: 'estimado' };
  const SECTION_TYPES = {
    resumo: { label: 'Resumo executivo', tier: 'minimo', uses: 'texto' },
    texto: { label: 'Texto livre', tier: 'minimo', uses: 'texto' },
    diagnostico: { label: 'Diagnóstico de site', tier: 'minimo', uses: 'snapshot' },
    gargalos: { label: 'Gargalos e ações', tier: 'minimo', uses: 'snapshot' },
    documentos: { label: 'Evidências (documentos)', tier: 'medio', uses: 'documentos' },
    concorrentes: { label: 'Mapa competitivo', tier: 'medio', uses: 'entidades' },
    historico: { label: 'Comparativo histórico', tier: 'maximo', uses: 'snapshots' },
    plano: { label: 'Plano de ação 30/60/90', tier: 'maximo', uses: 'texto' },
    cenarios: { label: 'Cenários e próximo ciclo', tier: 'maximo', uses: 'texto' },
    contatos: { label: 'Contatos e canais digitais', tier: 'minimo', uses: 'scan' },
    anuncios: { label: 'Anúncios ativos (verificação)', tier: 'medio', uses: 'scan' },
  };
  const DOC_SECTIONS = ['diagnostico', 'gargalos', 'documentos', 'historico', 'contatos', 'anuncios'];
  const TEXT_SECTIONS = ['resumo', 'texto', 'plano', 'cenarios', 'gargalos', 'concorrentes', 'anuncios'];
  const TEXT_EXT = ['txt', 'csv', 'md', 'json', 'html', 'htm'];
  const MAX_TEXT = 200000; // caracteres por documento
  const MAX_FILE = 2 * 1024 * 1024; // bytes
  const LOCAL_KEY = 'max-dashboard-v1';

  // ---------- utilidades ----------
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('pt-BR') : '—');
  const tierAllows = (tier, type) => TIERS.indexOf(tier) >= TIERS.indexOf(SECTION_TYPES[type].tier);
  const parseTags = (raw) => String(raw || '').split(',').map((t) => t.trim().toLowerCase()).filter(Boolean).slice(0, 20).join(',');
  const cls = (...c) => c.filter(Boolean).join(' ');

  function parseSnapshot(doc) {
    if (!doc.content_text || (doc.doc_type !== 'site' && doc.doc_type !== 'snapshot')) return null;
    try {
      const s = JSON.parse(doc.content_text);
      return s && typeof s === 'object' && 'url' in s ? s : null;
    } catch (_) { return null; }
  }

  function siteFindings(s) {
    const out = [];
    if (s.tempo_resposta_ms > 1000) out.push({ texto: `Resposta do servidor de ${s.tempo_resposta_ms} ms (acima de 1 s).`, acao: 'Revisar cache, CDN e peso da página inicial.' });
    if ((s.ctas_detectados || []).length < 2) out.push({ texto: `Poucos chamadas para ação visíveis (${(s.ctas_detectados || []).length} detectadas).`, acao: 'Repetir o CTA principal no topo, meio e rodapé.' });
    if (s.imagens_sem_alt > 0) out.push({ texto: `${s.imagens_sem_alt} de ${s.imagens} imagens sem texto alternativo.`, acao: 'Preencher alt em imagens de produto e destaque.' });
    if (!s.meta_description) out.push({ texto: 'Página sem meta description.', acao: 'Escrever descrição de 120 a 155 caracteres com benefício e palavra-chave.' });
    if ((s.h1 || []).length !== 1) out.push({ texto: `${(s.h1 || []).length} H1 na página inicial (ideal: 1).`, acao: 'Manter um único H1 com a proposta de valor.' });
    return out;
  }

  // Documentos ligados a uma entidade (o vínculo fica no próprio documento: entity_ids).
  const docsOf = (data, entityId) => data.documents.filter((d) => (d.entity_ids || []).includes(entityId));

  function suggestSections(data, entityId, tier) {
    const docs = docsOf(data, entityId);
    const snaps = docs.map((d) => ({ doc: d, snap: parseSnapshot(d) })).filter((x) => x.snap);
    const latest = snaps[0];
    const findings = latest ? siteFindings(latest.snap) : [];
    const competitors = tier === 'minimo' ? [] : data.entities.filter((en) => en.kind === 'concorrente' && en.id !== entityId && data.documents.some((d) => (d.entity_ids || []).includes(en.id)));
    const entity = data.entities.find((en) => en.id === entityId);
    const draft = [{ type: 'resumo', text: `Monitoramos ${entity ? entity.name : 'o cadastro'} com ${docs.length} documento(s) vinculado(s). ${findings.length ? `O diagnóstico identificou ${findings.length} ponto(s) de atenção.` : 'Ainda não há diagnóstico de site.'}` }];
    if (latest) {
      draft.push({ type: 'diagnostico', confianca: 'alta', document_ids: [latest.doc.id] });
      draft.push({ type: 'gargalos', confianca: 'alta', document_ids: [latest.doc.id] }); // a lista de achados é gerada na renderização
    }
    const scan = docs.find((d) => d.doc_type === 'scan');
    if (scan) draft.push({ type: 'contatos', confianca: 'alta', document_ids: [scan.id] });
    if (tier !== 'minimo') {
      draft.push({ type: 'documentos', confianca: 'alta', document_ids: docs.slice(0, 30).map((d) => d.id) });
      if (scan) draft.push({ type: 'anuncios', confianca: 'media', document_ids: [scan.id], text: 'Registre aqui os anúncios encontrados nos links de verificação (Meta Ad Library e Google Ads Transparency): formato, oferta, canal e data de início.' });
      draft.push({ type: 'concorrentes', confianca: 'media', entity_ids: competitors.map((c) => c.id), text: 'Share of voice completo depende de coleta de anúncios e menções.' });
    }
    if (tier === 'maximo') {
      draft.push({ type: 'historico', confianca: 'alta', document_ids: snaps.slice(0, 12).map((x) => x.doc.id).reverse() });
      draft.push({ type: 'plano', confianca: 'media', text: ['0 a 30 dias', ...findings.slice(0, 2).map((f) => `- ${f.acao}`), '31 a 60 dias', '- Testar variações de CTA e oferta (A/B)', '61 a 90 dias', '- Calendário com as lacunas de palavra-chave'].join('\n') });
      draft.push({ type: 'cenarios', confianca: 'baixa', text: '- Cenário base: manter o ritmo atual.\n- Oportunidade: aplicar os ajustes de 30 dias e medir no próximo ciclo.\n- Risco: concorrente com campanha ativa no mesmo período.' });
    }
    return draft
      .filter((s) => tierAllows(tier, s.type))
      .map((s) => ({ id: newId(), title: SECTION_TYPES[s.type].label, confianca: 'alta', text: '', document_ids: [], entity_ids: [], ...s }));
  }

  // ---------- scan de presença digital ----------
  const safeHref = (u) => (/^https:\/\//i.test(String(u || '')) ? String(u) : null);
  const normalizeUrl = (raw) => {
    const t = String(raw || '').trim();
    if (!t) return '';
    const withScheme = /^https?:\/\//i.test(t) ? t : `https://${t}`;
    try { return new URL(withScheme).href; } catch (_) { return ''; }
  };
  const slugify = (t) => String(t || 'site').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'site';

  function parseScan(doc) {
    if (doc.doc_type !== 'scan' || !doc.content_text) return null;
    try {
      const j = JSON.parse(doc.content_text);
      return j && j.schema === 'max.scan.v1' ? j : null;
    } catch (_) { return null; }
  }

  function scanContactsHtml(j) {
    const social = (j.social || []).map((x) => `<tr><td>${esc(x.network)}</td><td>${esc(x.handle)}</td><td>${esc(x.url)}</td></tr>`).join('');
    const wa = (j.whatsapp || []).map((x) => `<tr><td>WhatsApp</td><td>${esc(x.number)}</td><td>${esc(x.url)}</td></tr>`).join('');
    const mails = (j.emails || []).map((m) => `<tr><td>E-mail</td><td colspan="2">${esc(m)}</td></tr>`).join('');
    const phones = (j.phones || []).map((p) => `<tr><td>Telefone</td><td colspan="2">${esc(p)}</td></tr>`).join('');
    const forms = (j.forms || []).map((f) => `<tr><td>Formulário (${esc(f.tipo)})</td><td>${esc((f.campos || []).join(', '))}</td><td>${esc(f.action)}</td></tr>`).join('');
    const rows = social + wa + mails + phones + forms;
    return `<p class="muted">Fonte: ${esc(j.url)} · ${esc((j.pages || []).length)} página(s) lida(s) · coleta em ${esc(fmtDate(j.scanned_at))}</p>
      ${rows ? `<table><tr><th>Canal</th><th>Valor</th><th>Link / destino</th></tr>${rows}</table>` : '<p class="muted">Nenhum canal de contato encontrado nas páginas lidas.</p>'}`;
  }

  function scanAdsHtml(j) {
    const ads = j.ads || {};
    const links = [['Meta Ad Library', ads.meta_ad_library], ['Google Ads Transparency', ads.google_transparency]]
      .map(([label, u]) => (safeHref(u) ? `<li>${esc(label)}: <a href="${esc(safeHref(u))}">${esc(safeHref(u))}</a></li>` : ''))
      .join('');
    return `<p class="muted">${esc(ads.observacao || 'Verificação manual dos anúncios ativos.')}</p><ul>${links}</ul>`;
  }

  // Resumo legível de um scan (usado no detalhe do documento)
  function ScanSummary({ text }) {
    let j = null;
    try { j = JSON.parse(text); } catch (_) { j = null; }
    if (!j || j.schema !== 'max.scan.v1') return e('p', { className: 'text-xs text-slate-400' }, 'JSON de scan inválido.');
    const list = (title, items) => e('div', null, e('p', { className: 'label' }, title), items.length ? e('ul', { className: 'text-sm' }, items.map((x, i) => e('li', { key: i }, x))) : e('p', { className: 'text-xs text-slate-400' }, 'Nenhum encontrado.'));
    return e('div', { className: 'space-y-3' },
      list('Redes sociais', (j.social || []).map((x) => `${x.network}: ${x.handle}`)),
      list('WhatsApp', (j.whatsapp || []).map((x) => x.number)),
      list('E-mails', j.emails || []),
      list('Telefones', j.phones || []),
      list('Formulários', (j.forms || []).map((f) => `${f.tipo} · ${(f.campos || []).join(', ')}`)),
      e('p', { className: 'text-xs text-slate-500' }, `Páginas lidas: ${(j.pages || []).length} · erros: ${(j.errors || []).length}`));
  }

  const normName = (t) => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  const hostOf = (raw) => {
    try { return new URL(normalizeUrl(raw)).hostname.replace(/^www\./, ''); } catch (_) { return ''; }
  };

  // Helpers compartilhados por painel e apresentação.
  const latestScanOf = (data, id) => data.documents
    .filter((d) => d.doc_type === 'scan' && (d.entity_ids || []).includes(id) && parseScan(d))
    .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0] || null;
  const commandFor = (en) => {
    const url = normalizeUrl(en.domain);
    return url ? `python3 collector/scan.py ${url} --name "${en.name.replace(/"/g, '')}" --out scan-${slugify(en.name)}.json` : null;
  };
  const scanCounts = (j) => ({
    redes: (j.social || []).length, wa: (j.whatsapp || []).length, mails: (j.emails || []).length,
    phones: (j.phones || []).length, forms: (j.forms || []).length,
  });

  // Executor local (scripts/collector/rodar_local.py). Só funciona na cópia local da página:
  // o Claude bloqueia o acesso a localhost, então aqui o botão mostra "indisponível".
  const RUNNER = 'http://127.0.0.1:8765';
  const AUTO_KEY = 'max-auto-scan';
  const STALE_DAYS = 7;
  const readAuto = () => { try { return localStorage.getItem(AUTO_KEY) === '1'; } catch (_) { return false; } };
  async function runnerOnline() {
    try {
      const c = new AbortController();
      const t = setTimeout(() => c.abort(), 1500);
      const r = await fetch(RUNNER + '/ping', { signal: c.signal });
      clearTimeout(t);
      return r.ok;
    } catch (_) { return false; }
  }
  async function runnerScan(url, name) {
    const r = await fetch(RUNNER + '/scan', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url, name }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.erro || `falha ${r.status}`);
    return j;
  }

  function ScanPanel({ data, run, onError, onPresent }) {
    const [runner, setRunner] = useState(null); // null = verificando, true, false
    const [auto, setAuto] = useState(readAuto);
    const autoRan = React.useRef(false);
    const [progress, setProgress] = useState('');
    useEffect(() => { runnerOnline().then(setRunner); }, []);
    const [sel, setSel] = useState([]);
    const [drafts, setDrafts] = useState({});
    const [cmds, setCmds] = useState('');
    const [busy, setBusy] = useState(false);

    const latestScan = (id) => latestScanOf(data, id);
    const siteOf = (en) => (drafts[en.id] !== undefined ? drafts[en.id] : en.domain || '');
    const toggle = (id) => setSel((x) => (x.includes(id) ? x.filter((i) => i !== id) : [...x, id]));
    const allIds = data.entities.map((x) => x.id);
    const targets = () => (sel.length ? data.entities.filter((x) => sel.includes(x.id)) : data.entities);

    const saveSite = (en) => {
      const url = normalizeUrl(siteOf(en));
      if (!url) return onError(`Site inválido para ${en.name}.`);
      run(async () => {
        await Store.put('entities', en.id, { ...en, domain: url });
        setDrafts((d) => { const c = { ...d }; delete c[en.id]; return c; });
      }, 'Site gravado.');
    };

    // Roda o scan no computador (executor local) e grava o resultado no cadastro.
    const rodarLista = async (list) => {
      if (!list.length) return onError('Nenhum cadastro com site gravado. Grave o site primeiro.');
      const online = await runnerOnline();
      setRunner(online);
      if (!online) return onError('Executor local não encontrado. Abra pelo atalho iniciar-windows.bat (Windows) ou iniciar-mac.command (Mac) e use a cópia local da página.');
      setBusy(true);
      const ok = [];
      const erros = [];
      try {
        for (let i = 0; i < list.length; i++) {
          const en = list[i];
          setProgress(`Rodando ${i + 1}/${list.length}: ${en.name}…`);
          try {
            const url = normalizeUrl(en.domain);
            const result = await runnerScan(url, en.name);
            await Store.put('documents', newId(), {
              title: `Scan · ${en.name}`, doc_type: 'scan', tags: 'scan,presenca-digital',
              original_name: `scan-${slugify(en.name)}.json`, mime: 'application/json', size: 0,
              source_url: url, content_text: JSON.stringify(result, null, 2).slice(0, MAX_TEXT),
              entity_ids: [en.id], created_at: new Date().toISOString(),
            });
            ok.push(en.id);
          } catch (err) {
            erros.push(`${en.name}: ${err.message}`);
          }
        }
        await run(async () => {}, `${ok.length} scan(s) concluído(s).`);
        if (ok.length) onPresent(ok);
        if (erros.length) onError(erros.join(' | '));
      } finally {
        setBusy(false);
        setProgress('');
      }
    };

    const rodar = () => rodarLista(targets().filter((x) => normalizeUrl(x.domain)));

    // Atualização automática: ao abrir com o executor ligado, roda os cadastros sem scan ou com scan antigo.
    const staleList = data.entities.filter((en) => {
      if (!normalizeUrl(en.domain)) return false;
      const last = latestScan(en.id);
      return !last || Date.now() - new Date(last.created_at).getTime() > STALE_DAYS * 86400000;
    });
    useEffect(() => {
      if (runner === true && auto && !autoRan.current && staleList.length) {
        autoRan.current = true;
        rodarLista(staleList);
      }
    }, [runner, auto, staleList.length]); // eslint-disable-line react-hooks/exhaustive-deps
    const toggleAuto = () => {
      const next = !auto;
      setAuto(next);
      try { localStorage.setItem(AUTO_KEY, next ? '1' : '0'); } catch (_) { /* sem localStorage */ }
    };

    // Gera os comandos e abre a apresentação.
    const gerarComandos = () => {
      const list = targets();
      const lines = list.map(commandFor).filter(Boolean);
      const semSite = list.filter((x) => !normalizeUrl(x.domain)).map((x) => x.name);
      if (!lines.length) return onError('Nenhum cadastro com site gravado. Grave o site primeiro.');
      setCmds(lines.join('\n'));
      onPresent(list.map((x) => x.id));
      if (semSite.length) onError(`Sem site, fora dos comandos: ${semSite.join(', ')}.`);
    };

    // Importa um ou vários JSONs e abre a apresentação dos cadastros afetados.
    const importar = async (files) => {
      const list = [...files];
      if (!list.length) return;
      setBusy(true);
      const erros = [];
      const touched = [];
      try {
        for (const file of list) {
          try {
            const text = await new Promise((resolve, reject) => {
              const r = new FileReader();
              r.onload = () => resolve(String(r.result));
              r.onerror = () => reject(new Error('leitura falhou'));
              r.readAsText(file);
            });
            const j = JSON.parse(text);
            if (!j || j.schema !== 'max.scan.v1') throw new Error('não é um scan do MÁXIMO');
            const h = hostOf(j.url);
            const byName = (t) => normName(t);
            // Casa pelo domínio; se não bater, pelo nome da marca ou pelo nome do arquivo (scan-<nome>.json).
            let en = data.entities.find((x) => h && hostOf(x.domain) === h)
              || data.entities.find((x) => j.name && byName(x.name) === byName(j.name))
              || data.entities.find((x) => `scan-${slugify(x.name)}.json` === file.name)
              || (sel.length === 1 ? data.entities.find((x) => x.id === sel[0]) : null);
            if (!en) throw new Error(`não casou com nenhum cadastro (site ${h || '?'}, nome "${j.name || '?'}"). Cadastros: ${data.entities.map((x) => x.name).join(', ')}`);
            await Store.put('documents', newId(), {
              title: `Scan · ${j.name || h}`, doc_type: 'scan', tags: 'scan,presenca-digital',
              original_name: file.name, mime: 'application/json', size: file.size, source_url: j.url || null,
              content_text: text.slice(0, MAX_TEXT), entity_ids: [en.id], created_at: new Date().toISOString(),
            });
            touched.push(en.id);
          } catch (err) {
            erros.push(`${file.name}: ${err.message}`);
          }
        }
        await run(async () => {}, `${touched.length} scan(s) importado(s).`);
        if (touched.length) onPresent([...new Set(touched)]);
        if (erros.length) onError(erros.join(' | '));
      } finally {
        setBusy(false);
      }
    };

    return e(Card, { className: 'space-y-4' },
      e('div', null,
        e('h2', { className: 'font-semibold text-slate-900' }, 'Presença digital'),
        e('p', { className: 'text-xs text-slate-500' }, 'Clientes e concorrentes juntos. Grave o site e clique em Rodar scan local: o resultado é gravado e apresentado na aba Apresentação.'),
        e('p', { className: 'mt-1 text-xs ' + (runner ? 'text-emerald-700' : 'text-amber-700') },
          runner === null ? 'Verificando executor local…'
            : runner ? 'Executor local conectado.'
            : 'Executor local desligado. Para rodar aqui, use a cópia local da página com o atalho iniciar. Nesta página do Claude, o botão fica indisponível.'),
        e('label', { className: 'mt-2 flex items-center gap-2 text-xs text-slate-600' },
          e('input', { type: 'checkbox', checked: auto, onChange: toggleAuto }),
          `Atualizar sites automaticamente ao abrir (scans com mais de ${STALE_DAYS} dias ou nunca coletados)`,
          staleList.length > 0 && e('span', { className: 'badge' }, `${staleList.length} pendente(s)`))),
      e('div', { className: 'flex flex-wrap items-center gap-2' },
        e('button', { className: 'btn', onClick: rodar, disabled: busy || runner !== true },
          busy ? progress : 'Rodar scan local'),
        e('button', { className: 'btn-ghost', onClick: gerarComandos }, 'Gerar comandos (terminal)'),
        e('button', { className: 'btn-ghost', onClick: () => onPresent(sel.length ? sel : allIds) }, 'Abrir apresentação'),
        e('button', { className: 'btn-ghost', onClick: () => setSel(sel.length === allIds.length ? [] : allIds) }, sel.length === allIds.length && allIds.length ? 'Desmarcar todos' : 'Marcar todos'),
        e('span', { className: 'text-xs text-slate-500' }, sel.length ? `${sel.length} selecionado(s)` : 'Nenhum selecionado: vale para todos')),
      data.entities.length === 0 && e('p', { className: 'text-xs text-slate-400' }, 'Cadastre clientes e concorrentes primeiro.'),
      data.entities.length > 0 && e('div', { className: 'overflow-x-auto' },
        e('table', { className: 'min-w-full text-sm' },
          e('thead', { className: 'text-left text-xs uppercase tracking-wide text-slate-500' },
            e('tr', null, ['', 'Nome', 'Tipo', 'Site', 'Último scan'].map((h, i) => e('th', { key: i, className: 'py-2 pr-3' }, h)))),
          e('tbody', { className: 'divide-y divide-slate-100' },
            data.entities.map((en) => {
              const last = latestScan(en.id);
              const dirty = drafts[en.id] !== undefined && drafts[en.id] !== (en.domain || '');
              return e('tr', { key: en.id },
                e('td', { className: 'py-2 pr-3' }, e('input', { type: 'checkbox', checked: sel.includes(en.id), onChange: () => toggle(en.id) })),
                e('td', { className: 'py-2 pr-3 font-medium' }, en.name),
                e('td', { className: 'py-2 pr-3' }, e('span', { className: 'badge' }, en.kind)),
                e('td', { className: 'py-2 pr-3' }, e('div', { className: 'flex gap-2' },
                  e('input', { className: 'input min-w-[220px]', value: siteOf(en), placeholder: 'https://', onChange: (ev) => setDrafts((d) => ({ ...d, [en.id]: ev.target.value })) }),
                  dirty && e('button', { className: 'btn-ghost', onClick: () => saveSite(en) }, 'Gravar'))),
                e('td', { className: 'py-2 pr-3 text-xs' }, last ? e('span', { className: 'text-emerald-700' }, fmtDate(last.created_at)) : e('span', { className: 'text-slate-400' }, 'pendente')));
            })))),
      cmds && e('div', { className: 'space-y-2' },
        e('p', { className: 'text-xs text-slate-600' }, 'Cole no terminal, dentro da pasta max-dashboard do repositório (Python 3, sem instalar nada):'),
        e('textarea', { readOnly: true, className: 'input h-32 font-mono text-xs', value: cmds, onFocus: (ev) => ev.target.select() })),
      e('div', null,
        e('p', { className: 'label' }, 'Importar resultados (um ou vários scan-*.json)'),
        e('input', { type: 'file', multiple: true, accept: '.json,application/json', disabled: busy, onChange: (ev) => importar(ev.target.files), className: 'block w-full text-sm' }),
        e('p', { className: 'mt-1 text-xs text-slate-400' }, 'Cada JSON é vinculado ao cadastro cujo site corresponde ao domínio do scan.')));
  }

  // Aba Apresentação: página inteira com o resumo e o detalhe de cada cadastro.
  function PresentationView({ data, ids, onChoose }) {
    const list = (ids && ids.length ? ids : data.entities.map((x) => x.id))
      .map((id) => data.entities.find((x) => x.id === id)).filter(Boolean);
    const cell = (v) => e('td', { className: 'py-2 pr-3 text-center' }, v);
    if (data.entities.length === 0) return e(Card, { className: 'text-sm text-slate-500' }, 'Cadastre clientes e concorrentes para apresentar.');
    return e('div', { className: 'space-y-6' },
      e(Card, { className: 'space-y-4' },
        e('div', { className: 'flex flex-wrap items-center justify-between gap-3' },
          e('div', null,
            e('h2', { className: 'text-lg font-semibold text-slate-900' }, 'Presença digital · apresentação'),
            e('p', { className: 'text-xs text-slate-500' }, `${list.length} cadastro(s) · ${ids && ids.length ? 'seleção' : 'todos'}`)),
          e('button', { className: 'btn-ghost', onClick: () => onChoose(null) }, 'Mostrar todos')),
        e('div', { className: 'overflow-x-auto' },
          e('table', { className: 'min-w-full text-sm' },
            e('thead', { className: 'text-left text-xs uppercase tracking-wide text-slate-500' },
              e('tr', null, ['Cadastro', 'Tipo', 'Redes', 'WhatsApp', 'E-mails', 'Telefones', 'Formulários', 'Status'].map((h) => e('th', { key: h, className: 'py-2 pr-3' }, h)))),
            e('tbody', { className: 'divide-y divide-slate-100' },
              list.map((en) => {
                const last = latestScanOf(data, en.id);
                const c = last ? scanCounts(parseScan(last)) : null;
                return e('tr', { key: en.id },
                  e('td', { className: 'py-2 pr-3 font-medium' }, en.name),
                  e('td', { className: 'py-2 pr-3' }, en.kind),
                  cell(c ? c.redes : '—'), cell(c ? c.wa : '—'), cell(c ? c.mails : '—'), cell(c ? c.phones : '—'), cell(c ? c.forms : '—'),
                  e('td', { className: 'py-2 pr-3 text-xs' }, last
                    ? e('span', { className: 'text-emerald-700' }, `scan de ${fmtDate(last.created_at)}`)
                    : e('span', { className: 'text-amber-700' }, commandFor(en) ? 'aguardando scan' : 'sem site')));
              }))))),
      list.map((en) => {
        const last = latestScanOf(data, en.id);
        return e(Card, { key: en.id, className: 'space-y-3' },
          e('div', { className: 'flex flex-wrap items-center gap-2' },
            e('span', { className: 'text-base font-semibold' }, en.name), e('span', { className: 'badge' }, en.kind),
            en.domain && e('span', { className: 'text-xs text-slate-500' }, en.domain)),
          last
            ? e(ScanSummary, { text: last.content_text })
            : e('div', { className: 'space-y-2' },
                e('p', { className: 'text-sm text-slate-500' }, 'Ainda sem scan importado.'),
                commandFor(en)
                  ? e('textarea', { readOnly: true, className: 'input h-16 font-mono text-xs', value: commandFor(en), onFocus: (ev) => ev.target.select() })
                  : e('p', { className: 'text-xs text-slate-400' }, 'Grave o site do cadastro para gerar o comando.')));
      }));
  }

  // ---------- renderização do relatório (HTML seguro: tudo passa por esc) ----------
  function textBlock(text) {
    let html = '';
    let inList = false;
    for (const raw of String(text || '').split('\n')) {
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

  function renderSection(data, report, s) {
    const linked = (ids) => data.documents.filter((d) => ids.includes(d.id) && (d.entity_ids || []).includes(report.entity_id));
    const docs = linked(s.document_ids || []);
    const conf = `<span class="conf">confiança ${esc(s.confianca)} · ${esc(CONF[s.confianca] || '')}</span>`;
    let body = '';
    switch (s.type) {
      case 'resumo': case 'texto': case 'plano': case 'cenarios':
        body = textBlock(s.text) || '<p class="muted">Sem conteúdo.</p>';
        break;
      case 'diagnostico': case 'gargalos': {
        const found = docs.map((d) => ({ d, snap: parseSnapshot(d) })).find((x) => x.snap);
        if (!found) { body = '<p class="muted">Selecione um snapshot de site para este bloco.</p>'; break; }
        const v = found.snap;
        if (s.type === 'diagnostico') {
          body = `<p class="muted">Fonte: ${esc(v.url)} · coleta de ${esc(fmtDate(found.d.created_at))}</p>
            <table><tr><th>Sinal</th><th>Valor</th></tr>
            <tr><td>Título</td><td>${esc(v.title) || '—'}</td></tr>
            <tr><td>Meta description</td><td>${esc(v.meta_description) || '<em>ausente</em>'}</td></tr>
            <tr><td>H1</td><td>${esc((v.h1 || []).join(' | ')) || '—'}</td></tr>
            <tr><td>Tempo de resposta</td><td>${esc(v.tempo_resposta_ms)} ms</td></tr>
            <tr><td>CTAs detectados</td><td>${(v.ctas_detectados || []).length}</td></tr>
            <tr><td>Imagens sem alt</td><td>${esc(v.imagens_sem_alt)} de ${esc(v.imagens)}</td></tr></table>`;
        } else {
          const f = siteFindings(v);
          body = (f.length ? `<ol>${f.map((x) => `<li><strong>${esc(x.texto)}</strong><br><span class="muted">Ação: ${esc(x.acao)}</span></li>`).join('')}</ol>` : '<p class="muted">Nenhum gargalo nas regras atuais.</p>') + textBlock(s.text);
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
        body = snaps.length
          ? `<table><tr><th>Coleta</th><th>Resposta</th><th>CTAs</th><th>Imagens sem alt</th></tr>${snaps.map((x) => `<tr><td>${esc(fmtDate(x.d.created_at))}</td><td>${esc(x.snap.tempo_resposta_ms)} ms</td><td>${(x.snap.ctas_detectados || []).length}</td><td>${esc(x.snap.imagens_sem_alt)}</td></tr>`).join('')}</table>`
          : '<p class="muted">Selecione ao menos um snapshot.</p>';
        break;
      }
      case 'concorrentes': {
        const comps = data.entities.filter((en) => en.kind === 'concorrente' && (s.entity_ids || []).includes(en.id));
        body = comps.length
          ? `<table><tr><th>Concorrente</th><th>Domínio</th><th>Documentos monitorados</th></tr>${comps.map((c) => `<tr><td>${esc(c.name)}</td><td>${esc(c.domain) || '—'}</td><td>${data.documents.filter((d) => (d.entity_ids || []).includes(c.id)).length}</td></tr>`).join('')}</table>`
          : '<p class="muted">Nenhum concorrente selecionado.</p>';
        body += textBlock(s.text);
        break;
      }
      case 'contatos': case 'anuncios': {
        const scan = docs.map((d) => ({ d, json: parseScan(d) })).find((x) => x.json);
        if (!scan) { body = '<p class="muted">Importe um scan do site (painel → Scan de presença digital).</p>'; break; }
        body = s.type === 'contatos' ? scanContactsHtml(scan.json) : scanAdsHtml(scan.json);
        body += textBlock(s.text);
        break;
      }
      default: body = '';
    }
    return `<section class="sec"><h2>${esc(s.title || SECTION_TYPES[s.type].label)}</h2>${conf}${body}</section>`;
  }

  function renderReportBody(data, report) {
    const entity = data.entities.find((en) => en.id === report.entity_id);
    const head = `<header><small>MÁXIMO · ${esc(TIER_TITLE[report.tier] || report.tier)}</small><h1>${esc(report.title)}</h1>
      <div>${[entity ? entity.name : '', entity && entity.domain, report.periodo].filter(Boolean).map(esc).join(' · ')}</div></header>`;
    const secs = (report.sections || []).map((s) => renderSection(data, report, s)).join('\n');
    return `${head}\n${secs}\n<footer>Fontes públicas e dados fornecidos pelo cliente. Confiança: alta = observado; média = inferido; baixa = estimado.</footer>`;
  }

  const REPORT_CSS = `body{font-family:Inter,system-ui,Arial,sans-serif;color:#1e293b;max-width:900px;margin:40px auto;padding:0 24px}
    header{background:linear-gradient(90deg,#2e1065,#6d28d9);color:#fff;padding:28px 32px;border-radius:14px}
    header small{letter-spacing:.2em;text-transform:uppercase;opacity:.7}
    h1{margin:6px 0 4px;font-size:26px} h2{color:#5b21b6;border-bottom:2px solid #ede9fe;padding-bottom:6px;margin-top:28px;font-size:18px}
    table{width:100%;border-collapse:collapse;font-size:13px;margin-top:8px}
    th,td{text-align:left;padding:7px 8px;border-bottom:1px solid #e2e8f0;vertical-align:top}
    th{background:#f8fafc;font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#64748b}
    p,li{font-size:14px;line-height:1.5} .muted{color:#64748b;font-size:13px}
    .conf{font-size:11px;background:#f1f5f9;border-radius:6px;padding:1px 6px;color:#475569}
    .sec{page-break-inside:avoid} footer{margin-top:36px;font-size:11px;color:#94a3b8;border-top:1px solid #e2e8f0;padding-top:10px}`;

  const fullReportHtml = (data, report) =>
    `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(report.title)}</title><style>${REPORT_CSS}<\/style></head><body>${renderReportBody(data, report)}</body></html>`;

  // ---------- armazenamento ----------
  const Store = {
    ns: null,
    async init() {
      try {
        if (window.claude && typeof window.claude.use === 'function') {
          const ns = await window.claude.use('db');
          if (ns) this.ns = ns;
        }
      } catch (_) { /* sem db: usa localStorage */ }
      return this.ns ? 'compartilhado' : 'local (só este navegador)';
    },
    _local() { try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || '{}'); } catch (_) { return {}; } },
    _saveLocal(all) { try { localStorage.setItem(LOCAL_KEY, JSON.stringify(all)); } catch (_) { throw new Error('Sem espaço para gravar neste navegador.'); } },
    async list(col) {
      if (this.ns) {
        const snap = await this.ns.collection(col).get();
        const docs = Array.isArray(snap) ? snap : (snap && snap.docs) || [];
        return docs.map((d) => ({ id: d.id, ...(typeof d.data === 'function' ? d.data() : d.data) }));
      }
      return Object.entries(this._local()[col] || {}).map(([id, v]) => ({ id, ...v }));
    },
    async put(col, id, body) {
      const clean = JSON.parse(JSON.stringify(body)); // remove undefined, garante JSON puro
      if (this.ns) return this.ns.collection(col).doc(id).set(clean);
      const all = this._local();
      all[col] = all[col] || {};
      all[col][id] = clean;
      this._saveLocal(all);
    },
    async del(col, id) {
      if (this.ns) return this.ns.collection(col).doc(id).delete();
      const all = this._local();
      if (all[col]) delete all[col][id];
      this._saveLocal(all);
    },
  };

  async function loadAll() {
    const [entities, documents, reports, posts] = await Promise.all([Store.list('entities'), Store.list('documents'), Store.list('reports'), Store.list('instagram_posts')]);
    posts.sort((a, b) => String(b.posted_at || '').localeCompare(String(a.posted_at || '')));
    entities.sort((a, b) => String(a.name).localeCompare(String(b.name), 'pt-BR'));
    documents.sort((a, b) => String(b.created_at || '').localeCompare(String(a.created_at || '')));
    reports.sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')));
    return { entities, documents, reports, posts };
  }

  // ---------- componentes base ----------
  function Field({ label, children }) {
    return e('div', null, e('label', { className: 'label' }, label), children);
  }

  // Confirmação em dois cliques (o viewer do Claude não mostra confirm()).
  function ConfirmButton({ label, onConfirm, className }) {
    const [armed, setArmed] = useState(false);
    useEffect(() => {
      if (!armed) return undefined;
      const t = setTimeout(() => setArmed(false), 4000);
      return () => clearTimeout(t);
    }, [armed]);
    return e('button', {
      className: className || 'btn-danger',
      onClick: () => (armed ? (setArmed(false), onConfirm()) : setArmed(true)),
    }, armed ? 'Confirmar?' : label);
  }

  function Chip({ on, onClick, children }) {
    return e('button', {
      type: 'button', onClick,
      className: cls('rounded-full px-3 py-1 text-xs ring-1 transition', on ? 'bg-violet-600 text-white ring-violet-600' : 'bg-white text-slate-600 ring-slate-300 hover:ring-violet-500'),
    }, (on ? '✓ ' : '') + children);
  }

  function Card({ className, children }) {
    return e('div', { className: cls('rounded-xl border border-slate-200 bg-white p-5 shadow-sm', className) }, children);
  }

  // ---------- painel ----------
  function StatsRow({ data }) {
    const cards = [
      ['Documentos', data.documents.length],
      ['Clientes', data.entities.filter((x) => x.kind === 'cliente').length],
      ['Concorrentes', data.entities.filter((x) => x.kind === 'concorrente').length],
      ['Vínculos', data.documents.reduce((n, d) => n + (d.entity_ids || []).length, 0)],
    ];
    return e('div', { className: 'grid grid-cols-2 gap-4 md:grid-cols-4' },
      cards.map(([label, value]) => e(Card, { key: label },
        e('p', { className: 'text-xs font-medium uppercase tracking-wide text-slate-500' }, label),
        e('p', { className: 'text-3xl font-bold text-violet-700' }, value))));
  }

  function EntityPanel({ data, run }) {
    const [kind, setKind] = useState('concorrente');
    const [name, setName] = useState('');
    const [domain, setDomain] = useState('');
    const add = (ev) => {
      ev.preventDefault();
      const n = name.trim();
      if (n.length < 2) return;
      run(() => Store.put('entities', newId(), { kind, name: n, domain: domain.trim(), created_at: new Date().toISOString() }), 'Cadastro criado.');
      setName(''); setDomain('');
    };
    const remove = (en) => run(async () => {
      for (const d of data.documents) {
        if ((d.entity_ids || []).includes(en.id)) await Store.put('documents', d.id, { ...d, entity_ids: d.entity_ids.filter((x) => x !== en.id) });
      }
      for (const r of data.reports) if (r.entity_id === en.id) await Store.del('reports', r.id);
      await Store.del('entities', en.id);
    }, 'Cadastro removido (documentos mantidos, relatórios do cadastro excluídos).');

    return e(Card, { className: 'space-y-4' },
      e('h2', { className: 'font-semibold text-slate-900' }, 'Clientes e concorrentes'),
      e('form', { onSubmit: add, className: 'space-y-3' },
        e('div', { className: 'flex gap-2' }, ['cliente', 'concorrente'].map((k) =>
          e('button', { type: 'button', key: k, onClick: () => setKind(k),
            className: cls('flex-1 rounded-lg py-1.5 text-sm font-medium', kind === k ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-600') }, k))),
        e('input', { className: 'input', required: true, value: name, onChange: (ev) => setName(ev.target.value), placeholder: 'Nome' }),
        e('input', { className: 'input', value: domain, onChange: (ev) => setDomain(ev.target.value), placeholder: 'domínio (opcional)' }),
        e('button', { className: 'btn w-full', disabled: name.trim().length < 2 }, 'Cadastrar')),
      e('ul', { className: 'divide-y divide-slate-100' },
        data.entities.map((en) => e('li', { key: en.id, className: 'flex items-center justify-between gap-2 py-2 text-sm' },
          e('div', { className: 'min-w-0' },
            e('p', { className: 'truncate font-medium' }, en.name),
            e('p', { className: 'truncate text-xs text-slate-500' }, en.kind + (en.domain ? ` · ${en.domain}` : ''))),
          e(ConfirmButton, { label: 'Remover', onConfirm: () => remove(en) }))),
        data.entities.length === 0 && e('li', { className: 'py-2 text-xs text-slate-400' }, 'Nenhum cadastro ainda.')));
  }

  function UploadForm({ data, run, onError }) {
    const [file, setFile] = useState(null);
    const [title, setTitle] = useState('');
    const [docType, setDocType] = useState('outro');
    const [tags, setTags] = useState('');
    const [sourceUrl, setSourceUrl] = useState('');
    const [entityIds, setEntityIds] = useState([]);
    const [inputKey, setInputKey] = useState(0);
    const [busy, setBusy] = useState(false);

    const toggle = (id) => setEntityIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

    const readFile = (f) => new Promise((resolve, reject) => {
      const ext = (f.name.split('.').pop() || '').toLowerCase();
      if (!TEXT_EXT.includes(ext)) return resolve({ text: '', note: 'Arquivo binário: gravado só como metadado (sem prévia de texto).' });
      const reader = new FileReader();
      reader.onload = () => resolve({ text: String(reader.result).slice(0, MAX_TEXT), note: '' });
      reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'));
      reader.readAsText(f);
    });

    const submit = async (ev) => {
      ev.preventDefault();
      if (!file) return onError('Escolha um arquivo.');
      if (file.size > MAX_FILE) return onError('Arquivo acima de 2 MB.');
      setBusy(true);
      try {
        const { text } = await readFile(file);
        const doc = {
          title: (title || file.name).trim().slice(0, 200), doc_type: DOC_TYPES.includes(docType) ? docType : 'outro',
          tags: parseTags(tags), original_name: file.name, mime: file.type || 'application/octet-stream', size: file.size,
          source_url: sourceUrl.trim().slice(0, 500) || null, content_text: text, entity_ids: entityIds, created_at: new Date().toISOString(),
        };
        await run(() => Store.put('documents', newId(), doc), 'Documento gravado.');
        setFile(null); setTitle(''); setTags(''); setSourceUrl(''); setEntityIds([]); setInputKey((k) => k + 1);
      } catch (err) {
        onError(err.message);
      } finally {
        setBusy(false);
      }
    };

    return e('form', { onSubmit: submit, className: 'space-y-4' },
      e('div', null,
        e('h2', { className: 'font-semibold text-slate-900' }, 'Upload de documento'),
        e('p', { className: 'text-xs text-slate-500' }, 'TXT, CSV, MD, JSON, HTML (até 2 MB). Outros tipos ficam só como metadado.')),
      e('input', { key: inputKey, type: 'file', required: true, onChange: (ev) => setFile(ev.target.files[0] || null), className: 'block w-full text-sm' }),
      e(Field, { label: 'Título' }, e('input', { className: 'input', value: title, onChange: (ev) => setTitle(ev.target.value), placeholder: 'Ex.: Tabela de preços Rival · abril' })),
      e('div', { className: 'grid grid-cols-2 gap-3' },
        e(Field, { label: 'Tipo' }, e('select', { className: 'input', value: docType, onChange: (ev) => setDocType(ev.target.value) }, DOC_TYPES.map((t) => e('option', { key: t, value: t }, t)))),
        e(Field, { label: 'Tags' }, e('input', { className: 'input', value: tags, onChange: (ev) => setTags(ev.target.value), placeholder: 'promo, cafe' }))),
      e(Field, { label: 'Fonte pública (URL, opcional)' }, e('input', { className: 'input', value: sourceUrl, onChange: (ev) => setSourceUrl(ev.target.value), placeholder: 'https://' })),
      e('div', null,
        e('p', { className: 'label' }, 'Vincular a'),
        data.entities.length === 0
          ? e('p', { className: 'text-xs text-slate-400' }, 'Cadastre clientes ou concorrentes para vincular.')
          : e('div', { className: 'flex flex-wrap gap-2' }, data.entities.map((en) => e(Chip, { key: en.id, on: entityIds.includes(en.id), onClick: () => toggle(en.id) }, en.name)))),
      e('button', { className: 'btn w-full', disabled: busy || !file }, busy ? 'Gravando…' : 'Gravar documento'));
  }

  function DocDetail({ id, data, run, onClose }) {
    const doc = data.documents.find((d) => d.id === id);
    const [title, setTitle] = useState(doc ? doc.title : '');
    const [tags, setTags] = useState(doc ? doc.tags || '' : '');
    const [docType, setDocType] = useState(doc ? doc.doc_type : 'outro');
    if (!doc) return null;
    const toggle = (entityId) => {
      const ids = doc.entity_ids || [];
      const next = ids.includes(entityId) ? ids.filter((x) => x !== entityId) : [...ids, entityId];
      run(() => Store.put('documents', doc.id, { ...doc, entity_ids: next }));
    };
    const save = (patch) => run(() => Store.put('documents', doc.id, { ...doc, ...patch }), 'Alterações gravadas.');
    return e('div', { className: 'fixed inset-0 z-50 flex justify-end bg-slate-900/30', onClick: onClose },
      e('aside', { onClick: (ev) => ev.stopPropagation(), className: 'flex h-full w-full max-w-xl flex-col gap-5 overflow-y-auto bg-white p-6 shadow-2xl' },
        e('div', { className: 'flex items-start justify-between gap-4' },
          e('div', null, e('p', { className: 'label' }, 'Documento'), e('h2', { className: 'text-xl font-semibold text-slate-900' }, doc.title)),
          e('button', { className: 'btn-ghost', onClick: onClose }, 'Fechar')),
        e('div', { className: 'grid gap-3' },
          e(Field, { label: 'Título' }, e('input', { className: 'input', value: title, onChange: (ev) => setTitle(ev.target.value) })),
          e('div', { className: 'grid grid-cols-2 gap-3' },
            e(Field, { label: 'Tipo' }, e('select', { className: 'input', value: docType, onChange: (ev) => setDocType(ev.target.value) }, DOC_TYPES.map((t) => e('option', { key: t, value: t }, t)))),
            e(Field, { label: 'Tags' }, e('input', { className: 'input', value: tags, onChange: (ev) => setTags(ev.target.value) }))),
          e('div', { className: 'flex gap-2' }, e('button', { className: 'btn', onClick: () => save({ title: title.trim() || doc.title, tags: parseTags(tags), doc_type: docType }) }, 'Salvar alterações'))),
        e('div', null,
          e('p', { className: 'label' }, 'Vinculado a'),
          e('div', { className: 'flex flex-wrap gap-2' }, data.entities.map((en) => e(Chip, { key: en.id, on: (doc.entity_ids || []).includes(en.id), onClick: () => toggle(en.id) }, en.name))),
          data.entities.length === 0 && e('p', { className: 'text-xs text-slate-400' }, 'Cadastre entidades no painel.')),
        e('div', null,
          e('p', { className: 'label' }, 'Prévia do conteúdo'), doc.doc_type === 'scan' && e(ScanSummary, { text: doc.content_text }),
          doc.content_text
            ? e('pre', { className: 'max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-xs text-slate-700' }, doc.content_text.slice(0, 5000))
            : e('p', { className: 'text-xs text-slate-400' }, 'Sem prévia de texto.')),
        e('dl', { className: 'grid grid-cols-2 gap-2 text-sm' },
          e('dt', { className: 'label' }, 'Arquivo'), e('dd', { className: 'truncate' }, doc.original_name || '—'),
          e('dt', { className: 'label' }, 'Fonte'), e('dd', { className: 'truncate' }, doc.source_url || '—'),
          e('dt', { className: 'label' }, 'Gravado em'), e('dd', null, fmtDate(doc.created_at))),
        e('div', { className: 'mt-auto flex justify-end border-t border-slate-100 pt-4' },
          e(ConfirmButton, { label: 'Excluir documento', onConfirm: () => run(async () => { await Store.del('documents', doc.id); onClose(); }, 'Documento excluído.') }))));
  }

  function DocTable({ data, onOpen }) {
    const [type, setType] = useState('');
    const [entityId, setEntityId] = useState('');
    const [q, setQ] = useState('');
    const rows = useMemo(() => {
      const term = q.trim().toLowerCase();
      return data.documents.filter((d) => {
        if (type && d.doc_type !== type) return false;
        if (entityId && !(d.entity_ids || []).includes(entityId)) return false;
        if (!term) return true;
        const names = (d.entity_ids || []).map((id) => (data.entities.find((x) => x.id === id) || {}).name || '').join(' ');
        return [d.title, d.tags, d.content_text, names].join(' ').toLowerCase().includes(term);
      });
    }, [data, type, entityId, q]);

    return e(Card, { className: 'space-y-4' },
      e('div', { className: 'flex flex-wrap items-end justify-between gap-3' },
        e('h2', { className: 'font-semibold text-slate-900' }, 'Documentos gravados'),
        e('div', { className: 'flex flex-wrap gap-2' },
          e('input', { className: 'input w-56', value: q, onChange: (ev) => setQ(ev.target.value), placeholder: 'Pesquisar título, tag, conteúdo…' }),
          e('select', { className: 'input w-40', value: type, onChange: (ev) => setType(ev.target.value) }, e('option', { value: '' }, 'Todos os tipos'), DOC_TYPES.map((t) => e('option', { key: t, value: t }, t))),
          e('select', { className: 'input w-48', value: entityId, onChange: (ev) => setEntityId(ev.target.value) }, e('option', { value: '' }, 'Todas as entidades'), data.entities.map((en) => e('option', { key: en.id, value: en.id }, en.name))))),
      e('div', { className: 'overflow-x-auto' },
        e('table', { className: 'min-w-full text-sm' },
          e('thead', { className: 'text-left text-xs uppercase tracking-wide text-slate-500' },
            e('tr', null, ['Título', 'Tipo', 'Tags', 'Vínculos', 'Gravado em'].map((h) => e('th', { key: h, className: 'py-2 pr-4' }, h)))),
          e('tbody', { className: 'divide-y divide-slate-100' },
            rows.map((d) => e('tr', { key: d.id, onClick: () => onOpen(d.id), className: 'cursor-pointer hover:bg-violet-50' },
              e('td', { className: 'py-2 pr-4 font-medium text-slate-900' }, d.title),
              e('td', { className: 'py-2 pr-4' }, e('span', { className: 'badge' }, d.doc_type)),
              e('td', { className: 'py-2 pr-4 text-slate-500' }, d.tags || '—'),
              e('td', { className: 'py-2 pr-4' }, (d.entity_ids || []).length),
              e('td', { className: 'py-2 pr-4 text-slate-500' }, fmtDate(d.created_at)))),
            rows.length === 0 && e('tr', null, e('td', { colSpan: 5, className: 'py-6 text-center text-slate-400' }, 'Nenhum documento com esses filtros.'))))));
  }

  function DemoSeed({ run }) {
    return e('button', { className: 'btn-ghost', onClick: () => run(seedDemo, 'Dados de demonstração criados.') }, 'Carregar dados de demonstração');
  }

  async function seedDemo() {
    const now = new Date().toISOString();
    const cliente = { id: newId(), kind: 'cliente', name: 'Cafeteria Aroma do Vale (demo)', domain: 'aromadovale.exemplo', created_at: now };
    const r1 = { id: newId(), kind: 'concorrente', name: 'Rival Forno Artesanal (demo)', domain: 'rivalforno.exemplo', created_at: now };
    const r2 = { id: newId(), kind: 'concorrente', name: 'Café Central Premium (demo)', domain: 'cafecentral.exemplo', created_at: now };
    for (const en of [cliente, r1, r2]) { const { id, ...body } = en; await Store.put('entities', id, body); }
    const snap = (over) => JSON.stringify({ url: 'https://aromadovale.exemplo', http_status: 200, title: 'Aroma do Vale · Cafés especiais', meta_description: '', h1: ['Cafés que despertam', 'Entrega em Curitiba'], links: 38, scripts: 14, imagens: 22, imagens_sem_alt: 9, ctas_detectados: ['assine o clube'], ...over }, null, 2);
    const docs = [
      { title: 'Snapshot do site · set/2026', doc_type: 'site', content_text: snap({}), source_url: 'https://aromadovale.exemplo', entity_ids: [cliente.id], created_at: '2026-09-30T10:00:00Z' },
      { title: 'Snapshot do site · nov/2026', doc_type: 'site', content_text: snap({ tempo_resposta_ms: 1260, meta_description: 'Cafés especiais torrados em Curitiba com entrega em 24h', h1: ['Cafés que despertam'], imagens_sem_alt: 4, ctas_detectados: ['assine o clube', 'fale conosco', 'comprar agora'] }), source_url: 'https://aromadovale.exemplo', entity_ids: [cliente.id], created_at: '2026-11-30T10:00:00Z' },
      { title: 'Snapshot do site · Rival Forno', doc_type: 'site', content_text: snap({ url: 'https://rivalforno.exemplo', tempo_resposta_ms: 640, meta_description: 'Pães e cafés artesanais', imagens_sem_alt: 0, ctas_detectados: ['comprar', 'assine'] }), source_url: 'https://rivalforno.exemplo', entity_ids: [r1.id], created_at: now },
      { title: 'Tabela de preços Rival · out/2026', doc_type: 'preco', tags: 'promo,assinatura', content_text: 'produto,preco,condicao\nCafé 250g,39.90,à vista\nAssinatura mensal,89.90,12 meses\nCombo café + pão,54.00,promo\n', original_name: 'precos-rival.csv', entity_ids: [r1.id], created_at: now },
      { title: 'Anúncios ativos · Café Central', doc_type: 'anuncio', tags: 'meta,ads', content_text: 'Campanha A: cafés de origem com frete grátis (ativa)\nCampanha B: kit degustação com 20% de desconto (ativa)\nCampanha C: assinatura trimestral (pausada)\n', entity_ids: [r2.id], created_at: now },
      { title: 'Reputação · Rival Forno (demo)', doc_type: 'reputacao', tags: 'reviews,reclame-aqui', content_text: 'Nota média 7,8 em 12 avaliações. Temas recorrentes: atraso na entrega, pães frescos, atendimento rápido.', entity_ids: [r1.id, cliente.id], created_at: now },
    ];
    for (const d of docs) await Store.put('documents', newId(), { tags: '', original_name: null, mime: 'text/plain', size: 0, source_url: null, ...d });
  }

  function PainelView({ data, run, onOpen, onError, onPresent }) {
    return e('div', { className: 'space-y-6' },
      e('div', { className: 'flex items-center justify-between' }, e(StatsRow, { data }), data.entities.length === 0 && e(DemoSeed, { run })),
      e('div', { className: 'grid gap-6 lg:grid-cols-3' },
        e('div', { className: 'space-y-6' },
          e(Card, null, e(UploadForm, { data, run, onError })),
          e(EntityPanel, { data, run })),
        e('div', { className: 'lg:col-span-2' }, e(DocTable, { data, onOpen }))),
      e(ScanPanel, { data, run, onError, onPresent }));
  }

  // ---------- relatórios (construtor) ----------
  function NewReport({ data, run }) {
    const [f, setF] = useState({ entity_id: '', tier: 'minimo', title: '', periodo: '' });
    const create = (ev) => {
      ev.preventDefault();
      const id = newId();
      const report = { entity_id: f.entity_id, title: f.title.trim(), tier: f.tier, periodo: f.periodo.trim(), sections: [], updated_at: new Date().toISOString() };
      run(() => Store.put('reports', id, report), 'Rascunho criado.');
      setF({ ...f, title: '' });
    };
    return e(Card, { className: 'space-y-3' },
      e('h2', { className: 'font-semibold text-slate-900' }, 'Novo relatório'),
      e('form', { onSubmit: create, className: 'space-y-3' },
        e('select', { className: 'input', required: true, value: f.entity_id, onChange: (ev) => setF({ ...f, entity_id: ev.target.value }) },
          e('option', { value: '' }, 'Cliente ou concorrente…'), data.entities.map((en) => e('option', { key: en.id, value: en.id }, `${en.name} (${en.kind})`))),
        e('select', { className: 'input', value: f.tier, onChange: (ev) => setF({ ...f, tier: ev.target.value }) }, TIERS.map((t) => e('option', { key: t, value: t }, TIER_LABEL[t]))),
        e('input', { className: 'input', required: true, minLength: 3, value: f.title, onChange: (ev) => setF({ ...f, title: ev.target.value }), placeholder: 'Título do relatório' }),
        e('input', { className: 'input', value: f.periodo, onChange: (ev) => setF({ ...f, periodo: ev.target.value }), placeholder: 'Período (ex.: Out–Dez/2026)' }),
        e('button', { className: 'btn w-full', disabled: !f.entity_id || f.title.trim().length < 3 }, 'Criar rascunho')));
  }

  const CONFIDENCE_OPTIONS = ['alta', 'media', 'baixa'];

  function SectionCard({ s, idx, count, data, report, update }) {
    const set = (patch) => update({ sections: report.sections.map((x, i) => (i === idx ? { ...x, ...patch } : x)) });
    const toggleIn = (key, id) => {
      const cur = s[key] || [];
      set({ [key]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] });
    };
    const move = (dir) => {
      const to = idx + dir;
      if (to < 0 || to >= count) return;
      const arr = [...report.sections];
      [arr[idx], arr[to]] = [arr[to], arr[idx]];
      update({ sections: arr });
    };
    const remove = () => update({ sections: report.sections.filter((_, i) => i !== idx) });
    const docs = docsOf(data, report.entity_id);
    const competitors = data.entities.filter((en) => en.kind === 'concorrente');
    const placeholder = s.type === 'plano' || s.type === 'cenarios' ? 'Uma ação por linha, começando com "- "' : 'Texto. Linhas com "- " viram lista.';

    return e(Card, { className: 'space-y-3' },
      e('div', { className: 'flex flex-wrap items-center gap-2' },
        e('span', { className: 'badge' }, SECTION_TYPES[s.type].label),
        e('input', { className: 'input min-w-0 flex-1', value: s.title, onChange: (ev) => set({ title: ev.target.value }) }),
        e('select', { className: 'input w-36', value: s.confianca, onChange: (ev) => set({ confianca: ev.target.value }) },
          CONFIDENCE_OPTIONS.map((c) => e('option', { key: c, value: c }, `confiança ${c}`))),
        e('button', { className: 'btn-ghost', onClick: () => move(-1), title: 'Subir' }, '↑'),
        e('button', { className: 'btn-ghost', onClick: () => move(1), title: 'Descer' }, '↓'),
        e(ConfirmButton, { label: 'Remover', onConfirm: remove })),
      TEXT_SECTIONS.includes(s.type) && e('textarea', { className: 'input min-h-[96px]', value: s.text, placeholder, onChange: (ev) => set({ text: ev.target.value }) }),
      DOC_SECTIONS.includes(s.type) && e('div', null,
        e('p', { className: 'label' }, s.type === 'diagnostico' || s.type === 'gargalos' ? 'Snapshot de site (escolha um)' : s.type === 'historico' ? 'Snapshots (em ordem)' : 'Documentos'),
        e('div', { className: 'flex flex-wrap gap-2' }, docs.map((d) => e(Chip, { key: d.id, on: (s.document_ids || []).includes(d.id), onClick: () => toggleIn('document_ids', d.id) }, `${d.title} · ${d.doc_type}`)),
          docs.length === 0 && e('p', { className: 'text-xs text-slate-400' }, 'Este cadastro não tem documentos vinculados.'))),
      s.type === 'concorrentes' && e('div', null,
        e('p', { className: 'label' }, 'Concorrentes incluídos'),
        e('div', { className: 'flex flex-wrap gap-2' }, competitors.map((c) => e(Chip, { key: c.id, on: (s.entity_ids || []).includes(c.id), onClick: () => toggleIn('entity_ids', c.id) }, c.name)),
          competitors.length === 0 && e('p', { className: 'text-xs text-slate-400' }, 'Cadastre concorrentes no painel.'))));
  }

  function ReportEditor({ data, report, run, types, onPreview }) {
    const [draft, setDraft] = useState(report);
    useEffect(() => setDraft(report), [report.id]); // troca de relatório
    const dirty = JSON.stringify(draft) !== JSON.stringify(report);
    const update = (patch) => setDraft((d) => ({ ...d, ...patch }));
    const allowed = (type) => tierAllows(draft.tier, type);
    const entity = data.entities.find((en) => en.id === draft.entity_id);

    const save = () => run(() => Store.put('reports', report.id, { ...draft, updated_at: new Date().toISOString() }), 'Relatório salvo.');
    const addSection = (type) => update({ sections: [...draft.sections, { id: newId(), type, title: SECTION_TYPES[type].label, confianca: 'alta', text: '', document_ids: [], entity_ids: [] }] });
    const applySuggestions = () => update({ sections: suggestSections(data, draft.entity_id, draft.tier) });
    // Trocar para um plano menor remove as seções que ele não comporta.
    const changeTier = (tier) => update({ tier, sections: draft.sections.filter((s) => tierAllows(tier, s.type)) });
    const remove = () => run(() => Store.del('reports', report.id), 'Relatório excluído.');
    const preview = () => onPreview({ html: renderReportBody(data, draft), copyText: fullReportHtml(data, draft) });

    return e('div', { className: 'space-y-4' },
      e(Card, { className: 'space-y-3' },
        e('div', { className: 'flex flex-wrap items-center justify-between gap-3' },
          e('div', { className: 'min-w-0 flex-1' },
            e('p', { className: 'label' }, `Relatório · ${entity ? entity.name : 'cadastro removido'}`),
            e('input', { className: 'w-full bg-transparent text-xl font-semibold text-slate-900 focus:outline-none', value: draft.title, onChange: (ev) => update({ title: ev.target.value }) })),
          e('span', { className: cls('badge', dirty && 'bg-amber-50 text-amber-700 ring-amber-300') }, dirty ? 'alterações não salvas' : 'salvo')),
        e('div', { className: 'grid gap-3 sm:grid-cols-2' },
          e(Field, { label: 'Plano' }, e('select', { className: 'input', value: draft.tier, onChange: (ev) => changeTier(ev.target.value) }, TIERS.map((t) => e('option', { key: t, value: t }, TIER_LABEL[t])))),
          e(Field, { label: 'Período' }, e('input', { className: 'input', value: draft.periodo, onChange: (ev) => update({ periodo: ev.target.value }) }))),
        e('div', { className: 'flex flex-wrap gap-2 border-t border-slate-100 pt-3' },
          e('button', { className: 'btn', onClick: save, disabled: !dirty }, 'Salvar'),
          e('button', { className: 'btn-ghost', onClick: applySuggestions }, 'Preencher com rascunho sugerido'),
          e('button', { className: 'btn-ghost', onClick: preview }, 'Visualizar / copiar HTML'),
          e('span', { className: 'ml-auto' }, e(ConfirmButton, { label: 'Excluir relatório', onConfirm: remove })))),
      draft.sections.map((s, idx) => e(SectionCard, { key: s.id, s, idx, count: draft.sections.length, data, report: draft, update })),
      e(Card, null,
        e('p', { className: 'label' }, 'Adicionar seção'),
        e('div', { className: 'flex flex-wrap gap-2' }, Object.entries(SECTION_TYPES).map(([type, meta]) =>
          e('button', { key: type, disabled: !allowed(type), onClick: () => addSection(type),
            className: 'rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-violet-500 disabled:cursor-not-allowed disabled:opacity-40' },
            `+ ${meta.label}${allowed(type) ? '' : ` (plano ${meta.tier})`}`)))),
      e('div', { className: 'flex justify-end' }, e('button', { className: 'btn', onClick: save, disabled: !dirty }, 'Salvar relatório')));
  }

  function RelatoriosView({ data, run, onPreview }) {
    const [openId, setOpenId] = useState(null);
    const report = data.reports.find((r) => r.id === openId) || null;
    return e('div', { className: 'grid gap-6 lg:grid-cols-3' },
      e('div', { className: 'space-y-6' },
        e(NewReport, { data, run }),
        e(Card, null,
          e('h2', { className: 'mb-3 font-semibold text-slate-900' }, 'Relatórios'),
          e('ul', { className: 'divide-y divide-slate-100' },
            data.reports.map((r) => {
              const en = data.entities.find((x) => x.id === r.entity_id);
              return e('li', { key: r.id },
                e('button', { onClick: () => setOpenId(r.id), className: cls('w-full py-2 text-left hover:bg-violet-50', openId === r.id && 'text-violet-700') },
                  e('p', { className: 'truncate text-sm font-medium' }, r.title),
                  e('p', { className: 'text-xs text-slate-500' }, `${en ? en.name : '—'} · ${TIER_LABEL[r.tier] || r.tier}`)));
            }),
            data.reports.length === 0 && e('li', { className: 'py-2 text-xs text-slate-400' }, 'Nenhum relatório ainda.')))),
      e('div', { className: 'lg:col-span-2' },
        report
          ? e(ReportEditor, { key: report.id, data, report, run, onPreview })
          : e(Card, { className: 'flex h-64 items-center justify-center text-sm text-slate-400' }, 'Crie ou abra um relatório para montar as seções.')));
  }

  function PreviewModal({ preview, onClose }) {
    const [note, setNote] = useState('');
    const copy = async () => {
      try {
        await navigator.clipboard.writeText(preview.copyText);
        setNote('HTML copiado. Cole num arquivo .html e abra no navegador para imprimir como PDF.');
      } catch (_) {
        setNote('Cópia bloqueada neste visualizador. Use o campo abaixo: selecione tudo e copie.');
      }
    };
    return e('div', { className: 'fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 p-6', onClick: onClose },
      e('div', { className: 'w-full max-w-4xl rounded-xl bg-white p-6 shadow-2xl', onClick: (ev) => ev.stopPropagation() },
        e('div', { className: 'mb-4 flex flex-wrap items-center justify-between gap-3' },
          e('p', { className: 'text-sm text-slate-500' }, 'Pré-visualização do relatório'),
          e('div', { className: 'flex gap-2' },
            e('button', { className: 'btn-ghost', onClick: copy }, 'Copiar HTML'),
            e('button', { className: 'btn-ghost', onClick: onClose }, 'Fechar'))),
        note && e('p', { className: 'mb-3 text-xs text-slate-500' }, note),
        e('div', { className: 'report-preview', dangerouslySetInnerHTML: { __html: preview.html } }),
        e('details', { className: 'mt-6' },
          e('summary', { className: 'cursor-pointer text-xs text-slate-500' }, 'HTML completo (para copiar)'),
          e('textarea', { readOnly: true, className: 'input mt-2 h-48 font-mono text-xs', value: preview.copyText, onFocus: (ev) => ev.target.select() }))));
  }

  // ---------- Instagram: registro manual de posts observados em perfis públicos ----------
  const IG_TYPES = ['foto', 'reels', 'carrossel', 'stories', 'outro'];
  const WEEKDAYS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const HOUR_BLOCKS = ['00–03', '03–06', '06–09', '09–12', '12–15', '15–18', '18–21', '21–24'];

  function igStats(list) {
    const n = list.length;
    if (!n) return null;
    const times = list.map((p) => new Date(p.posted_at).getTime()).filter((t) => Number.isFinite(t));
    const observedDays = times.length ? (Math.max(...times) - Math.min(...times)) / 86400000 : 0;
    const spanDays = Math.max(7, observedDays);
    const weeks = spanDays / 7;
    const eng = list.reduce((acc, p) => acc + (Number(p.curtidas) || 0) + (Number(p.comentarios) || 0), 0) / n;
    const grid = Array.from({ length: 7 }, () => Array(8).fill(0));
    const types = {};
    const byDay = Array(7).fill(0);
    for (const p of list) {
      const d = new Date(p.posted_at);
      if (!Number.isFinite(d.getTime())) continue;
      grid[d.getDay()][Math.floor(d.getHours() / 3)] += 1;
      byDay[d.getDay()] += 1;
      types[p.tipo] = (types[p.tipo] || 0) + 1;
    }
    const best = (arr) => arr.reduce((b, v, i) => (v > arr[b] ? i : b), 0);
    return {
      n, perWeek: n / weeks, eng, grid, types, byDay, observedDays,
      topDay: WEEKDAYS[best(byDay)], topBlock: HOUR_BLOCKS[best(grid.flat().slice(0, 8).map((_, i) => grid.reduce((s, row) => s + row[i], 0)))],
    };
  }

  const heatClass = (v, max) => {
    if (!v) return 'bg-slate-50 text-slate-300';
    const r = v / max;
    if (r <= 0.33) return 'bg-violet-100 text-violet-800';
    if (r <= 0.66) return 'bg-violet-300 text-violet-900';
    return 'bg-violet-600 text-white';
  };

  // Cartões de resumo: KPIs, mapa de calor e tipos de conteúdo.
  function IgKpis({ stats }) {
    const items = [['Posts registrados', stats.n], ['Posts por semana', stats.perWeek.toFixed(1)], ['Engajamento médio', Math.round(stats.eng)], ['Dia com mais posts', stats.topDay]];
    const kpi = ([label, value]) => e(Card, { key: label },
      e('p', { className: 'text-xs font-medium uppercase tracking-wide text-slate-500' }, label),
      e('p', { className: 'text-2xl font-bold text-violet-700' }, value));
    return e('div', { className: 'grid grid-cols-2 gap-4 md:grid-cols-4' }, items.map(kpi));
  }

  function IgHeatmap({ stats, title }) {
    const max = Math.max(1, ...stats.grid.flat());
    const head = e('tr', null, e('th', { className: 'p-1' }), HOUR_BLOCKS.map((h) => e('th', { key: h, className: 'p-1 font-normal text-slate-500' }, h)));
    const cell = (v, hi) => e('td', { key: hi, className: 'p-1' }, e('div', { className: cls('rounded-md px-2 py-2 font-semibold', heatClass(v, max)) }, v || ''));
    const row = (wd, di) => e('tr', { key: wd }, e('td', { className: 'p-1 pr-3 text-left font-medium text-slate-600' }, wd), stats.grid[di].map(cell));
    const table = e('table', { className: 'min-w-full text-center text-xs' }, e('thead', null, head), e('tbody', null, WEEKDAYS.map(row)));
    return e(Card, { className: 'space-y-3' },
      e('h3', { className: 'font-semibold text-slate-900' }, title || 'Quando publicam (dia × faixa de horário)'),
      e('div', { className: 'overflow-x-auto' }, table),
      e('p', { className: 'text-xs text-slate-500' }, `Faixa de horário mais usada: ${stats.topBlock}. Horários no fuso do seu navegador.`));
  }

  function IgTypes({ stats }) {
    const row = ([t, n]) => e('div', { key: t, className: 'flex items-center gap-3 text-sm' },
      e('span', { className: 'w-24' }, t),
      e('div', { className: 'h-3 flex-1 rounded bg-slate-100' }, e('div', { className: 'h-3 rounded bg-violet-500', style: { width: `${(n / stats.n) * 100}%` } })),
      e('span', { className: 'w-20 text-right text-xs text-slate-500' }, `${n} (${Math.round((n / stats.n) * 100)}%)`));
    return e(Card, { className: 'space-y-2' },
      e('h3', { className: 'font-semibold text-slate-900' }, 'Tipos de conteúdo'),
      Object.entries(stats.types).sort((a, b) => b[1] - a[1]).map(row));
  }

  // Orientações fixas e alerta automático de amostra pequena.
  function IgNotes({ stats }) {
    const small = stats && stats.observedDays < 14;
    return e('div', { className: 'space-y-3' },
      small && e('div', { className: 'rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800' },
        `Amostra pequena: os posts cobrem só ${Math.max(1, Math.round(stats.observedDays))} dia(s). A frequência por semana fica inflada e os horários podem não representar o padrão. Registre pelo menos 2 a 4 semanas.`),
      e('ul', { className: 'list-disc space-y-1 rounded-lg border border-slate-200 bg-white px-8 py-3 text-xs text-slate-600' },
        e('li', null, 'Registre pelo menos 2 a 4 semanas de posts. Com menos de 7 dias, a frequência por semana fica inflada.'),
        e('li', null, 'Os horários aparecem no fuso do seu navegador.'),
        e('li', null, 'Anote posts que você vê no perfil público. A coleta automática em massa viola os termos do Instagram, então a página não faz isso.')));
  }

  function IgSummary({ stats }) {
    return e('div', { className: 'space-y-6' }, e(IgKpis, { stats }), e(IgHeatmap, { stats }), e(IgTypes, { stats }));
  }

  function IgComparison({ byEntity }) {
    const heads = ['Cadastro', 'Tipo', 'Posts', 'Por semana', 'Engajamento médio', 'Dia mais usado', 'Faixa mais usada'];
    const td = (v) => e('td', { className: 'py-2 pr-3' }, v);
    const row = ({ en, st }) => e('tr', { key: en.id },
      e('td', { className: 'py-2 pr-3 font-medium' }, en.name), td(en.kind), td(st.n), td(st.perWeek.toFixed(1)), td(Math.round(st.eng)), td(st.topDay), td(st.topBlock));
    const table = e('table', { className: 'min-w-full text-sm' },
      e('thead', { className: 'text-left text-xs uppercase tracking-wide text-slate-500' }, e('tr', null, heads.map((h) => e('th', { key: h, className: 'py-2 pr-3' }, h)))),
      e('tbody', { className: 'divide-y divide-slate-100' }, byEntity.map(row)));
    return e(Card, { className: 'space-y-3' },
      e('h3', { className: 'font-semibold text-slate-900' }, 'Comparativo entre cadastros'),
      e('div', { className: 'overflow-x-auto' }, table));
  }

  // Mapas de calor de todos os cadastros lado a lado, para comparar horários.
  function IgGrid({ byEntity }) {
    return e('div', { className: 'space-y-3' },
      e('h3', { className: 'font-semibold text-slate-900' }, 'Horários de todos os cadastros, lado a lado'),
      e('div', { className: 'grid gap-4 lg:grid-cols-2' }, byEntity.map(({ en, st }) => e(IgHeatmap, { key: en.id, stats: st, title: `${en.name} (${en.kind})` }))));
  }

  function InstagramView({ data, run, onError, period, setPeriod }) {
    const today = new Date().toISOString().slice(0, 10);
    const [filter, setFilter] = useState('');
    const [f, setF] = useState({ entity_id: '', date: today, time: '12:00', tipo: 'foto', curtidas: '', comentarios: '', url: '', obs: '' });
    const posts = useMemo(() => data.posts.filter((p) => inPeriod(p.posted_at, period)), [data.posts, period]);
    const visible = useMemo(() => posts.filter((p) => !filter || p.entity_id === filter), [posts, filter]);
    const stats = useMemo(() => igStats(visible), [visible]);
    const byEntity = useMemo(() => data.entities
      .map((en) => ({ en, st: igStats(posts.filter((p) => p.entity_id === en.id)) }))
      .filter((x) => x.st), [data.entities, posts]);

    const save = (ev) => {
      ev.preventDefault();
      if (!f.entity_id) return onError('Escolha o cadastro.');
      const when = new Date(`${f.date}T${f.time}:00`);
      if (!Number.isFinite(when.getTime())) return onError('Data ou hora inválida.');
      run(() => Store.put('instagram_posts', newId(), {
        entity_id: f.entity_id, posted_at: when.toISOString(), tipo: f.tipo,
        curtidas: Math.max(0, Number(f.curtidas) || 0), comentarios: Math.max(0, Number(f.comentarios) || 0),
        url: f.url.trim().slice(0, 300), obs: f.obs.trim().slice(0, 300),
      }), 'Post registrado.');
      setF({ ...f, curtidas: '', comentarios: '', url: '', obs: '' });
    };

    const entityName = (id) => (data.entities.find((x) => x.id === id) || {}).name || '—';

    return e('div', { className: 'space-y-6' },
      e(Card, { className: 'space-y-4' },
        e('div', null,
          e('h2', { className: 'font-semibold text-slate-900' }, 'Registrar post observado'),
          e('p', { className: 'text-xs text-slate-500' }, 'Anote posts de perfis públicos (data, hora e engajamento visíveis). Não colete em massa: a coleta automática viola os termos do Instagram.')),
        e('form', { onSubmit: save, className: 'grid gap-3 md:grid-cols-4' },
          e(Field, { label: 'Cadastro' }, e('select', { className: 'input', value: f.entity_id, onChange: (ev) => setF({ ...f, entity_id: ev.target.value }) },
            e('option', { value: '' }, 'Escolha…'), data.entities.map((en) => e('option', { key: en.id, value: en.id }, `${en.name} (${en.kind})`)))),
          e(Field, { label: 'Data' }, e('input', { type: 'date', className: 'input', value: f.date, onChange: (ev) => setF({ ...f, date: ev.target.value }) })),
          e(Field, { label: 'Hora' }, e('input', { type: 'time', className: 'input', value: f.time, onChange: (ev) => setF({ ...f, time: ev.target.value }) })),
          e(Field, { label: 'Tipo' }, e('select', { className: 'input', value: f.tipo, onChange: (ev) => setF({ ...f, tipo: ev.target.value }) }, IG_TYPES.map((t) => e('option', { key: t, value: t }, t)))),
          e(Field, { label: 'Curtidas' }, e('input', { type: 'number', min: 0, className: 'input', value: f.curtidas, onChange: (ev) => setF({ ...f, curtidas: ev.target.value }) })),
          e(Field, { label: 'Comentários' }, e('input', { type: 'number', min: 0, className: 'input', value: f.comentarios, onChange: (ev) => setF({ ...f, comentarios: ev.target.value }) })),
          e(Field, { label: 'Link (opcional)' }, e('input', { className: 'input', value: f.url, onChange: (ev) => setF({ ...f, url: ev.target.value }), placeholder: 'https://www.instagram.com/p/…' })),
          e(Field, { label: 'Observação' }, e('input', { className: 'input', value: f.obs, onChange: (ev) => setF({ ...f, obs: ev.target.value }) })),
          e('div', { className: 'flex items-end' }, e('button', { className: 'btn w-full', disabled: !f.entity_id }, 'Registrar post'))),
      ),

      e(PeriodSelector, { period, setPeriod }),

      e('div', { className: 'flex flex-wrap items-center gap-3' },
        e('p', { className: 'label mb-0' }, 'Visualizar'),
        e('select', { className: 'input w-64', value: filter, onChange: (ev) => setFilter(ev.target.value) },
          e('option', { value: '' }, 'Todos os cadastros'), data.entities.map((en) => e('option', { key: en.id, value: en.id }, en.name)))),

      !stats && e(Card, { className: 'text-sm text-slate-500' }, 'Nenhum post registrado ainda para este filtro.'),

      e(IgNotes, { stats }),

      stats && e(IgSummary, { stats }),

      byEntity.length > 1 && !filter && e(IgComparison, { byEntity }),

      byEntity.length > 1 && !filter && e(IgGrid, { byEntity }),

      e(Card, { className: 'space-y-3' },
        e('h3', { className: 'font-semibold text-slate-900' }, 'Posts registrados'),
        e('ul', { className: 'divide-y divide-slate-100' }, visible.slice(0, 50).map((p) =>
          e('li', { key: p.id, className: 'flex flex-wrap items-center justify-between gap-2 py-2 text-sm' },
            e('div', null,
              e('span', { className: 'font-medium' }, entityName(p.entity_id)), ' · ',
              e('span', null, new Date(p.posted_at).toLocaleString('pt-BR')), ' · ',
              e('span', { className: 'badge' }, p.tipo), ' · ',
              e('span', { className: 'text-slate-600' }, `${p.curtidas || 0} curtidas, ${p.comentarios || 0} comentários`),
              p.obs && e('span', { className: 'text-slate-500' }, ` · ${p.obs}`)),
            e(ConfirmButton, { label: 'Excluir', onConfirm: () => run(() => Store.del('instagram_posts', p.id), 'Post removido.') }))),
        visible.length === 0 && e('li', { className: 'py-2 text-xs text-slate-400' }, 'Nenhum post.'))));
  }

  // ---------- período, análise do site e comparativo geral ----------
  const PERIODS = [{ v: 1, label: '1 mês' }, { v: 2, label: '2 meses' }, { v: 3, label: '3 meses' }, { v: 0, label: 'Tudo' }];
  const inPeriod = (iso, period) => {
    if (!period) return true;
    const t = new Date(iso).getTime();
    return Number.isFinite(t) && t >= Date.now() - period * 30 * 86400000;
  };

  function PeriodSelector({ period, setPeriod }) {
    const btn = (o) => e('button', {
      key: o.v, onClick: () => setPeriod(o.v),
      className: cls('rounded-lg px-3 py-1.5 text-sm font-medium ring-1 transition', period === o.v ? 'bg-violet-600 text-white ring-violet-600' : 'bg-white text-slate-600 ring-slate-300 hover:ring-violet-500'),
    }, o.label);
    return e('div', { className: 'flex flex-wrap items-center gap-2' },
      e('span', { className: 'text-xs font-medium uppercase tracking-wide text-slate-500' }, 'Período'), PERIODS.map(btn));
  }

  // Observações do site de um cadastro: scans (bloco site) e snapshots, dentro do período, da mais recente à mais antiga.
  function siteObservations(data, entityId, period) {
    const out = [];
    for (const d of docsOf(data, entityId)) {
      const scan = parseScan(d);
      const sig = scan ? scan.site : parseSnapshot(d);
      if (!sig) continue;
      const at = (scan && scan.scanned_at) || d.created_at;
      if (inPeriod(at, period)) out.push({ at, s: sig });
    }
    return out.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  }

  function SiteView({ data, period, setPeriod }) {
    const rows = data.entities.map((en) => ({ en, obs: siteObservations(data, en.id, period) }));
    const td = (v, bad) => e('td', { className: cls('py-2 pr-3', bad && 'font-semibold text-amber-700') }, v);
    const heads = ['Cadastro', 'Tipo', 'Resposta', 'CTAs', 'Imagens sem alt', 'Meta description', 'H1', 'Achados', 'Coleta'];

    const tableRow = ({ en, obs }) => {
      const first = [e('td', { key: 'n', className: 'py-2 pr-3 font-medium' }, en.name), e('td', { key: 'k', className: 'py-2 pr-3' }, en.kind)];
      if (!obs.length) return e('tr', { key: en.id }, ...first, e('td', { key: 'x', colSpan: 7, className: 'py-2 pr-3 text-xs text-slate-400' }, 'Sem coleta no período. Rode o scan.'));
      const s = obs[0].s;
      const ctas = (s.ctas_detectados || []).length;
      const cells = [
        td(`${s.tempo_resposta_ms} ms`, s.tempo_resposta_ms > 1000), td(ctas, ctas < 2),
        td(`${s.imagens_sem_alt}/${s.imagens}`, s.imagens_sem_alt > 0), td(s.meta_description ? 'sim' : 'não', !s.meta_description),
        td((s.h1 || []).length, (s.h1 || []).length !== 1), td(siteFindings(s).length), td(fmtDate(obs[0].at)),
      ].map((c, i) => React.cloneElement(c, { key: i }));
      return e('tr', { key: en.id }, ...first, ...cells);
    };

    const findingsCard = ({ en, obs }) => {
      const list = obs.length ? siteFindings(obs[0].s) : [];
      const body = !obs.length
        ? e('p', { className: 'text-xs text-slate-400' }, 'Sem coleta no período.')
        : list.length
          ? e('ol', { className: 'list-decimal space-y-2 pl-5 text-sm' }, list.map((f, i) => e('li', { key: i }, e('strong', null, f.texto), e('div', { className: 'text-xs text-slate-500' }, `Ação: ${f.acao}`))))
          : e('p', { className: 'text-sm text-emerald-700' }, 'Nenhum gargalo nas regras atuais.');
      return e(Card, { key: en.id, className: 'space-y-2' },
        e('div', { className: 'flex items-center gap-2' }, e('span', { className: 'font-semibold' }, en.name), e('span', { className: 'badge' }, en.kind)), body);
    };

    const evolution = rows.filter((r) => r.obs.length >= 2).map(({ en, obs }) => {
      const trs = [...obs].reverse().map((o, i) => e('tr', { key: i },
        td(fmtDate(o.at)), td(`${o.s.tempo_resposta_ms} ms`), td((o.s.ctas_detectados || []).length), td(o.s.imagens_sem_alt)));
      return e('div', { key: en.id },
        e('p', { className: 'mb-1 text-sm font-medium' }, en.name),
        e('table', { className: 'min-w-full text-sm' },
          e('thead', { className: 'text-left text-xs uppercase tracking-wide text-slate-500' }, e('tr', null, ['Coleta', 'Resposta', 'CTAs', 'Imagens sem alt'].map((h) => e('th', { key: h, className: 'py-1 pr-3' }, h)))),
          e('tbody', { className: 'divide-y divide-slate-100' }, trs)));
    });

    return e('div', { className: 'space-y-6' },
      e(PeriodSelector, { period, setPeriod }),
      data.entities.length === 0 && e(Card, { className: 'text-sm text-slate-500' }, 'Cadastre clientes e concorrentes para comparar os sites.'),
      data.entities.length > 0 && e(Card, { className: 'space-y-3' },
        e('h2', { className: 'font-semibold text-slate-900' }, 'Análise do site · todos lado a lado'),
        e('p', { className: 'text-xs text-slate-500' }, 'Última coleta de cada site no período. Em amarelo: pontos de atenção.'),
        e('div', { className: 'overflow-x-auto' }, e('table', { className: 'min-w-full text-sm' },
          e('thead', { className: 'text-left text-xs uppercase tracking-wide text-slate-500' }, e('tr', null, heads.map((h) => e('th', { key: h, className: 'py-2 pr-3' }, h)))),
          e('tbody', { className: 'divide-y divide-slate-100' }, rows.map(tableRow))))),
      data.entities.length > 0 && e('div', { className: 'grid gap-4 md:grid-cols-2 xl:grid-cols-3' }, rows.map(findingsCard)),
      evolution.length > 0 && e(Card, { className: 'space-y-4' }, e('h3', { className: 'font-semibold text-slate-900' }, 'Evolução no período'), evolution));
  }

  // Comparativo geral: Instagram, site e contatos de todos os cadastros numa tabela.
  function CompareView({ data, period, setPeriod }) {
    const rows = data.entities.map((en) => {
      const posts = data.posts.filter((p) => p.entity_id === en.id && inPeriod(p.posted_at, period));
      const obs = siteObservations(data, en.id, period);
      const scan = latestScanOf(data, en.id);
      return { en, ig: igStats(posts), site: obs.length ? obs[0].s : null, contacts: scan ? scanCounts(parseScan(scan)) : null };
    });
    const cols = [
      { label: 'Posts/semana', get: (r) => r.ig && r.ig.perWeek, fmt: (v) => v.toFixed(1), best: 'high' },
      { label: 'Engajamento médio', get: (r) => r.ig && r.ig.eng, fmt: (v) => Math.round(v), best: 'high' },
      { label: 'Resposta do site (ms)', get: (r) => r.site && r.site.tempo_resposta_ms, fmt: (v) => v, best: 'low' },
      { label: 'CTAs', get: (r) => r.site && (r.site.ctas_detectados || []).length, fmt: (v) => v, best: 'high' },
      { label: 'Imagens sem alt', get: (r) => r.site && r.site.imagens_sem_alt, fmt: (v) => v, best: 'low' },
      { label: 'Achados do site', get: (r) => (r.site ? siteFindings(r.site).length : null), fmt: (v) => v, best: 'low' },
      { label: 'Redes sociais', get: (r) => r.contacts && r.contacts.redes, fmt: (v) => v, best: 'high' },
      { label: 'WhatsApp', get: (r) => r.contacts && r.contacts.wa, fmt: (v) => v, best: 'high' },
      { label: 'E-mails', get: (r) => r.contacts && r.contacts.mails, fmt: (v) => v, best: 'high' },
      { label: 'Formulários', get: (r) => r.contacts && r.contacts.forms, fmt: (v) => v, best: 'high' },
    ];
    // melhor valor de cada coluna (só se houver pelo menos 2 cadastros com dado)
    const bestOf = cols.map((c) => {
      const vals = rows.map(c.get).filter((v) => v !== null && v !== undefined);
      if (vals.length < 2) return null;
      return c.best === 'high' ? Math.max(...vals) : Math.min(...vals);
    });
    const cell = (r, c, i) => {
      const v = c.get(r);
      const has = v !== null && v !== undefined;
      const isBest = has && bestOf[i] !== null && v === bestOf[i];
      return e('td', { key: c.label, className: cls('py-2 pr-3 text-center', isBest && 'rounded bg-emerald-50 font-semibold text-emerald-800', !has && 'text-slate-300') }, has ? c.fmt(v) : '—');
    };
    const row = (r) => e('tr', { key: r.en.id },
      e('td', { className: 'py-2 pr-3 font-medium' }, r.en.name),
      e('td', { className: 'py-2 pr-3' }, r.en.kind),
      ...cols.map((c, i) => cell(r, c, i)));

    return e('div', { className: 'space-y-6' },
      e(PeriodSelector, { period, setPeriod }),
      data.entities.length === 0
        ? e(Card, { className: 'text-sm text-slate-500' }, 'Cadastre clientes e concorrentes para comparar.')
        : e(Card, { className: 'space-y-3' },
          e('h2', { className: 'font-semibold text-slate-900' }, 'Comparativo geral · todos de uma vez'),
          e('p', { className: 'text-xs text-slate-500' }, 'Verde = melhor valor da coluna entre os cadastros (menor é melhor em resposta, imagens sem alt e achados). Instagram e site seguem o período; contatos usam o último scan.'),
          e('div', { className: 'overflow-x-auto' }, e('table', { className: 'min-w-full text-sm' },
            e('thead', { className: 'text-left text-xs uppercase tracking-wide text-slate-500' },
              e('tr', null, e('th', { className: 'py-2 pr-3' }, 'Cadastro'), e('th', { className: 'py-2 pr-3' }, 'Tipo'), ...cols.map((c) => e('th', { key: c.label, className: 'py-2 pr-3 text-center' }, c.label)))),
            e('tbody', { className: 'divide-y divide-slate-100' }, rows.map(row))))));
  }

  // ---------- app ----------
  function App() {
    const [storage, setStorage] = useState('carregando…');
    const [data, setData] = useState({ entities: [], documents: [], reports: [], posts: [] });
    const [view, setView] = useState('painel');
    const [presentIds, setPresentIds] = useState(null);
    const [period, setPeriod] = useState(3);
    const present = useCallback((ids) => { setPresentIds(ids); setView('apresentacao'); }, []);
    const [openDocId, setOpenDocId] = useState(null);
    const [preview, setPreview] = useState(null);
    const [msg, setMsg] = useState(null);

    const onError = useCallback((err) => setMsg({ type: 'err', text: (err && err.message) || String(err) }), []);
    const reload = useCallback(async () => {
      try { setData(await loadAll()); } catch (err) { onError(err); }
    }, [onError]);
    const run = useCallback(async (fn, ok) => {
      try {
        await fn();
        await reload();
        if (ok) setMsg({ type: 'ok', text: ok });
      } catch (err) { onError(err); }
    }, [reload, onError]);

    useEffect(() => {
      Store.init().then(setStorage).then(reload);
    }, [reload]);

    useEffect(() => {
      if (!msg) return undefined;
      const t = setTimeout(() => setMsg(null), 5000);
      return () => clearTimeout(t);
    }, [msg]);

    return e('div', { className: 'min-h-screen bg-slate-100 text-slate-800' },
      e('header', { className: 'bg-gradient-to-r from-violet-900 to-violet-600 text-white' },
        e('div', { className: 'mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-5' },
          e('div', null,
            e('p', { className: 'text-xs uppercase tracking-[0.2em] text-violet-100/70' }, 'Plano Máximo'),
            e('h1', { className: 'text-2xl font-bold' }, 'Inteligência de mercado · Dashboard')),
          e('div', { className: 'flex items-center gap-2' },
            [['painel', 'Painel'], ['relatorios', 'Relatórios'], ['apresentacao', 'Apresentação'], ['instagram', 'Instagram'], ['site', 'Análise do site'], ['comparativo', 'Comparativo']].map(([v, label]) =>
              e('button', { key: v, onClick: () => setView(v),
                className: cls('rounded-lg px-3 py-1.5 text-sm font-medium transition', view === v ? 'bg-white text-violet-700' : 'text-white hover:bg-white/10') }, label)),
            e('button', { className: 'rounded-lg px-3 py-1.5 text-sm font-medium text-white hover:bg-white/10', onClick: reload }, 'Atualizar')))),
      e('main', { className: 'mx-auto max-w-7xl space-y-4 px-6 py-6' },
        e('p', { className: 'text-xs text-slate-500' }, `Armazenamento: ${storage}`),
        msg && e('div', { className: cls('flex items-start justify-between rounded-lg border px-4 py-3 text-sm',
          msg.type === 'err' ? 'border-red-200 bg-red-50 text-red-700' : 'border-emerald-200 bg-emerald-50 text-emerald-800') },
          e('span', null, msg.text),
          e('button', { className: 'text-xs underline', onClick: () => setMsg(null) }, 'fechar')),
        view === 'painel' && e(PainelView, { data, run, onOpen: setOpenDocId, onError, onPresent: present }),
        view === 'apresentacao' && e(PresentationView, { data, ids: presentIds, onChoose: setPresentIds }),
        view === 'instagram' && e(InstagramView, { data, run, onError, period, setPeriod }),
        view === 'site' && e(SiteView, { data, period, setPeriod }),
        view === 'comparativo' && e(CompareView, { data, period, setPeriod }),
        view === 'relatorios' && e(RelatoriosView, { data, run, onPreview: setPreview })),
      openDocId && e(DocDetail, { id: openDocId, data, run, onClose: () => setOpenDocId(null) }),
      preview && e(PreviewModal, { preview, onClose: () => setPreview(null) }));
  }

  const root = document.getElementById('root');
  ReactDOM.createRoot ? ReactDOM.createRoot(root).render(e(App)) : ReactDOM.render(e(App), root);
})();
