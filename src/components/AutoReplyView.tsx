import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  ExternalLink,
  Eye,
  EyeOff,
  MessageSquareText,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import type { Translations } from '../i18n/translations';
import {
  normalizeJid,
  REACTION_EMOJI_PRESETS,
  VALIDATION_LIMITS,
  VALIDATION_PATTERNS,
  type AiReplyTone,
  type AudienceMode,
  type AutoReplyRuleRecord,
  type AutoReplySettingsRecord,
  type MatchType,
  type RecentChatRecord,
  type TargetEntry,
} from '../shared/validation';

interface AutoReplyViewProps {
  rules: AutoReplyRuleRecord[];
  settings: AutoReplySettingsRecord;
  t: Translations;
  onSaveSettings: (next: AutoReplySettingsRecord) => Promise<void>;
  onCreate: (input: { keyword: string; matchType: MatchType; replyMessage: string }) => Promise<void>;
  onToggle: (id: string, enabled: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function AutoReplyView({
  rules,
  settings,
  t,
  onSaveSettings,
  onCreate,
  onToggle,
  onDelete,
}: AutoReplyViewProps) {
  // Draft state for Audience Targeting, Emoji Auto-React, Cooldown & AI Knowledge Base
  const [draft, setDraft] = useState<AutoReplySettingsRecord>(settings);
  const [settingsDirty, setSettingsDirty] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsError, setSettingsError] = useState('');
  const [settingsNotice, setSettingsNotice] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);

  // Target list manual entry & recent chats picker
  const [manualJid, setManualJid] = useState('');
  const [manualLabel, setManualLabel] = useState('');
  const [recentChats, setRecentChats] = useState<RecentChatRecord[]>([]);
  const [loadingChats, setLoadingChats] = useState(false);

  // Keyword rule form state
  const [keyword, setKeyword] = useState('');
  const [matchType, setMatchType] = useState<MatchType>('contains');
  const [replyMessage, setReplyMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Keep draft synced with incoming Firestore snapshots unless user has unsaved edits
  useEffect(() => {
    if (!settingsDirty) {
      setDraft(settings);
    }
  }, [settings, settingsDirty]);

  const loadRecentChats = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoadingChats(true);
    try {
      const { chats } = await api.getRecentChats();
      setRecentChats(chats);
    } catch {
      // Non-blocking fallback
    } finally {
      if (showSpinner) setLoadingChats(false);
    }
  }, []);

  useEffect(() => {
    void loadRecentChats(true);
  }, [loadRecentChats]);

  function updateDraft(patch: Partial<AutoReplySettingsRecord>) {
    setDraft((prev) => ({ ...prev, ...patch }));
    setSettingsDirty(true);
    setSettingsNotice('');
    setSettingsError('');
  }

  const activeListKey: 'allowedList' | 'excludedList' =
    draft.audienceMode === 'exclude' ? 'excludedList' : 'allowedList';
  const activeList: TargetEntry[] = draft[activeListKey];

  function addEntryToActiveList(rawJid: string, rawLabel: string) {
    setSettingsError('');
    const normalized = normalizeJid(rawJid);
    if (!VALIDATION_PATTERNS.WHATSAPP_JID.test(normalized)) {
      setSettingsError(t.invalidTargetJidError);
      return;
    }
    if (activeList.some((entry) => normalizeJid(entry.jid) === normalized)) {
      return;
    }
    if (activeList.length >= VALIDATION_LIMITS.TARGET_LIST_MAX) {
      setSettingsError(t.targetListLimitError);
      return;
    }
    const cleanLabel = (rawLabel.trim() || normalized.split('@')[0]).slice(
      0,
      VALIDATION_LIMITS.LABEL_MAX,
    );
    updateDraft({
      [activeListKey]: [...activeList, { jid: normalized, label: cleanLabel }],
    } as Partial<AutoReplySettingsRecord>);
    setManualJid('');
    setManualLabel('');
  }

  function removeEntryFromActiveList(jid: string) {
    updateDraft({
      [activeListKey]: activeList.filter((item) => item.jid !== jid),
    } as Partial<AutoReplySettingsRecord>);
  }

  async function handleSaveSettings() {
    setSettingsError('');
    setSettingsNotice('');
    const cleanEmoji = draft.reactionEmoji.trim().slice(0, VALIDATION_LIMITS.EMOJI_MAX) || '👍';
    const clampedCooldown = Math.max(
      VALIDATION_LIMITS.COOLDOWN_MIN,
      Math.min(VALIDATION_LIMITS.COOLDOWN_MAX, Number(draft.cooldownSeconds) || 0),
    );
    const payload: AutoReplySettingsRecord = {
      ...draft,
      reactionEmoji: cleanEmoji,
      cooldownSeconds: Math.round(clampedCooldown),
      aiApiKey: draft.aiApiKey.trim().slice(0, VALIDATION_LIMITS.API_KEY_MAX),
      aiKnowledgeBase: draft.aiKnowledgeBase.trim().slice(0, VALIDATION_LIMITS.KNOWLEDGE_BASE_MAX),
    };

    setSavingSettings(true);
    try {
      await onSaveSettings(payload);
      setDraft(payload);
      setSettingsDirty(false);
      setSettingsNotice(t.settingsSavedNotice);
    } catch (err) {
      setSettingsError(err instanceof Error ? err.message : 'Unable to save settings.');
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');

    const cleanKeyword = keyword.trim();
    const cleanReply = replyMessage.trim();
    if (!cleanKeyword || cleanKeyword.length > VALIDATION_LIMITS.KEYWORD_MAX) {
      setError(`Keyword must be between 1 and ${VALIDATION_LIMITS.KEYWORD_MAX} characters.`);
      return;
    }
    if (!cleanReply || cleanReply.length > VALIDATION_LIMITS.MESSAGE_MAX) {
      setError(`Reply must be between 1 and ${VALIDATION_LIMITS.MESSAGE_MAX} characters.`);
      return;
    }

    setSubmitting(true);
    try {
      await onCreate({ keyword: cleanKeyword, matchType, replyMessage: cleanReply });
      setKeyword('');
      setReplyMessage('');
      setNotice(t.replySaved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save auto-reply rule.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggle(rule: AutoReplyRuleRecord) {
    setBusyId(rule.id);
    setError('');
    try {
      await onToggle(rule.id, !rule.enabled);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update rule.');
    } finally {
      setBusyId('');
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    setError('');
    try {
      await onDelete(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete rule.');
    } finally {
      setBusyId('');
    }
  }

  const audienceOptions: Array<{ value: AudienceMode; label: string }> = [
    { value: 'everyone', label: t.modeEveryone },
    { value: 'selected', label: t.modeSelected },
    { value: 'exclude', label: t.modeExclude },
  ];

  const toneOptions: Array<{ value: AiReplyTone; label: string }> = [
    { value: 'hinglish', label: t.toneHinglish },
    { value: 'hindi', label: t.toneHindi },
    { value: 'english', label: t.toneEnglish },
    { value: 'professional', label: t.toneProfessional },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Audience, Group Targeting, Admin-Only Emoji Auto-React & Cooldown */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t.audienceHeading}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">{t.audienceSub}</p>
        </div>

        {/* 3-mode Target Audience selector */}
        <div
          role="radiogroup"
          aria-label={t.audienceHeading}
          className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg"
        >
          {audienceOptions.map((opt) => {
            const active = draft.audienceMode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => updateDraft({ audienceMode: opt.value })}
                className={`min-h-[40px] px-3 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Allow Groups toggle (Everyone & Exclude modes) */}
        {draft.audienceMode !== 'selected' && (
          <div className="flex items-center justify-between gap-4 py-3 border-t border-slate-100 dark:border-slate-800">
            <div className="space-y-0.5 min-w-0">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {t.allowGroupsLabel}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.allowGroupsHint}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.allowGroups}
              aria-label={t.allowGroupsLabel}
              onClick={() => updateDraft({ allowGroups: !draft.allowGroups })}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                draft.allowGroups ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  draft.allowGroups ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        )}

        {/* Allowed / Excluded contacts & groups list */}
        {draft.audienceMode !== 'everyone' && (
          <div className="space-y-4 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {draft.audienceMode === 'selected' ? t.allowedListHeading : t.excludedListHeading}
              </h3>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                {activeList.length} / {VALIDATION_LIMITS.TARGET_LIST_MAX}
              </span>
            </div>

            {activeList.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 rounded-lg px-3.5 py-3">
                {draft.audienceMode === 'selected' ? t.emptyAllowedList : t.emptyExcludedList}
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                {activeList.map((entry) => {
                  const isGroup = entry.jid.endsWith('@g.us');
                  return (
                    <div
                      key={entry.jid}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-3 bg-white dark:bg-slate-950"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {isGroup ? (
                          <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        ) : (
                          <MessageSquareText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                            {entry.label}
                          </p>
                          <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                            {entry.jid}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeEntryFromActiveList(entry.jid)}
                        aria-label={`Remove ${entry.label}`}
                        className="p-1.5 rounded-md text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Manual add row */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                value={manualJid}
                onChange={(e) => setManualJid(e.target.value)}
                placeholder={t.targetInputPlaceholder}
                className="sm:col-span-6 min-h-[40px] px-3 py-1.5 text-sm font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
              />
              <input
                type="text"
                maxLength={VALIDATION_LIMITS.LABEL_MAX}
                value={manualLabel}
                onChange={(e) => setManualLabel(e.target.value)}
                placeholder={t.targetLabelInputPlaceholder}
                className="sm:col-span-4 min-h-[40px] px-3 py-1.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
              />
              <button
                type="button"
                onClick={() => addEntryToActiveList(manualJid, manualLabel)}
                className="sm:col-span-2 min-h-[40px] px-3 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white text-xs font-medium inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>{t.addTargetBtn}</span>
              </button>
            </div>

            {/* Quick picker from Recent Chats (contacts + @g.us groups) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  {t.pickFromRecentHeading}
                </span>
                <button
                  type="button"
                  onClick={() => void loadRecentChats(true)}
                  disabled={loadingChats}
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3 h-3 ${loadingChats ? 'animate-spin' : ''}`} />
                  <span>{t.recentChatsRefresh}</span>
                </button>
              </div>
              {recentChats.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.pickFromRecentEmpty}</p>
              ) : (
                <div className="max-h-48 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg">
                  {recentChats.map((chat) => {
                    const alreadyAdded = activeList.some(
                      (entry) => normalizeJid(entry.jid) === normalizeJid(chat.jid),
                    );
                    return (
                      <div
                        key={chat.jid}
                        className="px-3.5 py-2 flex items-center justify-between gap-3 bg-slate-50/60 dark:bg-slate-950/50"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-900 dark:text-slate-100">
                            {chat.isGroup ? (
                              <Users className="w-3 h-3 text-slate-400 shrink-0" />
                            ) : (
                              <MessageSquareText className="w-3 h-3 text-slate-400 shrink-0" />
                            )}
                            <span className="truncate">{chat.name}</span>
                            <span className="text-slate-400 font-normal">
                              · {chat.isGroup ? t.recentChatsGroupLabel : t.recentChatsDirectLabel}
                            </span>
                          </div>
                          <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                            {chat.jid}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={alreadyAdded}
                          onClick={() => addEntryToActiveList(chat.jid, chat.name)}
                          className="min-h-[30px] px-2.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-600 hover:text-emerald-700 dark:hover:text-emerald-400 disabled:opacity-50 disabled:cursor-default whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {alreadyAdded ? t.addedLabel : `+ ${t.addLabel}`}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Admin-Only Group Custom Emoji Auto-React Fallback */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-0.5 min-w-0">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {t.adminReactLabel}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.adminReactHint}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={draft.adminOnlyAutoReact}
              aria-label={t.adminReactLabel}
              onClick={() => updateDraft({ adminOnlyAutoReact: !draft.adminOnlyAutoReact })}
              className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                draft.adminOnlyAutoReact ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  draft.adminOnlyAutoReact ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {draft.adminOnlyAutoReact && (
            <div className="flex flex-wrap items-center gap-2">
              {REACTION_EMOJI_PRESETS.map((emoji) => {
                const selected = draft.reactionEmoji === emoji;
                return (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => updateDraft({ reactionEmoji: emoji })}
                    aria-label={`Use ${emoji} reaction`}
                    className={`min-h-[38px] min-w-[42px] px-2.5 rounded-lg border text-base transition-colors cursor-pointer ${
                      selected
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {emoji}
                  </button>
                );
              })}

              <div className="flex items-center gap-2 ml-0 sm:ml-2">
                <label
                  htmlFor="custom-reaction-emoji"
                  className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap"
                >
                  {t.customEmojiLabel}
                </label>
                <input
                  id="custom-reaction-emoji"
                  type="text"
                  maxLength={VALIDATION_LIMITS.EMOJI_MAX}
                  value={draft.reactionEmoji}
                  onChange={(e) => updateDraft({ reactionEmoji: e.target.value })}
                  placeholder="👍"
                  className="w-16 min-h-[38px] px-2.5 text-center text-base bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {/* Per-Chat Cooldown */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <label
              htmlFor="reply-cooldown"
              className="text-sm font-medium text-slate-900 dark:text-slate-100"
            >
              {t.cooldownLabel}
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.cooldownHint}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <input
              id="reply-cooldown"
              type="number"
              min={VALIDATION_LIMITS.COOLDOWN_MIN}
              max={VALIDATION_LIMITS.COOLDOWN_MAX}
              value={draft.cooldownSeconds}
              onChange={(e) => updateDraft({ cooldownSeconds: Number(e.target.value) })}
              className="w-20 min-h-[40px] px-3 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
            />
            <span className="text-xs text-slate-500 dark:text-slate-400">{t.secondsSuffix}</span>
          </div>
        </div>
      </section>

      {/* 2. AI Smart Auto-Reply (Custom Knowledge Base — BYOK Zero Platform Cost) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                {t.aiHeading}
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">{t.aiSub}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={draft.aiEnabled}
            aria-label={t.aiEnableLabel}
            onClick={() => updateDraft({ aiEnabled: !draft.aiEnabled })}
            className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
              draft.aiEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                draft.aiEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-8 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="ai-api-key"
                  className="text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  {t.aiApiKeyLabel}
                </label>
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline"
                >
                  <span>{t.aiGetFreeKey}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div className="relative">
                <input
                  id="ai-api-key"
                  type={showApiKey ? 'text' : 'password'}
                  autoComplete="off"
                  maxLength={VALIDATION_LIMITS.API_KEY_MAX}
                  value={draft.aiApiKey}
                  onChange={(e) => updateDraft({ aiApiKey: e.target.value })}
                  placeholder={t.aiApiKeyPlaceholder}
                  className="w-full min-h-[44px] pl-3.5 pr-11 py-2 text-sm font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey((prev) => !prev)}
                  aria-label={showApiKey ? 'Hide API key' : 'Show API key'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.aiKeyPrivateNote}</p>
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <label
                htmlFor="ai-tone"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                {t.aiToneLabel}
              </label>
              <select
                id="ai-tone"
                value={draft.aiTone}
                onChange={(e) => updateDraft({ aiTone: e.target.value as AiReplyTone })}
                className="w-full min-h-[44px] px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
              >
                {toneOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <label
                htmlFor="ai-knowledge-base"
                className="font-medium text-slate-700 dark:text-slate-300"
              >
                {t.aiKnowledgeLabel}
              </label>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {draft.aiKnowledgeBase.length} / {VALIDATION_LIMITS.KNOWLEDGE_BASE_MAX}
              </span>
            </div>
            <textarea
              id="ai-knowledge-base"
              rows={4}
              maxLength={VALIDATION_LIMITS.KNOWLEDGE_BASE_MAX}
              value={draft.aiKnowledgeBase}
              onChange={(e) => updateDraft({ aiKnowledgeBase: e.target.value })}
              placeholder={t.aiKnowledgePlaceholder}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none resize-y"
            />
          </div>

          {draft.aiEnabled && (!draft.aiApiKey.trim() || !draft.aiKnowledgeBase.trim()) && (
            <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-lg px-3 py-2">
              {t.aiNeedsFieldsWarning}
            </p>
          )}
        </div>

        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800">
          <div className="text-xs">
            {settingsError && (
              <span role="alert" className="text-red-700 dark:text-red-300">
                {settingsError}
              </span>
            )}
            {settingsNotice && (
              <span className="text-emerald-700 dark:text-emerald-400">{settingsNotice}</span>
            )}
          </div>
          <button
            type="button"
            disabled={savingSettings}
            onClick={() => void handleSaveSettings()}
            className="min-h-[44px] px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {savingSettings ? t.savingBtn : t.saveSettingsBtn}
          </button>
        </div>
      </section>

      {/* 3. Create Keyword Auto-Reply Rule */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t.replyHeading}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">{t.replySub}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
            <div className="md:col-span-8 space-y-1.5">
              <label
                htmlFor="reply-keyword"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                {t.keywordLabel}
              </label>
              <input
                id="reply-keyword"
                type="text"
                required
                maxLength={VALIDATION_LIMITS.KEYWORD_MAX}
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder={t.keywordPlaceholder}
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
              />
            </div>

            <div className="md:col-span-4 space-y-1.5">
              <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {t.matchTypeLabel}
              </span>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg min-h-[44px]">
                <button
                  type="button"
                  onClick={() => setMatchType('contains')}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    matchType === 'contains'
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {t.matchContains}
                </button>
                <button
                  type="button"
                  onClick={() => setMatchType('exact')}
                  className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    matchType === 'exact'
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {t.matchExact}
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <label
                htmlFor="reply-body"
                className="font-medium text-slate-700 dark:text-slate-300"
              >
                {t.replyMsgLabel}
              </label>
              <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {replyMessage.length} / {VALIDATION_LIMITS.MESSAGE_MAX}
              </span>
            </div>
            <textarea
              id="reply-body"
              required
              rows={3}
              maxLength={VALIDATION_LIMITS.MESSAGE_MAX}
              value={replyMessage}
              onChange={(e) => setReplyMessage(e.target.value)}
              placeholder={t.replyPlaceholder}
              className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none resize-y"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {submitting ? t.savingBtn : t.addReplyBtn}
            </button>
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 rounded-lg px-3.5 py-2.5"
          >
            {error}
          </div>
        )}
        {notice && (
          <div className="text-sm text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 rounded-lg px-3.5 py-2.5">
            {notice}
          </div>
        )}
      </section>

      {/* 4. Saved Keyword Rules */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.savedRulesHeading}
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {rules.length} {t.totalSuffix}
          </span>
        </div>

        {rules.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-1">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {t.emptyReplyTitle}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.emptyReplyDesc}</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-mono">
                      {rule.keyword}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      · {rule.matchType === 'exact' ? t.matchExact : t.matchContains} ·{' '}
                      <span className="tabular-nums font-mono">{rule.triggerCount}</span>{' '}
                      {t.sentSuffix}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                    {rule.replyMessage}
                  </p>
                </div>

                <div className="flex items-center gap-3.5 shrink-0">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rule.enabled}
                    aria-label={`Toggle auto-reply for ${rule.keyword}`}
                    disabled={busyId === rule.id}
                    onClick={() => handleToggle(rule)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer disabled:opacity-60 ${
                      rule.enabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        rule.enabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400 w-9">
                    {rule.enabled ? t.onLabel : t.offLabel}
                  </span>
                  <button
                    type="button"
                    disabled={busyId === rule.id}
                    onClick={() => handleDelete(rule.id)}
                    aria-label={`Delete rule ${rule.keyword}`}
                    className="p-2 text-slate-500 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 rounded-md transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
