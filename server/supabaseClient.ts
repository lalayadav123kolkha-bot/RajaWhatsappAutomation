import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedClient: SupabaseClient | null = null;
let cachedConfigKey = '';

function readSupabaseEnv(): { url: string; serviceRoleKey: string } {
  const url = (process.env.SUPABASE_URL || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  return { url, serviceRoleKey };
}

export function isSupabaseConfigured(): boolean {
  const { url, serviceRoleKey } = readSupabaseEnv();
  return Boolean(url && serviceRoleKey);
}

/**
 * Inspects only the key format/role claim (never logs or returns the secret value)
 * to catch accidental use of an anon/publishable key in SUPABASE_SERVICE_ROLE_KEY.
 */
export function getSupabaseKeyRoleHint(): string {
  const { serviceRoleKey } = readSupabaseEnv();
  if (!serviceRoleKey) return 'missing';

  if (serviceRoleKey.startsWith('sb_publishable_')) {
    return 'publishable';
  }
  if (serviceRoleKey.startsWith('sb_secret_')) {
    return 'service_role';
  }
  const parts = serviceRoleKey.split('.');
  if (parts.length === 3) {
    try {
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
        role?: string;
      };
      if (typeof payload.role === 'string') {
        return payload.role;
      }
    } catch {
      return 'unknown';
    }
  }
  return 'unknown';
}

export function isLikelyNonServiceRoleKey(): boolean {
  const role = getSupabaseKeyRoleHint();
  return role === 'anon' || role === 'authenticated' || role === 'publishable';
}

/**
 * Returns a server-only Supabase admin client using SUPABASE_SERVICE_ROLE_KEY.
 * Never expose this client or its key to frontend code.
 */
export function getSupabaseAdmin(): SupabaseClient {
  const { url, serviceRoleKey } = readSupabaseEnv();
  if (!url || !serviceRoleKey) {
    throw new Error(
      'Supabase session storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY on the server.',
    );
  }

  const nextKey = `${url}::${serviceRoleKey.length}`;
  if (cachedClient && cachedConfigKey === nextKey) {
    return cachedClient;
  }

  cachedClient = createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
  cachedConfigKey = nextKey;
  return cachedClient;
}
