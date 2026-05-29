import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DatePlan } from '../types';

/**
 * Persists AI-generated DatePlan objects so they can be reconstructed
 * when the user views their saved plans (the regular plans-store only
 * stores IDs, while template-based plans are re-generated on the fly).
 */
interface AIPlansState {
  plans: Record<string, DatePlan>;
  storePlan: (plan: DatePlan) => void;
  getPlan: (id: string) => DatePlan | undefined;
  getAllPlans: () => DatePlan[];
}

export const useAIPlansStore = create<AIPlansState>()(
  persist(
    (set, get) => ({
      plans: {},
      storePlan: (plan) =>
        set((s) => ({ plans: { ...s.plans, [plan.id]: plan } })),
      getPlan: (id) => get().plans[id],
      getAllPlans: () => Object.values(get().plans),
    }),
    { name: 'ai-plans-store' },
  ),
);
