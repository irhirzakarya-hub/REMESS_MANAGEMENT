import api from '@/core/api/client';

export const bankAccountService = {
  getBankAccounts: async (params = {}) => {
    const res = await api.get('/bank-accounts', { params });
    // Handle both paginated response and direct array response
    if (res.data.data && res.data.data.docs) {
      return res.data.data.docs;
    }
    return res.data.data || [];
  },
  
  createBankAccount: async (data) => {
    const res = await api.post('/bank-accounts', data);
    return res.data;
  },
  
  updateBankAccount: async (id, data) => {
    const res = await api.put(`/bank-accounts/${id}`, data);
    return res.data;
  },
  
  deleteBankAccount: async (id) => {
    const res = await api.delete(`/bank-accounts/${id}`);
    return res.data;
  },
};
