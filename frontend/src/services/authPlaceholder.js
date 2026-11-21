/**
 * Placeholder authentication module structured for easy Supabase integration later.
 * Wire `frontend/src/lib/supabase.ts` (`signInWithPassword`, `signUpWithPassword`,
 * `signInAnonymously`) into these functions when enabling backend accounts.
 *
 * No credentials are stored or transmitted in this front-end-only stage.
 */

export const AUTH_COMING_SOON_MESSAGE = 'Accounts are coming soon. Please continue as Guest.';
export const EMPTY_CREDENTIALS_MESSAGE =
  'Please enter both username and password, or continue as Guest.';

export function signIn(username, password) {
  const user = typeof username === 'string' ? username.trim() : '';
  const pass = typeof password === 'string' ? password.trim() : '';
  if (!user || !pass) {
    return { ok: false, status: 'validation_error', message: EMPTY_CREDENTIALS_MESSAGE };
  }
  return { ok: false, status: 'not_implemented', message: AUTH_COMING_SOON_MESSAGE };
}

export function signUp(username, password) {
  const user = typeof username === 'string' ? username.trim() : '';
  const pass = typeof password === 'string' ? password.trim() : '';
  if (!user || !pass) {
    return { ok: false, status: 'validation_error', message: EMPTY_CREDENTIALS_MESSAGE };
  }
  return { ok: false, status: 'not_implemented', message: AUTH_COMING_SOON_MESSAGE };
}

export function continueAsGuest() {
  return { ok: true, mode: 'guest' };
}
