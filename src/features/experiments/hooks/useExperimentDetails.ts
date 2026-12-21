import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useSelector } from 'react-redux';
import { useAppDispatch } from '@/core/store';
import { usePolling } from '@/shared/hooks';
import { fetchChecks, fetchScenarios } from '../model/catalogSlice';
import { fetchExperiment, startExperiment } from '../model/experimentsSlice';
import { changeRunStatus, fetchRuns, mutationErrorDismissed, type RunAction } from '../model/runsSlice';
import {
  aggregateRuns,
  makeSelectRunsOf,
  selectChecks,
  selectExperimentById,
  selectExperimentsMeta,
  selectPendingRunActions,
  selectRunMutationError,
  selectRunsLoadState,
  selectScenarioMap,
  type ExperimentsRootState,
} from '../model/selectors';

const LIVE_POLL_MS = 2_000;

/** Everything the experiment page needs: config, runs, aggregates, checks and commands. */
export function useExperimentDetails(experimentId: string) {
  const dispatch = useAppDispatch();
  const selectRuns = useMemo(makeSelectRunsOf, []);

  const experiment = useSelector((s: ExperimentsRootState) => selectExperimentById(s, experimentId));
  const runs = useSelector((s: ExperimentsRootState) => selectRuns(s, experimentId));
  const load = useSelector((s: ExperimentsRootState) => selectRunsLoadState(s, experimentId));
  const checks = useSelector((s: ExperimentsRootState) => selectChecks(s, experimentId));
  const scenario = useSelector(selectScenarioMap)[experiment?.config.scenarioId ?? ''];
  const pending = useSelector(selectPendingRunActions);
  const mutationError = useSelector(selectRunMutationError);
  const isStarting = useSelector(selectExperimentsMeta).startingIds.includes(experimentId);
  const aggregate = useMemo(() => aggregateRuns(runs), [runs]);

  const reload = useCallback(() => {
    void dispatch(fetchExperiment(experimentId));
    void dispatch(fetchRuns({ experimentId }));
    void dispatch(fetchChecks(experimentId));
    void dispatch(fetchScenarios());
  }, [dispatch, experimentId]);
  useEffect(reload, [reload]);

  // Live progress: poll while simulations are running.
  const isLive = runs.some((r) => r.status === 'running');
  usePolling(() => void dispatch(fetchRuns({ experimentId, silent: true })), LIVE_POLL_MS, isLive);

  // When the number of finished runs changes, refresh the derived experiment data.
  const finished = runs.filter((r) => r.status === 'completed' || r.status === 'failed').length;
  const lastFinished = useRef(finished);
  useEffect(() => {
    if (finished === lastFinished.current) return;
    lastFinished.current = finished;
    void dispatch(fetchExperiment(experimentId));
    void dispatch(fetchChecks(experimentId));
  }, [finished, dispatch, experimentId]);

  const start = useCallback(
    () => dispatch(startExperiment(experimentId)).then(() => dispatch(fetchRuns({ experimentId, silent: true }))),
    [dispatch, experimentId],
  );
  const runAction = useCallback((runId: string, action: RunAction) => dispatch(changeRunStatus({ runId, action })), [dispatch]);
  const dismissError = useCallback(() => dispatch(mutationErrorDismissed()), [dispatch]);

  return { experiment, scenario, runs, aggregate, checks, status: load.status, error: load.error, pending, mutationError, isStarting, isLive, reload, start, runAction, dismissError };
}
