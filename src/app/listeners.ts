import { createListenerMiddleware, isAnyOf, isRejectedWithValue, type ThunkDispatch, type UnknownAction } from '@reduxjs/toolkit';
import type { ThunkServices } from '@/core/store';
import type { RequestError } from '@/shared/lib/async';
import { toggleScenario } from '@/features/admin';
import { loggedOut, signOut, type AuthState } from '@/features/auth';
import { fetchSummary, type DashboardState } from '@/features/dashboard';
import { changeRunStatus, createExperiment, fetchExperiments, fetchRuns, fetchScenarios, startExperiment } from '@/features/experiments';
import { fetchNotifications } from '@/features/notifications';

/** Minimal view of the state needed here (avoids a circular import of RootState). */
interface ListenerState {
  auth: AuthState;
  dashboard: DashboardState;
}
type ListenerDispatch = ThunkDispatch<ListenerState, ThunkServices, UnknownAction>;

/**
 * Cross-feature communication (Mediator / event-driven).
 *
 * Features never import each other. The composition root listens to actions
 * of one feature and triggers reactions in others:
 *   experiments ──runs changed / finished──▶ notifications + dashboard + experiment list
 *   admin       ──scenario toggled────────▶ experiments (scenario catalogue)
 *   any         ──HTTP 401────────────────▶ auth (sign out)
 */
export function createListeners() {
  const listeners = createListenerMiddleware<ListenerState, ListenerDispatch>();
  const { startListening } = listeners;

  // 1. Experiment commands change run state: refresh notifications, analytics and the list.
  startListening({
    matcher: isAnyOf(startExperiment.fulfilled, changeRunStatus.fulfilled, createExperiment.fulfilled),
    effect: async (_action, api) => {
      api.cancelActiveListeners(); // debounce bursts of clicks
      await api.delay(300);
      void api.dispatch(fetchExperiments({ force: true }));
      void api.dispatch(fetchNotifications());
      const { dashboard } = api.getState();
      if (dashboard.summary) void api.dispatch(fetchSummary(dashboard.filter));
    },
  });

  // 2. Live polling of runs: when a run finishes on the "server", other features learn about it.
  startListening({
    actionCreator: fetchRuns.fulfilled,
    effect: async (action, api) => {
      const finishedNow = action.payload.filter((r) => r.status === 'completed' || r.status === 'failed').length;
      const key = action.meta.arg.experimentId;
      const previous = finishedCounts.get(key);
      finishedCounts.set(key, finishedNow);
      if (previous === undefined || previous === finishedNow) return;
      void api.dispatch(fetchNotifications());
      void api.dispatch(fetchExperiments({ force: true }));
      const { dashboard } = api.getState();
      if (dashboard.summary) void api.dispatch(fetchSummary(dashboard.filter));
    },
  });
  const finishedCounts = new Map<string, number>();

  // 3. The admin disabled/enabled a scenario: the experiments catalogue must reflect it.
  startListening({
    actionCreator: toggleScenario.fulfilled,
    effect: (_a, api) => void api.dispatch(fetchScenarios({ force: true })),
  });

  // 4. Global session expiry handling: any request rejected with 401 signs the user out.
  startListening({
    predicate: (action) =>
      isRejectedWithValue(action) && (action.payload as RequestError | undefined)?.status === 401 && !action.type.startsWith('auth/login'),
    effect: (_a, api) => {
      if (api.getState().auth.user) api.dispatch(signOut());
    },
  });

  // 5. Log out: cancel any running listener work and forget cached counters.
  startListening({
    actionCreator: loggedOut,
    effect: (_a, api) => {
      finishedCounts.clear();
      api.cancelActiveListeners();
    },
  });

  return listeners;
}
