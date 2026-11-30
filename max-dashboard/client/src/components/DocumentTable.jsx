import { DOC_TYPES } from '../api.js';

export default function DocumentTable({ documents, entities, filters, onFilters, onOpen, selectedId }) {
  return (
    <section className="card space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="font-semibold text-slate-900">Documentos gravados</h2>
        <div className="flex gap-2">
          <select className="input w-40" value={filters.type} onChange={(e) => onFilters({ ...filters, type: e.target.value })}>
            <option value="">Todos os tipos</option>
            {DOC_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select className="input w-48" value={filters.entity_id} onChange={(e) => onFilters({ ...filters, entity_id: e.target.value })}>
            <option value="">Todas as entidades</option>
            {entities.map((en) => <option key={en.id} value={en.id}>{en.name}</option>)}
          </select>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="py-2 pr-4">Título</th>
              <th className="py-2 pr-4">Tipo</th>
              <th className="py-2 pr-4">Tags</th>
              <th className="py-2 pr-4">Vínculos</th>
              <th className="py-2 pr-4">Gravado em</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {documents.map((d) => (
              <tr
                key={d.id}
                onClick={() => onOpen(d.id)}
                className={`cursor-pointer hover:bg-max-50 ${selectedId === d.id ? 'bg-max-50' : ''}`}
              >
                <td className="py-2 pr-4 font-medium text-slate-900">{d.title}</td>
                <td className="py-2 pr-4"><span className="badge">{d.doc_type}</span></td>
                <td className="py-2 pr-4 text-slate-500">{d.tags || '—'}</td>
                <td className="py-2 pr-4">{d.vinculos}</td>
                <td className="py-2 pr-4 text-slate-500">{new Date(d.created_at.replace(' ', 'T') + 'Z').toLocaleString('pt-BR')}</td>
              </tr>
            ))}
            {documents.length === 0 && (
              <tr><td colSpan={5} className="py-6 text-center text-slate-400">Nenhum documento com esses filtros.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
