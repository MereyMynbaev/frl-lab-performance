import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { AppThunkConfig } from '@/core/store';
import { toRequestError } from '@/core/store';
import type { TrainingLogEntry, TrainingLogResponse } from '@/shared/api/contracts';
import type { AsyncStatus, RequestError } from '@/shared/lib/async';
import { trainingLogApi } from '../api/trainingLogApi';

export interface TrainingLogState {
  entries: TrainingLogEntry[];
  /** Dataset size the entries were loaded for. */
  limit: number | null;
  status: AsyncStatus;
  error: RequestError | null;
  fetchedAt: number | null;
}

const initialState: TrainingLogState = { entries: [], limit: null, status: 'idle', error: null, fetchedAt: null };

type RootWithLog = { trainingLog: TrainingLogState };
export const selectTrainingLog = (s: RootWithLog) => s.trainingLog;

export const fetchTrainingLog = createAsyncThunk<TrainingLogResponse, { limit: number; force?: boolean }, AppThunkConfig>(
  'trainingLog/fetch',
  async ({ limit }, { extra, rejectWithValue }) => {
    try {
      return await trainingLogApi.fetch(extra.http, limit);
    } catch (e) {
      return rejectWithValue(toRequestError(e));
    }
  },
  {
    // Skip the request when the same dataset is already loaded or loading.
    condition: ({ limit, force }, { getState }) => {
      const s = (getState() as RootWithLog).trainingLog;
      if (force) return s.status !== 'loading';
      return !(s.limit === limit && (s.status === 'loading' || s.status === 'succeeded'));
    },
  },
);

const trainingLogSlice = createSlice({
  name: 'trainingLog',
  initialState,
  reducers: {},
  extraReducers: (b) =>
    b
      .addCase(fetchTrainingLog.pending, (s, a) => {
        s.status = 'loading';
        s.error = null;
        if (s.limit !== a.meta.arg.limit) s.entries = [];
        s.limit = a.meta.arg.limit;
      })
      .addCase(fetchTrainingLog.fulfilled, (s, a) => {
        s.status = 'succeeded';
        s.entries = a.payload.entries;
        s.fetchedAt = Date.now();
      })
      .addCase(fetchTrainingLog.rejected, (s, a) => {
        s.status = 'failed';
        s.error = (a.payload as RequestError | undefined) ?? { message: a.error.message ?? 'Failed to load the training log' };
      }),
});

export const trainingLogReducer = trainingLogSlice.reducer;
