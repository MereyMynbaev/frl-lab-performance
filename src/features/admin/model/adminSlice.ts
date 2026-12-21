import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { AppThunkConfig } from '@/core/store';
import { toRequestError } from '@/core/store';
import type { AdminUserUpdate, AuditEntry, Scenario, SystemStats, User } from '@/shared/api/contracts';
import type { AsyncStatus, RequestError } from '@/shared/lib/async';
import { adminApi } from '../api/adminApi';

export interface AdminState {
  users: User[];
  scenarios: Scenario[];
  audit: AuditEntry[];
  stats: SystemStats | null;
  status: AsyncStatus;
  error: RequestError | null;
  /** ids of users/scenarios with an in-flight optimistic update, and their previous value. */
  pendingUsers: Record<string, User>;
  pendingScenarios: Record<string, Scenario>;
  mutationError: RequestError | null;
}

const initialState: AdminState = {
  users: [],
  scenarios: [],
  audit: [],
  stats: null,
  status: 'idle',
  error: null,
  pendingUsers: {},
  pendingScenarios: {},
  mutationError: null,
};

/** Loads the whole admin console in parallel (one loading state for the page). */
export const fetchAdminData = createAsyncThunk<Pick<AdminState, 'users' | 'scenarios' | 'audit' | 'stats'>, void, AppThunkConfig>(
  'admin/fetchAll',
  async (_, { extra, rejectWithValue }) => {
    try {
      const [users, scenarios, audit, stats] = await Promise.all([
        adminApi.users(extra.http),
        adminApi.scenarios(extra.http),
        adminApi.audit(extra.http),
        adminApi.stats(extra.http),
      ]);
      return { users, scenarios, audit, stats };
    } catch (e) {
      return rejectWithValue(toRequestError(e));
    }
  },
);

export const updateUser = createAsyncThunk<User, { id: string; patch: AdminUserUpdate }, AppThunkConfig>(
  'admin/updateUser',
  async ({ id, patch }, { extra, rejectWithValue }) => {
    try {
      return await adminApi.updateUser(extra.http, id, patch);
    } catch (e) {
      return rejectWithValue(toRequestError(e));
    }
  },
);

export const toggleScenario = createAsyncThunk<Scenario, { id: string; enabled: boolean }, AppThunkConfig>(
  'admin/toggleScenario',
  async ({ id, enabled }, { extra, rejectWithValue }) => {
    try {
      return await adminApi.updateScenario(extra.http, id, { enabled });
    } catch (e) {
      return rejectWithValue(toRequestError(e));
    }
  },
);

export const fetchAudit = createAsyncThunk<AuditEntry[], void, AppThunkConfig>('admin/fetchAudit', async (_, { extra, rejectWithValue }) => {
  try {
    return await adminApi.audit(extra.http);
  } catch (e) {
    return rejectWithValue(toRequestError(e));
  }
});

const adminSlice = createSlice({
  name: 'admin',
  initialState,
  reducers: {
    adminErrorDismissed: (state) => {
      state.mutationError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAdminData.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(fetchAdminData.fulfilled, (state, { payload }) => {
        Object.assign(state, payload);
        state.status = 'succeeded';
      })
      .addCase(fetchAdminData.rejected, (state, { payload, error }) => {
        state.status = 'failed';
        state.error = payload ?? { message: error.message ?? 'Failed to load admin data' };
      })
      // Optimistic user update with rollback.
      .addCase(updateUser.pending, (state, { meta }) => {
        const user = state.users.find((u) => u.id === meta.arg.id);
        if (!user) return;
        state.pendingUsers[user.id] = { ...user };
        Object.assign(user, meta.arg.patch);
        state.mutationError = null;
      })
      .addCase(updateUser.fulfilled, (state, { payload }) => {
        delete state.pendingUsers[payload.id];
        state.users = state.users.map((u) => (u.id === payload.id ? payload : u));
      })
      .addCase(updateUser.rejected, (state, { meta, payload, error }) => {
        const previous = state.pendingUsers[meta.arg.id];
        if (previous) state.users = state.users.map((u) => (u.id === previous.id ? previous : u));
        delete state.pendingUsers[meta.arg.id];
        state.mutationError = payload ?? { message: error.message ?? 'Update failed' };
      })
      // Optimistic scenario toggle with rollback.
      .addCase(toggleScenario.pending, (state, { meta }) => {
        const s = state.scenarios.find((x) => x.id === meta.arg.id);
        if (!s) return;
        state.pendingScenarios[s.id] = { ...s };
        s.enabled = meta.arg.enabled;
        state.mutationError = null;
      })
      .addCase(toggleScenario.fulfilled, (state, { payload }) => {
        delete state.pendingScenarios[payload.id];
        state.scenarios = state.scenarios.map((s) => (s.id === payload.id ? payload : s));
      })
      .addCase(toggleScenario.rejected, (state, { meta, payload, error }) => {
        const previous = state.pendingScenarios[meta.arg.id];
        if (previous) state.scenarios = state.scenarios.map((s) => (s.id === previous.id ? previous : s));
        delete state.pendingScenarios[meta.arg.id];
        state.mutationError = payload ?? { message: error.message ?? 'Update failed' };
      })
      .addCase(fetchAudit.fulfilled, (state, { payload }) => {
        state.audit = payload;
      });
  },
});

export const { adminErrorDismissed } = adminSlice.actions;
export const adminReducer = adminSlice.reducer;
export const selectAdmin = (s: { admin: AdminState }) => s.admin;
