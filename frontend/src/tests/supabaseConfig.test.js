import { describe, it, expect, vi, afterEach } from 'vitest';

describe('Supabase Config Standardization (supabaseConfig.js & lib/supabase.ts)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('reports not configured and exports null supabase client when env vars are missing', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '');
    vi.resetModules();

    const cfg = await import('../config/supabaseConfig');
    const lib = await import('../lib/supabase');

    expect(cfg.isSupabaseConfigured).toBe(false);
    expect(cfg.missingSupabaseEnvVars).toContain('VITE_SUPABASE_URL');
    expect(cfg.missingSupabaseEnvVars).toContain(
      'VITE_SUPABASE_ANON_KEY (or VITE_SUPABASE_PUBLISHABLE_KEY)'
    );
    expect(lib.isSupabaseConfigured).toBe(false);
    expect(lib.supabase).toBeNull();
  });

  it('rejects placeholder values and non-https / malformed URLs', async () => {
    const badCases = [
      ['https://your-project-ref.supabase.co', 'dummy_valid_length_key_123'],
      ['https://demo.supabase.co', 'your-anon-key'],
      ['https://demo.supabase.co', 'your_supabase_publishable_key_here'],
      ['http://insecure.supabase.co', 'dummy_valid_length_key_123'],
      ['not-a-url', 'dummy_valid_length_key_123'],
      ['https://demo.supabase.co', 'short'],
    ];

    for (const [url, key] of badCases) {
      vi.stubEnv('VITE_SUPABASE_URL', url);
      vi.stubEnv('VITE_SUPABASE_ANON_KEY', key);
      vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '');
      vi.resetModules();

      const cfg = await import('../config/supabaseConfig');
      expect(cfg.isSupabaseConfigured).toBe(false);
    }
  });

  it('trims whitespace and surrounding quotes on env vars', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', '  "https://test-trimmed.supabase.co"  ');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', "  'dummy_trimmed_publishable_key_999' ");
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '');
    vi.resetModules();

    const cfg = await import('../config/supabaseConfig');
    expect(cfg.isSupabaseConfigured).toBe(true);
    expect(cfg.SUPABASE_URL).toBe('https://test-trimmed.supabase.co');
    expect(cfg.SUPABASE_ANON_KEY).toBe('dummy_trimmed_publishable_key_999');
  });

  it('falls back to VITE_SUPABASE_PUBLISHABLE_KEY when VITE_SUPABASE_ANON_KEY is missing', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://test-fallback.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', '');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'dummy_publishable_fallback_key_123');
    vi.resetModules();

    const cfg = await import('../config/supabaseConfig');
    expect(cfg.isSupabaseConfigured).toBe(true);
    expect(cfg.SUPABASE_ANON_KEY).toBe('dummy_publishable_fallback_key_123');
  });

  it('creates a configured Supabase client only when valid URL and key are provided', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://test-valid.supabase.co');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'dummy_valid_client_key_12345');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '');
    vi.resetModules();

    const cfg = await import('../config/supabaseConfig');
    const lib = await import('../lib/supabase');

    expect(cfg.isSupabaseConfigured).toBe(true);
    expect(cfg.missingSupabaseEnvVars).toEqual([]);
    expect(lib.isSupabaseConfigured).toBe(true);
    expect(lib.supabase).not.toBeNull();
    expect(typeof lib.supabase.auth.signInWithPassword).toBe('function');
  });
});
