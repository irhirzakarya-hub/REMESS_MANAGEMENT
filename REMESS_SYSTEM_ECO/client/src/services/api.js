const API_BASE = '/api';

async function request(endpoint, options = {}) {
  const res = await fetch(`${API_BASE}${endpoint}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Erreur serveur' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

const api = {
  // Auth
  getUsers: () => request('/users'),
  login: (userId) => request('/auth/login', { method: 'POST', body: JSON.stringify({ userId }) }),

  // Dashboard
  getDashboard: () => request('/dashboard'),

  // Projects
  getProjects: () => request('/projects'),
  getProject: (id) => request(`/projects/${id}`),
  createProject: (data) => request('/projects', { method: 'POST', body: JSON.stringify(data) }),
  updateProject: (id, data) => request(`/projects/${id}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Budget Lines
  getBudgetLines: (projetId) => request(`/budget-lines?projet_id=${projetId}`),
  createBudgetLine: (data) => request('/budget-lines', { method: 'POST', body: JSON.stringify(data) }),
  updateBudgetLine: (id, data) => request(`/budget-lines/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteBudgetLine: (id) => request(`/budget-lines/${id}`, { method: 'DELETE' }),

  // Journals
  getJournal: (type, projetId) => request(`/journal/${type}/${projetId}`),
  addOperation: (type, projetId, data) => request(`/journal/${type}/${projetId}`, { method: 'POST', body: JSON.stringify(data) }),
  updateOperation: (type, projetId, opId, data) => request(`/journal/${type}/${projetId}/${opId}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteOperation: (type, projetId, opId, userId) => request(`/journal/${type}/${projetId}/${opId}?user_id=${userId}`, { method: 'DELETE' }),
  validateOperation: (type, projetId, opId, userId) => request(`/journal/${type}/${projetId}/${opId}/validate`, { method: 'PUT', body: JSON.stringify({ user_id: userId }) }),
  rejectOperation: (type, projetId, opId, userId, motif) => request(`/journal/${type}/${projetId}/${opId}/reject`, { method: 'PUT', body: JSON.stringify({ user_id: userId, motif }) }),

  // Documents
  getDocuments: (projetId) => request(`/documents?projet_id=${projetId}`),
  getDocumentsByOperation: (opId) => request(`/documents?operation_id=${opId}`),
  createDocument: (data) => request('/documents', { method: 'POST', body: JSON.stringify(data) }),
  updateDocument: (id, data) => request(`/documents/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deleteDocument: (id) => request(`/documents/${id}`, { method: 'DELETE' }),

  // Comptabilité
  getBalance: (projetId) => request(`/comptabilite/balance${projetId ? `?projet_id=${projetId}` : ''}`),
  getGrandLivre: (projetId, compte) => request(`/comptabilite/grand-livre?${projetId ? `projet_id=${projetId}&` : ''}${compte ? `compte=${compte}` : ''}`),
  getCompteResultat: (projetId) => request(`/comptabilite/compte-resultat${projetId ? `?projet_id=${projetId}` : ''}`),
  getBilan: (projetId) => request(`/comptabilite/bilan${projetId ? `?projet_id=${projetId}` : ''}`),
  getPlanComptable: () => request('/comptabilite/plan-comptable'),
  getEcritures: (projetId) => request(`/comptabilite/ecritures${projetId ? `?projet_id=${projetId}` : ''}`),

  // Reports
  getRapportFinancier: (projetId, periode) => request(`/reports/financier/${projetId}${periode ? `?periode=${periode}` : ''}`),

  // Alerts
  getAlerts: (projetId) => request(`/alerts${projetId ? `?projet_id=${projetId}` : ''}`),
  getUnresolvedAlerts: () => request('/alerts?resolue=false'),
  markAlertRead: (id) => request(`/alerts/${id}/read`, { method: 'PUT' }),
  resolveAlert: (id) => request(`/alerts/${id}/resolve`, { method: 'PUT' }),

  // Audit
  getAuditTrail: (filters = {}) => {
    const params = new URLSearchParams(filters).toString();
    return request(`/audit${params ? `?${params}` : ''}`);
  },

  // Search
  search: (params) => {
    const qs = new URLSearchParams(params).toString();
    return request(`/search?${qs}`);
  },

  // Settings
  getSettings: () => request('/settings'),
};

export default api;
