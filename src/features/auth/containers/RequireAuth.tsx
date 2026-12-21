import type { ReactNode } from 'react';
import { useSelector } from 'react-redux';
import { Navigate, useLocation } from 'react-router-dom';
import { useAppDispatch } from '@/core/store';
import { ErrorState, PageLoader } from '@/shared/ui';
import { restoreSession } from '../model/authSlice';
import { selectIsAuthenticated, selectSessionError, selectSessionStatus } from '../model/selectors';

/** Route guard: waits for session restore, then redirects anonymous users to /login. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch();
  const status = useSelector(selectSessionStatus);
  const error = useSelector(selectSessionError);
  const authenticated = useSelector(selectIsAuthenticated);
  const location = useLocation();

  if (status === 'idle' || status === 'loading') return <PageLoader label="Restoring session…" />;
  if (status === 'failed' && error) {
    return (
      <div className="auth-screen">
        <ErrorState message={error.message} onRetry={() => void dispatch(restoreSession())} />
      </div>
    );
  }
  if (!authenticated) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}
