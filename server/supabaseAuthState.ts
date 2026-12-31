import {
  BufferJSON,
  initAuthCreds,
  proto,
  type AuthenticationCreds,
  type AuthenticationState,
  type SignalDataTypeMap,
} from '@whiskeysockets/baileys';
import { VALIDATION_PATTERNS, type ConnectionStatus } from '../src/shared/validation.ts';
import {
  getSupabaseAdmin,
  getSupabaseKeyRoleHint,
  isLikelyNonServiceRoleKey,
  isSupabaseConfigured,
} from './supabaseClient.ts';

const TABLE_NAME = 'baileys_sessions';

function formatSupabaseError(operation: string, rawMessage: string): string {
  if (/permission denied/i.test(rawMessage)) {
    if (isLikelyNonServiceRoleKey()) {
      const detected = getSupabaseKeyRoleHint();
      return `${operation}: SUPABASE_SERVICE_ROLE_KEY appears to be a "${detected}" key instead of the service_role/secret key. Copy the service_role (or sb_secret_) key from Supabase -> Project Settings -> API.`;
    }
    return `${operation}: ${rawMessage}. Ensure SUPABASE_SERVICE_ROLE_KEY is the service_role/secret key and run: grant usage on schema public to service_role; grant all privileges on table public.baileys_sessions to service_role;`;
  }
  return `${operation}: ${rawMessage}`;
}

interface BaileysSessionRow {
  user_id: string;
  creds: unknown;
  keys: Record<string, unknown> | null;
  status: ConnectionStatus;
  phone_number: string;
  updated_at: string;
}

function assertValidUserId(uid: string): void {
  if (!VALIDATION_PATTERNS.SAFE_ID.test(uid)) {
    throw new Error('Invalid user identifier.');
  }
}

function serializeJsonb<T>(value: T): unknown {
  return JSON.parse(JSON.stringify(value, BufferJSON.replacer));
}

function deserializeJsonb<T>(raw: unknown): T {
  return JSON.parse(JSON.stringify(raw), BufferJSON.reviver) as T;
}

function makeKeyId(category: string, id: string): string {
  return `${category}:${id}`;
}

export interface SupabaseAuthStateHandle {
  state: AuthenticationState;
  saveCreds: () => Promise<void>;
  updateStatus: (status: ConnectionStatus, phoneNumber?: string) => Promise<void>;
  flush: () => Promise<void>;
}

/**
 * Custom Supabase-backed Baileys AuthenticationState adapter.
 * Stores serialized creds and Signal keys as JSONB in `baileys_sessions`
 * using Baileys BufferJSON.replacer / BufferJSON.reviver so binary buffers never corrupt.
 */
export async function useSupabaseAuthState(uid: string): Promise<SupabaseAuthStateHandle> {
  assertValidUserId(uid);
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('user_id, creds, keys, status, phone_number, updated_at')
    .eq('user_id', uid)
    .maybeSingle<BaileysSessionRow>();

  if (error) {
    throw new Error(formatSupabaseError('Failed to load WhatsApp session from Supabase', error.message));
  }

  let creds: AuthenticationCreds;
  let rawKeys: Record<string, unknown> = {};
  try {
    creds = data?.creds
      ? deserializeJsonb<AuthenticationCreds>(data.creds)
      : initAuthCreds();
    // Keep serialized key store in memory keyed by `${category}:${id}` so writes are atomic per user
    rawKeys =
      data?.keys && typeof data.keys === 'object' && !Array.isArray(data.keys)
        ? { ...data.keys }
        : {};
  } catch {
    console.warn(`[SupabaseAuth:${uid}] Corrupted session JSON detected; resetting row.`);
    await deleteSupabaseSession(uid).catch(() => {});
    creds = initAuthCreds();
    rawKeys = {};
  }

  let currentStatus: ConnectionStatus = data?.status || 'connecting';
  let currentPhoneNumber = data?.phone_number || '';
  let writeQueue: Promise<void> = Promise.resolve();
  let deleted = false;

  const enqueueWrite = (task: () => Promise<void>): Promise<void> => {
    writeQueue = writeQueue.then(task).catch((err: unknown) => {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[SupabaseAuth:${uid}] Persist error: ${msg}`);
    });
    return writeQueue;
  };

  const upsertSession = (fields: {
    creds?: boolean;
    keys?: boolean;
    status?: ConnectionStatus;
    phoneNumber?: string;
  }): Promise<void> =>
    enqueueWrite(async () => {
      if (deleted) return;
      if (fields.status !== undefined) currentStatus = fields.status;
      if (fields.phoneNumber !== undefined) currentPhoneNumber = fields.phoneNumber;

      const payload: Record<string, unknown> = {
        user_id: uid,
        status: currentStatus,
        phone_number: currentPhoneNumber,
        updated_at: new Date().toISOString(),
      };
      if (fields.creds) {
        payload.creds = serializeJsonb(creds);
      }
      if (fields.keys) {
        payload.keys = rawKeys;
      }

      const { error: upsertErr } = await supabase
        .from(TABLE_NAME)
        .upsert(payload, { onConflict: 'user_id' });

      if (upsertErr) {
        throw new Error(formatSupabaseError('Failed to save WhatsApp session to Supabase', upsertErr.message));
      }
    });

  // Ensure a row exists immediately when starting a fresh session
  if (!data) {
    await upsertSession({ creds: true, keys: true, status: 'connecting', phoneNumber: '' });
  }

  const keys: AuthenticationState['keys'] = {
    get: async <T extends keyof SignalDataTypeMap>(type: T, ids: string[]) => {
      const result: { [id: string]: SignalDataTypeMap[T] } = {};
      for (const id of ids) {
        const stored = rawKeys[makeKeyId(type, id)];
        if (stored === undefined || stored === null) continue;
        let value = deserializeJsonb<SignalDataTypeMap[T]>(stored);
        if (type === 'app-state-sync-key' && value) {
          value = proto.Message.AppStateSyncKeyData.fromObject(
            value as unknown as proto.Message.IAppStateSyncKeyData,
          ) as unknown as SignalDataTypeMap[T];
        }
        result[id] = value;
      }
      return result;
    },
    set: async (dataMap) => {
      let mutated = false;
      for (const category of Object.keys(dataMap) as Array<keyof SignalDataTypeMap>) {
        const entries = dataMap[category];
        if (!entries) continue;
        for (const id of Object.keys(entries)) {
          const value = entries[id];
          const keyId = makeKeyId(category, id);
          if (value !== undefined && value !== null) {
            rawKeys[keyId] = serializeJsonb(value);
          } else {
            delete rawKeys[keyId];
          }
          mutated = true;
        }
      }
      if (mutated) {
        await upsertSession({ keys: true });
      }
    },
  };

  return {
    state: {
      creds,
      keys,
    },
    saveCreds: async () => {
      await upsertSession({ creds: true });
    },
    updateStatus: async (status: ConnectionStatus, phoneNumber?: string) => {
      await upsertSession({
        creds: true,
        status,
        phoneNumber: phoneNumber !== undefined ? phoneNumber : currentPhoneNumber,
      });
    },
    flush: async () => {
      await writeQueue;
    },
  };
}

/**
 * Completely deletes a user's Baileys session row (creds & keys) from Supabase.
 */
export async function deleteSupabaseSession(uid: string): Promise<void> {
  assertValidUserId(uid);
  if (!isSupabaseConfigured()) return;

  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from(TABLE_NAME).delete().eq('user_id', uid);
  if (error) {
    throw new Error(formatSupabaseError('Failed to delete WhatsApp session from Supabase', error.message));
  }
}

/**
 * Updates only the status / phone_number metadata for an existing session row.
 */
export async function updateSupabaseSessionStatus(
  uid: string,
  status: ConnectionStatus,
  phoneNumber?: string,
): Promise<void> {
  assertValidUserId(uid);
  if (!isSupabaseConfigured()) return;

  const supabase = getSupabaseAdmin();
  const updateBody: Record<string, unknown> = {
    status,
    updated_at: new Date().toISOString(),
  };
  if (phoneNumber !== undefined) {
    updateBody.phone_number = phoneNumber;
  }

  const { error } = await supabase
    .from(TABLE_NAME)
    .update(updateBody)
    .eq('user_id', uid);

  if (error) {
    console.error(`[SupabaseAuth:${uid}] Status update failed: ${error.message}`);
  }
}

/**
 * Lists all users whose WhatsApp session was persisted with status = 'connected'
 * so the server can automatically restore them on startup.
 */
export async function listConnectedSessionUsers(): Promise<
  Array<{ user_id: string; phone_number: string; updated_at: string }>
> {
  if (!isSupabaseConfigured()) return [];

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from(TABLE_NAME)
    .select('user_id, phone_number, updated_at')
    .eq('status', 'connected')
    .order('updated_at', { ascending: false });

  if (error) {
    throw new Error(formatSupabaseError('Failed to query connected sessions from Supabase', error.message));
  }

  return (data || []).filter(
    (row): row is { user_id: string; phone_number: string; updated_at: string } =>
      typeof row?.user_id === 'string' && VALIDATION_PATTERNS.SAFE_ID.test(row.user_id),
  );
}
