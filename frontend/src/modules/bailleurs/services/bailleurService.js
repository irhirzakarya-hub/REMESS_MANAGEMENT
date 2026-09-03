import api from '@/core/api/client';

export const bailleurService = {
  getbailleurs: async (params = {}) => {
    const res = await api.get('/bailleurs', { params });
    if (res.data.data && res.data.data.docs) {
      return res.data.data.docs;
    }
    return res.data.data || [];
  },

  createbailleur: async (data) => {
    const res = await api.post('/bailleurs', data);
    return res.data;
  },

  updatebailleur: async (id, data) => {
    const res = await api.put(`/bailleurs/${id}`, data);
    return res.data;
  },

  deletebailleur: async (id) => {
    const res = await api.delete(`/bailleurs/${id}`);
    return res.data;
  },

  uploadLogo: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await api.post('/files', formData);
    return res.data;
  }
};
