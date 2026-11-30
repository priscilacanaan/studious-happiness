import { useState } from 'react';

const TIERS = [
  { value: 'minimo', label: 'Mínimo (isca)' },
  { value: 'medio', label: 'Médio (trimestral)' },
  { value: 'maximo', label: 'Máximo (contínuo)' },
];
import { api } from '../api.js';

export default function EntityPanel({ entities, onChange, onError }) {
  const [kind, setKind] = useState('concorrente');
  const [name, setName] = useState('');
  const [domain, setDomain] = useState('');

  const create = async (e) => {
    e.preventDefault();
    try {
      await api.createEntity({ kind, name, domain });
      setName('');
      setDomain('');
      onChange();
    } catch (err) {
      onError(err.message);
    }
  };

  const openReport = (id, tier) => {
    window.open(`/api/entities/${id}/report?tier=${tier}`, '_blank', 'noopener');
  };

  const remove = async (id) => {
    if (!window.confirm('Remover este cadastro? Os documentos são mantidos.')) return;
    try {
      await api.deleteEntity(id);
      onChange();
    } catch (err) {
      onError(err.message);
    }
  };

  return (
    <section className="card space-y-4">
      <h2 className="font-semibold text-slate-900">Clientes e concorrentes</h2>

      <form onSubmit={create} className="space-y-3">
        <div className="flex gap-2">
          {['cliente', 'concorrente'].map((k) => (
            <button
              type="button"
              key={k}
              onClick={() => setKind(k)}
              className={`flex-1 rounded-lg py-1.5 text-sm font-medium ${kind === k ? 'bg-max-600 text-white' : 'bg-slate-100 text-slate-600'}`}
            >
              {k}
            </button>
          ))}
        </div>
        <input className="input" required minLength={2} value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome" />
        <input className="input" value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="domínio (opcional) ex.: rival.com.br" />
        <button className="btn w-full" disabled={!name.trim()}>Cadastrar</button>
      </form>

      <ul className="divide-y divide-slate-100">
        {entities.map((en) => (
          <li key={en.id} className="flex items-center justify-between py-2 text-sm">
            <div className="min-w-0">
              <p className="truncate font-medium">{en.name}</p>
              <p className="truncate text-xs text-slate-500">{en.kind}{en.domain ? ` · ${en.domain}` : ''}</p>
            </div>
            <div className="flex items-center gap-1">
              <select className="rounded-md border border-slate-300 px-1 py-1 text-xs" defaultValue="minimo" id={`tier-${en.id}`}>
                {TIERS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
              <button className="btn-ghost" onClick={() => openReport(en.id, document.getElementById(`tier-${en.id}`).value)}>Relatório</button>
              <button className="btn-danger" onClick={() => remove(en.id)}>Remover</button>
            </div>
          </li>
        ))}
        {entities.length === 0 && <li className="py-2 text-xs text-slate-400">Nenhum cadastro ainda.</li>}
      </ul>
    </section>
  );
}
