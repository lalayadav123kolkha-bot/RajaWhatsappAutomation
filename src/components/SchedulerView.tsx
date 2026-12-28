import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  CalendarClock,
  MessageSquareText,
  RefreshCw,
  Repeat,
  Search,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { api } from '../lib/api';
import { FeatureInfoButton } from './FeatureInfoButton';
import type { Translations } from '../i18n/translations';
import {
  isGroupJid,
  isRecurringRepeatMode,
  isValidScheduledRecipient,
  normalizeScheduledRecipient,
  VALIDATION_LIMITS,
  type RecentChatRecord,
  type ScheduledMessageRecord,
  type ScheduledStatus,
  type ScheduleRepeatMode,
} from '../shared/validation';

interface SchedulerViewProps {
  messages: ScheduledMessageRecord[];
  isConnected: boolean;
  ownPhoneNumber: string;
  t: Translations;
  onCreate: (input: {
    recipientPhone: string;
    recipientLabel?: string;
    message: string;
    scheduledForIso: string;
    repeatMode: ScheduleRepeatMode;
    repeatTime?: string;
  }) => Promise<void>;
  onCancel: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

const STATUS_FILTERS: Array<'all' | ScheduledStatus> = ['all', 'pending', 'sent', 'failed', 'cancelled'];

const STATUS_TEXT_COLOR: Record<ScheduledStatus, string> = {
  pending: 'text-amber-700 dark:text-amber-400',
  sent: 'text-emerald-700 dark:text-emerald-400',
  failed: 'text-red-700 dark:text-red-400',
  cancelled: 'text-slate-500 dark:text-slate-400',
};

function defaultDateTimeLocal(): string {
  const d = new Date(Date.now() + 5 * 60_000);
  const offsetMs = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16);
}

function defaultDailyTime(): string {
  const d = new Date(Date.now() + 10 * 60_000);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function nextOccurrenceForDailyTime(hhmm: string): { date: Date; isToday: boolean } | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  const now = new Date();
  const candidate = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    hours,
    minutes,
    0,
    0,
  );
  if (candidate.getTime() > now.getTime() + 15_000) {
    return { date: candidate, isToday: true };
  }
  candidate.setDate(candidate.getDate() + 1);
  return { date: candidate, isToday: false };
}

function getRecipientValidationError(raw: string, t: Translations): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/[,;\n\r\t]/.test(trimmed)) return t.errNoCommas;
  if (/\s/.test(trimmed)) return t.errNoSpaces;
  if (trimmed.endsWith('@g.us')) {
    return isGroupJid(trimmed) ? '' : t.errInvalidPhoneOrGroup;
  }
  if (trimmed.includes('@')) {
    return t.errInvalidPhoneOrGroup;
  }
  if ((trimmed.match(/\+/g) || []).length > 1 || (trimmed.includes('+') && !trimmed.startsWith('+'))) {
    return t.errSinglePlus;
  }
  if (/[^0-9+]/.test(trimmed)) return t.errDigitsOnly;
  return '';
}

export function SchedulerView({
  messages,
  ownPhoneNumber,
  t,
  onCreate,
  onCancel,
  onDelete,
}: SchedulerViewProps) {
  const [recipientInput, setRecipientInput] = useState('');
  const [recipientLabel, setRecipientLabel] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [targetNormalized, setTargetNormalized] = useState('');
  const [targetDisplayLabel, setTargetDisplayLabel] = useState('');
  const [message, setMessage] = useState('');
  const [scheduledLocal, setScheduledLocal] = useState(defaultDateTimeLocal);
  const [filter, setFilter] = useState<'all' | ScheduledStatus>('all');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [modalError, setModalError] = useState('');
  const [notice, setNotice] = useState('');
  const [repeatMode, setRepeatMode] = useState<ScheduleRepeatMode>('once');
  const [dailyTime, setDailyTime] = useState(defaultDailyTime);

  // Quick-picker state (Recent Chats & Groups)
  const [pickerOpen, setPickerOpen] = useState(false);
  const [recentChats, setRecentChats] = useState<RecentChatRecord[]>([]);
  const [loadingChats, setLoadingChats] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerFilter, setPickerFilter] = useState<'all' | 'group' | 'direct'>('all');

  const inlineRecipientError = useMemo(
    () => getRecipientValidationError(recipientInput, t),
    [recipientInput, t],
  );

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
    void loadRecentChats(false);
  }, [loadRecentChats]);

  const filteredChats = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return recentChats.filter((chat) => {
      if (pickerFilter === 'group' && !chat.isGroup) return false;
      if (pickerFilter === 'direct' && chat.isGroup) return false;
      if (!q) return true;
      return (
        chat.name.toLowerCase().includes(q) ||
        chat.jid.toLowerCase().includes(q) ||
        chat.phoneNumber.toLowerCase().includes(q)
      );
    });
  }, [recentChats, pickerSearch, pickerFilter]);

  const filtered = useMemo(() => {
    const sorted = [...messages].sort(
      (a, b) => Date.parse(b.scheduledForIso) - Date.parse(a.scheduledForIso),
    );
    if (filter === 'all') return sorted;
    return sorted.filter((m) => m.status === filter);
  }, [messages, filter]);

  const filterLabels: Record<'all' | ScheduledStatus, string> = {
    all: t.filterAll,
    pending: t.filterPending,
    sent: t.filterSent,
    failed: t.filterFailed,
    cancelled: t.filterCancelled,
  };

  useEffect(() => {
    if (!modalOpen && !pickerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (modalOpen && !submitting) {
          setModalOpen(false);
          setModalError('');
        } else if (pickerOpen) {
          setPickerOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen, pickerOpen, submitting]);

  function handleSelectRecentChat(chat: RecentChatRecord) {
    setPhoneError('');
    setNotice('');
    if (chat.isGroup) {
      setRecipientInput(chat.jid);
      setRecipientLabel(chat.name.slice(0, VALIDATION_LIMITS.LABEL_MAX));
    } else {
      const value = chat.phoneNumber || `+${chat.jid.split('@')[0]}`;
      setRecipientInput(value);
      setRecipientLabel(chat.name.slice(0, VALIDATION_LIMITS.LABEL_MAX));
    }
    setPickerOpen(false);
  }

  function handleOpenOverlay(e: FormEvent) {
    e.preventDefault();
    setPhoneError('');
    setNotice('');

    const formatErr = getRecipientValidationError(recipientInput, t);
    if (formatErr) {
      setPhoneError(formatErr);
      return;
    }

    const normalized = normalizeScheduledRecipient(recipientInput);
    if (!isValidScheduledRecipient(normalized)) {
      setPhoneError(t.errInvalidPhoneOrGroup);
      return;
    }

    const label = recipientLabel.trim() || (isGroupJid(normalized) ? `Group ${normalized.split('@')[0].slice(-6)}` : '');
    setTargetNormalized(normalized);
    setTargetDisplayLabel(label);
    setScheduledLocal(defaultDateTimeLocal());
    setDailyTime(defaultDailyTime());
    setMessage('');
    setModalError('');
    setModalOpen(true);
  }

  function handleCloseModal() {
    if (submitting) return;
    setModalOpen(false);
    setModalError('');
  }

  async function handleSubmitSchedule(e: FormEvent) {
    e.preventDefault();
    setModalError('');
    setNotice('');

    const trimmedMsg = message.trim();
    if (!trimmedMsg || trimmedMsg.length > VALIDATION_LIMITS.MESSAGE_MAX) {
      setModalError(t.errMessageLength);
      return;
    }

    let scheduledForIso = '';
    let repeatTimeValue: string | undefined;

    if (repeatMode === 'daily') {
      const nextOcc = nextOccurrenceForDailyTime(dailyTime);
      if (!nextOcc) {
        setModalError(t.schedDailyErrTime);
        return;
      }
      scheduledForIso = nextOcc.date.toISOString();
      repeatTimeValue = dailyTime.trim();
    } else {
      const parsedDate = new Date(scheduledLocal);
      if (Number.isNaN(parsedDate.getTime())) {
        setModalError(t.errInvalidDate);
        return;
      }
      if (parsedDate.getTime() < Date.now() - 30_000) {
        setModalError(t.errFutureDate);
        return;
      }
      scheduledForIso = parsedDate.toISOString();
      if (repeatMode !== 'once') {
        repeatTimeValue = `${String(parsedDate.getHours()).padStart(2, '0')}:${String(parsedDate.getMinutes()).padStart(2, '0')}`;
      }
    }

    const isSelf =
      ownPhoneNumber &&
      !isGroupJid(targetNormalized) &&
      targetNormalized === ownPhoneNumber.replace(/\s+/g, '');

    setSubmitting(true);
    try {
      await onCreate({
        recipientPhone: targetNormalized,
        recipientLabel: targetDisplayLabel.slice(0, VALIDATION_LIMITS.LABEL_MAX) || undefined,
        message: trimmedMsg,
        scheduledForIso,
        repeatMode,
        repeatTime: repeatTimeValue,
      });
      setModalOpen(false);
      setRecipientInput('');
      setRecipientLabel('');
      setTargetNormalized('');
      setTargetDisplayLabel('');
      setMessage('');
      setScheduledLocal(defaultDateTimeLocal());
      setRepeatMode('once');
      const savedNotice =
        repeatMode === 'daily'
          ? t.schedDailySaved
          : repeatMode === 'weekly'
            ? t.schedWeeklySaved
            : repeatMode === 'monthly'
              ? t.schedMonthlySaved
              : repeatMode === 'yearly'
                ? t.schedYearlySaved
                : isSelf
                  ? t.selfSaved
                  : t.schedSaved;
      setNotice(savedNotice);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : 'Unable to save scheduled message.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCancel(id: string) {
    setBusyId(id);
    setPhoneError('');
    try {
      await onCancel(id);
    } catch (err) {
      setPhoneError(err instanceof Error ? err.message : 'Unable to cancel message.');
    } finally {
      setBusyId('');
    }
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    setPhoneError('');
    try {
      await onDelete(id);
    } catch (err) {
      setPhoneError(err instanceof Error ? err.message : 'Unable to delete message.');
    } finally {
      setBusyId('');
    }
  }

  const isTargetGroup = isGroupJid(recipientInput);

  return (
    <div className="space-y-6">
      {/* Clean Minimal Top Card — Phone Number OR Group JID + Quick Picker + Overlay Trigger */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
                {t.schedHeading}
              </h2>
              <FeatureInfoButton
                buttonLabel={t.featureInfoBtn}
                title={t.schedInfoTitle}
                summary={t.schedInfoSummary}
                points={[t.schedInfoPoint1, t.schedInfoPoint2, t.schedInfoPoint3]}
                closeLabel={t.gotIt}
              />
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-400">{t.schedSub}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setPickerSearch('');
              setPickerOpen(true);
              void loadRecentChats(true);
            }}
            className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{t.pickChatBtn}</span>
          </button>
        </div>

        <form onSubmit={handleOpenOverlay} className="space-y-4">
          <div className="space-y-2">
            <label
              htmlFor="sched-phone"
              className="block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              {t.recipientPhoneOrGroupLabel}
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                id="sched-phone"
                type="text"
                required
                value={recipientInput}
                onChange={(e) => {
                  setRecipientInput(e.target.value);
                  setRecipientLabel('');
                  if (phoneError) setPhoneError('');
                  if (notice) setNotice('');
                }}
                placeholder="+919876543210 or 1203630...@g.us"
                aria-invalid={Boolean(inlineRecipientError || phoneError)}
                className={`flex-1 min-h-[44px] px-3.5 py-2 text-sm font-mono rounded-lg border outline-none transition-colors bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 ${
                  inlineRecipientError || phoneError
                    ? 'border-red-500'
                    : 'border-slate-300 dark:border-slate-700 focus:border-emerald-600 dark:focus:border-emerald-500'
                }`}
              />
              <button
                type="submit"
                disabled={Boolean(inlineRecipientError)}
                className="min-h-[44px] px-5 py-2.5 bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <CalendarClock className="w-4 h-4 shrink-0" />
                <span>{t.setTimeAndMessageBtn}</span>
              </button>
            </div>
            {recipientLabel && !inlineRecipientError && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium inline-flex items-center gap-1.5">
                {isTargetGroup ? <Users className="w-3.5 h-3.5" /> : <MessageSquareText className="w-3.5 h-3.5" />}
                <span>
                  {isTargetGroup ? t.groupBadge : t.contactBadge}: {recipientLabel}
                </span>
              </p>
            )}
            {inlineRecipientError || phoneError ? (
              <p role="alert" className="text-xs text-red-600 dark:text-red-400 leading-snug pt-0.5">
                {inlineRecipientError || phoneError}
              </p>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-snug pt-0.5">
                {t.recipientPhoneOrGroupHelper}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              {t.schedRepeatLabel}
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
              {(
                [
                  { key: 'once', label: t.schedRepeatOnce },
                  { key: 'daily', label: t.schedRepeatDaily },
                  { key: 'weekly', label: t.schedRepeatWeekly },
                  { key: 'monthly', label: t.schedRepeatMonthly },
                  { key: 'yearly', label: t.schedRepeatYearly },
                ] as const
              ).map((opt) => {
                const active = repeatMode === opt.key;
                const isRecurring = opt.key !== 'once';
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setRepeatMode(opt.key);
                      if (phoneError) setPhoneError('');
                    }}
                    className={`min-h-[38px] py-2 px-2.5 text-xs font-medium rounded-md transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                      active
                        ? isRecurring
                          ? 'bg-white dark:bg-slate-950 text-emerald-700 dark:text-emerald-400 shadow-xs'
                          : 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {isRecurring && active && <Repeat className="w-3.5 h-3.5 shrink-0" />}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </form>

        {notice && (
          <div className="text-sm text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 rounded-lg px-3.5 py-2.5">
            {notice}
          </div>
        )}
      </section>

      {/* Scheduled Queue List */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
            {t.queueHeading}
          </h3>
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg overflow-x-auto">
            {STATUS_FILTERS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  filter === key
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {filterLabels[key]}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-1">
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
              {t.emptySchedTitle}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {filter === 'all' ? t.emptySchedAll : t.emptySchedFiltered}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-5 sm:px-6">{t.colRecipient}</th>
                  <th className="py-3 px-4">{t.colMessage}</th>
                  <th className="py-3 px-4">{t.colDue}</th>
                  <th className="py-3 px-4">{t.colStatus}</th>
                  <th className="py-3 px-5 sm:px-6 text-right">{t.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filtered.map((item) => {
                  const rowIsGroup = isGroupJid(item.recipientPhone);
                  const isSelf =
                    ownPhoneNumber &&
                    !rowIsGroup &&
                    item.recipientPhone === ownPhoneNumber.replace(/\s+/g, '');
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-5 sm:px-6 whitespace-nowrap">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-xs font-medium text-slate-900 dark:text-slate-100 inline-flex items-center gap-1.5">
                            {rowIsGroup ? (
                              <Users className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            ) : (
                              <MessageSquareText className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            )}
                            <span>
                              {item.recipientLabel || (rowIsGroup ? t.groupBadge : item.recipientPhone)}
                            </span>
                            {isSelf && (
                              <span className="font-sans text-xs text-emerald-700 dark:text-emerald-400">
                                · {t.youLabel}
                              </span>
                            )}
                          </span>
                          {(item.recipientLabel || rowIsGroup) && (
                            <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {item.recipientPhone}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 max-w-[220px]">
                        <p className="text-slate-800 dark:text-slate-200 truncate">{item.message}</p>
                        {item.lastError && (
                          <p className="text-xs text-red-600 dark:text-red-400 mt-0.5 truncate">
                            {item.lastError}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap tabular-nums">
                        <div className="flex flex-col gap-1">
                          {isRecurringRepeatMode(item.repeatMode) ? (
                            <span className="inline-flex w-fit items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 text-emerald-800 dark:text-emerald-300 font-sans font-semibold text-[11px]">
                              <Repeat className="w-3 h-3 shrink-0" />
                              {item.repeatMode === 'weekly'
                                ? t.schedWeeklyBadge
                                : item.repeatMode === 'monthly'
                                  ? t.schedMonthlyBadge
                                  : item.repeatMode === 'yearly'
                                    ? t.schedYearlyBadge
                                    : t.schedDailyBadge}
                              {item.repeatTime ? ` · ${item.repeatTime}` : ''}
                            </span>
                          ) : (
                            <span className="inline-flex w-fit items-center px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-sans font-medium text-[10px]">
                              {t.schedOnceBadge}
                            </span>
                          )}
                          <span>{new Date(item.scheduledForIso).toLocaleString()}</span>
                          {isRecurringRepeatMode(item.repeatMode) && item.sentAtIso && (
                            <span className="text-[11px] text-slate-400 dark:text-slate-500 font-sans">
                              {t.schedLastSentPrefix} {new Date(item.sentAtIso).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </td>
                      <td
                        className={`py-3.5 px-4 text-xs font-semibold whitespace-nowrap ${STATUS_TEXT_COLOR[item.status]}`}
                      >
                        {filterLabels[item.status]}
                      </td>
                      <td className="py-3.5 px-5 sm:px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {item.status === 'pending' && (
                            <button
                              type="button"
                              disabled={busyId === item.id}
                              onClick={() => handleCancel(item.id)}
                              aria-label="Cancel scheduled message"
                              className="p-2 text-slate-500 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-400 rounded-md transition-colors cursor-pointer"
                            >
                              <XCircle className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => handleDelete(item.id)}
                            aria-label="Delete scheduled message"
                            className="p-2 text-slate-500 dark:text-slate-400 hover:text-red-700 dark:hover:text-red-400 rounded-md transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Quick Picker Modal — Recent Chats & WhatsApp Groups */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onClick={() => setPickerOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="sched-picker-title"
        >
          <div
            className="w-full max-w-lg max-h-[85vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <h3
                id="sched-picker-title"
                className="text-base font-semibold text-slate-900 dark:text-slate-100"
              >
                {t.pickChatModalTitle}
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void loadRecentChats(true)}
                  disabled={loadingChats}
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingChats ? 'animate-spin' : ''}`} />
                  <span>{t.recentChatsRefresh}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPickerOpen(false)}
                  aria-label={t.closeBtn}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 border-b border-slate-100 dark:border-slate-800 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder={t.searchChatsPlaceholder}
                  className="w-full min-h-[40px] pl-9 pr-3 py-1.5 text-sm bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
                />
              </div>
              <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
                {(
                  [
                    { key: 'all', label: t.allFilter },
                    { key: 'group', label: t.groupsFilter },
                    { key: 'direct', label: t.contactsFilter },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setPickerFilter(item.key)}
                    className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      pickerFilter === item.key
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
              {filteredChats.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  {t.noRecentChatsPicker}
                </div>
              ) : (
                filteredChats.map((chat) => (
                  <button
                    key={chat.jid}
                    type="button"
                    onClick={() => handleSelectRecentChat(chat)}
                    className="w-full px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0">
                        {chat.isGroup ? (
                          <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        ) : (
                          <MessageSquareText className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                          {chat.name}
                        </p>
                        <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                          {chat.isGroup ? chat.jid : chat.phoneNumber || chat.jid}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">
                      {chat.isGroup ? t.groupBadge : t.contactBadge}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Schedule Date, Time & Message Overlay Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onClick={handleCloseModal}
          role="dialog"
          aria-modal="true"
          aria-labelledby="sched-modal-title"
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <h3
                  id="sched-modal-title"
                  className="text-base font-semibold text-slate-900 dark:text-slate-100"
                >
                  {t.scheduleModalTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {t.targetNumberLabel}:{' '}
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {targetDisplayLabel || targetNormalized}
                  </span>
                  {targetDisplayLabel && (
                    <span className="ml-1.5 font-mono text-[11px] text-slate-400">
                      ({targetNormalized})
                    </span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                disabled={submitting}
                aria-label={t.closeBtn}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitSchedule} className="p-5 sm:p-6 space-y-4">
              <div className="space-y-1.5">
                <span className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  {t.schedRepeatLabel}
                </span>
                <div className="flex flex-wrap gap-1.5 p-1.5 bg-slate-100 dark:bg-slate-800/80 rounded-lg">
                  {(
                    [
                      { key: 'once', label: t.schedRepeatOnce },
                      { key: 'daily', label: t.schedRepeatDaily },
                      { key: 'weekly', label: t.schedRepeatWeekly },
                      { key: 'monthly', label: t.schedRepeatMonthly },
                      { key: 'yearly', label: t.schedRepeatYearly },
                    ] as const
                  ).map((opt) => {
                    const active = repeatMode === opt.key;
                    const isRecurring = opt.key !== 'once';
                    return (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => {
                          setRepeatMode(opt.key);
                          setModalError('');
                        }}
                        className={`flex-1 min-w-[92px] py-2 px-2.5 text-xs font-medium rounded-md transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer ${
                          active
                            ? isRecurring
                              ? 'bg-white dark:bg-slate-950 text-emerald-700 dark:text-emerald-400 shadow-xs'
                              : 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                        }`}
                      >
                        {isRecurring && active && <Repeat className="w-3 h-3 shrink-0" />}
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {repeatMode === 'daily' ? (
                <div className="space-y-1.5">
                  <label
                    htmlFor="sched-modal-daily-time"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    {t.schedDailyTimeLabel}
                  </label>
                  <input
                    id="sched-modal-daily-time"
                    type="time"
                    required
                    value={dailyTime}
                    onChange={(e) => setDailyTime(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
                  />
                  {(() => {
                    const nextOcc = nextOccurrenceForDailyTime(dailyTime);
                    if (!nextOcc) return null;
                    return (
                      <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                        {t.schedDailyNextPrefix}{' '}
                        {nextOcc.isToday ? t.schedDailyToday : t.schedDailyTomorrow}{' '}
                        {nextOcc.date.toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    );
                  })()}
                </div>
              ) : (
                <div className="space-y-1.5">
                  <label
                    htmlFor="sched-modal-time"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                  >
                    {repeatMode === 'once' ? t.dateTimeLabel : t.schedFirstSendLabel}
                  </label>
                  <input
                    id="sched-modal-time"
                    type="datetime-local"
                    required
                    value={scheduledLocal}
                    onChange={(e) => setScheduledLocal(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
                  />
                  {repeatMode !== 'once' &&
                    (() => {
                      const parsed = new Date(scheduledLocal);
                      if (Number.isNaN(parsed.getTime())) return null;
                      const timeStr = parsed.toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      });
                      const hint =
                        repeatMode === 'weekly'
                          ? `${t.schedWeeklyHint} ${parsed.toLocaleDateString([], { weekday: 'long' })}, ${timeStr}`
                          : repeatMode === 'monthly'
                            ? `${t.schedMonthlyHint} ${parsed.getDate()}, ${timeStr}`
                            : `${t.schedYearlyHint} ${parsed.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${timeStr}`;
                      return (
                        <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium inline-flex items-center gap-1.5">
                          <Repeat className="w-3.5 h-3.5 shrink-0" />
                          <span>{hint}</span>
                        </p>
                      );
                    })()}
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <label
                    htmlFor="sched-modal-message"
                    className="font-medium text-slate-700 dark:text-slate-300"
                  >
                    {t.messageTextLabel}
                  </label>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    {message.length} / {VALIDATION_LIMITS.MESSAGE_MAX}
                  </span>
                </div>
                <textarea
                  id="sched-modal-message"
                  required
                  autoFocus
                  rows={4}
                  maxLength={VALIDATION_LIMITS.MESSAGE_MAX}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder={t.messagePlaceholder}
                  className="w-full px-3.5 py-2.5 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none resize-y"
                />
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400">{t.antiBanNote}</p>

              {modalError && (
                <div
                  role="alert"
                  className="text-sm text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 rounded-lg px-3.5 py-2.5"
                >
                  {modalError}
                </div>
              )}

              <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleCloseModal}
                  className="min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[42px] px-5 py-2 bg-emerald-700 hover:bg-emerald-800 dark:bg-emerald-600 dark:hover:bg-emerald-500 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  {submitting ? t.schedulingBtn : t.scheduleAddBtn}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
