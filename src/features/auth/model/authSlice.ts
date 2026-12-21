import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import type { AppThunkConfig, CoreDispatch } from '@/core/store';
import { toRequestError } from '@/core/store';
import { tokenStorage } from '@/core/storage/tokenStorage';
import type { LoginRequest, ProfileUpdateRequest, User } from '@/shared/api/contracts';
import type { AsyncStatus, RequestError } from '@/shared/lib/async';
import { authApi } from '../api/authApi';

export interface AuthState {
  user: User | null;
  /** 'idle' until the persisted session has been checked on startup. */
  sessionStatus: AsyncStatus;
  loginStatus: AsyncStatus;
  loginError: RequestError | null;
  profileStatus: AsyncStatus;
  profileError: RequestError | null;
  /** Set when the session could not be verified for a reason other than 401 (e.g. server down). */
  sessionError: RequestError | null;
}

export const initialAuthState: AuthState = {
  user: null,
  sessionStatus: 'idle',
  loginStatus: 'idle',
  loginError: null,
  profileStatus: 'idle',
  profileError: null,
  sessionError: null,
};

export const login = createAsyncThunk<User, LoginRequest, AppThunkConfig>(
  'auth/login',
  async (credentials, { extra, rejectWithValue }) => {
    try {
      const { token, user } = await authApi.login(extra.http, credentials);
      tokenStorage.set(token);
      return user;
    } catch (e) {
      return rejectWithValue(toRequestError(e));
    }
  },
);

/** Restores the session from a persisted token on application start. */
export const restoreSession = createAsyncThunk<User | null, void, AppThunkConfig>(
  'auth/restoreSession',
  async (_, { extra, rejectWithValue }) => {
    if (!tokenStorage.get()) return null;
    try {
      return await authApi.me(extra.http);
    } catch (e) {
      const error = toRequestError(e);
      // Only an explicit 401 invalidates the token; a transient network error must not log the user out.
      if (error.status === 401) tokenStorage.clear();
      return rejectWithValue(error);
    }
  },
);

export const updateProfile = createAsyncThunk<User, ProfileUpdateRequest, AppThunkConfig>(
  'auth/updateProfile',
  async (patch, { extra, rejectWithValue }) => {
    try {
      return await authApi.updateProfile(extra.http, patch);
    } catch (e) {
      return rejectWithValue(toRequestError(e));
    }
  },
);

const authSlice = createSlice({
  name: 'auth',
  initialState: initialAuthState,
  reducers: {
    /** Pure state transition; the side effect (token removal) lives in `signOut`. */
    loggedOut: () => ({ ...initialAuthState, sessionStatus: 'succeeded' as const }),
    profileFeedbackCleared: (state) => {
      state.profileStatus = 'idle';
      state.profileError = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.loginStatus = 'loading';
        state.loginError = null;
      })
      .addCase(login.fulfilled, (state, { payload }) => {
        state.loginStatus = 'succeeded';
        state.sessionStatus = 'succeeded';
        state.user = payload;
      })
      .addCase(login.rejected, (state, { payload, error }) => {
        state.loginStatus = 'failed';
        state.loginError = payload ?? { message: error.message ?? 'Login failed' };
      })
      .addCase(restoreSession.pending, (state) => {
        state.sessionStatus = 'loading';
        state.sessionError = null;
      })
      .addCase(restoreSession.fulfilled, (state, { payload }) => {
        state.sessionStatus = 'succeeded';
        state.user = payload;
      })
      .addCase(restoreSession.rejected, (state, { payload, error }) => {
        state.user = null;
        if (payload?.status === 401) {
          state.sessionStatus = 'succeeded'; // checked: anonymous
        } else {
          state.sessionStatus = 'failed';
          state.sessionError = payload ?? { message: error.message ?? 'Could not verify session' };
        }
      })
      .addCase(updateProfile.pending, (state) => {
        state.profileStatus = 'loading';
        state.profileError = null;
      })
      .addCase(updateProfile.fulfilled, (state, { payload }) => {
        state.profileStatus = 'succeeded';
        state.user = payload;
      })
      .addCase(updateProfile.rejected, (state, { payload, error }) => {
        state.profileStatus = 'failed';
        state.profileError = payload ?? { message: error.message ?? 'Update failed' };
      });
  },
});

export const { loggedOut, profileFeedbackCleared } = authSlice.actions;
export const authReducer = authSlice.reducer;

/** Thunk: clears persisted credentials, then resets state. */
export const signOut = () => (dispatch: CoreDispatch) => {
  tokenStorage.clear();
  dispatch(loggedOut());
};
