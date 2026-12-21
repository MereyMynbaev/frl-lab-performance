import { createSelector } from '@reduxjs/toolkit';
import type { Run, RunMetrics } from '@/shared/api/contracts';
import { ci95, mean, round } from '@/shared/lib/stats';
import type { CatalogState } from './catalogSlice';
import { experimentsAdapter, type ExperimentsState } from './experimentsSlice';
import { runsAdapter, type RunsState } from './runsSlice';

/** The part of the global state this feature knows about (no dependency on the app RootState). */
export interface ExperimentsRootState {
  experiments: ExperimentsState;
  runs: RunsState;
  catalog: CatalogState;
}

const experimentSelectors = experimentsAdapter.getSelectors((s: ExperimentsRootState) => s.experiments);
const runSelectors = runsAdapter.getSelectors((s: ExperimentsRootState) => s.runs);

export const selectAllExperiments = experimentSelectors.selectAll;
export const selectExperimentById = experimentSelectors.selectById;
export const selectExperimentsMeta = (s: ExperimentsRootState) => s.experiments;
export const selectExperimentFilters = (s: ExperimentsRootState) => s.experiments.filters;
export const selectScenarios = (s: ExperimentsRootState) => s.catalog.scenarios;
export const selectScenarioMap = createSelector([selectScenarios], (list) => Object.fromEntries(list.map((s) => [s.id, s])));
export const selectAllRuns = runSelectors.selectAll;

/** Memoized: recomputed only when the experiment list or the filters change. */
export const selectVisibleExperiments = createSelector([selectAllExperiments, selectExperimentFilters], (list, { query, status, method }) => {
  const q = query.trim().toLowerCase();
  return list.filter(
    (e) =>
      (status === 'all' || e.status === status) &&
      (method === 'all' || e.config.method === method) &&
      (!q || e.name.toLowerCase().includes(q) || e.description.toLowerCase().includes(q)),
  );
});

/** Factory → one memoized selector instance per component. */
export const makeSelectRunsOf = () =>
  createSelector([selectAllRuns, (_: ExperimentsRootState, experimentId: string) => experimentId], (runs, id) => runs.filter((r) => r.experimentId === id));

export interface MetricAggregate {
  key: keyof RunMetrics;
  mean: number;
  ci95: number;
}

/** Mean ± 95% CI of each metric over completed runs (pure function, unit-tested). */
export function aggregateRuns(runs: Run[]): { completed: number; metrics: MetricAggregate[]; learningCurve: number[] } {
  const done = runs.filter((r) => r.status === 'completed' && r.metrics);
  const keys: Array<keyof RunMetrics> = ['avgWaitingTime', 'avgQueueLength', 'throughput', 'unfinishedTrips', 'commVolumeMb', 'trainingTimeMin'];
  const metrics = keys.map((key) => {
    const xs = done.map((r) => r.metrics![key]);
    return { key, mean: round(mean(xs), 2), ci95: round(ci95(xs), 2) };
  });
  const curves = done.map((r) => r.learningCurve).filter((c) => c.length);
  const learningCurve = curves.length ? curves[0]!.map((_, i) => round(mean(curves.map((c) => c[i] ?? 0)), 2)) : [];
  return { completed: done.length, metrics, learningCurve };
}

const IDLE_LOAD = { status: 'idle', error: null } as const;
/** Returns a stable reference when nothing is loaded yet (no needless re-renders). */
export const selectRunsLoadState = (s: ExperimentsRootState, experimentId: string) => s.runs.byExperiment[experimentId] ?? IDLE_LOAD;
export const selectPendingRunActions = (s: ExperimentsRootState) => s.runs.pendingActions;
export const selectRunMutationError = (s: ExperimentsRootState) => s.runs.mutationError;
export const selectChecks = (s: ExperimentsRootState, experimentId: string) => s.catalog.checks[experimentId];
