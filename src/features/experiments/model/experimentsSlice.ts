import { createAsyncThunk, createEntityAdapter, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AppThunkConfig } from '@/core/store';
import { toRequestError } from '@/core/store';
import type { CreateExperimentRequest, Experiment, ExperimentStatus, Method } from '@/shared/api/contracts';
import type { AsyncStatus, RequestError } from '@/shared/lib/async';
import { experimentsApi } from '../api/experimentsApi';

/** Normalized storage: { ids: [], entities: { [id]: Experiment } }, newest first. */
export const experimentsAdapter = createEntityAdapter<Experiment>({
  sortComparer: (a, b) => b.createdAt.localeCompare(a.createdAt),
});

export interface ExperimentFilters {
  query: string;
  status: ExperimentStatus | 'all';
  method: Method | 'all';
}

export interface ExperimentsState extends ReturnType<typeof experimentsAdapter.getInitialState> {
  status: AsyncStatus;
  error: RequestError | null;
  createStatus: AsyncStatus;
  createError: RequestError | null;
  startingIds: string[];
  filters: ExperimentFilters;
  lastFetchedAt: number | null;
}

const initialState: ExperimentsState = experimentsAdapter.getInitialState({
  status: 'idle',
  error: null,
  createStatus: 'idle',
  createError: null,
  startingIds: [],
  filters: { query: '', status: 'all', method: 'all' },
  lastFetchedAt: null,
});

const STALE_AFTER_MS = 15_000;

export const fetchExperiments = createAsyncThunk<Experiment[], { force?: boolean } | void, AppThunkConfig>(
  'experiments/fetchAll',
  async (_, { extra, rejectWithValue }) => {
    try {
      return await experimentsApi.list(extra.http);
    } catch (e) {
      return rejectWithValue(toRequestError(e));
    }
  },
  {
    // Predictability: no duplicate requests, and fresh data is reused (simple cache).
    condition: (arg, { getState }) => {
      const { status, lastFetchedAt } = (getState() as { experiments: ExperimentsState }).experiments;
      if (status === 'loading') return false;
      if (arg?.force) return true;
      return !(lastFetchedAt && Date.now() - lastFetchedAt < STALE_AFTER_MS);
    },
  },
);

export const fetchExperiment = createAsyncThunk<Experiment, string, AppThunkConfig>('experiments/fetchOne', async (id, { extra, rejectWithValue }) => {
  try {
    return await experimentsApi.get(extra.http, id);
  } catch (e) {
    return rejectWithValue(toRequestError(e));
  }
});

export const createExperiment = createAsyncThunk<Experiment, CreateExperimentRequest, AppThunkConfig>(
  'experiments/create',
  async (req, { extra, rejectWithValue }) => {
    try {
      return await experimentsApi.create(extra.http, req);
    } catch (e) {
      return rejectWithValue(toRequestError(e));
    }
  },
);

export const startExperiment = createAsyncThunk<Experiment, string, AppThunkConfig>('experiments/start', async (id, { extra, rejectWithValue }) => {
  try {
    return await experimentsApi.start(extra.http, id);
  } catch (e) {
    return rejectWithValue(toRequestError(e));
  }
});

const experimentsSlice = createSlice({
  name: 'experiments',
  initialState,
  reducers: {
    filtersChanged: (state, action: PayloadAction<Partial<ExperimentFilters>>) => {
      state.filters = { ...state.filters, ...action.payload };
    },
    createFeedbackCleared: (state) => {
      state.createStatus = 'idle';
      state.createError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchExperiments.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchExperiments.fulfilled, (state, { payload }) => {
        state.status = 'succeeded';
        state.lastFetchedAt = Date.now();
        experimentsAdapter.setAll(state, payload);
      })
      .addCase(fetchExperiments.rejected, (state, { payload, error }) => {
        state.status = 'failed';
        state.error = payload ?? { message: error.message ?? 'Failed to load experiments' };
      })
      .addCase(fetchExperiment.fulfilled, (state, { payload }) => {
        experimentsAdapter.upsertOne(state, payload);
      })
      .addCase(createExperiment.pending, (state) => {
        state.createStatus = 'loading';
        state.createError = null;
      })
      .addCase(createExperiment.fulfilled, (state, { payload }) => {
        state.createStatus = 'succeeded';
        experimentsAdapter.addOne(state, payload);
      })
      .addCase(createExperiment.rejected, (state, { payload, error }) => {
        state.createStatus = 'failed';
        state.createError = payload ?? { message: error.message ?? 'Failed to create experiment' };
      })
      .addCase(startExperiment.pending, (state, { meta }) => {
        state.startingIds.push(meta.arg);
      })
      .addCase(startExperiment.fulfilled, (state, { payload, meta }) => {
        state.startingIds = state.startingIds.filter((id) => id !== meta.arg);
        experimentsAdapter.upsertOne(state, payload);
      })
      .addCase(startExperiment.rejected, (state, { meta, payload, error }) => {
        state.startingIds = state.startingIds.filter((id) => id !== meta.arg);
        state.error = payload ?? { message: error.message ?? 'Failed to start experiment' };
      });
  },
});

export const { filtersChanged, createFeedbackCleared } = experimentsSlice.actions;
export const experimentsReducer = experimentsSlice.reducer;
