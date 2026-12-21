import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AppThunkConfig } from '@/core/store';
import { toRequestError } from '@/core/store';
import type { AnalyticsFilter, AnalyticsSummary, Scenario } from '@/shared/api/contracts';
import type { AsyncStatus, RequestError } from '@/shared/lib/async';
import { analyticsApi } from '../api/analyticsApi';

export interface DashboardState {
  filter: AnalyticsFilter;
  summary: AnalyticsSummary | null;
  status: AsyncStatus;
  error: RequestError | null;
  /** requestId of the latest request: older responses are ignored (no race conditions). */
  latestRequestId: string | null;
  /** Scenario names for the filter (the dashboard does not depend on the experiments feature). */
  scenarios: Scenario[];
}

const initialState: DashboardState = {
  filter: { scenarioId: 'all', flowPattern: 'all' },
  summary: null,
  status: 'idle',
  error: null,
  latestRequestId: null,
  scenarios: [],
};

export const fetchSummary = createAsyncThunk<AnalyticsSummary, AnalyticsFilter, AppThunkConfig>(
  'dashboard/fetchSummary',
  async (filter, { extra, rejectWithValue }) => {
    try {
      return await analyticsApi.summary(extra.http, filter);
    } catch (e) {
      return rejectWithValue(toRequestError(e));
    }
  },
);

export const fetchDashboardScenarios = createAsyncThunk<Scenario[], void, AppThunkConfig>('dashboard/fetchScenarios', async (_, { extra, rejectWithValue }) => {
  try {
    return await analyticsApi.scenarios(extra.http);
  } catch (e) {
    return rejectWithValue(toRequestError(e));
  }
});

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState,
  reducers: {
    filterChanged: (state, action: PayloadAction<Partial<AnalyticsFilter>>) => {
      state.filter = { ...state.filter, ...action.payload };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSummary.pending, (state, { meta }) => {
        state.status = 'loading';
        state.error = null;
        state.latestRequestId = meta.requestId;
      })
      .addCase(fetchSummary.fulfilled, (state, { payload, meta }) => {
        if (meta.requestId !== state.latestRequestId) return; // stale response
        state.status = 'succeeded';
        state.summary = payload;
      })
      .addCase(fetchSummary.rejected, (state, { payload, error, meta }) => {
        if (meta.requestId !== state.latestRequestId) return;
        state.status = 'failed';
        state.error = payload ?? { message: error.message ?? 'Failed to load analytics' };
      })
      .addCase(fetchDashboardScenarios.fulfilled, (state, { payload }) => {
        state.scenarios = payload;
      });
  },
});

export const { filterChanged } = dashboardSlice.actions;
export const dashboardReducer = dashboardSlice.reducer;

export interface DashboardRootState {
  dashboard: DashboardState;
}
export const selectDashboard = (s: DashboardRootState) => s.dashboard;
