import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function SearchPanel({ onOpen }) {
  const [q, setQ] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  // Busca com debounce de 300 ms.
  useEffect(() => {
    if (q.trim().length < 2) {
      setResult(null);
      return undefined;
    }
    setLoading(true);
    const t = setTimeout(() => {
      api.search(q.trim())
        .then(setResult)
        .catch(() => setResult(null))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  const total = result ? result.documentos.length + result.entidades.length : 0;

  return (
    <section className="card space-y-3">
      <h2 className="font-semibold text-slate-900">Pesquisar</h2>
      <input
        className="input"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Busque por título, tag, conteúdo ou nome de concorrente…"
      />

      {loading && <p className="text-xs text-slate-400">Buscando…</p>}

      {result && !loading && (
        <div className="space-y-4 text-sm">
          <p className="text-xs text-slate-500">{total} resultado(s) para “{result.q}”</p>

          {result.documentos.length > 0 && (
            <div>
              <p className="label">Documentos</p>
              <ul className="space-y-2">
                {result.documentos.map((d) => (
                  <li key={d.id}>
                    <button onClick={() => onOpen(d.id)} className="w-full rounded-lg border border-slate-200 p-3 text-left hover:border-max-500">
                      <span className="font-medium text-slate-900">{d.title}</span>{' '}
                      <span className="badge">{d.doc_type}</span>
                      {d.trecho && <p className="mt-1 truncate text-xs text-slate-500">…{d.trecho}…</p>}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.entidades.length > 0 && (
            <div>
              <p className="label">Entidades</p>
              <ul className="flex flex-wrap gap-2">
                {result.entidades.map((en) => (
                  <li key={en.id} className="badge">{en.name} · {en.kind}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
