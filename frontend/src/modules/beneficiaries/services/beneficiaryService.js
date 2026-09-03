import api from '@/core/api/client';

export const beneficiaryService = {
  getBeneficiaries: async (params = {}) => {
    const res = await api.get('/beneficiaries', { params });
    if (res.data.data && res.data.data.docs) {
      return res.data.data.docs;
    }
    return res.data.data || [];
  },

  createBeneficiary: async (data) => {
    const res = await api.post('/beneficiaries', data);
    return res.data;
  },

  updateBeneficiary: async (id, data) => {
    const res = await api.put(`/beneficiaries/${id}`, data);
    return res.data;
  },

  deleteBeneficiary: async (id) => {
    const res = await api.delete(`/beneficiaries/${id}`);
    return res.data;
  },

  uploadLogo: async (file) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await api.post('/files', formData);
    return res.data;
  }
};
