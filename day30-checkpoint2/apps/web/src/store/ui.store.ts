'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type TableDensity = 'comfortable' | 'compact';

interface UiState {
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  tableDensity: TableDensity;
  toggleSidebar: () => void;
  setMobileMenuOpen: (open: boolean) => void;
  setTableDensity: (density: TableDensity) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      mobileMenuOpen: false,
      tableDensity: 'comfortable',
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
      setTableDensity: (tableDensity) => set({ tableDensity }),
    }),
    {
      name: 'cpt-ui-storage',
      partialize: (s) => ({
        sidebarCollapsed: s.sidebarCollapsed,
        tableDensity: s.tableDensity,
      }),
    },
  ),
);
