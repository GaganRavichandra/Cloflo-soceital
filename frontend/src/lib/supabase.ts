import { createClient, SupabaseClient, User } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseAnonKey &&
  !supabaseUrl.includes('your-project') &&
  !supabaseAnonKey.includes('eyJhbGciOi...') &&
  !supabaseAnonKey.includes('your_supabase_publishable_key_here')
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;

// Local fallback user session storage
const GUEST_STORAGE_KEY = 'b2w_guest_user';

export const getLocalGuestUser = (): User => {
  let stored = localStorage.getItem(GUEST_STORAGE_KEY);
  if (!stored) {
    const guestUser = {
      id: 'guest-' + Math.random().toString(36).substring(2, 10),
      aud: 'authenticated',
      role: 'authenticated',
      email: 'guest@bengaluru-flood-twin.local',
      app_metadata: { provider: 'anonymous' },
      user_metadata: { is_anonymous: true, display_name: 'Guest Citizen' },
      created_at: new Date().toISOString(),
    } as unknown as User;
    localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(guestUser));
    return guestUser;
  }
  return JSON.parse(stored);
};

export const getCurrentUser = async (): Promise<User | null> => {
  if (supabase) {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) return user;
  }
  return getLocalGuestUser();
};

export const signInAnonymously = async (): Promise<User> => {
  if (supabase) {
    try {
      const { data, error } = await supabase.auth.signInAnonymously();
      if (!error && data.user) return data.user;
    } catch {
      // fallback to local guest
    }
  }
  return getLocalGuestUser();
};

export const signInWithPassword = async (email: string, password: string) => {
  if (!supabase) {
    throw new Error('Supabase is not configured. Running in offline preview mode.');
  }
  return await supabase.auth.signInWithPassword({ email, password });
};

export const signUpWithPassword = async (email: string, password: string) => {
  if (!supabase) {
    throw new Error('Supabase is not configured. Running in offline preview mode.');
  }
  return await supabase.auth.signUp({ email, password });
};

export const signOut = async () => {
  if (supabase) {
    await supabase.auth.signOut();
  }
  localStorage.removeItem(GUEST_STORAGE_KEY);
};
