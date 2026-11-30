import { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';

const TIER_OPTIONS = [
  { value: 'minimo', label: 'Mínimo (isca)' },
  { value: 'medio', label: 'Médio (trimestral)' },
  { value: 'maximo', label: 'Máximo (contínuo)' },
];
const TIER_ORDER = ['minimo', 'medio', 'maximo'];
const DOC_SECTIONS = ['diagnostico', 'gargalos', 'documentos', 'historico'];
const TEXT_SECTIONS = ['resumo', 'texto', 'plano', 'cenarios'];
const newId = () => `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export default function ReportBuilder({ entities, onError }) {
  const [types, setTypes] = useState(null);
  const [reports, setReports] = useState([]);
  const [openId, setOpenId] = useState(null);
  const [report, setReport] = useState(null); // edição local
  const [saved, setSaved] = useState(true);
  const [docs, setDocs] = useState([]);
  const [busy, setBusy] = useState(false);
  const [newForm, setNewForm] = useState({ entity_id: '', tier: 'minimo', title: '', periodo: '' });
  const competitors = entities.filter((e) => e.kind === 'concorrente');
  const clients = entities.filter((e) => e.kind === 'cliente');

  const loadList = () => api.reports().then(setReports).catch((e) => onError(e.message));
  useEffect(() => {
    api.sectionTypes().then(setTypes).catch((e) => onError(e.message));
    loadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!openId) { setReport(null); return; }
    api.report(openId).then((r) => { setReport(r); setSaved(true); }).catch((e) => onError(e.message));
  }, [openId, onError]);

  useEffect(() => {
    if (!report?.entity_id) return;
    api.documents({ entity_id: report.entity_id }).then(setDocs).catch((e) => onError(e.message));
  }, [report?.entity_id, onError]);

  const allowed = (type) => types && TIER_ORDER.indexOf(report?.tier) >= TIER_ORDER.indexOf(types.types[type].tier);

  const update = (patch) => {
    setReport((r) => ({ ...r, ...patch }));
    setSaved(false);
  };

  const setSection = (idx, patch) =>
    update({ sections: report.sections.map((s, i) => (i === idx ? { ...s, ...patch } : s)) });

  const toggleIn = (idx, key, id) => {
    const cur = report.sections[idx][key] ?? [];
    setSection(idx, { [key]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] });
  };

  const move = (idx, dir) => {
    const to = idx + dir;
    if (to < 0 || to >= report.sections.length) return;
    const arr = [...report.sections];
    [arr[idx], arr[to]] = [arr[to], arr[idx]];
    update({ sections: arr });
  };

  const addSection = (type) => {
    update({
      sections: [...report.sections, {
        id: newId(), type, title: types.types[type].label, confianca: 'alta', text: '', document_ids: [], entity_ids: [],
      }],
    });
  };

  const removeSection = (idx) => update({ sections: report.sections.filter((_, i) => i !== idx) });

  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await api.createReport({ ...newForm, entity_id: Number(newForm.entity_id), sections: [] });
      setNewForm({ ...newForm, title: '' });
      await loadList();
      setOpenId(r.id);
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    try {
      const r = await api.updateReport(report.id, {
        title: report.title, tier: report.tier, periodo: report.periodo, sections: report.sections,
      });
      setReport(r);
      setSaved(true);
      loadList();
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const applySuggestions = async () => {
    if (report.sections.length && !window.confirm('Substituir as seções atuais pelo rascunho sugerido?')) return;
    try {
      const data = await api.suggestions(report.entity_id, report.tier);
      update({ sections: data.sections });
    } catch (err) {
      onError(err.message);
    }
  };

  const remove = async () => {
    if (!window.confirm('Excluir este relatório?')) return;
    try {
      await api.deleteReport(report.id);
      setOpenId(null);
      loadList();
    } catch (err) {
      onError(err.message);
    }
  };

  const tierChanged = (tier) => {
    const incompatible = report.sections.filter((s) => TIER_ORDER.indexOf(tier) < TIER_ORDER.indexOf(types.types[s.type].tier));
    if (incompatible.length && !window.confirm(`${incompatible.length} seção(ões) não existem no plano ${tier} e serão removidas. Continuar?`)) return;
    update({ tier, sections: report.sections.filter((s) => !incompatible.includes(s)) });
  };

  const docLabel = (d) => `${d.title} · ${d.doc_type}`;
  const docOptions = useMemo(() => docs, [docs]);

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6">
        <form onSubmit={create} className="card space-y-3">
          <h2 className="font-semibold text-slate-900">Novo relatório</h2>
          <select className="input" required value={newForm.entity_id} onChange={(e) => setNewForm({ ...newForm, entity_id: e.target.value })}>
            <option value="">Cliente ou concorrente…</option>
            {entities.map((en) => <option key={en.id} value={en.id}>{en.name} ({en.kind})</option>)}
          </select>
          <select className="input" value={newForm.tier} onChange={(e) => setNewForm({ ...newForm, tier: e.target.value })}>
            {TIER_OPTIONS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </select>
          <input className="input" required minLength={3} value={newForm.title} onChange={(e) => setNewForm({ ...newForm, title: e.target.value })} placeholder="Título do relatório" />
          <input className="input" value={newForm.periodo} onChange={(e) => setNewForm({ ...newForm, periodo: e.target.value })} placeholder="Período (ex.: Out–Dez/2026)" />
          <button className="btn w-full" disabled={busy || !newForm.entity_id}>Criar rascunho</button>
          {entities.length === 0 && <p className="text-xs text-slate-400">Cadastre um cliente ou concorrente no Painel primeiro.</p>}
          {entities.length > 0 && clients.length === 0 && <p className="text-xs text-slate-400">Dica: relatórios costumam ser de um cliente; concorrentes servem de base para o mapa competitivo.</p>}
        </form>

        <section className="card">
          <h2 className="mb-3 font-semibold text-slate-900">Relatórios</h2>
          <ul className="divide-y divide-slate-100">
            {reports.map((r) => (
              <li key={r.id}>
                <button onClick={() => setOpenId(r.id)} className={`w-full py-2 text-left hover:bg-max-50 ${openId === r.id ? 'text-max-700' : ''}`}>
                  <p className="truncate text-sm font-medium">{r.title}</p>
                  <p className="text-xs text-slate-500">{r.entity_name} · {r.tier}</p>
                </button>
              </li>
            ))}
            {reports.length === 0 && <li className="py-2 text-xs text-slate-400">Nenhum relatório ainda.</li>}
          </ul>
        </section>
      </div>

      <div className="lg:col-span-2">
        {!report && (
          <div className="card flex h-64 items-center justify-center text-sm text-slate-400">
            Crie ou abra um relatório para montar as seções.
          </div>
        )}

        {report && types && (
          <div className="space-y-4">
            <div className="card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="label">Relatório · {report.entity_name}</p>
                  <input className="w-full bg-transparent text-xl font-semibold text-slate-900 focus:outline-none" value={report.title} onChange={(e) => update({ title: e.target.value })} />
                </div>
                <span className={`badge ${saved ? '' : 'bg-amber-50 text-amber-700 ring-amber-300'}`}>{saved ? 'salvo' : 'alterações não salvas'}</span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label">Plano</label>
                  <select className="input" value={report.tier} onChange={(e) => tierChanged(e.target.value)}>
                    {TIER_OPTIONS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Período</label>
                  <input className="input" value={report.periodo} onChange={(e) => update({ periodo: e.target.value })} />
                </div>
              </div>
              <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                <button className="btn" onClick={save} disabled={busy || saved}>Salvar</button>
                <button className="btn-ghost" onClick={applySuggestions}>Preencher com rascunho sugerido</button>
                <a className="btn-ghost" href={api.reportHtmlUrl(report.id)} target="_blank" rel="noreferrer">Visualizar / PDF</a>
                <button className="btn-danger ml-auto" onClick={remove}>Excluir</button>
              </div>
            </div>

            {report.sections.map((s, idx) => {
              const meta = types.types[s.type];
              return (
                <div key={s.id} className="card space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="badge">{meta.label}</span>
                    <input className="input flex-1" value={s.title} onChange={(e) => setSection(idx, { title: e.target.value })} />
                    <select className="input w-28" value={s.confianca} onChange={(e) => setSection(idx, { confianca: e.target.value })}>
                      {types.confidence.map((c) => <option key={c} value={c}>confiança {c}</option>)}
                    </select>
                    <button className="btn-ghost" onClick={() => move(idx, -1)} title="Subir">↑</button>
                    <button className="btn-ghost" onClick={() => move(idx, 1)} title="Descer">↓</button>
                    <button className="btn-danger" onClick={() => removeSection(idx)}>Remover</button>
                  </div>

                  {(TEXT_SECTIONS.includes(s.type) || s.type === 'gargalos' || s.type === 'concorrentes') && (
                    <textarea
                      className="input min-h-[96px]"
                      value={s.text}
                      onChange={(e) => setSection(idx, { text: e.target.value })}
                      placeholder={s.type === 'plano' || s.type === 'cenarios' ? 'Uma ação por linha, começando com "- ". Ex.: - Testar CTA no topo' : 'Escreva o texto. Linhas com "- " viram lista.'}
                    />
                  )}

                  {DOC_SECTIONS.includes(s.type) && (
                    <div>
                      <p className="label">Documentos {s.type === 'diagnostico' || s.type === 'gargalos' ? '(escolha um snapshot de site)' : s.type === 'historico' ? '(snapshots em ordem)' : ''}</p>
                      <div className="flex flex-wrap gap-2">
                        {docOptions.map((d) => {
                          const on = (s.document_ids ?? []).includes(d.id);
                          return (
                            <button key={d.id} type="button" onClick={() => toggleIn(idx, 'document_ids', d.id)}
                              className={`rounded-full px-3 py-1 text-xs ring-1 ${on ? 'bg-max-600 text-white ring-max-600' : 'bg-white text-slate-600 ring-slate-300'}`}>
                              {on ? '✓ ' : ''}{docLabel(d)}
                            </button>
                          );
                        })}
                        {docOptions.length === 0 && <p className="text-xs text-slate-400">Este cadastro não tem documentos vinculados. Vincule no Painel.</p>}
                      </div>
                    </div>
                  )}

                  {s.type === 'concorrentes' && (
                    <div>
                      <p className="label">Concorrentes incluídos</p>
                      <div className="flex flex-wrap gap-2">
                        {competitors.map((c) => {
                          const on = (s.entity_ids ?? []).includes(c.id);
                          return (
                            <button key={c.id} type="button" onClick={() => toggleIn(idx, 'entity_ids', c.id)}
                              className={`rounded-full px-3 py-1 text-xs ring-1 ${on ? 'bg-max-600 text-white ring-max-600' : 'bg-white text-slate-600 ring-slate-300'}`}>
                              {on ? '✓ ' : ''}{c.name}
                            </button>
                          );
                        })}
                        {competitors.length === 0 && <p className="text-xs text-slate-400">Cadastre concorrentes no Painel.</p>}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            <div className="card">
              <p className="label">Adicionar seção</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(types.types).map(([type, meta]) => (
                  <button key={type} disabled={!allowed(type)} onClick={() => addSection(type)}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-max-500 disabled:cursor-not-allowed disabled:opacity-40">
                    + {meta.label}{!allowed(type) ? ` (plano ${meta.tier})` : ''}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button className="btn" onClick={save} disabled={busy || saved}>{busy ? 'Salvando…' : 'Salvar relatório'}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
