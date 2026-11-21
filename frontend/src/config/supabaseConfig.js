const PLACEHOLDER_TOKENS = [
  'your-project',
  'your_project',
  'your-project-url',
  'your-anon-key',
  'your_anon_key',
  'your-supabase',
  'your_supabase',
  'placeholder',
  'example.supabase.co',
  'eyjhbgcioi...',
  'changeme',
  'replace-me',
  'replace_me',
];

export function cleanEnvValue(raw) {
  if (typeof raw !== 'string') return '';
  let val = raw.trim();
  if (
    (val.startsWith('"') && val.endsWith('"') && val.length >= 2) ||
    (val.startsWith("'") && val.endsWith("'") && val.length >= 2)
  ) {
    val = val.slice(1, -1).trim();
  }
  return val;
}

export function isPlaceholderValue(value) {
  if (!value) return false;
  const lower = value.toLowerCase();
  return PLACEHOLDER_TOKENS.some((token) => lower.includes(token));
}

export function isValidSupabaseUrl(url) {
  if (!url || isPlaceholderValue(url)) return false;
  if (!url.startsWith('https://')) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && Boolean(parsed.hostname) && parsed.hostname.includes('.');
  } catch {
    return false;
  }
}

export function isValidSupabaseKey(key) {
  if (!key || isPlaceholderValue(key)) return false;
  return key.length >= 10;
}

export function readSupabaseConfig(env = import.meta.env) {
  const url = cleanEnvValue(env?.VITE_SUPABASE_URL);
  const anonKey = cleanEnvValue(env?.VITE_SUPABASE_ANON_KEY);
  const publishableKey = cleanEnvValue(env?.VITE_SUPABASE_PUBLISHABLE_KEY);
  const key = anonKey || publishableKey;

  const missingOrInvalid = [];
  if (!isValidSupabaseUrl(url)) {
    missingOrInvalid.push('VITE_SUPABASE_URL');
  }
  if (!isValidSupabaseKey(key)) {
    missingOrInvalid.push('VITE_SUPABASE_ANON_KEY (or VITE_SUPABASE_PUBLISHABLE_KEY)');
  }

  return {
    url,
    key,
    isConfigured: missingOrInvalid.length === 0,
    missingOrInvalid,
  };
}

const initialConfig = readSupabaseConfig();

export const SUPABASE_URL = initialConfig.url;
export const SUPABASE_ANON_KEY = initialConfig.key;
export const isSupabaseConfigured = initialConfig.isConfigured;
export const missingSupabaseEnvVars = initialConfig.missingOrInvalid;

if (import.meta.env?.DEV && !isSupabaseConfigured) {
  console.warn(
    `[Supabase] Missing or invalid env var(s): ${missingSupabaseEnvVars.join(', ')}. Guest mode remains available.`
  );
}
