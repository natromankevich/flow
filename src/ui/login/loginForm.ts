import { type SignInCredentials, type SignInGateway } from '@/application/ports';

/** The login form's logic, kept free of React so it can be unit tested in a node environment. */

export type LoginField = 'email' | 'password';

export interface LoginFieldError {
  readonly field: LoginField;
  readonly message: string;
}

export const LOGIN_MESSAGES = {
  emailMissing: 'Enter your email address.',
  emailInvalid: 'Enter a valid email address.',
  passwordMissing: 'Enter your password.',
  preview: "Sign-in isn't connected yet. This screen is a preview.",
  fallbackError: 'Something went wrong. Try again.',
} as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Returns the form's problems in field order (email first). An empty list means the form can be sent. */
export function validateLoginForm({ email, password }: SignInCredentials): LoginFieldError[] {
  const errors: LoginFieldError[] = [];
  const trimmedEmail = email.trim();
  if (trimmedEmail === '') {
    errors.push({ field: 'email', message: LOGIN_MESSAGES.emailMissing });
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.push({ field: 'email', message: LOGIN_MESSAGES.emailInvalid });
  }
  if (password === '') {
    errors.push({ field: 'password', message: LOGIN_MESSAGES.passwordMissing });
  }
  return errors;
}

export interface PasswordToggleView {
  readonly inputType: 'text' | 'password';
  readonly label: 'Hide password' | 'Show password';
}

/** What the password field and its toggle show: the label names what pressing the toggle will do. */
export function passwordToggle(visible: boolean): PasswordToggleView {
  return visible
    ? { inputType: 'text', label: 'Hide password' }
    : { inputType: 'password', label: 'Show password' };
}

export type SignInOutcome =
  | { readonly kind: 'preview'; readonly message: string }
  | { readonly kind: 'signed-in' }
  | { readonly kind: 'error'; readonly message: string };

/**
 * Calls the gateway and turns its result into something the screen can show.
 * A rejection is caught and returned as an `error` outcome, so the screen can display it.
 */
export async function attemptSignIn(gateway: SignInGateway, credentials: SignInCredentials): Promise<SignInOutcome> {
  try {
    const result = await gateway.signIn({ email: credentials.email.trim(), password: credentials.password });
    return result.status === 'signed-in'
      ? { kind: 'signed-in' }
      : { kind: 'preview', message: LOGIN_MESSAGES.preview };
  } catch (error) {
    const message = error instanceof Error && error.message.trim() !== '' ? error.message : LOGIN_MESSAGES.fallbackError;
    return { kind: 'error', message };
  }
}
