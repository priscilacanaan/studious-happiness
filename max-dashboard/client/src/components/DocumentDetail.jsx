import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function DocumentDetail({ id, entities, onClose, onChange, onError }) {
  const [doc, setDoc] = useState(null);

  const load = () => api.document(id).then(setDoc).catch((e) => onError(e.message));

  useEffect(() => {
    setDoc(null);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const toggleLink = async (entityId, linked) => {
    try {
      if (linked) await api.unlink(id, entityId);
      else await api.link(id, entityId);
      await load();
      onChange();
    } catch (e) {
      onError(e.message);
    }
  };

  const remove = async () => {
    if (!window.confirm('Excluir este documento e o arquivo gravado?')) return;
    try {
      await api.deleteDocument(id);
      onChange();
      onClose();
    } catch (e) {
      onError(e.message);
    }
  };

  const linkedIds = new Set((doc?.entidades ?? []).map((e) => e.id));

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/30" onClick={onClose}>
      <aside
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-xl flex-col overflow-y-auto bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="label">Documento #{id}</p>
            <h2 className="text-xl font-semibold text-slate-900">{doc?.title ?? 'Carregando…'}</h2>
          </div>
          <button className="btn-ghost" onClick={onClose}>Fechar</button>
        </div>

        {doc && (
          <div className="mt-6 space-y-6">
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div><dt className="label">Tipo</dt><dd><span className="badge">{doc.doc_type}</span></dd></div>
              <div><dt className="label">Tags</dt><dd>{doc.tags || '—'}</dd></div>
              <div><dt className="label">Arquivo</dt><dd className="truncate">{doc.original_name || '—'}</dd></div>
              <div><dt className="label">Tamanho</dt><dd>{(doc.size / 1024).toFixed(1)} KB</dd></div>
              {doc.source_url && (
                <div className="col-span-2"><dt className="label">Fonte pública</dt><dd className="truncate text-max-700">{doc.source_url}</dd></div>
              )}
            </dl>

            <div>
              <p className="label">Vinculado a</p>
              <div className="flex flex-wrap gap-2">
                {entities.map((en) => {
                  const on = linkedIds.has(en.id);
                  return (
                    <button
                      key={en.id}
                      onClick={() => toggleLink(en.id, on)}
                      className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ${
                        on ? 'bg-max-600 text-white ring-max-600' : 'bg-white text-slate-600 ring-slate-300 hover:ring-max-500'
                      }`}
                    >
                      {on ? '✓ ' : '+ '}{en.name}
                    </button>
                  );
                })}
                {entities.length === 0 && <p className="text-xs text-slate-400">Cadastre entidades para vincular.</p>}
              </div>
            </div>

            <div>
              <p className="label">Prévia do conteúdo</p>
              {doc.preview ? (
                <pre className="max-h-80 overflow-auto whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-xs text-slate-700">{doc.preview}</pre>
              ) : (
                <p className="text-xs text-slate-400">Sem prévia de texto (binário ou snapshot sem conteúdo).</p>
              )}
            </div>

            <div className="flex gap-2 border-t border-slate-100 pt-4">
              {doc.original_name && (
                <a className="btn" href={api.fileUrl(id)}>Baixar arquivo</a>
              )}
              <button className="btn-danger ml-auto" onClick={remove}>Excluir</button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
