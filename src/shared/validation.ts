/**
 * Shared validation constants and helpers synchronized with firebase-blueprint.json
 * and firestore.rules.
 */

export const VALIDATION_LIMITS = {
  ID_MAX: 128,
  EMAIL_MIN: 3,
  EMAIL_MAX: 200,
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 120,
  PHONE_MIN: 7,
  PHONE_MAX: 16,
  MESSAGE_MIN: 1,
  MESSAGE_MAX: 1500,
  KEYWORD_MIN: 1,
  KEYWORD_MAX: 120,
  JID_MIN: 5,
  JID_MAX: 100,
  LABEL_MAX: 80,
  ERROR_MAX: 400,
  ISO_MAX: 40,
  RATE_LIMIT_PER_MINUTE: 5,
  TARGET_LIST_MAX: 50,
  EMOJI_MAX: 16,
  API_KEY_MAX: 200,
  KNOWLEDGE_BASE_MAX: 4000,
  COOLDOWN_MIN: 0,
  COOLDOWN_MAX: 300,
} as const;

export const VALIDATION_PATTERNS = {
  SAFE_ID: /^[a-zA-Z0-9_-]+$/,
  PHONE_E164: /^\+?[0-9]{7,15}$/,
  WHATSAPP_JID: /^[0-9a-zA-Z._-]+@(s\.whatsapp\.net|g\.us)$/,
} as const;

export function normalizePhoneDigits(input: string): string {
  return input.replace(/[^\d]/g, '');
}

export function normalizePhoneForStorage(input: string): string {
  const digits = normalizePhoneDigits(input);
  return digits ? `+${digits}` : '';
}

export function normalizeJid(input: string): string {
  const trimmed = input.trim();
  if (trimmed.includes('@')) {
    return trimmed;
  }
  const digits = normalizePhoneDigits(trimmed);
  if (digits.length >= 7 && digits.length <= 15) {
    return `${digits}@s.whatsapp.net`;
  }
  return trimmed;
}

export function formatPairingCode(code: string): string {
  const clean = code.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  if (clean.length === 8) {
    return `${clean.slice(0, 4)}-${clean.slice(4)}`;
  }
  return clean;
}

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected';
export type ScheduledStatus = 'pending' | 'sent' | 'failed' | 'cancelled';
export type MatchType = 'exact' | 'contains';

export interface ScheduledMessageRecord {
  id: string;
  ownerId: string;
  recipientPhone: string;
  message: string;
  scheduledForIso: string;
  status: ScheduledStatus;
  lastError?: string;
  sentAtIso?: string;
}

export interface AutoReplyRuleRecord {
  id: string;
  ownerId: string;
  keyword: string;
  matchType: MatchType;
  replyMessage: string;
  enabled: boolean;
  triggerCount: number;
}

export interface AutoForwardRuleRecord {
  id: string;
  ownerId: string;
  sourceJid: string;
  sourceLabel: string;
  targetJid: string;
  targetLabel: string;
  enabled: boolean;
  forwardCount: number;
}

export interface SessionSnapshot {
  status: ConnectionStatus;
  phoneNumber: string;
  pairingCode: string;
  messagesThisMinute: number;
  rateLimitPerMinute: number;
  lastConnectedAtIso: string;
  lastError: string;
}

export interface RecentChatRecord {
  jid: string;
  name: string;
  phoneNumber: string;
  isGroup: boolean;
  lastMessage: string;
  lastMessageAtIso: string;
}

export type AudienceMode = 'everyone' | 'selected' | 'exclude';
export type AiReplyTone = 'hinglish' | 'hindi' | 'english' | 'professional';

export const REACTION_EMOJI_PRESETS = ['👍', '❤️', '🙏', '✅', '🔥', '👌'] as const;

export interface TargetEntry {
  jid: string;
  label: string;
}

export interface AutoReplySettingsRecord {
  ownerId: string;
  audienceMode: AudienceMode;
  allowGroups: boolean;
  allowedList: TargetEntry[];
  excludedList: TargetEntry[];
  adminOnlyAutoReact: boolean;
  reactionEmoji: string;
  aiEnabled: boolean;
  aiApiKey: string;
  aiKnowledgeBase: string;
  aiTone: AiReplyTone;
  cooldownSeconds: number;
}

export function createDefaultAutoReplySettings(ownerId: string): AutoReplySettingsRecord {
  return {
    ownerId,
    audienceMode: 'everyone',
    allowGroups: false,
    allowedList: [],
    excludedList: [],
    adminOnlyAutoReact: true,
    reactionEmoji: '👍',
    aiEnabled: false,
    aiApiKey: '',
    aiKnowledgeBase: '',
    aiTone: 'hinglish',
    cooldownSeconds: 15,
  };
}


