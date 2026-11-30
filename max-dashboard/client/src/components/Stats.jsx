const CARDS = [
  { key: 'documentos', label: 'Documentos' },
  { key: 'clientes', label: 'Clientes' },
  { key: 'concorrentes', label: 'Concorrentes' },
  { key: 'vinculos', label: 'Vínculos' },
];

export default function Stats({ stats }) {
  return (
    <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {CARDS.map((c) => (
        <div key={c.key} className="card">
          <p className="label">{c.label}</p>
          <p className="text-3xl font-bold text-max-700">{stats ? stats[c.key] : '—'}</p>
        </div>
      ))}
    </section>
  );
}
