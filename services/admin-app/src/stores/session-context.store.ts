'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Agency, RelayPoint, Role, Transporter, User } from '@/models';

export const SESSION_CONTEXT_STORAGE_KEY = 'admin-session-context';

type SessionSnapshot = {
  user: User | null;
  roles: Role[];
  agencies: Agency[];
  transporters: Transporter[];
  relayPoints: RelayPoint[];
  activeRole: string | null;
  activeAgencyId: string | null;
  activeTransporterId: string | null;
  activeRelayPointId: string | null;
};

type SessionContextState = SessionSnapshot & {
  hasHydrated: boolean;
  setHasHydrated: (value: boolean) => void;
  syncSnapshot: (snapshot: Partial<SessionSnapshot>) => void;
  setActiveContext: (context: {
    activeRole?: string | null;
    activeAgencyId?: string | null;
    activeTransporterId?: string | null;
    activeRelayPointId?: string | null;
  }) => void;
  clearSessionContext: () => void;
};

const initialSnapshot: SessionSnapshot = {
  user: null,
  roles: [],
  agencies: [],
  transporters: [],
  relayPoints: [],
  activeRole: null,
  activeAgencyId: null,
  activeTransporterId: null,
  activeRelayPointId: null,
};

const isEqual = <T,>(left: T, right: T) => JSON.stringify(left) === JSON.stringify(right);

export const useSessionContextStore = create<SessionContextState>()(
  persist(
    (set) => ({
      ...initialSnapshot,
      hasHydrated: false,
      setHasHydrated: (value) => set((state) => (state.hasHydrated === value ? state : { ...state, hasHydrated: value })),
      syncSnapshot: (snapshot) =>
        set((state) => {
          const next = {
            ...state,
            ...snapshot,
          };

          return isEqual(state, next) ? state : next;
        }),
      setActiveContext: (context) =>
        set((state) => {
          const next = {
            ...state,
            ...context,
          };

          return isEqual(state, next) ? state : next;
        }),
      clearSessionContext: () =>
        set((state) => ({
          ...state,
          ...initialSnapshot,
        })),
    }),
    {
      name: SESSION_CONTEXT_STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
      partialize: (state) => ({
        user: state.user,
        roles: state.roles,
        agencies: state.agencies,
        transporters: state.transporters,
        relayPoints: state.relayPoints,
        activeRole: state.activeRole,
        activeAgencyId: state.activeAgencyId,
        activeTransporterId: state.activeTransporterId,
        activeRelayPointId: state.activeRelayPointId,
      }),
    },
  ),
);
