import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Check,
  Filter,
  MessageSquareText,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { FeatureInfoButton } from './FeatureInfoButton';
import type { Translations } from '../i18n/translations';
import {
  GREETINGS_PRESET_KEYWORDS,
  normalizeJid,
  parseKeywords,
  resolveForwardTargets,
  VALIDATION_LIMITS,
  VALIDATION_PATTERNS,
  type AutoForwardRuleRecord,
  type ForwardFilterMode,
  type RecentChatRecord,
  type TargetEntry,
} from '../shared/validation';

interface AutoForwardViewProps {
  rules: AutoForwardRuleRecord[];
  t: Translations;
  onCreate: (input: {
    sourceJid: string;
    sourceLabel: string;
    targetJids: string[];
    targetLabels: string[];
    filterMode: ForwardFilterMode;
    filterKeywords: string;
  }) => Promise<void>;
  onToggle: (id: string, enabled: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

type PickerMode = 'source' | 'targets';
type PickerTab = 'contacts' | 'groups';

function formatChatTime(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms) || ms <= 0) return '';
  const date = new Date(ms);
  const now = new Date();
  const isToday =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (isToday) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function compactJidLabel(jid: string): string {
  if (jid.endsWith('@g.us')) return jid;
  const digits = jid.split('@')[0]?.split(':')[0] || jid;
  return digits ? `+${digits}` : jid;
}

export function AutoForwardView({ rules, t, onCreate, onToggle, onDelete }: AutoForwardViewProps) {
  const maxTargets = VALIDATION_LIMITS.MAX_FORWARD_TARGETS;

  // Step 1 — Source state
  const [sourceInput, setSourceInput] = useState('');
  const [sourceLabel, setSourceLabel] = useState('');

  // Step 2 — Multi-target state (1..5 targets)
  const [selectedTargets, setSelectedTargets] = useState<TargetEntry[]>([]);
  const [manualTargetInput, setManualTargetInput] = useState('');
  const [manualTargetLabel, setManualTargetLabel] = useState('');

  // Step 3 — Per-rule message filter (All Messages | Contains | Exact)
  const [filterMode, setFilterMode] = useState<ForwardFilterMode>('all');
  const [filterKeywords, setFilterKeywords] = useState('');

  // Form feedback & busy state
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Shared 2-tab Recent Chat Picker Modal state
  const [pickerMode, setPickerMode] = useState<PickerMode | null>(null);
  const [pickerTab, setPickerTab] = useState<PickerTab>('contacts');
  const [pickerQuery, setPickerQuery] = useState('');
  const [draftTargets, setDraftTargets] = useState<TargetEntry[]>([]);
  const [recentChats, setRecentChats] = useState<RecentChatRecord[]>([]);
  const [loadingChats, setLoadingChats] = useState(false);
  const [chatsError, setChatsError] = useState('');

  const loadRecentChats = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoadingChats(true);
    try {
      const res = await api.getRecentChats();
      setRecentChats(Array.isArray(res.chats) ? res.chats : []);
      setChatsError('');
    } catch (err) {
      setChatsError(err instanceof Error ? err.message : 'Could not load recent chats.');
    } finally {
      if (showSpinner) setLoadingChats(false);
    }
  }, []);

  // Load chats when modal opens & allow gentle refresh on open
  useEffect(() => {
    if (!pickerMode) return;
    void loadRecentChats(true);
  }, [pickerMode, loadRecentChats]);

  // Close picker modal on Escape key
  useEffect(() => {
    if (!pickerMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPickerMode(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pickerMode]);

  const contactsList = useMemo(
    () => recentChats.filter((c) => !c.isGroup && c.jid.endsWith('@s.whatsapp.net')),
    [recentChats],
  );

  const groupsList = useMemo(
    () => recentChats.filter((c) => c.isGroup || c.jid.endsWith('@g.us')),
    [recentChats],
  );

  const filteredChats = useMemo(() => {
    const base = pickerTab === 'groups' ? groupsList : contactsList;
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      (chat) =>
        chat.name.toLowerCase().includes(q) ||
        chat.phoneNumber.toLowerCase().includes(q) ||
        chat.jid.toLowerCase().includes(q) ||
        chat.lastMessage.toLowerCase().includes(q),
    );
  }, [contactsList, groupsList, pickerQuery, pickerTab]);

  const normalizedSourcePreview = useMemo(() => normalizeJid(sourceInput), [sourceInput]);

  function openSourcePicker() {
    setError('');
    setPickerQuery('');
    setPickerTab(normalizedSourcePreview.endsWith('@g.us') ? 'groups' : 'contacts');
    setPickerMode('source');
  }

  function openTargetsPicker() {
    setError('');
    setPickerQuery('');
    setDraftTargets(selectedTargets.map((entry) => ({ ...entry })));
    setPickerTab('contacts');
    setPickerMode('targets');
  }

  function handleSelectSourceChat(chat: RecentChatRecord) {
    const cleanJid = normalizeJid(chat.jid);
    const label = (chat.name || chat.phoneNumber || cleanJid.split('@')[0]).slice(
      0,
      VALIDATION_LIMITS.LABEL_MAX,
    );
    setSourceInput(cleanJid);
    setSourceLabel(label);
    // Remove from selected targets if user picked the same chat as source
    setSelectedTargets((prev) => prev.filter((item) => item.jid !== cleanJid));
    setError('');
    setNotice(`${t.sourceFilledNotice} "${label}".`);
    setPickerMode(null);
  }

  function handleToggleDraftTarget(chat: RecentChatRecord) {
    const cleanJid = normalizeJid(chat.jid);
    if (!VALIDATION_PATTERNS.WHATSAPP_JID.test(cleanJid)) return;

    setDraftTargets((prev) => {
      const exists = prev.some((item) => item.jid === cleanJid);
      if (exists) {
        return prev.filter((item) => item.jid !== cleanJid);
      }
      if (prev.length >= maxTargets) {
        return prev;
      }
      const label = (chat.name || chat.phoneNumber || cleanJid.split('@')[0]).slice(
        0,
        VALIDATION_LIMITS.LABEL_MAX,
      );
      return [...prev, { jid: cleanJid, label }];
    });
  }

  function handleApplyDraftTargets() {
    const filtered = normalizedSourcePreview
      ? draftTargets.filter((entry) => entry.jid !== normalizedSourcePreview)
      : draftTargets;
    setSelectedTargets(filtered.slice(0, maxTargets));
    setError('');
    if (normalizedSourcePreview && filtered.length < draftTargets.length) {
      setNotice(t.fwdErrTargetMatchesSource);
    } else {
      setNotice('');
    }
    setPickerMode(null);
  }

  function handleAddManualTarget() {
    setError('');
    setNotice('');
    const jid = normalizeJid(manualTargetInput);
    if (!VALIDATION_PATTERNS.WHATSAPP_JID.test(jid)) {
      setError(t.errInvalidTargetJid);
      return;
    }
    if (normalizedSourcePreview && jid === normalizedSourcePreview) {
      setError(t.fwdErrTargetMatchesSource);
      return;
    }
    if (selectedTargets.some((item) => item.jid === jid)) {
      setError(t.fwdErrDuplicateTarget);
      return;
    }
    if (selectedTargets.length >= maxTargets) {
      setError(t.fwdMaxTargetsError);
      return;
    }
    const label = (manualTargetLabel.trim() || jid.split('@')[0]).slice(
      0,
      VALIDATION_LIMITS.LABEL_MAX,
    );
    setSelectedTargets((prev) => [...prev, { jid, label }]);
    setManualTargetInput('');
    setManualTargetLabel('');
  }

  function handleRemoveTarget(jid: string) {
    setSelectedTargets((prev) => prev.filter((item) => item.jid !== jid));
    setError('');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');

    const sourceJid = normalizeJid(sourceInput);
    if (!VALIDATION_PATTERNS.WHATSAPP_JID.test(sourceJid)) {
      setError(t.errInvalidSourceJid);
      return;
    }

    // If user typed a manual target without pressing Add, include it cleanly
    let finalTargets = [...selectedTargets];
    if (manualTargetInput.trim()) {
      const manualJid = normalizeJid(manualTargetInput);
      if (!VALIDATION_PATTERNS.WHATSAPP_JID.test(manualJid)) {
        setError(t.errInvalidTargetJid);
        return;
      }
      if (!finalTargets.some((entry) => entry.jid === manualJid)) {
        if (finalTargets.length >= maxTargets) {
          setError(t.fwdMaxTargetsError);
          return;
        }
        finalTargets.push({
          jid: manualJid,
          label: (manualTargetLabel.trim() || manualJid.split('@')[0]).slice(
            0,
            VALIDATION_LIMITS.LABEL_MAX,
          ),
        });
      }
    }

    if (finalTargets.length === 0) {
      setError(t.fwdErrNoTargets);
      return;
    }

    if (finalTargets.length > maxTargets) {
      setError(t.fwdMaxTargetsError);
      return;
    }

    if (finalTargets.some((entry) => entry.jid === sourceJid)) {
      setError(t.fwdErrTargetMatchesSource);
      return;
    }

    let cleanFilterKeywords = '';
    if (filterMode === 'greetings') {
      const words = parseKeywords(filterKeywords.trim() || GREETINGS_PRESET_KEYWORDS);
      cleanFilterKeywords = (words.join(', ') || GREETINGS_PRESET_KEYWORDS).slice(
        0,
        VALIDATION_LIMITS.KEYWORD_MAX,
      );
    } else if (filterMode !== 'all') {
      const words = parseKeywords(filterKeywords);
      if (words.length === 0) {
        setError(t.fwdFilterErrEmpty);
        return;
      }
      cleanFilterKeywords = words.join(', ').slice(0, VALIDATION_LIMITS.KEYWORD_MAX);
    }

    setSubmitting(true);
    try {
      await onCreate({
        sourceJid,
        sourceLabel: sourceLabel.trim().slice(0, VALIDATION_LIMITS.LABEL_MAX),
        targetJids: finalTargets.map((entry) => entry.jid),
        targetLabels: finalTargets.map((entry) =>
          (entry.label || entry.jid.split('@')[0]).trim().slice(0, VALIDATION_LIMITS.LABEL_MAX),
        ),
        filterMode,
        filterKeywords: cleanFilterKeywords,
      });
      setSourceInput('');
      setSourceLabel('');
      setSelectedTargets([]);
      setManualTargetInput('');
      setManualTargetLabel('');
      setFilterMode('all');
      setFilterKeywords('');
      setNotice(t.fwdSaved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save auto-forward rule.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggle(rule: AutoForwardRuleRecord) {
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

  const draftLimitReached = draftTargets.length >= maxTargets;
  const targetLimitReached = selectedTargets.length >= maxTargets;

  return (
    <div className="space-y-6">
      {/* Clean 2-Step Rule Creation Form (no top clutter) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-6">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
              {t.fwdHeading}
            </h2>
            <FeatureInfoButton
              buttonLabel={t.featureInfoBtn}
              title={t.fwdInfoTitle}
              summary={t.fwdInfoSummary}
              points={[t.fwdInfoPoint1, t.fwdInfoPoint2, t.fwdInfoPoint3]}
              closeLabel={t.gotIt}
            />
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">{t.fwdSub}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* STEP 1 — Select Whose Message to Send (Source) */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-700 dark:bg-emerald-600 text-white text-xs font-semibold">
                  1
                </span>
                <label
                  htmlFor="fwd-source"
                  className="text-sm font-semibold text-slate-900 dark:text-slate-100"
                >
                  {t.fwdSourceFieldLabel}
                </label>
              </div>
              {sourceInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSourceInput('');
                    setSourceLabel('');
                  }}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                >
                  {t.fwdClearSource}
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="fwd-source"
                type="text"
                required
                value={sourceInput}
                onChange={(e) => setSourceInput(e.target.value)}
                placeholder={t.fwdSourcePlaceholder}
                className="flex-1 min-h-[44px] px-3.5 py-2 text-sm font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 placeholder:font-sans focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
              />
              <button
                type="button"
                onClick={openSourcePicker}
                className="min-h-[44px] px-4 py-2 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80 text-sm font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <MessageSquareText className="w-4 h-4 shrink-0" />
                {t.fwdSelectFromRecentBtn}
              </button>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <input
                id="fwd-source-label"
                type="text"
                maxLength={VALIDATION_LIMITS.LABEL_MAX}
                value={sourceLabel}
                onChange={(e) => setSourceLabel(e.target.value)}
                placeholder={`${t.sourceLabelOptional} — ${t.sourceLabelPlaceholder}`}
                className="flex-1 min-h-[40px] px-3.5 py-1.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
              />
              {VALIDATION_PATTERNS.WHATSAPP_JID.test(normalizedSourcePreview) && (
                <span className="inline-flex items-center gap-1.5 self-start sm:self-center text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-950/70 border border-emerald-200 dark:border-emerald-800/70 px-2.5 py-1 rounded-md shrink-0">
                  {normalizedSourcePreview.endsWith('@g.us') ? (
                    <Users className="w-3.5 h-3.5" />
                  ) : (
                    <User className="w-3.5 h-3.5" />
                  )}
                  {normalizedSourcePreview.endsWith('@g.us')
                    ? t.recentChatsGroupLabel
                    : t.recentChatsDirectLabel}
                </span>
              )}
            </div>
          </div>

          {/* STEP 2 — Select Target (Where to Forward, 1–5 contacts or groups) */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-4 sm:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-700 dark:bg-emerald-600 text-white text-xs font-semibold shrink-0">
                  2
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {t.fwdStep2Heading}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.fwdTargetSectionLabel}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 px-2.5 py-1 rounded-md">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  {t.fwdMaxTargetsBadge}
                </span>
                <span className="text-xs font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 px-2 py-1 rounded-md">
                  {selectedTargets.length} / {maxTargets}
                </span>
              </div>
            </div>

            {/* Primary picker button */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <button
                type="button"
                onClick={openTargetsPicker}
                className="min-h-[44px] px-4 py-2 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80 text-sm font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
              >
                <MessageSquareText className="w-4 h-4 shrink-0" />
                {t.fwdSelectFromRecentBtn}
                {selectedTargets.length > 0 && (
                  <span className="ml-0.5 text-xs font-mono tabular-nums px-1.5 py-0.5 rounded bg-emerald-700 dark:bg-emerald-600 text-white">
                    {selectedTargets.length}
                  </span>
                )}
              </button>
              {targetLimitReached && (
                <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
                  {t.fwdLimitReachedHint}
                </span>
              )}
            </div>

            {/* Selected Target Chips */}
            {selectedTargets.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {selectedTargets.map((entry) => {
                  const isGroup = entry.jid.endsWith('@g.us');
                  return (
                    <span
                      key={entry.jid}
                      className="inline-flex items-center gap-2 max-w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg pl-2.5 pr-1.5 py-1.5 text-xs shadow-2xs"
                    >
                      <span
                        className={`inline-flex h-5 w-5 items-center justify-center rounded ${
                          isGroup
                            ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                            : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                        } shrink-0`}
                      >
                        {isGroup ? <Users className="w-3 h-3" /> : <User className="w-3 h-3" />}
                      </span>
                      <span className="min-w-0 flex flex-col">
                        <span className="font-semibold text-slate-900 dark:text-slate-100 truncate max-w-[160px]">
                          {entry.label || compactJidLabel(entry.jid)}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[180px]">
                          {compactJidLabel(entry.jid)}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTarget(entry.jid)}
                        aria-label={`Remove ${entry.label || entry.jid}`}
                        className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded transition-colors cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            {/* Manual Fallback Input Row */}
            <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 space-y-2">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                {t.manualFallbackLabel}
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="fwd-manual-target"
                  type="text"
                  value={manualTargetInput}
                  onChange={(e) => setManualTargetInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddManualTarget();
                    }
                  }}
                  disabled={targetLimitReached}
                  placeholder={t.fwdManualTargetPlaceholder}
                  className="flex-1 min-h-[42px] px-3.5 py-2 text-sm font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 disabled:opacity-60 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
                />
                <input
                  id="fwd-manual-target-label"
                  type="text"
                  maxLength={VALIDATION_LIMITS.LABEL_MAX}
                  value={manualTargetLabel}
                  onChange={(e) => setManualTargetLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddManualTarget();
                    }
                  }}
                  disabled={targetLimitReached}
                  placeholder={t.fwdManualTargetLabelPlaceholder}
                  className="sm:w-44 min-h-[42px] px-3.5 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 disabled:opacity-60 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddManualTarget}
                  disabled={targetLimitReached || !manualTargetInput.trim()}
                  className="min-h-[42px] px-4 py-2 bg-white hover:bg-slate-100 dark:bg-slate-900 dark:hover:bg-slate-800 disabled:opacity-50 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-slate-700 text-sm font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  {t.fwdAddManualTargetBtn}
                </button>
              </div>
            </div>
          </div>

          {/* STEP 3 — Per-Rule Message Filter (All Messages | Contains | Exact + Greetings preset) */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 p-4 sm:p-5 space-y-3.5">
            <div className="flex items-start gap-2.5">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-emerald-700 dark:bg-emerald-600 text-white text-xs font-semibold shrink-0 mt-0.5">
                3
              </span>
              <div className="min-w-0 space-y-0.5">
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {t.fwdStep3Heading}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.fwdStep3Sub}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-lg min-h-[42px]">
              {(
                [
                  { key: 'all', label: t.fwdFilterAll },
                  { key: 'greetings', label: t.fwdFilterGreetings },
                  { key: 'contains', label: t.fwdFilterContains },
                  { key: 'exact', label: t.fwdFilterExact },
                ] as const
              ).map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => {
                    setFilterMode(option.key);
                    if (option.key === 'greetings' && !filterKeywords.trim()) {
                      setFilterKeywords(GREETINGS_PRESET_KEYWORDS);
                    }
                    setError('');
                  }}
                  className={`py-2 px-2 text-xs sm:text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap inline-flex items-center justify-center gap-1 ${
                    filterMode === option.key
                      ? 'bg-white dark:bg-slate-950 text-emerald-700 dark:text-emerald-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {option.key === 'greetings' && <Sparkles className="w-3.5 h-3.5 shrink-0" />}
                  <span>{option.label}</span>
                </button>
              ))}
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug">
              {filterMode === 'all'
                ? t.fwdFilterAllHint
                : filterMode === 'greetings'
                  ? t.fwdFilterGreetingsHint
                  : filterMode === 'exact'
                    ? t.fwdFilterExactHint
                    : t.fwdFilterContainsHint}
            </p>

            {filterMode !== 'all' && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="fwd-filter-keywords"
                    className="text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    {filterMode === 'greetings' ? t.fwdFilterGreetingsLabel : t.fwdFilterKeywordsLabel}
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setFilterKeywords(GREETINGS_PRESET_KEYWORDS);
                      if (filterMode === 'exact') setFilterMode('greetings');
                      setError('');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-800 dark:text-emerald-300 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800/80 rounded-md transition-colors cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3 shrink-0" />
                    {filterMode === 'greetings' ? t.fwdFilterResetGreetings : t.fwdFilterPresetGreetings}
                  </button>
                </div>
                <input
                  id="fwd-filter-keywords"
                  type="text"
                  maxLength={VALIDATION_LIMITS.KEYWORD_MAX}
                  value={filterKeywords}
                  onChange={(e) => setFilterKeywords(e.target.value)}
                  placeholder={t.fwdFilterKeywordsPlaceholder}
                  className="w-full min-h-[42px] px-3.5 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
                />
                {parseKeywords(filterKeywords).length > 1 && (
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 font-mono break-words">
                    {t.matchesAnyPreview}{' '}
                    <span className="font-semibold">
                      {parseKeywords(filterKeywords).join(' · ')}
                    </span>
                  </p>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.antiBanNote}</p>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {submitting ? t.savingBtn : t.addFwdBtn}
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

      {/* Saved Forwarding Routes */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.fwdRoutesHeading}
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {rules.length} {t.totalSuffix}
          </span>
        </div>

        {rules.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-1">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {t.emptyFwdTitle}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.fwdRoutesEmptyDesc}</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {rules.map((rule) => {
              const targets = resolveForwardTargets(rule);
              const sourceIsGroup = rule.sourceJid.endsWith('@g.us');
              return (
                <div
                  key={rule.id}
                  className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm text-slate-900 dark:text-slate-100">
                      <span className="inline-flex items-center gap-1.5 font-semibold bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md">
                        {sourceIsGroup ? (
                          <Users className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                        ) : (
                          <User className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        )}
                        <span className="truncate max-w-[180px]">
                          {rule.sourceLabel || compactJidLabel(rule.sourceJid)}
                        </span>
                      </span>

                      <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />

                      <div className="flex flex-wrap items-center gap-1.5">
                        {targets.map((dest) => {
                          const isGroup = dest.jid.endsWith('@g.us');
                          return (
                            <span
                              key={dest.jid}
                              title={dest.jid}
                              className="inline-flex items-center gap-1.5 text-xs font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-900 dark:text-emerald-200 border border-emerald-200/80 dark:border-emerald-800/70 px-2 py-1 rounded-md"
                            >
                              {isGroup ? (
                                <Users className="w-3 h-3 text-sky-600 dark:text-sky-400 shrink-0" />
                              ) : (
                                <User className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              )}
                              <span className="truncate max-w-[160px]">{dest.label}</span>
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-medium ${
                          rule.filterMode === 'greetings'
                            ? 'bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {rule.filterMode === 'greetings' ? (
                          <Sparkles className="w-3 h-3 shrink-0" />
                        ) : (
                          <Filter className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        )}
                        {(rule.filterMode || 'all') === 'all'
                          ? t.fwdFilterAll
                          : rule.filterMode === 'greetings'
                            ? t.fwdFilterGreetings
                            : `${
                                rule.filterMode === 'exact' ? t.fwdFilterExact : t.fwdFilterContains
                              }: ${parseKeywords(rule.filterKeywords || '').join(' / ')}`}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400 font-mono break-all">
                        {compactJidLabel(rule.sourceJid)} → {targets.length} {t.fwdTargetBadgeCount}{' '}
                        · <span className="tabular-nums">{rule.forwardCount}</span>{' '}
                        {t.forwardedSuffix}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3.5 shrink-0">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={rule.enabled}
                      aria-label={`Toggle forwarding from ${rule.sourceJid}`}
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
                      aria-label={`Delete forwarding rule ${rule.sourceJid}`}
                      className="p-2 text-slate-500 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 rounded-md transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Shared 2-Tab Contacts / Groups Picker Modal */}
      {pickerMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-4"
          onClick={() => setPickerMode(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="fwd-picker-modal-title"
        >
          <div
            className="w-full max-w-xl max-h-[85vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <h3
                  id="fwd-picker-modal-title"
                  className="text-base font-semibold text-slate-900 dark:text-slate-100"
                >
                  {pickerMode === 'source' ? t.fwdPickerTitleSource : t.fwdPickerTitleTargets}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {pickerMode === 'source' ? t.fwdPickerSubtitleSource : t.fwdPickerSubtitleTargets}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPickerMode(null)}
                aria-label={t.closeBtn}
                className="p-1.5 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 rounded-lg transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 2 Separate Tabs: Contacts | Groups */}
            <div className="px-5 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800 space-y-3">
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl">
                <button
                  type="button"
                  onClick={() => setPickerTab('contacts')}
                  className={`min-h-[38px] px-3 py-1.5 text-sm font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer ${
                    pickerTab === 'contacts'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <User className="w-4 h-4 shrink-0" />
                  <span>{t.fwdPickerContactsTab}</span>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    ({contactsList.length})
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setPickerTab('groups')}
                  className={`min-h-[38px] px-3 py-1.5 text-sm font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-2 cursor-pointer ${
                    pickerTab === 'groups'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Users className="w-4 h-4 shrink-0" />
                  <span>{t.fwdPickerGroupsTab}</span>
                  <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    ({groupsList.length})
                  </span>
                </button>
              </div>

              {/* Search + Refresh row */}
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={pickerQuery}
                    onChange={(e) => setPickerQuery(e.target.value)}
                    placeholder={t.searchChatsPlaceholder}
                    className="w-full min-h-[38px] pl-9 pr-3 py-1.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => void loadRecentChats(true)}
                  disabled={loadingChats}
                  aria-label={t.recentChatsRefresh}
                  className="min-h-[38px] px-3 py-1.5 text-xs font-medium bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-300 dark:border-slate-700 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingChats ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline">
                    {loadingChats ? t.recentChatsRefreshing : t.recentChatsRefresh}
                  </span>
                </button>
              </div>

              {pickerMode === 'targets' && draftLimitReached && (
                <p className="text-xs font-medium text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  {t.fwdMaxTargetsError}
                </p>
              )}
            </div>

            {/* Chat List */}
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 min-h-[220px]">
              {chatsError && (
                <div className="m-4 text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 rounded-lg px-3 py-2">
                  {chatsError}
                </div>
              )}

              {loadingChats && recentChats.length === 0 ? (
                <div className="px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
                  {t.recentChatsRefreshing}
                </div>
              ) : filteredChats.length === 0 ? (
                <div className="px-6 py-12 text-center space-y-1">
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    {pickerTab === 'groups' ? t.fwdNoGroupsYet : t.fwdNoContactsYet}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t.recentChatsEmptyDesc}
                  </p>
                </div>
              ) : (
                filteredChats.map((chat) => {
                  const cleanJid = normalizeJid(chat.jid);
                  const isSourceSelected =
                    pickerMode === 'source' && normalizedSourcePreview === cleanJid;
                  const isTargetChecked =
                    pickerMode === 'targets' && draftTargets.some((item) => item.jid === cleanJid);
                  const isSameAsSource =
                    pickerMode === 'targets' &&
                    Boolean(normalizedSourcePreview) &&
                    cleanJid === normalizedSourcePreview;
                  const isDisabled =
                    pickerMode === 'targets' &&
                    (isSameAsSource || (!isTargetChecked && draftLimitReached));

                  return (
                    <button
                      key={chat.jid}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => {
                        if (pickerMode === 'source') {
                          handleSelectSourceChat(chat);
                        } else {
                          handleToggleDraftTarget(chat);
                        }
                      }}
                      className={`w-full px-5 py-3.5 text-left flex items-start gap-3 transition-colors ${
                        isDisabled
                          ? 'opacity-45 cursor-not-allowed'
                          : isSourceSelected || isTargetChecked
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/30 cursor-pointer'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer'
                      }`}
                    >
                      {/* Checkbox for Target mode or Icon for Source mode */}
                      {pickerMode === 'targets' ? (
                        <span
                          className={`mt-0.5 inline-flex h-5 w-5 items-center justify-center rounded border shrink-0 transition-colors ${
                            isTargetChecked
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-600'
                          }`}
                        >
                          {isTargetChecked && <Check className="w-3.5 h-3.5" strokeWidth={2.75} />}
                        </span>
                      ) : (
                        <span
                          className={`mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-full shrink-0 ${
                            chat.isGroup
                              ? 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                              : 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {chat.isGroup ? (
                            <Users className="w-4 h-4" />
                          ) : (
                            <User className="w-4 h-4" />
                          )}
                        </span>
                      )}

                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {chat.name || chat.phoneNumber || compactJidLabel(cleanJid)}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 shrink-0 tabular-nums">
                            {formatChatTime(chat.lastMessageAtIso)}
                          </span>
                        </div>

                        {!chat.isGroup && (
                          <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                            {chat.phoneNumber ? `+${chat.phoneNumber}` : compactJidLabel(cleanJid)}
                          </p>
                        )}

                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {chat.lastMessage || t.recentChatsNoMessages}
                        </p>
                      </div>

                      {pickerMode === 'source' && isSourceSelected && (
                        <span className="mt-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white shrink-0">
                          <Check className="w-3 h-3" strokeWidth={3} />
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>

            {/* Modal Footer */}
            {pickerMode === 'targets' ? (
              <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex items-center justify-between gap-3">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                  {draftTargets.length} / {maxTargets} {t.fwdTargetsSelectedCount}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPickerMode(null)}
                    className="min-h-[38px] px-3.5 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg transition-colors cursor-pointer"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyDraftTargets}
                    className="min-h-[38px] px-4 py-1.5 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {t.fwdApplyTargetsBtn} ({draftTargets.length})
                  </button>
                </div>
              </div>
            ) : (
              <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex justify-end">
                <button
                  type="button"
                  onClick={() => setPickerMode(null)}
                  className="min-h-[36px] px-3.5 py-1.5 text-sm font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg transition-colors cursor-pointer"
                >
                  {t.closeBtn}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
