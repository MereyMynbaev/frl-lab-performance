import { createAsyncThunk, createEntityAdapter, createSlice } from '@reduxjs/toolkit';
import type { AppThunkConfig } from '@/core/store';
import { toRequestError } from '@/core/store';
import type { Run, RunStatus } from '@/shared/api/contracts';
import type { AsyncStatus, RequestError } from '@/shared/lib/async';
import { experimentsApi } from '../api/experimentsApi';

export const runsAdapter = createEntityAdapter<Run>({ sortComparer: (a, b) => a.seed - b.seed });

export interface RunsState extends ReturnType<typeof runsAdapter.getInitialState> {
  /** Load state per experiment: details pages of different experiments are independent. */
  byExperiment: Record<string, { status: AsyncStatus; error: RequestError | null }>;
  /** Previous status of runs with an in-flight optimistic action (for rollback). */
  pendingActions: Record<string, RunStatus>;
  mutationError: RequestError | null;
}

const initialState: RunsState = runsAdapter.getInitialState({ byExperiment: {}, pendingActions: {}, mutationError: null });

/** `silent` refreshes (polling) keep the current data on screen instead of showing a loader. */
export const fetchRuns = createAsyncThunk<Run[], { experimentId: string; silent?: boolean }, AppThunkConfig>(
  'runs/fetchByExperiment',
  async ({ experimentId }, { extra, rejectWithValue }) => {
    try {
      return await experimentsApi.runs(extra.http, experimentId);
    } catch (e) {
      return rejectWithValue(toRequestError(e));
    }
  },
);

export type RunAction = 'cancel' | 'retry';
const OPTIMISTIC_STATUS: Record<RunAction, RunStatus> = { cancel: 'cancelled', retry: 'running' };

/**
 * Optimistic update: the table changes immediately (pending), the server is
 * called, and on failure the previous status is restored (rejected).
 */
export const changeRunStatus = createAsyncThunk<Run, { runId: string; action: RunAction }, AppThunkConfig>(
  'runs/changeStatus',
  async ({ runId, action }, { extra, rejectWithValue }) => {
    try {
      return await (action === 'cancel' ? experimentsApi.cancelRun(extra.http, runId) : experimentsApi.retryRun(extra.http, runId));
    } catch (e) {
      return rejectWithValue(toRequestError(e));
    }
  },
  {
    // Ignore a second click while the first request for the same run is in flight.
    condition: ({ runId }, { getState }) => !(runId in (getState() as { runs: RunsState }).runs.pendingActions),
  },
);

const runsSlice = createSlice({
  name: 'runs',
  initialState,
  reducers: {
    mutationErrorDismissed: (state) => {
      state.mutationError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchRuns.pending, (state, { meta }) => {
        const current = state.byExperiment[meta.arg.experimentId];
        if (!meta.arg.silent || !current) state.byExperiment[meta.arg.experimentId] = { status: 'loading', error: null };
      })
      .addCase(fetchRuns.fulfilled, (state, { payload, meta }) => {
        // Runs with a pending optimistic action keep their local status until the server confirms.
        const fresh = payload.map((r) => (r.id in state.pendingActions ? { ...r, status: state.entities[r.id]?.status ?? r.status } : r));
        const stale = Object.values(state.entities).filter((r) => r?.experimentId === meta.arg.experimentId).map((r) => r!.id);
        runsAdapter.removeMany(state, stale);
        runsAdapter.upsertMany(state, fresh);
        state.byExperiment[meta.arg.experimentId] = { status: 'succeeded', error: null };
      })
      .addCase(fetchRuns.rejected, (state, { payload, error, meta }) => {
        const prev = state.byExperiment[meta.arg.experimentId];
        // A failed background refresh keeps showing the last good data.
        if (meta.arg.silent && prev?.status === 'succeeded') return;
        state.byExperiment[meta.arg.experimentId] = { status: 'failed', error: payload ?? { message: error.message ?? 'Failed to load runs' } };
      })
      .addCase(changeRunStatus.pending, (state, { meta }) => {
        const run = state.entities[meta.arg.runId];
        if (!run) return;
        state.pendingActions[run.id] = run.status;
        run.status = OPTIMISTIC_STATUS[meta.arg.action];
        if (meta.arg.action === 'retry') run.progress = 0;
        state.mutationError = null;
      })
      .addCase(changeRunStatus.fulfilled, (state, { payload }) => {
        delete state.pendingActions[payload.id];
        runsAdapter.upsertOne(state, payload); // the server is the source of truth
      })
      .addCase(changeRunStatus.rejected, (state, { meta, payload, error }) => {
        const previous = state.pendingActions[meta.arg.runId];
        const run = state.entities[meta.arg.runId];
        if (run && previous) run.status = previous; // rollback
        delete state.pendingActions[meta.arg.runId];
        state.mutationError = payload ?? { message: error.message ?? 'Action failed' };
      });
  },
});

export const { mutationErrorDismissed } = runsSlice.actions;
export const runsReducer = runsSlice.reducer;
