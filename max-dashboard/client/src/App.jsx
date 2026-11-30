import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import Stats from './components/Stats.jsx';
import UploadForm from './components/UploadForm.jsx';
import EntityPanel from './components/EntityPanel.jsx';
import DocumentTable from './components/DocumentTable.jsx';
import DocumentDetail from './components/DocumentDetail.jsx';
import SearchPanel from './components/SearchPanel.jsx';
import ReportBuilder from './components/ReportBuilder.jsx';

export default function App() {
  const [stats, setStats] = useState(null);
  const [entities, setEntities] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [filters, setFilters] = useState({ type: '', entity_id: '' });
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState('');
  const [view, setView] = useState('painel');

  const refreshStats = useCallback(() => api.stats().then(setStats).catch((e) => setError(e.message)), []);
  const refreshEntities = useCallback(() => api.entities().then(setEntities).catch((e) => setError(e.message)), []);
  const refreshDocuments = useCallback(
    () => api.documents(filters).then(setDocuments).catch((e) => setError(e.message)),
    [filters],
  );

  const refreshAll = useCallback(() => {
    refreshStats();
    refreshEntities();
    refreshDocuments();
  }, [refreshStats, refreshEntities, refreshDocuments]);

  useEffect(() => {
    refreshStats();
    refreshEntities();
  }, [refreshStats, refreshEntities]);

  useEffect(() => {
    refreshDocuments();
  }, [refreshDocuments]);

  const changed = () => {
    refreshStats();
    refreshEntities();
    refreshDocuments();
  };

  return (
    <div className="min-h-screen">
      <header className="bg-gradient-to-r from-max-900 to-max-600 text-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-max-50/70">Plano Máximo</p>
            <h1 className="text-2xl font-bold">Inteligência de mercado · Dashboard</h1>
          </div>
          <div className="flex items-center gap-2">
            {[['painel', 'Painel'], ['relatorios', 'Relatórios']].map(([v, label]) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${view === v ? 'bg-white text-max-700' : 'text-white hover:bg-white/10'}`}
              >
                {label}
              </button>
            ))}
            <button className="btn-ghost text-white hover:bg-white/10" onClick={refreshAll}>
              Atualizar
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-6 py-6">
        {error && (
          <div className="flex items-start justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <span>{error}</span>
            <button className="btn-ghost text-red-700" onClick={() => setError('')}>Fechar</button>
          </div>
        )}

        {view === 'relatorios' && <ReportBuilder entities={entities} onError={setError} />}

        {view === 'painel' && <>
        <Stats stats={stats} />

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6">
            <UploadForm entities={entities} onDone={changed} onError={setError} />
            <EntityPanel entities={entities} onChange={changed} onError={setError} />
          </div>

          <div className="space-y-6 lg:col-span-2">
            <SearchPanel onOpen={setSelectedId} />
            <DocumentTable
              documents={documents}
              entities={entities}
              filters={filters}
              onFilters={setFilters}
              onOpen={setSelectedId}
              selectedId={selectedId}
            />
          </div>
        </div>
        </>}
      </main>

      {selectedId && (
        <DocumentDetail
          id={selectedId}
          entities={entities}
          onClose={() => setSelectedId(null)}
          onChange={changed}
          onError={setError}
        />
      )}
    </div>
  );
}
