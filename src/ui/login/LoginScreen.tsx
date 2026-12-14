'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { createSignInGateway } from '@/composition/container';
import { attemptSignIn, passwordToggle, validateLoginForm, type LoginField, type LoginFieldError } from './loginForm';

const ERROR_LIST_ID = 'login-errors';

/**
 * The sign-in screen. It renders outside the planner providers, so opening it never loads or
 * changes planner data. Credentials live only in this component's state.
 */
export function LoginScreen() {
  const gateway = useMemo(() => createSignInGateway(), []);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [errors, setErrors] = useState<LoginFieldError[]>([]);
  const [failure, setFailure] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const alertRef = useRef<HTMLUListElement>(null);

  const problems = failure ? [...errors.map((e) => e.message), failure] : errors.map((e) => e.message);
  const toggle = passwordToggle(passwordVisible);
  const hasError = (field: LoginField) => errors.some((e) => e.field === field);
  const problemsKey = problems.join('\n');

  // Move focus to the alert whenever a new set of problems appears (NFR1).
  useEffect(() => {
    if (problemsKey !== '') alertRef.current?.focus();
  }, [problemsKey, errors, failure]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setNotice(null);
    setFailure(null);
    const found = validateLoginForm({ email, password });
    setErrors(found);
    if (found.length > 0) return;

    setBusy(true);
    try {
      const outcome = await attemptSignIn(gateway, { email, password });
      if (outcome.kind === 'error') setFailure(outcome.message);
      else if (outcome.kind === 'preview') setNotice(outcome.message);
      // 'signed-in' is not reachable with the placeholder; a real gateway would navigate here.
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="login">
      <div className="login-card">
        <p className="brand login-brand"><i aria-hidden="true" />Throughline</p>
        <h1>Sign in to Throughline</h1>

        <form noValidate onSubmit={(e) => void submit(e)} aria-busy={busy}>
          {problems.length > 0 && (
            <ul className="note" role="alert" tabIndex={-1} id={ERROR_LIST_ID} ref={alertRef} data-testid="login-errors">
              {problems.map((p) => <li key={p}>{p}</li>)}
            </ul>
          )}

          <div className="field">
            <label htmlFor="login-email">Email</label>
            <input
              type="email" id="login-email" name="email" autoComplete="username" inputMode="email"
              value={email} onChange={(e) => setEmail(e.target.value)}
              aria-invalid={hasError('email') || undefined}
              aria-describedby={hasError('email') ? ERROR_LIST_ID : undefined}
              data-testid="login-email"
            />
          </div>

          <div className="field">
            <label htmlFor="login-password">Password</label>
            <div className="login-pw">
              <input
                type={toggle.inputType} id="login-password" name="password" autoComplete="current-password"
                value={password} onChange={(e) => setPassword(e.target.value)}
                aria-invalid={hasError('password') || undefined}
                aria-describedby={hasError('password') ? ERROR_LIST_ID : undefined}
                data-testid="login-password"
              />
              <button
                type="button" className="btn ghost sm"
                aria-pressed={passwordVisible} aria-controls="login-password"
                onClick={() => setPasswordVisible((v) => !v)}
                data-testid="login-toggle-password"
              >
                {toggle.label}
              </button>
            </div>
          </div>

          <button type="submit" className="btn primary login-submit" disabled={busy} data-testid="login-submit">
            {busy ? 'Signing in...' : 'Sign in'}
          </button>

          <p className="help login-status" role="status" data-testid="login-status">{notice ?? ''}</p>
        </form>

        <Link href="/" className="btn link login-back" data-testid="login-back">Back to planner</Link>
      </div>
    </main>
  );
}
