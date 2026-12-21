import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { AppThunkConfig } from '@/core/store';
import { toRequestError } from '@/core/store';
import type { Scenario, ValidationCheck } from '@/shared/api/contracts';
import type { AsyncStatus, RequestError } from '@/shared/lib/async';
import { experimentsApi } from '../api/experimentsApi';

/** Reference data (SUMO scenarios) and per-experiment validation checks. */
export interface CatalogState {
  scenarios: Scenario[];
  scenariosStatus: AsyncStatus;
  checks: Record<string, { status: AsyncStatus; items: ValidationCheck[]; error: RequestError | null }>;
}

const initialState: CatalogState = { scenarios: [], scenariosStatus: 'idle', checks: {} };

export const fetchScenarios = createAsyncThunk<Scenario[], { force?: boolean } | void, AppThunkConfig>(
  'catalog/fetchScenarios',
  async (_, { extra, rejectWithValue }) => {
    try {
      return await experimentsApi.scenarios(extra.http);
    } catch (e) {
      return rejectWithValue(toRequestError(e));
    }
  },
  {
    condition: (arg, { getState }) => {
      const s = (getState() as { catalog: CatalogState }).catalog.scenariosStatus;
      return s !== 'loading' && (!!arg?.force || s !== 'succeeded');
    },
  },
);

export const fetchChecks = createAsyncThunk<ValidationCheck[], string, AppThunkConfig>('catalog/fetchChecks', async (id, { extra, rejectWithValue }) => {
  try {
    return await experimentsApi.checks(extra.http, id);
  } catch (e) {
    return rejectWithValue(toRequestError(e));
  }
});

const catalogSlice = createSlice({
  name: 'catalog',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchScenarios.pending, (state) => {
        state.scenariosStatus = 'loading';
      })
      .addCase(fetchScenarios.fulfilled, (state, { payload }) => {
        state.scenariosStatus = 'succeeded';
        state.scenarios = payload;
      })
      .addCase(fetchScenarios.rejected, (state) => {
        state.scenariosStatus = 'failed';
      })
      .addCase(fetchChecks.pending, (state, { meta }) => {
        state.checks[meta.arg] = { items: state.checks[meta.arg]?.items ?? [], status: 'loading', error: null };
      })
      .addCase(fetchChecks.fulfilled, (state, { payload, meta }) => {
        state.checks[meta.arg] = { items: payload, status: 'succeeded', error: null };
      })
      .addCase(fetchChecks.rejected, (state, { payload, error, meta }) => {
        state.checks[meta.arg] = { items: state.checks[meta.arg]?.items ?? [], status: 'failed', error: payload ?? { message: error.message ?? 'Failed' } };
      });
  },
});

export const catalogReducer = catalogSlice.reducer;
