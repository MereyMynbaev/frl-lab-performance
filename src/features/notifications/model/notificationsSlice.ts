import { createAsyncThunk, createEntityAdapter, createSelector, createSlice } from '@reduxjs/toolkit';
import type { AppThunkConfig } from '@/core/store';
import { toRequestError } from '@/core/store';
import type { AppNotification } from '@/shared/api/contracts';
import type { AsyncStatus, RequestError } from '@/shared/lib/async';
import { notificationsApi } from '../api/notificationsApi';

const adapter = createEntityAdapter<AppNotification>({ sortComparer: (a, b) => b.createdAt.localeCompare(a.createdAt) });

export interface NotificationsState extends ReturnType<typeof adapter.getInitialState> {
  status: AsyncStatus;
  error: RequestError | null;
}

const initialState: NotificationsState = adapter.getInitialState({ status: 'idle', error: null });

export const fetchNotifications = createAsyncThunk<AppNotification[], void, AppThunkConfig>(
  'notifications/fetch',
  async (_, { extra, rejectWithValue }) => {
    try {
      return await notificationsApi.list(extra.http);
    } catch (e) {
      return rejectWithValue(toRequestError(e));
    }
  },
  { condition: (_, { getState }) => (getState() as NotificationsRootState).notifications.status !== 'loading' },
);

export const markNotificationRead = createAsyncThunk<AppNotification, string, AppThunkConfig>(
  'notifications/markRead',
  async (id, { extra, rejectWithValue }) => {
    try {
      return await notificationsApi.markRead(extra.http, id);
    } catch (e) {
      return rejectWithValue(toRequestError(e));
    }
  },
);

export const markAllNotificationsRead = createAsyncThunk<AppNotification[], void, AppThunkConfig>(
  'notifications/markAllRead',
  async (_, { extra, rejectWithValue }) => {
    try {
      return await notificationsApi.markAllRead(extra.http);
    } catch (e) {
      return rejectWithValue(toRequestError(e));
    }
  },
);

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchNotifications.pending, (state) => {
        state.status = 'loading';
      })
      .addCase(fetchNotifications.fulfilled, (state, { payload }) => {
        state.status = 'succeeded';
        state.error = null;
        adapter.setAll(state, payload);
      })
      .addCase(fetchNotifications.rejected, (state, { payload, error }) => {
        state.status = 'failed';
        state.error = payload ?? { message: error.message ?? 'Failed to load notifications' };
      })
      // optimistic "read" with rollback
      .addCase(markNotificationRead.pending, (state, { meta }) => {
        const n = state.entities[meta.arg];
        if (n) n.read = true;
      })
      .addCase(markNotificationRead.rejected, (state, { meta, payload }) => {
        const n = state.entities[meta.arg];
        if (n) n.read = false;
        state.error = payload ?? null;
      })
      .addCase(markAllNotificationsRead.fulfilled, (state, { payload }) => {
        adapter.setAll(state, payload);
      })
      .addCase(markAllNotificationsRead.rejected, (state, { payload }) => {
        state.error = payload ?? null;
      });
  },
});

export const notificationsReducer = notificationsSlice.reducer;

export interface NotificationsRootState {
  notifications: NotificationsState;
}
const selectors = adapter.getSelectors((s: NotificationsRootState) => s.notifications);
export const selectAllNotifications = selectors.selectAll;
export const selectNotificationsMeta = (s: NotificationsRootState) => s.notifications;
export const selectUnreadCount = createSelector([selectAllNotifications], (all) => all.filter((n) => !n.read).length);
