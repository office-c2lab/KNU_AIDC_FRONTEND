import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

const demoAccounts = {
  user: {
    name: '홍길동',
    username: 'aidc-user',
    email: 'aidc-user@example.com',
    role: '학생',
  },
  admin: {
    name: '시스템 관리자',
    username: 'aidc-admin',
    email: 'aidc-admin@example.com',
    role: '관리자',
  },
};

export const selectDemoAccount = ({ accountType }) =>
  accountType === 'admin' ? demoAccounts.admin : demoAccounts.user;

// Session state for the demo experience only.
export const useDemoSessionStore = create(
  persist(
    set => ({
      hasEntered: false,
      accountType: 'user',
      enter: (accountType = 'user') => set({ hasEntered: true, accountType }),
      leave: () => set({ hasEntered: false, accountType: 'user' }),
    }),
    {
      name: 'knu-aidc-demo-session',
      storage: createJSONStorage(() => sessionStorage),
      partialize: ({ hasEntered, accountType }) => ({ hasEntered, accountType }),
    }
  )
);
