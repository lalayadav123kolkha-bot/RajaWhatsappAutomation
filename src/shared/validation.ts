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
  MAX_FORWARD_TARGETS: 5,
  AI_PROMPT_MAX: 1500,
} as const;

export const VALIDATION_PATTERNS = {
  SAFE_ID: /^[a-zA-Z0-9_-]+$/,
  PHONE_E164: /^\+?[0-9]{7,15}$/,
  WHATSAPP_JID: /^[0-9a-zA-Z._-]+@(s\.whatsapp\.net|g\.us)$/,
  WHATSAPP_GROUP_JID: /^[0-9a-zA-Z._-]+@g\.us$/,
  WHATSAPP_MEMBER_TARGET: /^(\+?[0-9]{7,15}|[0-9a-zA-Z._-]+@(s\.whatsapp\.net|lid))$/,
  TIME_HHMM: /^([01]\d|2[0-3]):[0-5]\d$/,
} as const;

export const GREETINGS_PRESET_KEYWORDS =
  'good morning, good night, good evening, good afternoon, gm, gn, hi, hello, hey, namaste, salam, pranam';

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

export function isGroupJid(input: string): boolean {
  return VALIDATION_PATTERNS.WHATSAPP_GROUP_JID.test(input.trim());
}

export function isValidScheduledRecipient(input: string): boolean {
  const trimmed = input.trim();
  return VALIDATION_PATTERNS.PHONE_E164.test(trimmed) || VALIDATION_PATTERNS.WHATSAPP_GROUP_JID.test(trimmed);
}

export function normalizeScheduledRecipient(input: string): string {
  const trimmed = input.trim();
  if (trimmed.endsWith('@g.us')) {
    return trimmed;
  }
  return normalizePhoneForStorage(trimmed);
}

export function toWhatsAppSendJid(recipient: string): string {
  const trimmed = recipient.trim();
  if (trimmed.endsWith('@g.us')) {
    return trimmed;
  }
  const digits = normalizePhoneDigits(trimmed);
  return digits ? `${digits}@s.whatsapp.net` : trimmed;
}

export function extractJidDigits(value: string): string {
  if (!value) return '';
  const beforeAt = value.trim().split('@')[0] || '';
  const beforeColon = beforeAt.split(':')[0] || '';
  return normalizePhoneDigits(beforeColon);
}

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected';
export type ScheduledStatus = 'pending' | 'sent' | 'failed' | 'cancelled';
export const SCHEDULE_REPEAT_MODES = ['once', 'daily', 'weekly', 'monthly', 'yearly'] as const;
export type ScheduleRepeatMode = (typeof SCHEDULE_REPEAT_MODES)[number];
export type MatchType = 'exact' | 'contains' | 'any';
export type ForwardFilterMode = 'all' | 'greetings' | 'contains' | 'exact';
export type RuleTargetType = 'all' | 'contact' | 'group' | 'group_member';
export type RuleActionType = 'reply' | 'react';

export interface GroupParticipantRecord {
  jid: string;
  phoneNumber: string;
  label: string;
  isAdmin: boolean;
}

export interface ScheduledMessageRecord {
  id: string;
  ownerId: string;
  recipientPhone: string;
  recipientLabel?: string;
  message: string;
  scheduledForIso: string;
  repeatMode?: ScheduleRepeatMode;
  repeatTime?: string;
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
  targetType?: RuleTargetType;
  targetJid?: string;
  targetLabel?: string;
  targetMemberJid?: string;
  targetMemberLabel?: string;
  actionType?: RuleActionType;
  reactionEmoji?: string;
  useAi?: boolean;
  aiPrompt?: string;
}

export interface AutoForwardRuleRecord {
  id: string;
  ownerId: string;
  sourceJid: string;
  sourceLabel: string;
  targetJid: string;
  targetLabel: string;
  targetJids?: string[];
  targetLabels?: string[];
  filterMode?: ForwardFilterMode;
  filterKeywords?: string;
  enabled: boolean;
  forwardCount: number;
}

export function resolveForwardTargets(
  rule: Pick<AutoForwardRuleRecord, 'targetJid' | 'targetLabel' | 'targetJids' | 'targetLabels'>,
): Array<{ jid: string; label: string }> {
  if (Array.isArray(rule.targetJids) && rule.targetJids.length > 0) {
    const labels = Array.isArray(rule.targetLabels) ? rule.targetLabels : [];
    const seen = new Set<string>();
    const results: Array<{ jid: string; label: string }> = [];
    for (let i = 0; i < rule.targetJids.length && results.length < VALIDATION_LIMITS.MAX_FORWARD_TARGETS; i += 1) {
      const cleanJid = normalizeJid(rule.targetJids[i] || '');
      if (!VALIDATION_PATTERNS.WHATSAPP_JID.test(cleanJid) || seen.has(cleanJid)) continue;
      seen.add(cleanJid);
      const rawLabel = (labels[i] || '').trim().slice(0, VALIDATION_LIMITS.LABEL_MAX);
      results.push({ jid: cleanJid, label: rawLabel || cleanJid.split('@')[0] });
    }
    return results;
  }
  const single = normalizeJid(rule.targetJid || '');
  if (!VALIDATION_PATTERNS.WHATSAPP_JID.test(single)) return [];
  return [{ jid: single, label: (rule.targetLabel || '').trim() || single.split('@')[0] }];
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
  aiEnabled?: boolean;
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

/**
 * Splits a comma-separated keyword string into trimmed, non-empty keywords.
 */
export function parseKeywords(raw: string): string[] {
  return raw
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

/**
 * Returns true if the incoming message matches ANY comma-separated keyword
 * in the rule (case-insensitive).
 */
export function matchesAutoReplyRule(
  incomingText: string,
  keywordRaw: string,
  matchType: MatchType,
): boolean {
  const normalizedIncoming = incomingText.trim().toLowerCase();
  if (!normalizedIncoming) return false;

  if (matchType === 'any') {
    return true;
  }

  const keywords = parseKeywords(keywordRaw);
  if (keywords.length === 0) return false;

  return keywords.some((word) => {
    const needle = word.toLowerCase();
    return matchType === 'exact'
      ? normalizedIncoming === needle
      : normalizedIncoming.includes(needle);
  });
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesGreetingWord(normalizedIncoming: string, keyword: string): boolean {
  const needle = keyword.trim().toLowerCase();
  if (!needle) return false;
  // Use boundary matching so short greetings like "hi" or "gm" don't match "this" or "gmail".
  const pattern = new RegExp(`(?:^|[^\\p{L}\\p{N}])${escapeRegExp(needle)}(?:$|[^\\p{L}\\p{N}])`, 'u');
  return pattern.test(normalizedIncoming);
}

/**
 * Checks whether an incoming message should be forwarded under a rule's filter settings.
 */
export function matchesForwardRule(
  incomingText: string,
  filterMode: ForwardFilterMode | undefined,
  filterKeywords: string | undefined,
): boolean {
  const mode = filterMode || 'all';
  const normalizedIncoming = incomingText.trim().toLowerCase();
  if (!normalizedIncoming) return false;

  if (mode === 'all') {
    return true;
  }

  if (mode === 'greetings') {
    const keywords = parseKeywords(filterKeywords?.trim() || GREETINGS_PRESET_KEYWORDS);
    if (keywords.length === 0) return false;
    return keywords.some((word) => matchesGreetingWord(normalizedIncoming, word));
  }

  return matchesAutoReplyRule(incomingText, filterKeywords || '', mode);
}

export function isRecurringRepeatMode(mode?: ScheduleRepeatMode): boolean {
  return mode === 'daily' || mode === 'weekly' || mode === 'monthly' || mode === 'yearly';
}

function addMonthsClamped(date: Date, months: number, targetDay: number): Date {
  const next = new Date(date.getTime());
  next.setDate(1);
  next.setMonth(next.getMonth() + months);
  const lastDay = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
  next.setDate(Math.min(targetDay, lastDay));
  return next;
}

function addYearsClamped(date: Date, years: number, targetMonth: number, targetDay: number): Date {
  const next = new Date(date.getTime());
  next.setDate(1);
  next.setFullYear(next.getFullYear() + years);
  next.setMonth(targetMonth);
  const lastDay = new Date(next.getFullYear(), targetMonth + 1, 0).getDate();
  next.setDate(Math.min(targetDay, lastDay));
  return next;
}

/**
 * Advances a recurring scheduled ISO timestamp forward by one or more intervals
 * until it sits strictly after `nowMs`, preserving the user's chosen time of day.
 */
export function computeNextOccurrenceIso(
  currentScheduledIso: string,
  repeatMode: ScheduleRepeatMode,
  nowMs = Date.now(),
): string {
  const dayMs = 24 * 60 * 60 * 1000;
  const parsed = Date.parse(currentScheduledIso);
  const baseDate = Number.isNaN(parsed) ? new Date(nowMs) : new Date(parsed);

  if (repeatMode === 'weekly') {
    const stepMs = 7 * dayMs;
    let nextMs = baseDate.getTime() + stepMs;
    while (nextMs <= nowMs) {
      nextMs += stepMs;
    }
    return new Date(nextMs).toISOString();
  }

  if (repeatMode === 'monthly') {
    const anchorDay = baseDate.getDate();
    let count = 1;
    let next = addMonthsClamped(baseDate, count, anchorDay);
    while (next.getTime() <= nowMs && count < 1200) {
      count += 1;
      next = addMonthsClamped(baseDate, count, anchorDay);
    }
    return next.toISOString();
  }

  if (repeatMode === 'yearly') {
    const anchorMonth = baseDate.getMonth();
    const anchorDay = baseDate.getDate();
    let count = 1;
    let next = addYearsClamped(baseDate, count, anchorMonth, anchorDay);
    while (next.getTime() <= nowMs && count < 200) {
      count += 1;
      next = addYearsClamped(baseDate, count, anchorMonth, anchorDay);
    }
    return next.toISOString();
  }

  let nextMs = baseDate.getTime() + dayMs;
  while (nextMs <= nowMs) {
    nextMs += dayMs;
  }
  return new Date(nextMs).toISOString();
}

/**
 * Advances a daily scheduled ISO timestamp forward by whole 24-hour steps
 * until it sits strictly after `nowMs`, preserving the user's chosen time of day.
 */
export function computeNextDailyIso(currentScheduledIso: string, nowMs = Date.now()): string {
  return computeNextOccurrenceIso(currentScheduledIso, 'daily', nowMs);
}
