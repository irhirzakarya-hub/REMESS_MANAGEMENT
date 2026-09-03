import api from '@/core/api/client';

export const financeService = {
  // Budget Lines
  getBudgetLines: async (projectId) => {
    const res = await api.get(`/finance/budget-lines?projectId=${projectId}`);
    return res.data.data;
  },
  createBudgetLine: async (data) => {
    const res = await api.post('/finance/budget-lines', data);
    return res.data;
  },
  updateBudgetLine: async (id, data) => {
    const res = await api.put(`/finance/budget-lines/${id}`, data);
    return res.data;
  },
  deleteBudgetLine: async (id) => {
    const res = await api.delete(`/finance/budget-lines/${id}`);
    return res.data;
  },
  transferBudget: async (data) => {
    const res = await api.post('/finance/budget-lines/transfer', data);
    return res.data;
  },
  getBudgetTransfers: async (projectId) => {
    if (!projectId) return [];
    const res = await api.get(`/finance/budget-lines/transfers?projectId=${projectId}`);
    return res.data.data;
  },

  // Operations
  getOperations: async (projectId, page = 1, limit = 50, filters = {}, search = '') => {
    const params = {
      projectId,
      page,
      limit,
      type: filters.type !== 'all' ? filters.type : undefined,
      journalType: filters.journal !== 'all' ? filters.journal : undefined,
      budgetLineId: filters.budgetLineId !== 'all' ? filters.budgetLineId : undefined,
      startDate: filters.startDate || undefined,
      endDate: filters.endDate || undefined,
      search: search || undefined
    };
    const res = await api.get('/finance/operations', { params });
    return res.data.data;
  },
  createOperation: async (data) => {
    const res = await api.post('/finance/operations', data);
    return res.data;
  },
  updateOperation: async (id, data) => {
    const res = await api.put(`/finance/operations/${id}`, data);
    return res.data;
  },
  deleteOperation: async (id) => {
    const res = await api.delete(`/finance/operations/${id}`);
    return res.data;
  },
  // Tranches
  getTranches: async (projectId) => {
    const res = await api.get(projectId ? `/finance/tranches?projectId=${projectId}` : '/finance/tranches');
    return res.data.data;
  },
  createTranche: async (data) => {
    const res = await api.post('/finance/tranches', data);
    return res.data;
  },
  updateTranche: async (id, data) => {
    const res = await api.put(`/finance/tranches/${id}`, data);
    return res.data;
  },
  deleteTranche: async (id) => {
    const res = await api.delete(`/finance/tranches/${id}`);
    return res.data;
  },
  allocateTranche: async (trancheId, allocations) => {
    const res = await api.post(`/finance/tranches/${trancheId}/allocate`, { allocations });
    return res.data;
  },
  getTrancheAllocations: async (trancheId) => {
    const res = await api.get(`/finance/tranches/${trancheId}/allocations`);
    return res.data.data;
  },

  // Reports & Stats
  getReportPeriods: async (projectId) => {
    if (!projectId) return [];
    const res = await api.get(`/finance/report-periods?projectId=${projectId}`);
    return res.data.data;
  },
  getReport: async (projectId, reportPeriodId) => {
    let url = projectId ? `/finance/report?projectId=${projectId}` : '/finance/report';
    if (reportPeriodId) {
      url += (projectId ? '&' : '?') + `reportPeriodId=${reportPeriodId}`;
    }
    const res = await api.get(url);
    return res.data;
  },
  getDashboardStats: async (projectId) => {
    const url = projectId ? `/dashboard/stats?projectId=${projectId}` : '/dashboard/stats';
    const res = await api.get(url);
    return res.data.data;
  },

  // Budget Alerts
  getBudgetAlerts: async (projectId, threshold = 80) => {
    if (!projectId) return [];
    const res = await api.get(`/finance/budget-alerts?projectId=${projectId}&threshold=${threshold}`);
    return res.data.data;
  },

  // Pièces Justificatives (Attachments)
  uploadAttachment: async (operationId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await api.post(`/finance/operations/${operationId}/attachments`, formData);
    return res.data;
  },
  deleteAttachment: async (operationId, fileId) => {
    const res = await api.delete(`/finance/operations/${operationId}/attachments/${fileId}`);
    return res.data;
  },

  // Stream a file (for viewing/downloading attachments)
  getFileUrl: (fileId) => `/api/files/${fileId}`,
};
