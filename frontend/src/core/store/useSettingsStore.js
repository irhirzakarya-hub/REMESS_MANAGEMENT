import { create } from 'zustand';
import api from '@/core/api/client';

const useSettingsStore = create((set) => ({
  settings: null,
  loading: false,
  error: null,
  fetchSettings: async () => {
    set({ loading: true, error: null });
    try {
      const res = await api.get('/settings');
      set({ settings: res.data.data, loading: false });
    } catch (error) {
      set({ error: error.message, loading: false });
    }
  },
  updateSettings: async (newSettings) => {
    set({ loading: true, error: null });
    try {
      const res = await api.put('/settings', newSettings);
      set({ settings: res.data.data, loading: false });
    } catch (error) {
      set({ error: error.message, loading: false });
    }
  }
}));

export default useSettingsStore;
