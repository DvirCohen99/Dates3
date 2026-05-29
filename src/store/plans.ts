import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DatePlan } from '../types';

interface PlansState {
  savedPlanIds: string[];
  savedPlanSnapshots: Record<string, DatePlan>;
  skippedPlanIds: string[];
  blockedVenueIds: string[];
  completedDateIds: string[];
  completedDateTimestamps: Record<string, number>;
  lastAction: { type: 'save' | 'skip'; id: string } | null;
  savePlan: (plan: string | DatePlan) => void;
  rehydrateSavedPlan: (plan: DatePlan) => void;
  unsavePlan: (id: string) => void;
  skipPlan: (id: string) => void;
  undoLastAction: () => void;
  clearHistory: () => void;
  isSaved: (id: string) => boolean;
  blockVenue: (id: string) => void;
  unblockVenue: (id: string) => void;
  clearBlockedVenues: () => void;
  markDateCompleted: (id: string) => void;
  unmarkDateCompleted: (id: string) => void;
  isCompleted: (id: string) => boolean;
}

export const usePlansStore = create<PlansState>()(
  persist(
    (set, get) => ({
      savedPlanIds: [],
      savedPlanSnapshots: {},
      skippedPlanIds: [],
      blockedVenueIds: [],
      completedDateIds: [],
      completedDateTimestamps: {},
      lastAction: null,
      savePlan: (plan) => {
        const id = typeof plan === 'string' ? plan : plan.id;
        set((s) => ({
          savedPlanIds: s.savedPlanIds.includes(id)
            ? s.savedPlanIds
            : [...s.savedPlanIds, id],
          savedPlanSnapshots: typeof plan === 'string'
            ? s.savedPlanSnapshots
            : { ...s.savedPlanSnapshots, [id]: plan },
          skippedPlanIds: s.skippedPlanIds.filter((sid) => sid !== id),
          lastAction: { type: 'save', id },
        }));
      },
      rehydrateSavedPlan: (plan) =>
        set((s) => ({
          savedPlanIds: s.savedPlanIds.includes(plan.id)
            ? s.savedPlanIds
            : [...s.savedPlanIds, plan.id],
          savedPlanSnapshots: { ...s.savedPlanSnapshots, [plan.id]: plan },
        })),
      unsavePlan: (id) =>
        set((s) => ({
          savedPlanIds: s.savedPlanIds.filter((sid) => sid !== id),
          savedPlanSnapshots: Object.fromEntries(
            Object.entries(s.savedPlanSnapshots).filter(([planId]) => planId !== id),
          ),
        })),
      skipPlan: (id) =>
        set((s) => ({
          skippedPlanIds: s.skippedPlanIds.includes(id)
            ? s.skippedPlanIds
            : [...s.skippedPlanIds, id],
          lastAction: { type: 'skip', id },
        })),
      undoLastAction: () => {
        const { lastAction } = get();
        if (!lastAction) return;
        if (lastAction.type === 'save') {
          set((s) => ({
            savedPlanIds: s.savedPlanIds.filter((id) => id !== lastAction.id),
            lastAction: null,
          }));
        } else {
          set((s) => ({
            skippedPlanIds: s.skippedPlanIds.filter((id) => id !== lastAction.id),
            lastAction: null,
          }));
        }
      },
      clearHistory: () => set({ savedPlanIds: [], savedPlanSnapshots: {}, skippedPlanIds: [], completedDateIds: [], completedDateTimestamps: {}, lastAction: null }),
      isSaved: (id) => get().savedPlanIds.includes(id),
      blockVenue: (id) =>
        set((s) => ({
          blockedVenueIds: s.blockedVenueIds.includes(id)
            ? s.blockedVenueIds
            : [...s.blockedVenueIds, id],
        })),
      unblockVenue: (id) =>
        set((s) => ({ blockedVenueIds: s.blockedVenueIds.filter((bid) => bid !== id) })),
      clearBlockedVenues: () => set({ blockedVenueIds: [] }),
      markDateCompleted: (id) =>
        set((s) => ({
          completedDateIds: s.completedDateIds.includes(id)
            ? s.completedDateIds
            : [...s.completedDateIds, id],
          completedDateTimestamps: s.completedDateTimestamps[id]
            ? s.completedDateTimestamps
            : { ...s.completedDateTimestamps, [id]: Date.now() },
        })),
      unmarkDateCompleted: (id) =>
        set((s) => {
          const { [id]: _removed, ...rest } = s.completedDateTimestamps;
          return {
            completedDateIds: s.completedDateIds.filter((cid) => cid !== id),
            completedDateTimestamps: rest,
          };
        }),
      isCompleted: (id) => get().completedDateIds.includes(id),
    }),
    { name: 'plans-store' }
  )
);
