import { isSupabaseConfigured } from '../config/supabaseConfig';
import { supabase } from '../lib/supabase';

export const EMPTY_CREDENTIALS_MESSAGE =
  'Please enter both email and password, or continue as Guest.';
export const INVALID_EMAIL_MESSAGE = 'Please enter a valid email address.';
export const SHORT_PASSWORD_MESSAGE = 'Password must be at least 6 characters.';
export const INVALID_LOGIN_MESSAGE = 'Invalid email or password.';
export const EMAIL_NOT_CONFIRMED_MESSAGE = 'Please confirm your email first.';
export const CHECK_EMAIL_MESSAGE = 'Check your email to confirm your account, then log in.';
export const ALREADY_REGISTERED_MESSAGE = 'This email is already registered. Try logging in.';
export const SUPABASE_NOT_CONFIGURED_MESSAGE =
  'Authentication service is not configured. Please continue as Guest.';

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function mapSupabaseAuthError(error) {
  const raw = typeof error?.message === 'string' ? error.message.trim() : '';
  const lower = raw.toLowerCase();

  if (lower.includes('email not confirmed')) {
    return {
      ok: false,
      status: 'email_not_confirmed',
      message: EMAIL_NOT_CONFIRMED_MESSAGE,
    };
  }

  if (
    lower.includes('invalid login credentials') ||
    lower.includes('invalid credentials')
  ) {
    return {
      ok: false,
      status: 'invalid_credentials',
      message: INVALID_LOGIN_MESSAGE,
    };
  }

  if (
    lower.includes('user already registered') ||
    lower.includes('already been registered')
  ) {
    return {
      ok: false,
      status: 'already_registered',
      message: ALREADY_REGISTERED_MESSAGE,
    };
  }

  return {
    ok: false,
    status: 'auth_error',
    message: raw || 'Authentication failed. Please try again.',
  };
}

export async function signIn(email, password) {
  const cleanEmail = typeof email === 'string' ? email.trim() : '';
  const pass = typeof password === 'string' ? password : '';

  if (!cleanEmail || !pass.trim()) {
    return {
      ok: false,
      status: 'validation_error',
      message: EMPTY_CREDENTIALS_MESSAGE,
    };
  }

  if (!isValidEmail(cleanEmail)) {
    return {
      ok: false,
      status: 'validation_error',
      message: INVALID_EMAIL_MESSAGE,
    };
  }

  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      status: 'not_configured',
      message: SUPABASE_NOT_CONFIGURED_MESSAGE,
    };
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password: pass,
    });
    if (error) {
      return mapSupabaseAuthError(error);
    }
    return {
      ok: true,
      status: 'signed_in',
      user: data?.user ?? null,
      session: data?.session ?? null,
    };
  } catch (err) {
    return mapSupabaseAuthError(err);
  }
}

export async function signUp(email, password, username = '') {
  const cleanEmail = typeof email === 'string' ? email.trim() : '';
  const pass = typeof password === 'string' ? password : '';
  const cleanUsername = typeof username === 'string' ? username.trim() : '';

  if (!cleanEmail || !pass.trim()) {
    return {
      ok: false,
      status: 'validation_error',
      message: EMPTY_CREDENTIALS_MESSAGE,
    };
  }

  if (!isValidEmail(cleanEmail)) {
    return {
      ok: false,
      status: 'validation_error',
      message: INVALID_EMAIL_MESSAGE,
    };
  }

  if (pass.length < 6) {
    return {
      ok: false,
      status: 'validation_error',
      message: SHORT_PASSWORD_MESSAGE,
    };
  }

  if (!isSupabaseConfigured || !supabase) {
    return {
      ok: false,
      status: 'not_configured',
      message: SUPABASE_NOT_CONFIGURED_MESSAGE,
    };
  }

  try {
    const emailRedirectTo =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : undefined;

    const signUpOptions = {};
    if (emailRedirectTo) {
      signUpOptions.emailRedirectTo = emailRedirectTo;
    }
    if (cleanUsername) {
      signUpOptions.data = { username: cleanUsername };
    }

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password: pass,
      options: signUpOptions,
    });

    if (error) {
      return mapSupabaseAuthError(error);
    }

    // With email confirmation enabled, Supabase returns a user with identities: []
    // instead of an error when the email is already registered.
    if (
      data?.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      return {
        ok: false,
        status: 'already_registered',
        message: ALREADY_REGISTERED_MESSAGE,
      };
    }

    if (data?.session) {
      return {
        ok: true,
        status: 'signed_in',
        user: data.user ?? null,
        session: data.session,
      };
    }

    return {
      ok: true,
      status: 'confirmation_required',
      message: CHECK_EMAIL_MESSAGE,
      user: data?.user ?? null,
      session: null,
    };
  } catch (err) {
    return mapSupabaseAuthError(err);
  }
}

export async function signOut() {
  if (!supabase) {
    return { ok: true, status: 'signed_out' };
  }

  try {
    const { error } = await supabase.auth.signOut();
    if (error) {
      return {
        ok: false,
        status: 'auth_error',
        message: error.message || 'Could not sign out.',
      };
    }
    return { ok: true, status: 'signed_out' };
  } catch (err) {
    return {
      ok: false,
      status: 'auth_error',
      message: err?.message || 'Could not sign out.',
    };
  }
}

export function continueAsGuest() {
  return { ok: true, mode: 'guest' };
}
