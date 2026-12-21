import type { AuthState } from './authSlice';

/** The only part of the global state this feature knows about. */
export interface AuthRootState {
  auth: AuthState;
}

export const selectAuth = (s: AuthRootState) => s.auth;
export const selectCurrentUser = (s: AuthRootState) => s.auth.user;
export const selectIsAuthenticated = (s: AuthRootState) => s.auth.user !== null;
export const selectSessionStatus = (s: AuthRootState) => s.auth.sessionStatus;
export const selectSessionError = (s: AuthRootState) => s.auth.sessionError;
