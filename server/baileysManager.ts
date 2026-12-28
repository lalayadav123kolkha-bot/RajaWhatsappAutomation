import { Boom } from '@hapi/boom';
import pino from 'pino';
import makeWASocket, {
  Browsers,
  DisconnectReason,
  fetchLatestBaileysVersion,
  fetchLatestWaWebVersion,
  jidNormalizedUser,
  type proto,
  type WASocket,
} from '@whiskeysockets/baileys';
import {
  computeNextOccurrenceIso,
  createDefaultAutoReplySettings,
  isRecurringRepeatMode,
  extractJidDigits,
  formatPairingCode,
  matchesAutoReplyRule,
  matchesForwardRule,
  normalizeJid,
  normalizePhoneDigits,
  resolveForwardTargets,
  toWhatsAppSendJid,
  VALIDATION_LIMITS,
  VALIDATION_PATTERNS,
  type AutoForwardRuleRecord,
  type AutoReplyRuleRecord,
  type AutoReplySettingsRecord,
  type ConnectionStatus,
  type GroupParticipantRecord,
  type RecentChatRecord,
  type ScheduledMessageRecord,
  type SessionSnapshot,
  type TargetEntry,
} from '../src/shared/validation.ts';
import { generateAiAutoReply } from './aiReply.ts';
import {
  deleteSupabaseSession,
  listConnectedSessionUsers,
  updateSupabaseSessionStatus,
  useSupabaseAuthState,
} from './supabaseAuthState.ts';
import { isSupabaseConfigured } from './supabaseClient.ts';

const RATE_LIMIT_PER_MINUTE = Math.max(
  1,
  Math.min(10, Number(process.env.RATE_LIMIT_PER_MINUTE) || VALIDATION_LIMITS.RATE_LIMIT_PER_MINUTE),
);

const TYPING_DELAY_MIN_MS = Math.max(
  500,
  Number(process.env.TYPING_DELAY_MIN_MS) || 2000,
);
const TYPING_DELAY_MAX_MS = Math.max(
  TYPING_DELAY_MIN_MS,
  Number(process.env.TYPING_DELAY_MAX_MS) || 4000,
);

const silentLogger = pino({ level: 'silent' });

export interface SchedulerOutcome {
  id: string;
  status: 'pending' | 'sent' | 'failed';
  lastError?: string;
  sentAtIso?: string;
  nextScheduledForIso?: string;
}

export interface ActivityEvent {
  id: string;
  kind: 'scheduled' | 'auto_reply' | 'auto_forward' | 'session' | 'rate_limit';
  summary: string;
  timestampIso: string;
}

interface UserRuntimeState {
  uid: string;
  sock: WASocket | null;
  socketGen: number;
  reconnectTimer: NodeJS.Timeout | null;
  status: ConnectionStatus;
  phoneNumber: string;
  pairingCode: string;
  lastConnectedAtIso: string;
  lastError: string;
  reconnectAttempts: number;
  isDisconnecting: boolean;
  isFinalizingLink: boolean;
  sendTimestamps: number[];
  seenMessageIds: Set<string>;
  scheduledMessages: ScheduledMessageRecord[];
  processingJobIds: Set<string>;
  autoReplies: AutoReplyRuleRecord[];
  autoReplySettings: AutoReplySettingsRecord;
  autoForwards: AutoForwardRuleRecord[];
  pendingOutcomes: Map<string, SchedulerOutcome>;
  replyDeltas: Map<string, number>;
  forwardDeltas: Map<string, number>;
  recentEvents: ActivityEvent[];
  recentChats: Map<string, RecentChatRecord>;
  groupNameCache: Map<string, string>;
  groupAdminCache: Map<string, { announce: boolean; userIsAdmin: boolean; fetchedAt: number }>;
  contactNameCache: Map<string, string>;
  lastReplyByChat: Map<string, number>;
  cachedVersion?: [number, number, number];
  cachedVersionAt?: number;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function randomTypingDelayMs(): number {
  const span = TYPING_DELAY_MAX_MS - TYPING_DELAY_MIN_MS;
  return TYPING_DELAY_MIN_MS + Math.floor(Math.random() * (span + 1));
}

function extractMessageText(message?: proto.IMessage | null): string {
  if (!message) return '';
  if (typeof message.conversation === 'string') return message.conversation;
  if (message.extendedTextMessage?.text) return message.extendedTextMessage.text;
  if (message.imageMessage?.caption) return message.imageMessage.caption;
  if (message.videoMessage?.caption) return message.videoMessage.caption;
  if (message.documentMessage?.caption) return message.documentMessage.caption;
  if (message.buttonsResponseMessage?.selectedDisplayText) {
    return message.buttonsResponseMessage.selectedDisplayText;
  }
  if (message.listResponseMessage?.title) {
    return message.listResponseMessage.title;
  }
  return '';
}

function extractMessageSnippet(message?: proto.IMessage | null): string {
  const text = extractMessageText(message).trim();
  if (text) return text.replace(/\s+/g, ' ').slice(0, 120);
  if (!message) return '';
  if (message.imageMessage) return '[Image]';
  if (message.videoMessage) return '[Video]';
  if (message.documentMessage) return `[Document] ${message.documentMessage.fileName || ''}`.trim().slice(0, 120);
  if (message.audioMessage) return message.audioMessage.ptt ? '[Voice note]' : '[Audio]';
  if (message.stickerMessage) return '[Sticker]';
  if (message.contactMessage) return '[Contact]';
  if (message.locationMessage) return '[Location]';
  return '';
}

function formatDisconnectReason(statusCode?: number, fallback?: string): string {
  switch (statusCode) {
    case DisconnectReason.loggedOut:
      return 'WhatsApp logged out this device (401). Please generate a new pairing code.';
    case DisconnectReason.badSession:
      return 'Corrupted WhatsApp session (500). Session cleared—please request a new code.';
    case DisconnectReason.timedOut:
      return 'Connection timed out (408). Enter the pairing code within 60 seconds and try again.';
    case DisconnectReason.connectionClosed:
      return 'WhatsApp closed the connection (428). Tap Get Pairing Code to try again.';
    case DisconnectReason.connectionLost:
      return 'Connection to WhatsApp was lost (408). Reconnecting...';
    case DisconnectReason.connectionReplaced:
      return 'This WhatsApp session is active on another server or instance (440). Auto-reconnect is paused to avoid disconnect loops—keep only one instance connected or link again here.';
    case DisconnectReason.multideviceMismatch:
      return 'Multi-device mismatch (411). Please clear session and re-link.';
    case DisconnectReason.unavailableService:
      return 'WhatsApp service is temporarily unavailable (503). Retry in a few seconds.';
    case DisconnectReason.forbidden:
      return 'WhatsApp temporarily rejected this link request (403). Wait 1-2 minutes and try again.';
    default:
      return fallback
        ? `WhatsApp connection closed${statusCode ? ` (${statusCode})` : ''}: ${fallback}`
        : `WhatsApp connection closed${statusCode ? ` (${statusCode})` : ''}. Request a new pairing code.`;
  }
}

function createInitialState(uid: string): UserRuntimeState {
  return {
    uid,
    sock: null,
    socketGen: 0,
    reconnectTimer: null,
    status: 'disconnected',
    phoneNumber: '',
    pairingCode: '',
    lastConnectedAtIso: '',
    lastError: '',
    reconnectAttempts: 0,
    isDisconnecting: false,
    isFinalizingLink: false,
    sendTimestamps: [],
    seenMessageIds: new Set<string>(),
    scheduledMessages: [],
    processingJobIds: new Set<string>(),
    autoReplies: [],
    autoReplySettings: createDefaultAutoReplySettings(uid),
    autoForwards: [],
    pendingOutcomes: new Map<string, SchedulerOutcome>(),
    replyDeltas: new Map<string, number>(),
    forwardDeltas: new Map<string, number>(),
    recentEvents: [],
    recentChats: new Map<string, RecentChatRecord>(),
    groupNameCache: new Map<string, string>(),
    groupAdminCache: new Map<string, { announce: boolean; userIsAdmin: boolean; fetchedAt: number }>(),
    contactNameCache: new Map<string, string>(),
    lastReplyByChat: new Map<string, number>(),
  };
}

class BaileysManager {
  private readonly users = new Map<string, UserRuntimeState>();
  private schedulerTimer: NodeJS.Timeout | null = null;
  private isSchedulerRunning = false;

  startScheduler(): void {
    if (this.schedulerTimer) return;
    this.schedulerTimer = setInterval(() => {
      void this.tickScheduler();
    }, 5000);
  }

  stopAll(): void {
    if (this.schedulerTimer) {
      clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
    for (const state of this.users.values()) {
      state.isDisconnecting = true;
      this.clearReconnectTimer(state);
      this.teardownSocket(state);
    }
  }

  getActiveSessionCount(): number {
    let count = 0;
    for (const state of this.users.values()) {
      if (state.status === 'connected') {
        count += 1;
      }
    }
    return count;
  }

  private clearReconnectTimer(state: UserRuntimeState): void {
    if (state.reconnectTimer) {
      clearTimeout(state.reconnectTimer);
      state.reconnectTimer = null;
    }
  }

  private teardownSocket(state: UserRuntimeState): void {
    const oldSock = state.sock;
    state.sock = null;
    if (!oldSock) return;
    try {
      oldSock.ev.removeAllListeners('connection.update');
      oldSock.ev.removeAllListeners('creds.update');
      oldSock.ev.removeAllListeners('messages.upsert');
      oldSock.end(undefined);
    } catch {
      // Ignore teardown errors
    }
  }

  private getOrCreateState(uid: string): UserRuntimeState {
    let state = this.users.get(uid);
    if (!state) {
      state = createInitialState(uid);
      this.users.set(uid, state);
    }
    return state;
  }

  private pushEvent(
    state: UserRuntimeState,
    kind: ActivityEvent['kind'],
    summary: string,
  ): void {
    state.recentEvents.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      kind,
      summary: summary.slice(0, 180),
      timestampIso: new Date().toISOString(),
    });
    if (state.recentEvents.length > 25) {
      state.recentEvents.length = 25;
    }
  }

  private upsertRecentChat(
    state: UserRuntimeState,
    entry: {
      jid: string;
      name?: string;
      lastMessage?: string;
      timestampIso?: string;
    },
  ): void {
    const cleanJid = entry.jid.trim();
    if (!VALIDATION_PATTERNS.WHATSAPP_JID.test(cleanJid)) return;

    const isGroup = cleanJid.endsWith('@g.us');
    const digits = isGroup ? '' : normalizePhoneDigits(cleanJid.split('@')[0] || '');
    const phoneNumber = digits ? `+${digits}` : '';
    const existing = state.recentChats.get(cleanJid);

    const resolvedName = (
      entry.name?.trim() ||
      (isGroup ? state.groupNameCache.get(cleanJid) : '') ||
      existing?.name ||
      phoneNumber ||
      `Group ${cleanJid.split('@')[0].slice(-6)}`
    ).slice(0, VALIDATION_LIMITS.LABEL_MAX);

    const snippet = entry.lastMessage?.trim()
      ? entry.lastMessage.trim().slice(0, 120)
      : existing?.lastMessage || '';

    const timestampIso = entry.timestampIso || existing?.lastMessageAtIso || new Date().toISOString();

    state.recentChats.set(cleanJid, {
      jid: cleanJid,
      name: resolvedName,
      phoneNumber,
      isGroup,
      lastMessage: snippet,
      lastMessageAtIso: timestampIso,
    });

    if (state.recentChats.size > 30) {
      const sorted = Array.from(state.recentChats.values()).sort((a, b) =>
        b.lastMessageAtIso.localeCompare(a.lastMessageAtIso),
      );
      state.recentChats.clear();
      for (const item of sorted.slice(0, 30)) {
        state.recentChats.set(item.jid, item);
      }
    }
  }

  private async seedParticipatingGroups(
    state: UserRuntimeState,
    sock: WASocket,
    gen: number,
  ): Promise<void> {
    try {
      const groups = await sock.groupFetchAllParticipating();
      if (state.socketGen !== gen || state.sock !== sock || state.isDisconnecting) return;
      const entries = Object.values(groups).slice(0, 20);
      for (const group of entries) {
        if (!group?.id || !VALIDATION_PATTERNS.WHATSAPP_JID.test(group.id)) continue;
        const subject = (group.subject || '').trim().slice(0, VALIDATION_LIMITS.LABEL_MAX);
        if (subject) {
          state.groupNameCache.set(group.id, subject);
        }
        const existing = state.recentChats.get(group.id);
        this.upsertRecentChat(state, {
          jid: group.id,
          name: subject || existing?.name,
          lastMessage: existing?.lastMessage || '',
          timestampIso: existing?.lastMessageAtIso || new Date(0).toISOString(),
        });
      }
    } catch {
      // Non-critical: incoming messages will still populate recent chats
    }
  }

  private async recordMessageForPicker(
    state: UserRuntimeState,
    sock: WASocket,
    msg: proto.IWebMessageInfo,
  ): Promise<void> {
    const rawJid = msg.key?.remoteJid;
    if (!rawJid || rawJid === 'status@broadcast' || rawJid.endsWith('@newsletter')) return;

    // Prefer phone-based JID when Baileys v7 provides remoteJidAlt for LID chats
    const keyWithAlt = msg.key as { remoteJidAlt?: string } | undefined;
    const candidateJid =
      rawJid.endsWith('@lid') && keyWithAlt?.remoteJidAlt?.endsWith('@s.whatsapp.net')
        ? keyWithAlt.remoteJidAlt
        : rawJid;

    let normalizedRemote = '';
    if (candidateJid.endsWith('@g.us')) {
      normalizedRemote = candidateJid;
    } else if (candidateJid.endsWith('@s.whatsapp.net')) {
      normalizedRemote = jidNormalizedUser(candidateJid);
    } else {
      return;
    }

    if (!VALIDATION_PATTERNS.WHATSAPP_JID.test(normalizedRemote)) return;

    const isGroup = normalizedRemote.endsWith('@g.us');
    let displayName = '';

    if (isGroup) {
      displayName = state.groupNameCache.get(normalizedRemote) || '';
      if (!displayName) {
        try {
          const meta = await sock.groupMetadata(normalizedRemote);
          if (meta?.subject) {
            displayName = meta.subject.trim().slice(0, VALIDATION_LIMITS.LABEL_MAX);
            state.groupNameCache.set(normalizedRemote, displayName);
          }
        } catch {
          // Ignore metadata fetch errors; fallback label is applied
        }
      }
    }

    if (typeof msg.pushName === 'string' && msg.pushName.trim() && !msg.key?.fromMe) {
      const cleanPush = msg.pushName.trim().slice(0, VALIDATION_LIMITS.LABEL_MAX);
      if (isGroup) {
        const keyExtra = msg.key as { participant?: string; participantAlt?: string } | undefined;
        const pDigits = extractJidDigits(keyExtra?.participantAlt || keyExtra?.participant || '');
        if (pDigits) {
          state.contactNameCache.set(pDigits, cleanPush);
        }
      } else {
        const dmDigits = extractJidDigits(normalizedRemote);
        if (dmDigits) {
          state.contactNameCache.set(dmDigits, cleanPush);
        }
        displayName = cleanPush;
      }
    }

    const snippet = extractMessageSnippet(msg.message);
    const rawTs = msg.messageTimestamp;
    const tsMs =
      typeof rawTs === 'number'
        ? rawTs * 1000
        : rawTs && typeof (rawTs as { toNumber?: () => number }).toNumber === 'function'
          ? (rawTs as { toNumber: () => number }).toNumber() * 1000
          : Date.now();
    const timestampIso = Number.isFinite(tsMs) && tsMs > 0 ? new Date(tsMs).toISOString() : new Date().toISOString();

    this.upsertRecentChat(state, {
      jid: normalizedRemote,
      name: displayName || undefined,
      lastMessage: snippet,
      timestampIso,
    });
  }

  private pruneSendWindow(state: UserRuntimeState): void {
    const cutoff = Date.now() - 60_000;
    while (state.sendTimestamps.length > 0 && state.sendTimestamps[0] < cutoff) {
      state.sendTimestamps.shift();
    }
  }

  private canSendAutomatedMessage(state: UserRuntimeState): boolean {
    this.pruneSendWindow(state);
    return state.sendTimestamps.length < RATE_LIMIT_PER_MINUTE;
  }

  private recordAutomatedSend(state: UserRuntimeState): void {
    this.pruneSendWindow(state);
    state.sendTimestamps.push(Date.now());
  }

  private rememberMessageId(state: UserRuntimeState, messageId: string): void {
    state.seenMessageIds.add(messageId);
    if (state.seenMessageIds.size > 400) {
      const oldest = state.seenMessageIds.values().next().value;
      if (oldest) {
        state.seenMessageIds.delete(oldest);
      }
    }
  }

  private async getWaVersion(state: UserRuntimeState): Promise<[number, number, number]> {
    // Refresh cached version every 6 hours so WA Web protocol stays current
    if (state.cachedVersion && state.cachedVersionAt && Date.now() - state.cachedVersionAt < 6 * 3600_000) {
      return state.cachedVersion;
    }
    try {
      const { version } = await fetchLatestWaWebVersion();
      state.cachedVersion = version;
      state.cachedVersionAt = Date.now();
      return version;
    } catch {
      try {
        const { version } = await fetchLatestBaileysVersion();
        state.cachedVersion = version;
        state.cachedVersionAt = Date.now();
        return version;
      } catch {
        return [2, 3000, 1060825044];
      }
    }
  }

  private async sendWithHumanPresence(
    state: UserRuntimeState,
    jid: string,
    text: string,
  ): Promise<void> {
    if (!state.sock || state.status !== 'connected') {
      throw new Error('WhatsApp is not connected.');
    }

    if (!this.canSendAutomatedMessage(state)) {
      this.pushEvent(
        state,
        'rate_limit',
        `Rate limit reached (${RATE_LIMIT_PER_MINUTE}/min). Message held for anti-ban safety.`,
      );
      throw new Error(`Anti-ban rate limit reached (${RATE_LIMIT_PER_MINUTE} messages/minute).`);
    }

    // Resolve self-chat cleanly when user schedules a message to their own linked number
    let targetJid = jid;
    let skipPresence = jid.endsWith('@g.us');
    if (state.sock.user?.id && jid.endsWith('@s.whatsapp.net')) {
      const ownJid = jidNormalizedUser(state.sock.user.id);
      const ownDigits = normalizePhoneDigits(ownJid.split('@')[0]?.split(':')[0] || '');
      const targetDigits = normalizePhoneDigits(jid.split('@')[0]?.split(':')[0] || '');
      if (ownDigits && targetDigits && ownDigits === targetDigits) {
        skipPresence = true;
        targetJid = ownJid;
      }
    }

    const delayMs = randomTypingDelayMs();
    if (!skipPresence) {
      try {
        await state.sock.sendPresenceUpdate('composing', targetJid);
      } catch {
        // Presence updates may fail transiently; continue safely
      }
    }

    await sleep(delayMs);

    if (!skipPresence) {
      try {
        await state.sock.sendPresenceUpdate('paused', targetJid);
      } catch {
        // Ignore paused presence failure
      }
    }

    const sent = await state.sock.sendMessage(targetJid, { text });
    if (sent?.key?.id) {
      this.rememberMessageId(state, sent.key.id);
    }
    this.recordAutomatedSend(state);
  }

  private async createSocket(
    uid: string,
    options: { phoneDigits?: string; waitForPairingReady?: boolean } = {},
  ): Promise<{ sock: WASocket; readyPromise: Promise<void> }> {
    const state = this.getOrCreateState(uid);
    const hadPreviousSocket = Boolean(state.sock);
    this.clearReconnectTimer(state);
    this.teardownSocket(state);

    const gen = ++state.socketGen;
    if (hadPreviousSocket) {
      // Allow WhatsApp to finish closing the previous WebSocket before opening a new one
      await sleep(600);
      if (state.socketGen !== gen || state.isDisconnecting) {
        throw new Error('Pairing request superseded by a newer attempt.');
      }
    }

    const {
      state: authState,
      saveCreds,
      updateStatus,
      flush: flushCreds,
    } = await useSupabaseAuthState(uid);

    // Recover automatically from an interrupted half-paired session (registered: true without account keys)
    if (
      authState.creds.registered &&
      !authState.creds.account &&
      !options.waitForPairingReady &&
      !state.isFinalizingLink
    ) {
      await deleteSupabaseSession(uid);
      state.status = 'disconnected';
      state.pairingCode = '';
      state.isFinalizingLink = false;
      state.lastError =
        'Previous pairing did not finish cleanly. Please click Get Pairing Code to link again.';
      this.pushEvent(state, 'session', 'Cleared incomplete WhatsApp pairing credentials.');
      throw new Error(state.lastError);
    }

    const version = await this.getWaVersion(state);

    // Another call superseded this socket creation while awaiting version/auth state
    if (state.socketGen !== gen) {
      throw new Error('Pairing request superseded by a newer attempt.');
    }

    state.isDisconnecting = false;
    state.status = 'connecting';
    state.lastError = '';
    if (options.phoneDigits) {
      state.phoneNumber = `+${options.phoneDigits}`;
    }

    let resolveReady: (() => void) | null = null;
    let rejectReady: ((err: Error) => void) | null = null;
    let readySettled = false;

    const readyPromise = new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        if (!readySettled) {
          readySettled = true;
          reject(new Error('Timed out connecting to WhatsApp servers. Please retry.'));
        }
      }, 20_000);

      resolveReady = () => {
        clearTimeout(timer);
        if (!readySettled) {
          readySettled = true;
          resolve();
        }
      };

      rejectReady = (err: Error) => {
        clearTimeout(timer);
        if (!readySettled) {
          readySettled = true;
          reject(err);
        }
      };
    });

    const sock = makeWASocket({
      version,
      logger: silentLogger,
      browser: Browsers.macOS('Chrome'),
      auth: authState,
      autoConnect: false,
      reconnect: false,
      connectTimeoutMs: 30_000,
      keepAliveIntervalMs: 25_000,
      markOnlineOnConnect: false,
      syncFullHistory: false,
    });

    state.sock = sock;

    sock.ev.on('creds.update', () => {
      void saveCreds();
    });

    sock.ev.on('connection.update', (update) => {
      if (state.socketGen !== gen || state.sock !== sock) return;
      const { connection, lastDisconnect, qr, isNewLogin } = update;

      // Once Baileys finishes the Noise handshake and emits a QR ref, the socket is ready for requestPairingCode
      if (qr && resolveReady) {
        resolveReady();
      }

      if (isNewLogin) {
        state.isFinalizingLink = true;
        state.pairingCode = '';
        state.status = 'connecting';
        this.pushEvent(state, 'session', 'Pairing accepted by phone. Finalizing secure connection...');
        void saveCreds();
      }

      if (connection === 'open') {
        resolveReady?.();
        state.status = 'connected';
        state.pairingCode = '';
        state.isFinalizingLink = false;
        state.reconnectAttempts = 0;
        state.lastConnectedAtIso = new Date().toISOString();
        state.lastError = '';

        if (sock.user?.id) {
          const normalized = jidNormalizedUser(sock.user.id);
          const numberPart = normalized.split('@')[0]?.split(':')[0];
          if (numberPart) {
            state.phoneNumber = `+${numberPart}`;
          }
        }

        // Guard against two different app accounts connecting the exact same WhatsApp number simultaneously.
        const connectedDigits = normalizePhoneDigits(state.phoneNumber);
        if (connectedDigits) {
          const conflictUser = this.findActiveUserByPhone(connectedDigits, uid);
          if (conflictUser) {
            console.warn(
              `[Baileys:${conflictUser.uid}] Pausing duplicate session for ${state.phoneNumber}; superseded by ${uid}.`,
            );
            this.clearReconnectTimer(conflictUser);
            this.teardownSocket(conflictUser);
            conflictUser.status = 'disconnected';
            conflictUser.pairingCode = '';
            conflictUser.isFinalizingLink = false;
            conflictUser.lastError = `Disconnected because ${state.phoneNumber} was linked on another account.`;
            this.pushEvent(conflictUser, 'session', conflictUser.lastError);
            void updateSupabaseSessionStatus(conflictUser.uid, 'disconnected').catch(() => {
              // Best-effort cleanup
            });
          }
        }

        void updateStatus('connected', state.phoneNumber);
        console.log(`[Baileys:${uid}] Connected as ${state.phoneNumber || 'linked device'}`);
        this.pushEvent(state, 'session', `WhatsApp connected (${state.phoneNumber || 'linked device'}).`);
        void this.seedParticipatingGroups(state, sock, gen);
      } else if (connection === 'close') {
        const err = lastDisconnect?.error as Boom | undefined;
        const statusCode = err?.output?.statusCode;
        const reasonText = err?.message || '';
        const isRestartRequired = statusCode === DisconnectReason.restartRequired;
        const isConnectionReplaced = statusCode === DisconnectReason.connectionReplaced;
        const isLoggedOut =
          statusCode === DisconnectReason.loggedOut ||
          statusCode === DisconnectReason.badSession ||
          statusCode === DisconnectReason.multideviceMismatch;

        console.log(
          `[Baileys:${uid}] Connection closed (code=${statusCode ?? 'unknown'}, finalizing=${state.isFinalizingLink}, reason=${reasonText})`,
        );

        if (state.isDisconnecting) {
          state.status = 'disconnected';
          state.pairingCode = '';
          state.isFinalizingLink = false;
          state.sock = null;
          rejectReady?.(new Error('Connection cancelled.'));
          return;
        }

        // Standard WhatsApp flow: right after entering the 8-digit pairing code,
        // WhatsApp sends code 515 (restartRequired) and expects an immediate reconnect.
        if (isRestartRequired) {
          state.status = 'connecting';
          state.isFinalizingLink = true;
          state.pairingCode = '';
          this.pushEvent(state, 'session', 'WhatsApp requested quick restart to finish linking...');
          state.reconnectTimer = setTimeout(() => {
            if (state.isDisconnecting || state.socketGen !== gen) return;
            void flushCreds().then(() =>
              this.createSocket(uid, { phoneDigits: options.phoneDigits }),
            ).catch((reconnectErr: unknown) => {
              state.status = 'disconnected';
              state.isFinalizingLink = false;
              state.lastError =
                reconnectErr instanceof Error ? reconnectErr.message : 'Failed to finish linking.';
            });
          }, 250);
          return;
        }

        if (isConnectionReplaced) {
          // Do NOT auto-reconnect or overwrite the Supabase row—another live server/instance
          // currently owns this session and reconnecting would trigger an infinite 440 conflict loop.
          const msg = formatDisconnectReason(statusCode, reasonText);
          this.clearReconnectTimer(state);
          state.status = 'disconnected';
          state.pairingCode = '';
          state.isFinalizingLink = false;
          state.reconnectAttempts = 0;
          state.sock = null;
          state.lastError = msg;
          this.pushEvent(state, 'session', msg);
          rejectReady?.(new Error(msg));
          return;
        }

        if (isLoggedOut) {
          const isStreamConflict = /conflict/i.test(reasonText);
          const msg = isStreamConflict
            ? `This WhatsApp number (${state.phoneNumber || 'linked device'}) conflicted with another active session or account. Keep only one account linked to this number, then reconnect if needed.`
            : formatDisconnectReason(statusCode, reasonText);
          this.clearReconnectTimer(state);
          state.status = 'disconnected';
          state.pairingCode = '';
          state.isFinalizingLink = false;
          state.reconnectAttempts = 0;
          state.sock = null;
          state.lastError = msg;
          void deleteSupabaseSession(uid).catch(() => {
            // Best-effort cleanup
          });
          this.pushEvent(state, 'session', msg);
          rejectReady?.(new Error(msg));
          return;
        }

        // If a pairing code was already shown and the socket closed before finishing, retry gently
        if (state.reconnectAttempts < 4) {
          state.reconnectAttempts += 1;
          state.status = 'connecting';
          const delayMs = state.isFinalizingLink ? 600 : 1800 * state.reconnectAttempts;
          this.pushEvent(
            state,
            'session',
            `Connection interrupted (${statusCode ?? 'network'}). Reconnecting (${state.reconnectAttempts}/4)...`,
          );
          state.reconnectTimer = setTimeout(() => {
            if (state.isDisconnecting || state.socketGen !== gen) return;
            void flushCreds().then(() =>
              this.createSocket(uid, {
                phoneDigits: options.phoneDigits,
                waitForPairingReady: Boolean(state.pairingCode && !authState.creds.registered),
              }),
            ).catch((reconnectErr: unknown) => {
              state.status = 'disconnected';
              state.isFinalizingLink = false;
              state.lastError =
                reconnectErr instanceof Error ? reconnectErr.message : 'Reconnection failed.';
            });
          }, delayMs);
        } else {
          const msg = formatDisconnectReason(statusCode, reasonText);
          state.status = 'disconnected';
          state.pairingCode = '';
          state.isFinalizingLink = false;
          state.sock = null;
          state.lastError = msg;
          void updateSupabaseSessionStatus(uid, 'disconnected', state.phoneNumber);
          this.pushEvent(state, 'session', msg);
          rejectReady?.(new Error(msg));
        }
      }
    });

    sock.ev.on('messages.upsert', ({ messages, type }) => {
      for (const msg of messages) {
        // Record metadata for the Auto-Forward JID picker on both live and recent synced messages
        void this.recordMessageForPicker(state, sock, msg);
        // Only run automation (auto-reply / auto-forward) for fresh live incoming messages
        if (type === 'notify') {
          void this.handleIncomingMessage(state, msg);
        }
      }
    });

    // All listeners are attached; now initiate the WhatsApp WebSocket handshake
    void sock.connect().catch((connectErr: unknown) => {
      if (state.socketGen !== gen || state.isDisconnecting) return;
      const errMsg = connectErr instanceof Error ? connectErr.message : 'Unable to connect to WhatsApp.';
      rejectReady?.(new Error(errMsg));
    });

    return { sock, readyPromise };
  }

  private matchesTargetList(normalizedRemote: string, list: TargetEntry[]): boolean {
    const isGroup = normalizedRemote.endsWith('@g.us');
    const remoteDigits = isGroup ? '' : normalizePhoneDigits(normalizedRemote.split('@')[0] || '');
    for (const entry of list) {
      const candidate = normalizeJid(entry.jid);
      if (candidate === normalizedRemote) return true;
      if (!isGroup && !candidate.endsWith('@g.us') && remoteDigits) {
        const entryDigits = normalizePhoneDigits(candidate.split('@')[0] || '');
        if (entryDigits && entryDigits === remoteDigits) return true;
      }
    }
    return false;
  }

  private shouldTargetForAutoReply(
    settings: AutoReplySettingsRecord,
    normalizedRemote: string,
  ): boolean {
    const isGroup = normalizedRemote.endsWith('@g.us');
    switch (settings.audienceMode) {
      case 'selected':
        return this.matchesTargetList(normalizedRemote, settings.allowedList);
      case 'exclude':
        if (this.matchesTargetList(normalizedRemote, settings.excludedList)) {
          return false;
        }
        return isGroup ? settings.allowGroups : true;
      case 'everyone':
      default:
        return isGroup ? settings.allowGroups : true;
    }
  }

  private async getGroupAdminStatus(
    state: UserRuntimeState,
    sock: WASocket,
    groupJid: string,
  ): Promise<{ announce: boolean; userIsAdmin: boolean }> {
    const cached = state.groupAdminCache.get(groupJid);
    if (cached && Date.now() - cached.fetchedAt < 60_000) {
      return { announce: cached.announce, userIsAdmin: cached.userIsAdmin };
    }

    try {
      const meta = await sock.groupMetadata(groupJid);
      const announce = Boolean(meta.announce);
      if (meta.subject) {
        state.groupNameCache.set(groupJid, meta.subject.trim().slice(0, VALIDATION_LIMITS.LABEL_MAX));
      }

      const ownIdDigits = sock.user?.id
        ? normalizePhoneDigits(jidNormalizedUser(sock.user.id).split('@')[0] || '')
        : '';
      const ownLidDigits = (sock.user as { lid?: string } | undefined)?.lid
        ? normalizePhoneDigits(jidNormalizedUser((sock.user as { lid: string }).lid).split('@')[0] || '')
        : '';

      const userIsAdmin = (meta.participants || []).some((participant) => {
        if (participant.admin !== 'admin' && participant.admin !== 'superadmin') return false;
        const pIdDigits = normalizePhoneDigits((participant.id || '').split('@')[0].split(':')[0] || '');
        const pPhoneDigits = normalizePhoneDigits(
          ((participant as { phoneNumber?: string }).phoneNumber || '').split('@')[0].split(':')[0] || '',
        );
        return Boolean(
          (ownIdDigits && (pIdDigits === ownIdDigits || pPhoneDigits === ownIdDigits)) ||
            (ownLidDigits && (pIdDigits === ownLidDigits || pPhoneDigits === ownLidDigits)),
        );
      });

      state.groupAdminCache.set(groupJid, {
        announce,
        userIsAdmin,
        fetchedAt: Date.now(),
      });
      return { announce, userIsAdmin };
    } catch {
      return { announce: false, userIsAdmin: true };
    }
  }

  private async sendEmojiReactionWithDelay(
    state: UserRuntimeState,
    jid: string,
    msgKey: proto.IMessageKey,
    emoji: string,
  ): Promise<void> {
    if (!state.sock || state.status !== 'connected') {
      throw new Error('WhatsApp is not connected.');
    }
    if (!this.canSendAutomatedMessage(state)) {
      throw new Error(`Anti-ban rate limit reached (${RATE_LIMIT_PER_MINUTE} messages/minute).`);
    }

    const safeEmoji = emoji.trim().slice(0, VALIDATION_LIMITS.EMOJI_MAX) || '👍';
    await sleep(randomTypingDelayMs());
    await state.sock.sendMessage(jid, {
      react: {
        text: safeEmoji,
        key: msgKey,
      },
    });
    this.recordAutomatedSend(state);
    state.lastReplyByChat.set(jid, Date.now());
  }

  private matchesSenderMember(
    msg: proto.IWebMessageInfo,
    targetMemberJid: string,
  ): boolean {
    const targetDigits = extractJidDigits(targetMemberJid);
    const targetClean = targetMemberJid.trim().toLowerCase();
    if (!targetClean) return false;

    const keyExtra = msg.key as { participant?: string; participantAlt?: string } | undefined;
    const candidates = [keyExtra?.participant || '', keyExtra?.participantAlt || ''].filter(Boolean);

    for (const raw of candidates) {
      const lower = raw.trim().toLowerCase();
      if (lower === targetClean) return true;
      const candDigits = extractJidDigits(raw);
      if (targetDigits && candDigits && candDigits === targetDigits) return true;
    }
    return false;
  }

  private getRulePriorityForMessage(
    rule: AutoReplyRuleRecord,
    normalizedRemote: string,
    isGroup: boolean,
    msg: proto.IWebMessageInfo,
  ): number {
    const targetType = rule.targetType || 'all';
    const rawTarget = (rule.targetJid || '').trim();

    if (targetType === 'group_member') {
      if (!isGroup || !rawTarget || rawTarget !== normalizedRemote) return 0;
      const memberJid = (rule.targetMemberJid || '').trim();
      if (!memberJid || !this.matchesSenderMember(msg, memberJid)) return 0;
      return 4;
    }

    if (targetType === 'group') {
      if (!isGroup || !rawTarget || rawTarget !== normalizedRemote) return 0;
      return 3;
    }

    if (targetType === 'contact') {
      if (isGroup || !rawTarget) return 0;
      const remoteDigits = extractJidDigits(normalizedRemote);
      const targetDigits = extractJidDigits(rawTarget);
      if (normalizedRemote === normalizeJid(rawTarget) || (remoteDigits && remoteDigits === targetDigits)) {
        return 3;
      }
      return 0;
    }

    // 'all' (Global) applies to any incoming personal chat
    return isGroup ? 0 : 2;
  }

  private async handleIncomingMessage(
    state: UserRuntimeState,
    msg: proto.IWebMessageInfo,
  ): Promise<void> {
    if (!msg.key || msg.key.fromMe) return;
    const rawJid = msg.key.remoteJid;
    const messageId = msg.key.id;
    if (!rawJid || !messageId || rawJid === 'status@broadcast' || rawJid.endsWith('@newsletter')) return;
    if (state.seenMessageIds.has(messageId)) return;
    this.rememberMessageId(state, messageId);

    const text = extractMessageText(msg.message).trim();

    const keyWithAlt = msg.key as { remoteJidAlt?: string };
    const candidateJid =
      rawJid.endsWith('@lid') && keyWithAlt.remoteJidAlt?.endsWith('@s.whatsapp.net')
        ? keyWithAlt.remoteJidAlt
        : rawJid;

    const normalizedRemote = candidateJid.includes('@g.us')
      ? candidateJid
      : jidNormalizedUser(candidateJid);

    const isGroup = normalizedRemote.endsWith('@g.us');
    const settings = state.autoReplySettings;

    // 1. Collect matching enabled rules ordered by specificity:
    // Specific Member in Group (4) -> Specific Group / Specific Contact (3) -> All Chats (2)
    const prioritizedRules = state.autoReplies
      .filter((rule) => rule.enabled)
      .map((rule) => ({
        rule,
        priority: this.getRulePriorityForMessage(rule, normalizedRemote, isGroup, msg),
      }))
      .filter((item) => item.priority > 0)
      .sort((a, b) => {
        if (b.priority !== a.priority) return b.priority - a.priority;
        const aIsCatchAll = (a.rule.actionType || 'reply') === 'reply' && a.rule.matchType === 'any';
        const bIsCatchAll = (b.rule.actionType || 'reply') === 'reply' && b.rule.matchType === 'any';
        if (aIsCatchAll === bIsCatchAll) return 0;
        return aIsCatchAll ? 1 : -1;
      });

    const cooldownMs = Math.max(0, settings.cooldownSeconds) * 1000;
    const lastReplyAt = state.lastReplyByChat.get(normalizedRemote) || 0;
    const isCoolingDown = cooldownMs > 0 && Date.now() - lastReplyAt < cooldownMs;

    let handledByRule = false;
    let groupWriteChecked = false;
    let canSendText = true;

    const ensureGroupWritePermission = async (): Promise<boolean> => {
      if (!isGroup || !state.sock) return true;
      if (groupWriteChecked) return canSendText;
      groupWriteChecked = true;
      const { announce, userIsAdmin } = await this.getGroupAdminStatus(
        state,
        state.sock,
        normalizedRemote,
      );
      canSendText = !(announce && !userIsAdmin);
      return canSendText;
    };

    if (!isCoolingDown) {
      for (const { rule } of prioritizedRules) {
        const actionType = rule.actionType || 'reply';

        // Action: Auto-React to ANY message (works in both normal chats and Admin-Only groups!)
        if (actionType === 'react') {
          const emoji = (rule.reactionEmoji || '👍').trim().slice(0, VALIDATION_LIMITS.EMOJI_MAX) || '👍';
          try {
            await this.sendEmojiReactionWithDelay(state, normalizedRemote, msg.key, emoji);
            state.replyDeltas.set(rule.id, (state.replyDeltas.get(rule.id) || 0) + 1);
            handledByRule = true;
            this.pushEvent(
              state,
              'auto_reply',
              `Reacted ${emoji} in ${state.groupNameCache.get(normalizedRemote) || normalizedRemote.split('@')[0]}.`,
            );
          } catch (err) {
            this.pushEvent(
              state,
              'rate_limit',
              err instanceof Error ? err.message : 'Auto-reaction skipped.',
            );
          }
          break;
        }

        // Action: Keyword Match Text Reply (requires text & writable chat)
        if (!text) continue;
        if (!matchesAutoReplyRule(text, rule.keyword, rule.matchType)) continue;

        const writable = await ensureGroupWritePermission();
        if (!writable) {
          // Admin-only group blocks text replies; skip silently and keep searching lower-priority react rules
          continue;
        }

        handledByRule = true;
        try {
          await this.sendWithHumanPresence(state, normalizedRemote, rule.replyMessage);
          state.lastReplyByChat.set(normalizedRemote, Date.now());
          state.replyDeltas.set(rule.id, (state.replyDeltas.get(rule.id) || 0) + 1);
          this.pushEvent(
            state,
            'auto_reply',
            rule.matchType === 'any'
              ? `Sent all-message auto-reply in ${normalizedRemote.split('@')[0]}.`
              : `Replied to keyword "${rule.keyword.slice(0, 32)}" in ${normalizedRemote.split('@')[0]}.`,
          );
        } catch (err) {
          this.pushEvent(
            state,
            'rate_limit',
            err instanceof Error ? err.message : 'Auto-reply skipped.',
          );
        }
        break;
      }

      // 1b. Optional BYOK Gemini AI Knowledge Base Auto-Reply (only if NO rule matched)
      if (
        !handledByRule &&
        text &&
        settings.aiEnabled &&
        settings.aiApiKey.trim() &&
        settings.aiKnowledgeBase.trim() &&
        (!isGroup || (await ensureGroupWritePermission()))
      ) {
        if (!this.canSendAutomatedMessage(state)) {
          this.pushEvent(
            state,
            'rate_limit',
            `Rate limit reached (${RATE_LIMIT_PER_MINUTE}/min). AI reply skipped.`,
          );
        } else {
          try {
            const aiReply = await generateAiAutoReply({
              apiKey: settings.aiApiKey,
              knowledgeBase: settings.aiKnowledgeBase,
              tone: settings.aiTone,
              incomingMessage: text,
            });
            if (aiReply) {
              await this.sendWithHumanPresence(state, normalizedRemote, aiReply);
              state.lastReplyByChat.set(normalizedRemote, Date.now());
              this.pushEvent(
                state,
                'auto_reply',
                `Sent AI reply to ${normalizedRemote.split('@')[0]}.`,
              );
            }
          } catch (err) {
            const errMsg = err instanceof Error ? err.message : 'AI reply failed.';
            this.pushEvent(
              state,
              'rate_limit',
              errMsg.includes('API_KEY') || errMsg.includes('400') || errMsg.includes('403')
                ? 'AI Auto-Reply paused: check your Gemini API key.'
                : 'AI Auto-Reply temporarily unavailable.',
            );
          }
        }
      }
    }

    if (!text) return;

    // 2. Auto-Forwarding rules (independent of Auto-Reply targeting)
    for (const rule of state.autoForwards) {
      if (!rule.enabled) continue;
      const source = normalizeJid(rule.sourceJid);
      if (normalizedRemote !== source) continue;
      if (!matchesForwardRule(text, rule.filterMode, rule.filterKeywords)) continue;

      const targets = resolveForwardTargets(rule).filter((entry) => entry.jid !== source);
      if (targets.length === 0) continue;

      const label = rule.sourceLabel?.trim() || source.split('@')[0];
      const forwardedText = `Forwarded from ${label}:\n${text}`.slice(
        0,
        VALIDATION_LIMITS.MESSAGE_MAX,
      );

      for (const dest of targets) {
        if (!this.canSendAutomatedMessage(state)) {
          this.pushEvent(
            state,
            'rate_limit',
            `Rate limit reached (${RATE_LIMIT_PER_MINUTE}/min). Remaining forwards held for anti-ban safety.`,
          );
          break;
        }
        try {
          await this.sendWithHumanPresence(state, dest.jid, forwardedText);
          state.forwardDeltas.set(rule.id, (state.forwardDeltas.get(rule.id) || 0) + 1);
          this.pushEvent(
            state,
            'auto_forward',
            `Forwarded message from ${label} to ${dest.label || dest.jid.split('@')[0]}.`,
          );
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Auto-forward skipped.';
          this.pushEvent(state, 'rate_limit', msg);
          if (msg.toLowerCase().includes('rate limit')) {
            break;
          }
        }
      }
    }
  }

  /**
   * Automatically restores all WhatsApp sessions persisted in Supabase with status = 'connected'
   * when the server boots (e.g., after a Render restart or deploy).
   */
  private findActiveUserByPhone(phoneDigits: string, excludeUid: string): UserRuntimeState | null {
    if (!phoneDigits) return null;
    for (const [otherUid, otherState] of this.users.entries()) {
      if (otherUid === excludeUid) continue;
      if (otherState.status !== 'connected' && otherState.status !== 'connecting') continue;
      const otherDigits = normalizePhoneDigits(otherState.phoneNumber || '');
      if (otherDigits && otherDigits === phoneDigits) {
        return otherState;
      }
    }
    return null;
  }

  async restoreConnectedSessions(): Promise<number> {
    if (!isSupabaseConfigured()) {
      console.log('[Baileys] Supabase env vars not set; skipping startup session restore.');
      return 0;
    }

    // Brief grace period on boot so a restarting/deploying sibling container closes its socket first
    await sleep(1500);

    let users: Array<{ user_id: string; phone_number: string; updated_at?: string }> = [];
    try {
      users = await listConnectedSessionUsers();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error(`[Baileys] Startup session query failed: ${msg}`);
      return 0;
    }

    if (users.length === 0) {
      return 0;
    }

    // Deduplicate by normalized phone number (list is ordered newest-first by updated_at)
    // so two accounts linked to the same WhatsApp number never fight and trigger code=401 conflict.
    const seenPhones = new Map<string, string>();
    const uniqueUsers: Array<{ user_id: string; phone_number: string }> = [];

    for (const row of users) {
      const digits = normalizePhoneDigits(row.phone_number || '');
      if (digits && seenPhones.has(digits)) {
        const winnerUid = seenPhones.get(digits)!;
        console.warn(
          `[Baileys:${row.user_id}] Skipping duplicate session for +${digits} (already restoring newer account ${winnerUid}).`,
        );
        const dupState = this.getOrCreateState(row.user_id);
        dupState.status = 'disconnected';
        dupState.lastError = `WhatsApp +${digits} is already active under another account. Only one account can stay connected per number.`;
        void updateSupabaseSessionStatus(row.user_id, 'disconnected').catch(() => {
          // Best-effort cleanup so future restarts stay conflict-free
        });
        continue;
      }
      if (digits) {
        seenPhones.set(digits, row.user_id);
      }
      uniqueUsers.push(row);
    }

    if (uniqueUsers.length === 0) {
      return 0;
    }

    console.log(`[Baileys] Restoring ${uniqueUsers.length} connected WhatsApp session(s) from Supabase...`);
    let started = 0;

    for (const row of uniqueUsers) {
      const existing = this.users.get(row.user_id);
      if (existing && (existing.status === 'connected' || existing.status === 'connecting')) {
        continue;
      }

      const state = this.getOrCreateState(row.user_id);
      if (row.phone_number) {
        state.phoneNumber = row.phone_number;
      }

      try {
        await this.createSocket(row.user_id, {
          phoneDigits: normalizePhoneDigits(row.phone_number || '') || undefined,
        });
        started += 1;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        state.status = 'disconnected';
        state.lastError = msg;
        console.error(`[Baileys:${row.user_id}] Failed to restore session: ${msg}`);
      }

      // Gentle stagger to avoid burst connections on server startup
      await sleep(500);
    }

    return started;
  }

  async requestPairingCode(
    uid: string,
    rawPhoneNumber: string,
  ): Promise<{ pairingCode: string; formattedCode: string; status: ConnectionStatus }> {
    const digits = normalizePhoneDigits(rawPhoneNumber);
    if (digits.length < 7 || digits.length > 15) {
      throw new Error('Enter a valid WhatsApp phone number including country code (7-15 digits).');
    }

    const activeOther = this.findActiveUserByPhone(digits, uid);
    if (activeOther) {
      throw new Error(
        `+${digits} is already linked on another account. Disconnect it from that account first to prevent conflict errors.`,
      );
    }

    const state = this.getOrCreateState(uid);
    this.clearReconnectTimer(state);
    this.teardownSocket(state);

    // Delete any previous unlinked or half-paired session row from Supabase so pairing starts clean
    await deleteSupabaseSession(uid);
    state.pairingCode = '';
    state.isFinalizingLink = false;
    state.reconnectAttempts = 0;

    const { sock, readyPromise } = await this.createSocket(uid, {
      phoneDigits: digits,
      waitForPairingReady: true,
    });

    // Wait for Baileys Noise handshake to finish and settle briefly before requesting the pairing code
    await readyPromise;
    await sleep(1500);

    if (sock.authState.creds.registered) {
      state.status = 'connected';
      return { pairingCode: '', formattedCode: '', status: 'connected' };
    }

    try {
      const rawCode = await sock.requestPairingCode(digits);
      const formatted = formatPairingCode(rawCode);
      state.pairingCode = rawCode;
      state.phoneNumber = `+${digits}`;
      state.status = 'connecting';
      state.lastError = '';
      console.log(`[Baileys:${uid}] Issued pairing code for +${digits}`);
      this.pushEvent(state, 'session', `Generated 8-digit pairing code for +${digits}. Enter within 60 seconds.`);
      return {
        pairingCode: rawCode,
        formattedCode: formatted,
        status: state.status,
      };
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : '';
      const friendly = rawMsg.includes('rate-overlimit')
        ? 'WhatsApp rate-limited pairing code requests for this number. Wait 5–10 minutes and retry.'
        : rawMsg.includes('bad-request')
          ? 'WhatsApp rejected the phone number format. Use digits with country code (e.g. +919876543210).'
          : rawMsg || 'Could not request pairing code from WhatsApp. Check the phone number and retry.';
      state.status = 'disconnected';
      state.pairingCode = '';
      state.isFinalizingLink = false;
      state.lastError = friendly;
      this.pushEvent(state, 'session', friendly);
      throw new Error(friendly);
    }
  }

  async disconnectAndDeleteSession(uid: string): Promise<SessionSnapshot> {
    const state = this.getOrCreateState(uid);
    state.isDisconnecting = true;
    state.socketGen += 1;
    this.clearReconnectTimer(state);
    const sock = state.sock;
    state.sock = null;

    if (sock) {
      try {
        sock.ev.removeAllListeners('connection.update');
        sock.ev.removeAllListeners('creds.update');
        sock.ev.removeAllListeners('messages.upsert');
        await sock.logout();
      } catch {
        // Ignore logout errors if socket already closed
      }
      try {
        sock.end(undefined);
      } catch {
        // Ignore teardown errors
      }
    }

    await deleteSupabaseSession(uid);
    state.status = 'disconnected';
    state.phoneNumber = '';
    state.pairingCode = '';
    state.lastConnectedAtIso = '';
    state.lastError = '';
    state.reconnectAttempts = 0;
    state.isFinalizingLink = false;
    state.scheduledMessages = [];
    state.processingJobIds.clear();
    state.autoReplies = [];
    state.autoReplySettings = createDefaultAutoReplySettings(uid);
    state.autoForwards = [];
    state.seenMessageIds.clear();
    state.recentChats.clear();
    state.groupNameCache.clear();
    state.groupAdminCache.clear();
    state.contactNameCache.clear();
    state.lastReplyByChat.clear();
    state.isDisconnecting = false;
    this.pushEvent(state, 'session', 'Disconnected and deleted WhatsApp session data.');

    return this.getSnapshot(uid);
  }

  syncUserAutomation(
    uid: string,
    payload: {
      scheduledMessages: ScheduledMessageRecord[];
      autoReplies: AutoReplyRuleRecord[];
      autoForwards: AutoForwardRuleRecord[];
      autoReplySettings?: AutoReplySettingsRecord;
    },
  ): void {
    const state = this.getOrCreateState(uid);
    state.scheduledMessages = payload.scheduledMessages.filter((item) => item.status === 'pending');
    state.autoReplies = payload.autoReplies;
    state.autoForwards = payload.autoForwards;
    if (payload.autoReplySettings) {
      state.autoReplySettings = payload.autoReplySettings;
    }
  }

  acknowledgeSync(
    uid: string,
    ack: {
      outcomeIds?: string[];
      replyIds?: string[];
      forwardIds?: string[];
    },
  ): void {
    const state = this.getOrCreateState(uid);
    for (const id of ack.outcomeIds || []) {
      state.pendingOutcomes.delete(id);
      state.processingJobIds.delete(id);
    }
    for (const id of ack.replyIds || []) {
      state.replyDeltas.delete(id);
    }
    for (const id of ack.forwardIds || []) {
      state.forwardDeltas.delete(id);
    }
  }

  async sendSingleTestMessage(
    uid: string,
    recipientPhone: string,
    message: string,
  ): Promise<void> {
    const state = this.getOrCreateState(uid);
    const digits = normalizePhoneDigits(recipientPhone);
    if (digits.length < 7 || digits.length > 15) {
      throw new Error('Provide a valid recipient phone number with country code.');
    }
    const jid = `${digits}@s.whatsapp.net`;
    await this.sendWithHumanPresence(state, jid, message);
    this.pushEvent(state, 'scheduled', `Sent direct message to +${digits}.`);
  }

  getSnapshot(uid: string): SessionSnapshot {
    const state = this.getOrCreateState(uid);
    this.pruneSendWindow(state);
    return {
      status: state.status,
      phoneNumber: state.phoneNumber,
      pairingCode: state.pairingCode ? formatPairingCode(state.pairingCode) : '',
      messagesThisMinute: state.sendTimestamps.length,
      rateLimitPerMinute: RATE_LIMIT_PER_MINUTE,
      lastConnectedAtIso: state.lastConnectedAtIso,
      lastError: state.lastError,
    };
  }

  getRecentChats(uid: string): RecentChatRecord[] {
    const state = this.getOrCreateState(uid);
    return Array.from(state.recentChats.values()).sort((a, b) =>
      b.lastMessageAtIso.localeCompare(a.lastMessageAtIso),
    );
  }

  async getGroupParticipants(uid: string, groupJid: string): Promise<GroupParticipantRecord[]> {
    const state = this.getOrCreateState(uid);
    if (!state.sock || state.status !== 'connected') {
      throw new Error('WhatsApp is not connected.');
    }
    const cleanGroup = groupJid.trim();
    if (!VALIDATION_PATTERNS.WHATSAPP_GROUP_JID.test(cleanGroup)) {
      throw new Error('Invalid WhatsApp Group JID.');
    }

    const meta = await state.sock.groupMetadata(cleanGroup);
    if (meta.subject) {
      state.groupNameCache.set(cleanGroup, meta.subject.trim().slice(0, VALIDATION_LIMITS.LABEL_MAX));
    }

    const participants: GroupParticipantRecord[] = (meta.participants || [])
      .map((participant) => {
        const rawPhone = (participant as { phoneNumber?: string }).phoneNumber || '';
        const preferredJid =
          rawPhone && rawPhone.includes('@') ? rawPhone : participant.id || rawPhone;
        const digits = extractJidDigits(rawPhone || participant.id || '');
        const phoneNumber = digits && !participant.id?.endsWith('@lid') ? `+${digits}` : rawPhone ? (extractJidDigits(rawPhone) ? `+${extractJidDigits(rawPhone)}` : '') : '';
        const cachedName = digits ? state.contactNameCache.get(digits) || '' : '';
        const fallbackLabel = phoneNumber || `Member ${(digits || participant.id || '').slice(-6)}`;
        const label = (cachedName || fallbackLabel).slice(0, VALIDATION_LIMITS.LABEL_MAX);

        return {
          jid: preferredJid,
          phoneNumber,
          label,
          isAdmin: participant.admin === 'admin' || participant.admin === 'superadmin',
        };
      })
      .filter((entry) => Boolean(entry.jid));

    return participants.sort((a, b) => {
      if (a.isAdmin !== b.isAdmin) return a.isAdmin ? -1 : 1;
      return a.label.localeCompare(b.label);
    });
  }

  getStatusPayload(uid: string): {
    session: SessionSnapshot;
    schedulerOutcomes: SchedulerOutcome[];
    replyDeltas: Array<{ id: string; count: number }>;
    forwardDeltas: Array<{ id: string; count: number }>;
    recentEvents: ActivityEvent[];
  } {
    const state = this.getOrCreateState(uid);
    return {
      session: this.getSnapshot(uid),
      schedulerOutcomes: Array.from(state.pendingOutcomes.values()),
      replyDeltas: Array.from(state.replyDeltas.entries()).map(([id, count]) => ({ id, count })),
      forwardDeltas: Array.from(state.forwardDeltas.entries()).map(([id, count]) => ({ id, count })),
      recentEvents: state.recentEvents.slice(0, 12),
    };
  }

  private async tickScheduler(): Promise<void> {
    if (this.isSchedulerRunning) return;
    this.isSchedulerRunning = true;
    try {
      const now = Date.now();
      for (const state of this.users.values()) {
        if (state.status !== 'connected' || !state.sock) continue;

        for (const job of state.scheduledMessages) {
          if (job.status !== 'pending') continue;
          if (state.processingJobIds.has(job.id) || state.pendingOutcomes.has(job.id)) continue;

          const dueTime = Date.parse(job.scheduledForIso);
          if (Number.isNaN(dueTime) || dueTime > now) continue;

          if (!this.canSendAutomatedMessage(state)) {
            this.pushEvent(
              state,
              'rate_limit',
              `Scheduled message to ${job.recipientPhone} queued until rate window resets.`,
            );
            break;
          }

          state.processingJobIds.add(job.id);
          const jid = toWhatsAppSendJid(job.recipientPhone);
          const targetDisplay = job.recipientLabel?.trim() || job.recipientPhone;

          try {
            await this.sendWithHumanPresence(state, jid, job.message);
            const sentAtIso = new Date().toISOString();
            if (isRecurringRepeatMode(job.repeatMode)) {
              const mode = job.repeatMode || 'daily';
              const nextScheduledForIso = computeNextOccurrenceIso(
                job.scheduledForIso,
                mode,
                Date.now(),
              );
              state.pendingOutcomes.set(job.id, {
                id: job.id,
                status: 'pending',
                sentAtIso,
                nextScheduledForIso,
                lastError: '',
              });
              job.scheduledForIso = nextScheduledForIso;
              job.status = 'pending';
              job.sentAtIso = sentAtIso;
              this.pushEvent(
                state,
                'scheduled',
                `Delivered ${mode} message to ${targetDisplay} (next: ${new Date(nextScheduledForIso).toLocaleString()}).`,
              );
            } else {
              state.pendingOutcomes.set(job.id, {
                id: job.id,
                status: 'sent',
                sentAtIso,
              });
              job.status = 'sent';
              this.pushEvent(state, 'scheduled', `Delivered scheduled message to ${targetDisplay}.`);
            }
          } catch (err) {
            const message = err instanceof Error ? err.message : 'Delivery failed.';
            // Keep pending if temporarily rate limited; otherwise mark failed (or reschedule next cycle if recurring)
            if (message.includes('rate limit')) {
              state.processingJobIds.delete(job.id);
              break;
            }
            if (isRecurringRepeatMode(job.repeatMode)) {
              const mode = job.repeatMode || 'daily';
              const nextScheduledForIso = computeNextOccurrenceIso(
                job.scheduledForIso,
                mode,
                Date.now(),
              );
              state.pendingOutcomes.set(job.id, {
                id: job.id,
                status: 'pending',
                nextScheduledForIso,
                lastError: message.slice(0, VALIDATION_LIMITS.ERROR_MAX),
              });
              job.scheduledForIso = nextScheduledForIso;
              job.status = 'pending';
              this.pushEvent(
                state,
                'scheduled',
                `${mode} message to ${job.recipientPhone} failed (${message}); rescheduled for ${new Date(nextScheduledForIso).toLocaleString()}.`,
              );
            } else {
              state.pendingOutcomes.set(job.id, {
                id: job.id,
                status: 'failed',
                lastError: message.slice(0, VALIDATION_LIMITS.ERROR_MAX),
              });
              job.status = 'failed';
              this.pushEvent(state, 'scheduled', `Failed scheduled message to ${job.recipientPhone}: ${message}`);
            }
          }
        }
      }
    } finally {
      this.isSchedulerRunning = false;
    }
  }
}

export const baileysManager = new BaileysManager();
