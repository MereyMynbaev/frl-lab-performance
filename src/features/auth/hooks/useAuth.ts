import { useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useAppDispatch } from '@/core/store';
import type { LoginRequest } from '@/shared/api/contracts';
import { login as loginThunk, signOut } from '../model/authSlice';
import { selectAuth } from '../model/selectors';

/**
 * Facade hook: components use `useAuth()` instead of touching Redux directly,
 * so the state-management technology could be swapped without changing UI code.
 */
export function useAuth() {
  const dispatch = useAppDispatch();
  const { user, loginStatus, loginError } = useSelector(selectAuth);

  const login = useCallback((credentials: LoginRequest) => dispatch(loginThunk(credentials)).unwrap(), [dispatch]);
  const logout = useCallback(() => dispatch(signOut()), [dispatch]);

  return { user, isAuthenticated: user !== null, isLoggingIn: loginStatus === 'loading', loginError, login, logout };
}
