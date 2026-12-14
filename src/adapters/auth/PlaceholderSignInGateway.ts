import { type SignInCredentials, type SignInGateway, type SignInResult } from '@/application/ports';

export interface PlaceholderSignInOptions {
  /** How long the fake call takes, so the form's busy state is visible. Use 0 in tests. */
  readonly delayMs?: number;
}

/**
 * The default sign-in gateway: no real service is connected yet. It waits briefly, then reports
 * `not-connected`. It makes no network call and does not store, log or keep the credentials.
 *
 * To connect a real service, write another class that implements `SignInGateway` and return it
 * from `createSignInGateway()` in `src/composition/container.ts`.
 */
export class PlaceholderSignInGateway implements SignInGateway {
  readonly name = 'Not connected';
  private readonly delayMs: number;

  constructor({ delayMs = 600 }: PlaceholderSignInOptions = {}) {
    if (!Number.isFinite(delayMs) || delayMs < 0) {
      throw new RangeError(`delayMs must be a non-negative number, got ${delayMs}`);
    }
    this.delayMs = delayMs;
  }

  // The credentials are deliberately unused: nothing is checked, sent, stored or logged.
  async signIn(_credentials: SignInCredentials): Promise<SignInResult> {
    if (this.delayMs > 0) {
      await new Promise<void>((resolve) => setTimeout(resolve, this.delayMs));
    }
    return { status: 'not-connected' };
  }
}
