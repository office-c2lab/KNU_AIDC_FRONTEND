import { create } from 'zustand';

// Which UPS the trainee's virtual recovery panel is open for, if any.
export const useUpsRecoveryStore = create(set => ({
  upsId: null,
  open: upsId => set({ upsId }),
  close: () => set({ upsId: null }),
}));
