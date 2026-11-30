import { useState } from 'react';
import { api, DOC_TYPES } from '../api.js';

export default function UploadForm({ entities, onDone, onError }) {
  const [file, setFile] = useState(null);
  const [title, setTitle] = useState('');
  const [docType, setDocType] = useState('outro');
  const [tags, setTags] = useState('');
  const [entityIds, setEntityIds] = useState([]);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState(0);

  const toggle = (id) =>
    setEntityIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  const submit = async (e) => {
    e.preventDefault();
    if (!file) return onError('Escolha um arquivo.');
    const form = new FormData();
    form.append('file', file);
    form.append('title', title || file.name);
    form.append('doc_type', docType);
    form.append('tags', tags);
    entityIds.forEach((id) => form.append('entity_ids', String(id)));
    setBusy(true);
    try {
      await api.uploadDocument(form);
      setFile(null);
      setTitle('');
      setTags('');
      setEntityIds([]);
      setInput((n) => n + 1); // reseta o input de arquivo
      onDone();
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="card space-y-4">
      <div>
        <h2 className="font-semibold text-slate-900">Upload de documento</h2>
        <p className="text-xs text-slate-500">PDF, TXT, CSV, MD, JSON, HTML, PNG ou JPG · até 15 MB</p>
      </div>

      <input
        key={input}
        type="file"
        required
        accept=".pdf,.txt,.csv,.md,.json,.html,.png,.jpg,.jpeg"
        onChange={(e) => setFile(e.target.files[0] ?? null)}
        className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-max-50 file:px-3 file:py-2 file:font-medium file:text-max-700 hover:file:bg-max-500/10"
      />

      <div>
        <label className="label" htmlFor="title">Título</label>
        <input id="title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex.: Tabela de preços Rival · abril" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="doc_type">Tipo</label>
          <select id="doc_type" className="input" value={docType} onChange={(e) => setDocType(e.target.value)}>
            {DOC_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="tags">Tags</label>
          <input id="tags" className="input" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="promo, cafe" />
        </div>
      </div>

      <div>
        <p className="label">Vincular a</p>
        {entities.length === 0 ? (
          <p className="text-xs text-slate-400">Cadastre clientes ou concorrentes abaixo para vincular.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {entities.map((en) => {
              const on = entityIds.includes(en.id);
              return (
                <button
                  type="button"
                  key={en.id}
                  onClick={() => toggle(en.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium ring-1 transition ${
                    on ? 'bg-max-600 text-white ring-max-600' : 'bg-white text-slate-600 ring-slate-300 hover:ring-max-500'
                  }`}
                >
                  {en.name}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <button className="btn w-full" disabled={busy || !file}>
        {busy ? 'Enviando…' : 'Gravar documento'}
      </button>
    </form>
  );
}
