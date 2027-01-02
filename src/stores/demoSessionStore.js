import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useDemoAccountStore } from './demoAccountStore.js';

// Session state for the demo experience only.
export const useDemoSessionStore = create(
  persist(
    set => ({
      hasEntered: false,
      accountType: 'user',
      accountId: null,
      enter: account =>
        set({
          hasEntered: true,
          accountId: account.id,
          accountType: account.role === 'admin' ? 'admin' : 'user',
        }),
      leave: () => set({ hasEntered: false, accountType: 'user', accountId: null }),
    }),
    {
      name: 'knu-aidc-demo-session',
      storage: createJSONStorage(() => sessionStorage),
    }
  )
);

export function useDemoSessionAccount() {
  const accountId = useDemoSessionStore(state =>
    state.hasEntered ? (state.accountId ?? state.accountType) : null
  );
  return useDemoAccountStore(state => state.accounts.find(account => account.id === accountId));
}

// Revoke a tab's session when its account disappears, becomes inactive, or
// changes between the admin and general login scopes.
useDemoAccountStore.subscribe(({ accounts }) => {
  const session = useDemoSessionStore.getState();
  if (!session.hasEntered) return;
  const account = accounts.find(item => item.id === (session.accountId ?? session.accountType));
  if (!account?.active || (account.role === 'admin') !== (session.accountType === 'admin')) {
    session.leave();
  }
});
