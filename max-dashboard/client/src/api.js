/** Cliente HTTP mínimo para a API do MÁXIMO. */
async function request(path, { method = 'GET', body, form } = {}) {
  const init = { method, headers: {} };
  if (form) {
    init.body = form;
  } else if (body !== undefined) {
    init.headers['Content-Type'] = 'application/json';
    init.body = JSON.stringify(body);
  }
  const res = await fetch(`/api${path}`, init);
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Erro ${res.status}`);
  return data;
}

export const api = {
  stats: () => request('/stats'),
  entities: (kind) => request(`/entities${kind ? `?kind=${kind}` : ''}`),
  createEntity: (payload) => request('/entities', { method: 'POST', body: payload }),
  deleteEntity: (id) => request(`/entities/${id}`, { method: 'DELETE' }),
  documents: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v)).toString();
    return request(`/documents${qs ? `?${qs}` : ''}`);
  },
  document: (id) => request(`/documents/${id}`),
  uploadDocument: (form) => request('/documents', { method: 'POST', form }),
  updateDocument: (id, payload) => request(`/documents/${id}`, { method: 'PATCH', body: payload }),
  deleteDocument: (id) => request(`/documents/${id}`, { method: 'DELETE' }),
  link: (documentId, entityId) => request('/links', { method: 'POST', body: { document_id: documentId, entity_id: entityId } }),
  unlink: (documentId, entityId) => request(`/links?document_id=${documentId}&entity_id=${entityId}`, { method: 'DELETE' }),
  search: (q) => request(`/search?q=${encodeURIComponent(q)}`),
  fileUrl: (id) => `/api/documents/${id}/file`,
  reports: (entityId) => request(`/reports${entityId ? `?entity_id=${entityId}` : ''}`),
  report: (id) => request(`/reports/${id}`),
  createReport: (payload) => request('/reports', { method: 'POST', body: payload }),
  updateReport: (id, payload) => request(`/reports/${id}`, { method: 'PATCH', body: payload }),
  deleteReport: (id) => request(`/reports/${id}`, { method: 'DELETE' }),
  suggestions: (entityId, tier) => request(`/entities/${entityId}/suggestions?tier=${tier}`),
  sectionTypes: () => request('/section-types'),
  reportHtmlUrl: (id) => `/api/reports/${id}/html`,
};

export const DOC_TYPES = ['relatorio', 'anuncio', 'concorrente', 'site', 'reputacao', 'preco', 'tendencia', 'snapshot', 'outro'];
