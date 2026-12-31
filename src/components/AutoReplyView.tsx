import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  MessageSquareText,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { FeatureInfoButton } from './FeatureInfoButton';
import type { Language, Translations } from '../i18n/translations';
import { formatFriendlyError } from '../shared/errorMessages';
import {
  extractJidDigits,
  isGroupJid,
  normalizeJid,
  parseKeywords,
  REACTION_EMOJI_PRESETS,
  VALIDATION_LIMITS,
  VALIDATION_PATTERNS,
  type AiReplyTone,
  type AutoReplyRuleRecord,
  type AutoReplySettingsRecord,
  type GroupParticipantRecord,
  type MatchType,
  type RecentChatRecord,
  type RuleActionType,
  type RuleTargetType,
} from '../shared/validation';

export interface CreateAutoReplyInput {
  keyword: string;
  matchType: MatchType;
  replyMessage: string;
  targetType: RuleTargetType;
  targetJid: string;
  targetLabel: string;
  targetMemberJid: string;
  targetMemberLabel: string;
  actionType: RuleActionType;
  reactionEmoji: string;
  useAi: boolean;
  aiPrompt: string;
}

interface AutoReplyViewProps {
  rules: AutoReplyRuleRecord[];
  settings: AutoReplySettingsRecord;
  lang?: Language;
  lastAiError?: string;
  t: Translations;
  onSaveSettings: (next: AutoReplySettingsRecord) => Promise<void>;
  onCreate: (input: CreateAutoReplyInput) => Promise<void>;
  onToggle: (id: string, enabled: boolean) => Promise<void>;
  onUpdateAiConfig: (id: string, useAi: boolean, aiPrompt: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onDismissAiError?: () => void;
}

export function AutoReplyView({
  rules,
  settings,
  lang = 'en',
  lastAiError = '',
  t,
  onSaveSettings,
  onCreate,
  onToggle,
  onUpdateAiConfig,
  onDelete,
  onDismissAiError,
}: AutoReplyViewProps) {
  // Compact AI API Key & Cooldown modal state (per-rule AI toggles live inside each rule)
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiDraft, setAiDraft] = useState<{
    aiApiKey: string;
    aiKnowledgeBase: string;
    aiTone: AiReplyTone;
    cooldownSeconds: number;
  }>({
    aiApiKey: settings.aiApiKey,
    aiKnowledgeBase: settings.aiKnowledgeBase,
    aiTone: settings.aiTone,
    cooldownSeconds: settings.cooldownSeconds,
  });
  const [savingAi, setSavingAi] = useState(false);
  const [aiError, setAiError] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const hasGeminiKey = Boolean(settings.aiApiKey.trim());

  // Synced recent chats & groups + group participants
  const [recentChats, setRecentChats] = useState<RecentChatRecord[]>([]);
  const [loadingChats, setLoadingChats] = useState(false);
  const [chatSearch, setChatSearch] = useState('');

  const [participants, setParticipants] = useState<GroupParticipantRecord[]>([]);
  const [loadingParticipants, setLoadingParticipants] = useState(false);
  const [participantSearch, setParticipantSearch] = useState('');
  const [participantError, setParticipantError] = useState('');

  // Per-Rule Builder — Part A (Where to Apply)
  const [targetType, setTargetType] = useState<RuleTargetType>('all');
  const [targetJid, setTargetJid] = useState('');
  const [targetLabel, setTargetLabel] = useState('');
  const [targetMemberJid, setTargetMemberJid] = useState('');
  const [targetMemberLabel, setTargetMemberLabel] = useState('');

  // Per-Rule Builder — Part B (What to Send)
  const [actionType, setActionType] = useState<RuleActionType>('reply');
  const [keyword, setKeyword] = useState('');
  const [matchType, setMatchType] = useState<MatchType>('contains');
  const [replyMessage, setReplyMessage] = useState('');
  const [reactionEmoji, setReactionEmoji] = useState('👍');
  const [useAi, setUseAi] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');

  // Inline saved-rule AI prompt editor
  const [editingAiRuleId, setEditingAiRuleId] = useState('');
  const [editingAiPrompt, setEditingAiPrompt] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const parsedKeywordPreview = useMemo(() => parseKeywords(keyword), [keyword]);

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

  const loadGroupParticipants = useCallback(async (groupJid: string) => {
    if (!isGroupJid(groupJid)) {
      setParticipants([]);
      return;
    }
    setLoadingParticipants(true);
    setParticipantError('');
    try {
      const { participants: loaded } = await api.getGroupParticipants(groupJid);
      setParticipants(loaded);
    } catch (err) {
      setParticipantError(formatFriendlyError(err, lang));
      setParticipants([]);
    } finally {
      setLoadingParticipants(false);
    }
  }, [lang]);

  useEffect(() => {
    if (targetType === 'group_member' && isGroupJid(targetJid)) {
      void loadGroupParticipants(targetJid);
    }
  }, [targetType, targetJid, loadGroupParticipants]);

  useEffect(() => {
    if (!aiModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !savingAi) {
        setAiModalOpen(false);
        setAiError('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [aiModalOpen, savingAi]);

  const availableGroups = useMemo(() => {
    const q = chatSearch.trim().toLowerCase();
    return recentChats.filter((chat) => {
      if (!chat.isGroup) return false;
      if (!q) return true;
      return chat.name.toLowerCase().includes(q) || chat.jid.toLowerCase().includes(q);
    });
  }, [recentChats, chatSearch]);

  const availableContacts = useMemo(() => {
    const q = chatSearch.trim().toLowerCase();
    return recentChats.filter((chat) => {
      if (chat.isGroup) return false;
      if (!q) return true;
      return (
        chat.name.toLowerCase().includes(q) ||
        chat.jid.toLowerCase().includes(q) ||
        chat.phoneNumber.toLowerCase().includes(q)
      );
    });
  }, [recentChats, chatSearch]);

  const filteredParticipants = useMemo(() => {
    const q = participantSearch.trim().toLowerCase();
    if (!q) return participants;
    return participants.filter(
      (p) =>
        p.label.toLowerCase().includes(q) ||
        p.phoneNumber.toLowerCase().includes(q) ||
        p.jid.toLowerCase().includes(q),
    );
  }, [participants, participantSearch]);

  function handleChangeTargetType(next: RuleTargetType) {
    setTargetType(next);
    setTargetJid('');
    setTargetLabel('');
    setTargetMemberJid('');
    setTargetMemberLabel('');
    setChatSearch('');
    setParticipantSearch('');
    setParticipants([]);
    setParticipantError('');
    setError('');
  }

  function handleOpenAiModal() {
    setAiDraft({
      aiApiKey: settings.aiApiKey,
      aiKnowledgeBase: settings.aiKnowledgeBase,
      aiTone: settings.aiTone,
      cooldownSeconds: settings.cooldownSeconds,
    });
    setAiError('');
    setShowApiKey(false);
    setAiModalOpen(true);
  }

  function handleCloseAiModal() {
    if (savingAi) return;
    setAiModalOpen(false);
    setAiError('');
  }

  async function handleSaveAiSettings(e: FormEvent) {
    e.preventDefault();
    setAiError('');
    setSavingAi(true);
    try {
      const merged: AutoReplySettingsRecord = {
        ...settings,
        aiEnabled: false,
        aiApiKey: aiDraft.aiApiKey.trim().slice(0, VALIDATION_LIMITS.API_KEY_MAX),
        aiKnowledgeBase: aiDraft.aiKnowledgeBase
          .trim()
          .slice(0, VALIDATION_LIMITS.KNOWLEDGE_BASE_MAX),
        aiTone: aiDraft.aiTone,
        cooldownSeconds: Math.round(
          Math.max(
            VALIDATION_LIMITS.COOLDOWN_MIN,
            Math.min(VALIDATION_LIMITS.COOLDOWN_MAX, Number(aiDraft.cooldownSeconds) || 0),
          ),
        ),
      };
      await onSaveSettings(merged);
      setAiModalOpen(false);
      setNotice(t.settingsSavedNotice);
    } catch (err) {
      setAiError(formatFriendlyError(err, lang));
    } finally {
      setSavingAi(false);
    }
  }

  async function handleSubmitRule(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');

    // Validate Part A: Target
    let finalTargetJid = '';
    let finalTargetLabel = '';
    let finalMemberJid = '';
    let finalMemberLabel = '';

    if (targetType === 'contact') {
      const norm = normalizeJid(targetJid);
      if (!VALIDATION_PATTERNS.WHATSAPP_JID.test(norm) || isGroupJid(norm)) {
        setError(t.errPickContact);
        return;
      }
      finalTargetJid = norm;
      finalTargetLabel = (targetLabel.trim() || `+${extractJidDigits(norm)}` || norm.split('@')[0]).slice(
        0,
        VALIDATION_LIMITS.LABEL_MAX,
      );
    } else if (targetType === 'group') {
      const cleanGroup = targetJid.trim();
      if (!isGroupJid(cleanGroup)) {
        setError(t.errPickGroup);
        return;
      }
      finalTargetJid = cleanGroup;
      finalTargetLabel = (targetLabel.trim() || `Group ${cleanGroup.split('@')[0].slice(-6)}`).slice(
        0,
        VALIDATION_LIMITS.LABEL_MAX,
      );
    } else if (targetType === 'group_member') {
      const cleanGroup = targetJid.trim();
      if (!isGroupJid(cleanGroup)) {
        setError(t.errPickGroup);
        return;
      }
      const cleanMemberRaw = targetMemberJid.trim();
      const memberCandidate = cleanMemberRaw.includes('@')
        ? cleanMemberRaw
        : cleanMemberRaw.replace(/\s+/g, '');
      if (!memberCandidate || !VALIDATION_PATTERNS.WHATSAPP_MEMBER_TARGET.test(memberCandidate)) {
        setError(t.errPickMember);
        return;
      }
      finalTargetJid = cleanGroup;
      finalTargetLabel = (targetLabel.trim() || `Group ${cleanGroup.split('@')[0].slice(-6)}`).slice(
        0,
        VALIDATION_LIMITS.LABEL_MAX,
      );
      finalMemberJid = memberCandidate;
      const digits = extractJidDigits(memberCandidate);
      finalMemberLabel = (
        targetMemberLabel.trim() || (digits ? `+${digits}` : memberCandidate.split('@')[0])
      ).slice(0, VALIDATION_LIMITS.LABEL_MAX);
    }

    // Validate Part B: Action
    let finalKeyword = '';
    let finalReplyMessage = '';
    let finalEmoji = '👍';
    const finalUseAi = actionType === 'reply' ? useAi : false;
    const finalAiPrompt = finalUseAi ? aiPrompt.trim().slice(0, VALIDATION_LIMITS.AI_PROMPT_MAX) : '';

    if (actionType === 'reply') {
      if (matchType === 'any') {
        finalKeyword = '';
      } else {
        const words = parseKeywords(keyword);
        if (words.length === 0) {
          setError(t.errKeywordEmpty);
          return;
        }
        finalKeyword = words.join(', ').slice(0, VALIDATION_LIMITS.KEYWORD_MAX);
      }
      finalReplyMessage = replyMessage.trim();
      if (!finalUseAi && !finalReplyMessage) {
        setError(`Reply must be between 1 and ${VALIDATION_LIMITS.MESSAGE_MAX} characters.`);
        return;
      }
      if (finalReplyMessage.length > VALIDATION_LIMITS.MESSAGE_MAX) {
        setError(`Reply must be between 1 and ${VALIDATION_LIMITS.MESSAGE_MAX} characters.`);
        return;
      }
    } else {
      finalEmoji = reactionEmoji.trim().slice(0, VALIDATION_LIMITS.EMOJI_MAX) || '👍';
    }

    setSubmitting(true);
    try {
      await onCreate({
        keyword: finalKeyword,
        matchType,
        replyMessage: finalReplyMessage,
        targetType,
        targetJid: finalTargetJid,
        targetLabel: finalTargetLabel,
        targetMemberJid: finalMemberJid,
        targetMemberLabel: finalMemberLabel,
        actionType,
        reactionEmoji: finalEmoji,
        useAi: finalUseAi,
        aiPrompt: finalAiPrompt,
      });
      setKeyword('');
      setReplyMessage('');
      setUseAi(false);
      setAiPrompt('');
      setNotice(t.replySaved);
    } catch (err) {
      setError(formatFriendlyError(err, lang));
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
      setError(formatFriendlyError(err, lang));
    } finally {
      setBusyId('');
    }
  }

  async function handleToggleRuleAi(rule: AutoReplyRuleRecord) {
    setBusyId(rule.id);
    setError('');
    try {
      const nextUseAi = !rule.useAi;
      await onUpdateAiConfig(rule.id, nextUseAi, rule.aiPrompt || '');
      if (nextUseAi && !hasGeminiKey) {
        setNotice(t.aiKeyMissingHint);
      }
    } catch (err) {
      setError(formatFriendlyError(err, lang));
    } finally {
      setBusyId('');
    }
  }

  async function handleSaveRuleAiPrompt(rule: AutoReplyRuleRecord) {
    setBusyId(rule.id);
    setError('');
    try {
      await onUpdateAiConfig(
        rule.id,
        Boolean(rule.useAi),
        editingAiPrompt.trim().slice(0, VALIDATION_LIMITS.AI_PROMPT_MAX),
      );
      setEditingAiRuleId('');
      setEditingAiPrompt('');
      setNotice(t.settingsSavedNotice);
    } catch (err) {
      setError(formatFriendlyError(err, lang));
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
      setError(formatFriendlyError(err, lang));
    } finally {
      setBusyId('');
    }
  }

  function renderRuleTargetBadge(rule: AutoReplyRuleRecord) {
    const type = rule.targetType || 'all';
    if (type === 'group_member') {
      const memberName = rule.targetMemberLabel || rule.targetMemberJid || 'Member';
      const groupName = rule.targetLabel || rule.targetJid?.split('@')[0] || 'Group';
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-medium border border-indigo-200/70 dark:border-indigo-800/60">
          <User className="w-3 h-3 shrink-0" />
          <span className="truncate max-w-[200px]">
            {memberName} · {t.badgeGroup}: {groupName}
          </span>
        </span>
      );
    }
    if (type === 'group') {
      const groupName = rule.targetLabel || rule.targetJid?.split('@')[0] || 'Group';
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-xs font-medium border border-emerald-200/70 dark:border-emerald-800/60">
          <Users className="w-3 h-3 shrink-0" />
          <span className="truncate max-w-[180px]">
            {t.badgeGroup}: {groupName}
          </span>
        </span>
      );
    }
    if (type === 'contact') {
      const contactName = rule.targetLabel || rule.targetJid?.split('@')[0] || 'Contact';
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 text-xs font-medium border border-sky-200/70 dark:border-sky-800/60">
          <MessageSquareText className="w-3 h-3 shrink-0" />
          <span className="truncate max-w-[180px]">
            {t.badgeContact}: {contactName}
          </span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-medium border border-slate-200 dark:border-slate-700">
        <Globe className="w-3 h-3 shrink-0" />
        <span>{t.badgeAllChats}</span>
      </span>
    );
  }

  const targetOptions: Array<{
    key: RuleTargetType;
    label: string;
    icon: typeof Globe;
  }> = [
    { key: 'all', label: t.targetAllChats, icon: Globe },
    { key: 'contact', label: t.targetSpecificContact, icon: MessageSquareText },
    { key: 'group', label: t.targetSpecificGroup, icon: Users },
    { key: 'group_member', label: t.targetGroupMember, icon: User },
  ];

  const toneOptions: Array<{ value: AiReplyTone; label: string }> = [
    { value: 'hinglish', label: t.toneHinglish },
    { value: 'hindi', label: t.toneHindi },
    { value: 'english', label: t.toneEnglish },
    { value: 'professional', label: t.toneProfessional },
  ];

  return (
    <div className="space-y-6">
      {/* Compact Header Row with "Add AI for Auto-Reply" Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.replyHeading}
            </h2>
            <FeatureInfoButton
              buttonLabel={t.featureInfoBtn}
              title={t.replyInfoTitle}
              summary={t.replyInfoSummary}
              points={[t.replyInfoPoint1, t.replyInfoPoint2, t.replyInfoPoint3]}
              closeLabel={t.gotIt}
            />
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">{t.replySub}</p>
        </div>

        <button
          type="button"
          onClick={handleOpenAiModal}
          className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs sm:text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{t.addAiBtn}</span>
          {hasGeminiKey && (
            <span className="inline-flex items-center gap-1.5 pl-1.5 border-l border-slate-200 dark:border-slate-700 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.75)]" />
              {t.aiKeyReadyBadge}
            </span>
          )}
        </button>
      </div>

      {lastAiError && (
        <div
          role="alert"
          className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl px-4 py-3 text-sm text-amber-900 dark:text-amber-200 flex items-start justify-between gap-3"
        >
          <div className="space-y-0.5 min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">
              {t.aiErrorBannerTitle}
            </p>
            <p className="leading-relaxed">{formatFriendlyError(lastAiError, lang)}</p>
          </div>
          {onDismissAiError && (
            <button
              type="button"
              onClick={onDismissAiError}
              className="text-xs font-medium underline shrink-0 cursor-pointer mt-0.5"
            >
              {t.dismiss}
            </button>
          )}
        </div>
      )}

      {/* Per-Rule Independent Auto-Reply Builder */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6">
        <form onSubmit={handleSubmitRule} className="space-y-6">
          {/* PART A: WHERE TO APPLY (Target Scope) */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.partATargetHeading}
            </h3>

            <div
              role="radiogroup"
              aria-label={t.partATargetHeading}
              className="grid grid-cols-2 lg:grid-cols-4 gap-2"
            >
              {targetOptions.map((opt) => {
                const Icon = opt.icon;
                const active = targetType === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => handleChangeTargetType(opt.key)}
                    className={`min-h-[44px] px-3 py-2.5 rounded-lg border text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                      active
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>

            {targetType === 'all' && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.targetAllChatsDesc}
              </p>
            )}

            {/* Specific Contact Picker */}
            {targetType === 'contact' && (
              <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {t.selectContactLabel}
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

                {targetJid && (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-xs">
                    <span className="font-medium text-emerald-800 dark:text-emerald-300 truncate">
                      {t.selectedLabel}: {targetLabel || targetJid}{' '}
                      <span className="font-mono text-emerald-700/80 dark:text-emerald-400/80">
                        ({targetJid})
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTargetJid('');
                        setTargetLabel('');
                      }}
                      className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline shrink-0 cursor-pointer"
                    >
                      {t.changeLabel}
                    </button>
                  </div>
                )}

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={chatSearch}
                    onChange={(e) => setChatSearch(e.target.value)}
                    placeholder={t.searchChatsPlaceholder}
                    className="w-full min-h-[38px] pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:border-emerald-600"
                  />
                </div>

                {availableContacts.length > 0 && (
                  <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
                    {availableContacts.map((chat) => {
                      const active = normalizeJid(targetJid) === normalizeJid(chat.jid);
                      return (
                        <button
                          key={chat.jid}
                          type="button"
                          onClick={() => {
                            setTargetJid(chat.jid);
                            setTargetLabel(chat.name);
                          }}
                          className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-xs transition-colors cursor-pointer ${
                            active
                              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          <span className="truncate font-medium">{chat.name}</span>
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                            {chat.phoneNumber || chat.jid}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                  <input
                    type="text"
                    value={targetJid}
                    onChange={(e) => setTargetJid(e.target.value)}
                    placeholder="+919876543210"
                    className="min-h-[38px] px-3 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-emerald-600"
                  />
                  <input
                    type="text"
                    maxLength={VALIDATION_LIMITS.LABEL_MAX}
                    value={targetLabel}
                    onChange={(e) => setTargetLabel(e.target.value)}
                    placeholder={t.targetLabelInputPlaceholder}
                    className="min-h-[38px] px-3 py-1.5 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-emerald-600"
                  />
                </div>
              </div>
            )}

            {/* Specific Group Picker (also Step 1 for Member in Group) */}
            {(targetType === 'group' || targetType === 'group_member') && (
              <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {t.selectGroupLabel}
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

                {targetJid && (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-xs">
                    <span className="font-medium text-emerald-800 dark:text-emerald-300 truncate">
                      {t.groupBadge}: {targetLabel || targetJid}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTargetJid('');
                        setTargetLabel('');
                        setTargetMemberJid('');
                        setTargetMemberLabel('');
                        setParticipants([]);
                      }}
                      className="text-emerald-700 dark:text-emerald-400 font-semibold hover:underline shrink-0 cursor-pointer"
                    >
                      {t.changeLabel}
                    </button>
                  </div>
                )}

                {(!targetJid || targetType === 'group') && (
                  <>
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={chatSearch}
                        onChange={(e) => setChatSearch(e.target.value)}
                        placeholder={t.searchChatsPlaceholder}
                        className="w-full min-h-[38px] pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:border-emerald-600"
                      />
                    </div>

                    {availableGroups.length > 0 ? (
                      <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
                        {availableGroups.map((group) => {
                          const active = targetJid === group.jid;
                          return (
                            <button
                              key={group.jid}
                              type="button"
                              onClick={() => {
                                setTargetJid(group.jid);
                                setTargetLabel(group.name);
                                setTargetMemberJid('');
                                setTargetMemberLabel('');
                              }}
                              className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-xs transition-colors cursor-pointer ${
                                active
                                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300'
                                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-800 dark:text-slate-200'
                              }`}
                            >
                              <span className="inline-flex items-center gap-1.5 truncate font-medium">
                                <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                {group.name}
                              </span>
                              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                                {group.jid.split('@')[0].slice(-8)}@g.us
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {t.noRecentChatsPicker}
                      </p>
                    )}

                    <input
                      type="text"
                      value={targetJid}
                      onChange={(e) => setTargetJid(e.target.value)}
                      placeholder="1203630...@g.us"
                      className="w-full min-h-[38px] px-3 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-emerald-600"
                    />
                  </>
                )}

                {/* Step 2 for Member in Group: Participants Picker */}
                {targetType === 'group_member' && isGroupJid(targetJid) && (
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                        {t.selectMemberLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => void loadGroupParticipants(targetJid)}
                        disabled={loadingParticipants}
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer disabled:opacity-60"
                      >
                        <RefreshCw
                          className={`w-3 h-3 ${loadingParticipants ? 'animate-spin' : ''}`}
                        />
                        <span>
                          {loadingParticipants ? t.loadingParticipants : t.loadParticipantsBtn}
                        </span>
                      </button>
                    </div>

                    {targetMemberJid && (
                      <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800/60 text-xs">
                        <span className="font-medium text-indigo-800 dark:text-indigo-300 truncate">
                          {targetMemberLabel || targetMemberJid}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setTargetMemberJid('');
                            setTargetMemberLabel('');
                          }}
                          className="text-indigo-700 dark:text-indigo-400 font-semibold hover:underline shrink-0 cursor-pointer"
                        >
                          {t.changeLabel}
                        </button>
                      </div>
                    )}

                    {participantError && (
                      <p className="text-xs text-red-600 dark:text-red-400">{participantError}</p>
                    )}

                    {participants.length > 0 ? (
                      <>
                        <div className="relative">
                          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={participantSearch}
                            onChange={(e) => setParticipantSearch(e.target.value)}
                            placeholder={t.searchChatsPlaceholder}
                            className="w-full min-h-[38px] pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg outline-none focus:border-emerald-600"
                          />
                        </div>
                        <div className="max-h-44 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900">
                          {filteredParticipants.map((member) => {
                            const active = targetMemberJid === member.jid;
                            return (
                              <button
                                key={member.jid}
                                type="button"
                                onClick={() => {
                                  setTargetMemberJid(member.phoneNumber || member.jid);
                                  setTargetMemberLabel(member.label);
                                }}
                                className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-xs transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-300'
                                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-800 dark:text-slate-200'
                                }`}
                              >
                                <span className="truncate font-medium">
                                  {member.label}
                                  {member.isAdmin && (
                                    <span className="ml-1.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                                      ({t.adminBadge})
                                    </span>
                                  )}
                                </span>
                                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
                                  {member.phoneNumber || member.jid.split('@')[0].slice(-8)}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </>
                    ) : (
                      !loadingParticipants && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {t.noParticipantsHint}
                        </p>
                      )
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={targetMemberJid}
                        onChange={(e) => setTargetMemberJid(e.target.value)}
                        placeholder={t.orEnterPhoneManual}
                        className="min-h-[38px] px-3 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-emerald-600"
                      />
                      <input
                        type="text"
                        maxLength={VALIDATION_LIMITS.LABEL_MAX}
                        value={targetMemberLabel}
                        onChange={(e) => setTargetMemberLabel(e.target.value)}
                        placeholder={t.targetLabelInputPlaceholder}
                        className="min-h-[38px] px-3 py-1.5 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg outline-none focus:border-emerald-600"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* PART B: WHAT TO SEND (Action Type) */}
          <div className="pt-5 border-t border-slate-100 dark:border-slate-800 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.partBActionHeading}
            </h3>

            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
              <button
                type="button"
                onClick={() => setActionType('reply')}
                className={`min-h-[40px] px-3 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer ${
                  actionType === 'reply'
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {t.actionKeywordReply}
              </button>
              <button
                type="button"
                onClick={() => setActionType('react')}
                className={`min-h-[40px] px-3 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer ${
                  actionType === 'react'
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {t.actionAutoReact}
              </button>
            </div>

            {actionType === 'reply' ? (
              <div className="space-y-4">
                <div className="space-y-2">
                  <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                    {t.matchTypeLabel}
                  </span>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg min-h-[44px]">
                    <button
                      type="button"
                      onClick={() => setMatchType('contains')}
                      className={`py-2 px-2 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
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
                      className={`py-2 px-2 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        matchType === 'exact'
                          ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {t.matchExact}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMatchType('any');
                        setError('');
                      }}
                      className={`py-2 px-2 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        matchType === 'any'
                          ? 'bg-white dark:bg-slate-950 text-emerald-700 dark:text-emerald-400 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {t.matchAllMessages}
                    </button>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                    {matchType === 'any'
                      ? t.matchAllMessagesHint
                      : matchType === 'exact'
                        ? t.matchExactHint
                        : t.matchContainsHint}
                  </p>
                </div>

                {matchType !== 'any' && (
                  <div className="space-y-1.5">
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
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                      {t.keywordMultiHint}
                    </p>
                    {parsedKeywordPreview.length > 1 && (
                      <p className="text-xs text-emerald-700 dark:text-emerald-400 font-mono break-words">
                        {t.matchesAnyPreview}{' '}
                        <span className="font-semibold">{parsedKeywordPreview.join(' · ')}</span>
                      </p>
                    )}
                  </div>
                )}

                {/* Per-Rule AI Toggle & Optional Custom Prompt */}
                <div className="p-4 rounded-xl bg-slate-50/70 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        <span className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          {t.addAiInRuleLabel}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
                        {t.addAiInRuleHint}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={useAi}
                      aria-label={t.addAiInRuleLabel}
                      onClick={() => setUseAi((prev) => !prev)}
                      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer mt-0.5 ${
                        useAi ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <span
                        className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                          useAi ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  {useAi && (
                    <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                      {!hasGeminiKey && (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-lg px-3 py-2">
                          <span>{t.aiKeyMissingHint}</span>
                          <button
                            type="button"
                            onClick={handleOpenAiModal}
                            className="font-semibold underline whitespace-nowrap cursor-pointer"
                          >
                            {t.aiSettingsBtn}
                          </button>
                        </div>
                      )}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <label
                            htmlFor="rule-ai-prompt"
                            className="font-medium text-slate-700 dark:text-slate-300"
                          >
                            {t.aiPromptLabel}
                          </label>
                          <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                            {aiPrompt.length} / {VALIDATION_LIMITS.AI_PROMPT_MAX}
                          </span>
                        </div>
                        <textarea
                          id="rule-ai-prompt"
                          rows={2}
                          maxLength={VALIDATION_LIMITS.AI_PROMPT_MAX}
                          value={aiPrompt}
                          onChange={(e) => setAiPrompt(e.target.value)}
                          placeholder={t.aiPromptPlaceholder}
                          className="w-full px-3 py-2 text-xs sm:text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none resize-y"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <label
                      htmlFor="reply-body"
                      className="font-medium text-slate-700 dark:text-slate-300"
                    >
                      {useAi ? t.aiFallbackReplyLabel : t.replyMsgLabel}
                    </label>
                    <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {replyMessage.length} / {VALIDATION_LIMITS.MESSAGE_MAX}
                    </span>
                  </div>
                  <textarea
                    id="reply-body"
                    required={!useAi}
                    rows={3}
                    maxLength={VALIDATION_LIMITS.MESSAGE_MAX}
                    value={replyMessage}
                    onChange={(e) => setReplyMessage(e.target.value)}
                    placeholder={useAi ? t.aiFallbackReplyPlaceholder : t.replyPlaceholder}
                    className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none resize-y"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3 p-4 rounded-xl bg-slate-50/70 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800">
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {t.reactAnyMessageHint}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {REACTION_EMOJI_PRESETS.map((emoji) => {
                    const selected = reactionEmoji === emoji;
                    return (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setReactionEmoji(emoji)}
                        aria-label={`React with ${emoji}`}
                        className={`min-h-[40px] min-w-[44px] px-2.5 rounded-lg border text-lg transition-colors cursor-pointer ${
                          selected
                            ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {emoji}
                      </button>
                    );
                  })}
                  <div className="flex items-center gap-2 ml-0 sm:ml-2">
                    <label
                      htmlFor="rule-custom-emoji"
                      className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap"
                    >
                      {t.customEmojiLabel}
                    </label>
                    <input
                      id="rule-custom-emoji"
                      type="text"
                      maxLength={VALIDATION_LIMITS.EMOJI_MAX}
                      value={reactionEmoji}
                      onChange={(e) => setReactionEmoji(e.target.value)}
                      placeholder="👍"
                      className="w-16 min-h-[40px] px-2.5 text-center text-lg bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:border-emerald-600 outline-none"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.cooldownCompactLabel}: <span className="font-mono">{settings.cooldownSeconds}s</span>
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {submitting ? t.savingBtn : t.createRuleBtn}
            </button>
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="mt-4 text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 rounded-lg px-3.5 py-2.5"
          >
            {error}
          </div>
        )}
        {notice && (
          <div className="mt-4 text-sm text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 rounded-lg px-3.5 py-2.5">
            {notice}
          </div>
        )}
      </section>

      {/* Saved Rules — Scannable Cards */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.savedRulesHeading}
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {rules.length} {t.totalSuffix}
          </span>
        </div>

        {rules.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-6 py-10 text-center space-y-1">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {t.emptyReplyTitle}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.emptyReplyDesc}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {rules.map((rule) => {
              const isReact = rule.actionType === 'react';
              const words = parseKeywords(rule.keyword);
              return (
                <article
                  key={rule.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-3 hover:border-slate-300 dark:hover:border-slate-700 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-2 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {renderRuleTargetBadge(rule)}
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium">
                          {isReact
                            ? `${t.badgeReact} ${rule.reactionEmoji || '👍'}`
                            : rule.matchType === 'any'
                              ? t.badgeAllMessageReply
                              : t.badgeKeywordReply}
                        </span>
                        {!isReact && rule.useAi && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60 text-xs font-medium">
                            <Sparkles className="w-3 h-3 shrink-0" />
                            {t.aiRuleBadge}
                          </span>
                        )}
                        <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          {rule.triggerCount} {t.sentSuffix}
                        </span>
                      </div>

                      {isReact ? (
                        <p className="text-sm text-slate-700 dark:text-slate-300">
                          {t.badgeReact}{' '}
                          <span className="text-base align-middle">{rule.reactionEmoji || '👍'}</span>{' '}
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            — {rule.targetLabel || rule.targetJid || t.badgeAllChats}
                          </span>
                        </p>
                      ) : (
                        <div className="space-y-1">
                          {rule.matchType === 'any' ? (
                            <p className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">
                              {t.matchAllMessages}
                            </p>
                          ) : (
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 font-mono break-words">
                              {words.length > 0 ? words.join(' / ') : rule.keyword}{' '}
                              <span className="text-xs font-sans font-normal text-slate-500 dark:text-slate-400">
                                ({rule.matchType === 'exact' ? t.matchExact : t.matchContains})
                              </span>
                            </p>
                          )}
                          {rule.replyMessage ? (
                            <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2 leading-relaxed">
                              {rule.replyMessage}
                            </p>
                          ) : rule.useAi ? (
                            <p className="text-xs text-emerald-700 dark:text-emerald-400 line-clamp-2 leading-relaxed">
                              {rule.aiPrompt || t.addAiInRuleHint}
                            </p>
                          ) : null}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={rule.enabled}
                        aria-label={`Toggle auto-reply rule`}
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
                        aria-label="Delete rule"
                        className="p-2 text-slate-500 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 rounded-md transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {!isReact && (
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                            {t.addAiInRuleLabel}
                          </span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={Boolean(rule.useAi)}
                            aria-label={t.addAiInRuleLabel}
                            disabled={busyId === rule.id}
                            onClick={() => void handleToggleRuleAi(rule)}
                            className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer disabled:opacity-60 ${
                              rule.useAi ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                            }`}
                          >
                            <span
                              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                                rule.useAi ? 'translate-x-4.5' : 'translate-x-0.5'
                              }`}
                            />
                          </button>
                        </div>

                        {rule.useAi && (
                          <button
                            type="button"
                            onClick={() => {
                              if (editingAiRuleId === rule.id) {
                                setEditingAiRuleId('');
                                setEditingAiPrompt('');
                              } else {
                                setEditingAiRuleId(rule.id);
                                setEditingAiPrompt(rule.aiPrompt || '');
                              }
                            }}
                            className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            {editingAiRuleId === rule.id ? t.cancel : t.editAiPromptBtn}
                          </button>
                        )}
                      </div>

                      {rule.useAi && editingAiRuleId === rule.id && (
                        <div className="space-y-2 pt-1">
                          <textarea
                            rows={2}
                            maxLength={VALIDATION_LIMITS.AI_PROMPT_MAX}
                            value={editingAiPrompt}
                            onChange={(e) => setEditingAiPrompt(e.target.value)}
                            placeholder={t.aiPromptPlaceholder}
                            className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-600 outline-none resize-y"
                          />
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                              {editingAiPrompt.length} / {VALIDATION_LIMITS.AI_PROMPT_MAX}
                            </span>
                            <button
                              type="button"
                              disabled={busyId === rule.id}
                              onClick={() => void handleSaveRuleAiPrompt(rule)}
                              className="min-h-[32px] px-3 py-1 rounded-md bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 text-white text-xs font-medium cursor-pointer disabled:opacity-60"
                            >
                              {busyId === rule.id ? t.savingBtn : t.saveAiPromptBtn}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Compact AI Smart Auto-Reply & Cooldown Modal */}
      {aiModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onClick={handleCloseAiModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="ai-modal-title"
        >
          <div
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3 sticky top-0 bg-white dark:bg-slate-900 z-10">
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <h3
                    id="ai-modal-title"
                    className="text-base font-semibold text-slate-900 dark:text-slate-100"
                  >
                    {t.aiHeading}
                  </h3>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.aiSub}</p>
              </div>
              <button
                type="button"
                onClick={handleCloseAiModal}
                disabled={savingAi}
                aria-label={t.closeBtn}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAiSettings} className="p-5 sm:p-6 space-y-4">

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="modal-ai-api-key"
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
                    id="modal-ai-api-key"
                    type={showApiKey ? 'text' : 'password'}
                    autoComplete="off"
                    maxLength={VALIDATION_LIMITS.API_KEY_MAX}
                    value={aiDraft.aiApiKey}
                    onChange={(e) => setAiDraft((prev) => ({ ...prev, aiApiKey: e.target.value }))}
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="modal-ai-tone"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    {t.aiToneLabel}
                  </label>
                  <select
                    id="modal-ai-tone"
                    value={aiDraft.aiTone}
                    onChange={(e) =>
                      setAiDraft((prev) => ({ ...prev, aiTone: e.target.value as AiReplyTone }))
                    }
                    className="w-full min-h-[44px] px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
                  >
                    {toneOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="modal-cooldown"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    {t.cooldownLabel} ({t.secondsSuffix})
                  </label>
                  <input
                    id="modal-cooldown"
                    type="number"
                    min={VALIDATION_LIMITS.COOLDOWN_MIN}
                    max={VALIDATION_LIMITS.COOLDOWN_MAX}
                    value={aiDraft.cooldownSeconds}
                    onChange={(e) =>
                      setAiDraft((prev) => ({ ...prev, cooldownSeconds: Number(e.target.value) }))
                    }
                    className="w-full min-h-[44px] px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:border-emerald-600 outline-none"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <label
                    htmlFor="modal-ai-knowledge-base"
                    className="font-medium text-slate-700 dark:text-slate-300"
                  >
                    {t.aiKnowledgeLabel}
                  </label>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {aiDraft.aiKnowledgeBase.length} / {VALIDATION_LIMITS.KNOWLEDGE_BASE_MAX}
                  </span>
                </div>
                <textarea
                  id="modal-ai-knowledge-base"
                  rows={4}
                  maxLength={VALIDATION_LIMITS.KNOWLEDGE_BASE_MAX}
                  value={aiDraft.aiKnowledgeBase}
                  onChange={(e) =>
                    setAiDraft((prev) => ({ ...prev, aiKnowledgeBase: e.target.value }))
                  }
                  placeholder={t.aiKnowledgePlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none resize-y"
                />
              </div>

              {!aiDraft.aiApiKey.trim() && (
                <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-lg px-3 py-2">
                  {t.aiNeedsFieldsWarning}
                </p>
              )}

              {aiError && (
                <div
                  role="alert"
                  className="text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 rounded-lg px-3.5 py-2.5"
                >
                  {aiError}
                </div>
              )}

              <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={savingAi}
                  onClick={handleCloseAiModal}
                  className="min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={savingAi}
                  className="min-h-[42px] px-5 py-2 bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  {savingAi ? t.savingBtn : t.saveAiBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
