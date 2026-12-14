import { describe, expect, it } from 'vitest';
import { PlaceholderSignInGateway } from '@/adapters/auth/PlaceholderSignInGateway';
import { type SignInGateway } from '@/application/ports';
import { attemptSignIn, LOGIN_MESSAGES, passwordToggle, validateLoginForm } from './loginForm';

const valid = { email: 'alex@example.com', password: 'correct horse' };

function rejectingGateway(reason: unknown): SignInGateway {
  return { name: 'Failing', signIn: () => Promise.reject(reason) };
}

describe('validateLoginForm', () => {
  it('accepts a valid email and password', () => {
    expect(validateLoginForm(valid)).toEqual([]);
  });

  it.each(['', '   '])('asks for an email when it is %j (FR3.1)', (email) => {
    expect(validateLoginForm({ ...valid, email })).toEqual([{ field: 'email', message: 'Enter your email address.' }]);
  });

  it.each(['alex', 'alex@', '@example.com', 'alex@example'])('rejects %j as not a valid email (FR3.2)', (email) => {
    expect(validateLoginForm({ ...valid, email })).toEqual([{ field: 'email', message: 'Enter a valid email address.' }]);
  });

  it('asks for a password when it is empty (FR3.3)', () => {
    expect(validateLoginForm({ ...valid, password: '' })).toEqual([{ field: 'password', message: 'Enter your password.' }]);
  });

  it('reports both problems, email first, when both fields are empty', () => {
    expect(validateLoginForm({ email: '', password: '' }).map((e) => e.field)).toEqual(['email', 'password']);
  });
});

describe('passwordToggle (FR2.2)', () => {
  it('hides the password and offers to show it', () => {
    expect(passwordToggle(false)).toEqual({ inputType: 'password', label: 'Show password' });
  });

  it('shows the password and offers to hide it', () => {
    expect(passwordToggle(true)).toEqual({ inputType: 'text', label: 'Hide password' });
  });
});

describe('attemptSignIn', () => {
  it('returns the preview message from the placeholder gateway (FR4.3)', async () => {
    const outcome = await attemptSignIn(new PlaceholderSignInGateway({ delayMs: 0 }), valid);
    expect(outcome).toEqual({ kind: 'preview', message: "Sign-in isn't connected yet. This screen is a preview." });
  });

  it('returns the error message when the gateway rejects (FR4.4)', async () => {
    const outcome = await attemptSignIn(rejectingGateway(new Error('Service unavailable')), valid);
    expect(outcome).toEqual({ kind: 'error', message: 'Service unavailable' });
  });

  it('falls back to a default message for a rejection without a message (FR4.4)', async () => {
    expect(await attemptSignIn(rejectingGateway('nope'), valid)).toEqual({ kind: 'error', message: LOGIN_MESSAGES.fallbackError });
    expect(await attemptSignIn(rejectingGateway(new Error('')), valid)).toEqual({ kind: 'error', message: LOGIN_MESSAGES.fallbackError });
  });
});
