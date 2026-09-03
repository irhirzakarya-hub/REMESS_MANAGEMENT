import { create } from 'zustand';
import { persist } from 'zustand/middleware';

const useAppStore = create(
  persist(
    (set) => ({
      selectedProjectId: null,
      setSelectedProjectId: (id) => set({ selectedProjectId: id }),

      // Global shortcut filters for navigation between pages
      shortcutFilter: null,
      setShortcutFilter: (filter) => set({ shortcutFilter: filter }),
      clearShortcutFilter: () => set({ shortcutFilter: null }),
    }),
    {
      name: 'Remess_app_storage', // name of the item in the storage (must be unique)
      partialize: (state) => ({ selectedProjectId: state.selectedProjectId }), // Only save selectedProjectId to localStorage automatically
    }
  )
);

export default useAppStore;
