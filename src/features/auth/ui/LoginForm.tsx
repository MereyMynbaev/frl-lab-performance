import { useState, type FormEvent } from 'react';
import type { LoginRequest } from '@/shared/api/contracts';
import { Button, TextField } from '@/shared/ui';

export interface LoginFormProps {
  onSubmit: (credentials: LoginRequest) => void;
  isSubmitting: boolean;
  error?: string;
  defaultEmail?: string;
  defaultPassword?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Presentational component: owns only form-local state and validation. */
export function LoginForm({ onSubmit, isSubmitting, error, defaultEmail = '', defaultPassword = '' }: LoginFormProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState(defaultPassword);
  const [touched, setTouched] = useState(false);

  const emailError = touched && !EMAIL_RE.test(email) ? 'Enter a valid email address' : undefined;
  const passwordError = touched && password.length < 4 ? 'Password must contain at least 4 characters' : undefined;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!EMAIL_RE.test(email) || password.length < 4) return;
    onSubmit({ email, password });
  };

  return (
    <form className="form" onSubmit={handleSubmit} noValidate aria-label="Sign in">
      <TextField label="Email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={emailError} />
      <TextField
        label="Password"
        type="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={passwordError}
      />
      {error && (
        <div className="alert alert--error" role="alert">
          {error}
        </div>
      )}
      <Button type="submit" loading={isSubmitting}>
        Sign in
      </Button>
    </form>
  );
}
