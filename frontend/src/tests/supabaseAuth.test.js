import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const mockSupabaseAuth = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  signOut: vi.fn(),
  getSession: vi.fn(),
  onAuthStateChange: vi.fn(),
}));

vi.mock('../lib/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: mockSupabaseAuth,
  },
}));

import {
  signIn,
  signUp,
  signOut,
  continueAsGuest,
  EMPTY_CREDENTIALS_MESSAGE,
  INVALID_EMAIL_MESSAGE,
  SHORT_PASSWORD_MESSAGE,
  INVALID_LOGIN_MESSAGE,
  EMAIL_NOT_CONFIRMED_MESSAGE,
  CHECK_EMAIL_MESSAGE,
  ALREADY_REGISTERED_MESSAGE,
} from '../services/authPlaceholder';
import LoginPage from '../components/auth/LoginPage';
import App from '../App';

describe('Supabase Auth Service (Mocked Client)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSupabaseAuth.getSession.mockResolvedValue({ data: { session: null }, error: null });
    mockSupabaseAuth.onAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: vi.fn() } },
    });
  });

  it('signIn calls supabase.auth.signInWithPassword with trimmed email and password and returns session', async () => {
    const fakeSession = { access_token: 'tok_123', user: { id: 'u1', email: 'a@example.com' } };
    mockSupabaseAuth.signInWithPassword.mockResolvedValueOnce({
      data: { user: fakeSession.user, session: fakeSession },
      error: null,
    });

    const res = await signIn('  a@example.com ', 'secret123');

    expect(mockSupabaseAuth.signInWithPassword).toHaveBeenCalledTimes(1);
    expect(mockSupabaseAuth.signInWithPassword).toHaveBeenCalledWith({
      email: 'a@example.com',
      password: 'secret123',
    });
    expect(res).toEqual({
      ok: true,
      status: 'signed_in',
      user: fakeSession.user,
      session: fakeSession,
    });
  });

  it('signIn rejects empty fields and invalid emails before calling Supabase', async () => {
    expect(await signIn('', 'secret123')).toEqual({
      ok: false,
      status: 'validation_error',
      message: EMPTY_CREDENTIALS_MESSAGE,
    });
    expect(await signIn('bad-email', 'secret123')).toEqual({
      ok: false,
      status: 'validation_error',
      message: INVALID_EMAIL_MESSAGE,
    });
    expect(mockSupabaseAuth.signInWithPassword).not.toHaveBeenCalled();
  });

  it('maps Supabase Invalid login credentials and Email not confirmed errors to friendly notices', async () => {
    mockSupabaseAuth.signInWithPassword.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { message: 'Invalid login credentials' },
    });
    const invalidRes = await signIn('user@example.com', 'wrongpass');
    expect(invalidRes).toEqual({
      ok: false,
      status: 'invalid_credentials',
      message: INVALID_LOGIN_MESSAGE,
    });

    mockSupabaseAuth.signInWithPassword.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { message: 'Email not confirmed' },
    });
    const unconfirmedRes = await signIn('user@example.com', 'secret123');
    expect(unconfirmedRes).toEqual({
      ok: false,
      status: 'email_not_confirmed',
      message: EMAIL_NOT_CONFIRMED_MESSAGE,
    });
  });

  it('signUp enforces password minimum length and passes emailRedirectTo and username metadata', async () => {
    const shortRes = await signUp('new@example.com', '12345', 'planner');
    expect(shortRes).toEqual({
      ok: false,
      status: 'validation_error',
      message: SHORT_PASSWORD_MESSAGE,
    });
    expect(mockSupabaseAuth.signUp).not.toHaveBeenCalled();

    const originalWindow = globalThis.window;
    globalThis.window = { location: { origin: 'http://localhost:5173' } };
    try {
      mockSupabaseAuth.signUp.mockResolvedValueOnce({
        data: {
          user: { id: 'u2', email: 'new@example.com', identities: [{ id: 'id_1' }] },
          session: null,
        },
        error: null,
      });

      const res = await signUp(' new@example.com ', 'secret123', '  civic_planner ');

      expect(mockSupabaseAuth.signUp).toHaveBeenCalledTimes(1);
      expect(mockSupabaseAuth.signUp).toHaveBeenCalledWith({
        email: 'new@example.com',
        password: 'secret123',
        options: {
          emailRedirectTo: 'http://localhost:5173',
          data: { username: 'civic_planner' },
        },
      });
      expect(res).toEqual({
        ok: true,
        status: 'confirmation_required',
        message: CHECK_EMAIL_MESSAGE,
        user: { id: 'u2', email: 'new@example.com', identities: [{ id: 'id_1' }] },
        session: null,
      });
    } finally {
      globalThis.window = originalWindow;
    }
  });

  it('signUp detects already-registered accounts when confirmation is on (identities: [])', async () => {
    mockSupabaseAuth.signUp.mockResolvedValueOnce({
      data: {
        user: { id: 'u_existing', email: 'existing@example.com', identities: [] },
        session: null,
      },
      error: null,
    });

    const res = await signUp('existing@example.com', 'secret123', '');
    expect(res).toEqual({
      ok: false,
      status: 'already_registered',
      message: ALREADY_REGISTERED_MESSAGE,
    });
  });

  it('signOut calls supabase.auth.signOut and continueAsGuest never touches Supabase', async () => {
    mockSupabaseAuth.signOut.mockResolvedValueOnce({ error: null });
    const outRes = await signOut();
    expect(mockSupabaseAuth.signOut).toHaveBeenCalledTimes(1);
    expect(outRes).toEqual({ ok: true, status: 'signed_out' });

    vi.clearAllMocks();
    const guestRes = continueAsGuest();
    expect(guestRes).toEqual({ ok: true, mode: 'guest' });
    expect(mockSupabaseAuth.signInWithPassword).not.toHaveBeenCalled();
    expect(mockSupabaseAuth.signUp).not.toHaveBeenCalled();
    expect(mockSupabaseAuth.signOut).not.toHaveBeenCalled();
  });

  it('LoginPage renders optional Username field only in signup mode and App never mounts map before session/Guest', () => {
    const loginHtml = renderToStaticMarkup(
      React.createElement(LoginPage, { onContinueAsGuest: () => {}, initialMode: 'login' })
    );
    expect(loginHtml).toContain('Email');
    expect(loginHtml).not.toContain('Username (optional)');
    expect(loginHtml).toContain('Log in');
    expect(loginHtml).toContain('Sign up');
    expect(loginHtml).toContain('Guest');

    const signupHtml = renderToStaticMarkup(
      React.createElement(LoginPage, { onContinueAsGuest: () => {}, initialMode: 'signup' })
    );
    expect(signupHtml).toContain('Email');
    expect(signupHtml).toContain('Username (optional)');
    expect(signupHtml).toContain('Create account');
    expect(signupHtml).toContain('Back to log in');

    const appHtml = renderToStaticMarkup(React.createElement(App));
    expect(appHtml).toContain('login-page');
    expect(appHtml).not.toContain('map-viewport');
  });
});
