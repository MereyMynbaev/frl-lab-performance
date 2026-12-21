import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useDocumentTitle } from '@/shared/hooks';
import { useAuth } from '../hooks/useAuth';
import { LoginForm } from '../ui/LoginForm';

export interface DemoAccount {
  label: string;
  email: string;
  password: string;
}

/** Container: connects the LoginForm presenter to the auth state and router. */
export default function LoginPage({ demoAccounts = [] }: { demoAccounts?: DemoAccount[] }) {
  useDocumentTitle('Sign in');
  const { isAuthenticated, isLoggingIn, loginError, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';
  const [prefill, setPrefill] = useState<DemoAccount | null>(demoAccounts[1] ?? demoAccounts[0] ?? null);

  if (isAuthenticated) return <Navigate to={from} replace />;

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="brand brand--lg">
          <span className="brand__logo">FL</span> FRL Lab
        </div>
        <p className="muted">Testing and experimental evaluation of an FRL traffic-signal control architecture.</p>
        <LoginForm
          key={prefill?.email ?? 'empty'}
          defaultEmail={prefill?.email}
          defaultPassword={prefill?.password}
          isSubmitting={isLoggingIn}
          error={loginError?.message}
          onSubmit={(c) =>
            login(c)
              .then(() => navigate(from, { replace: true }))
              .catch(() => {
                /* error is rendered from state */
              })
          }
        />
        {demoAccounts.length > 0 && (
          <div className="hint">
            Demo accounts:{' '}
            {demoAccounts.map((a) => (
              <button key={a.email} type="button" className="chip" aria-pressed={prefill?.email === a.email} onClick={() => setPrefill(a)}>
                {a.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
