import { useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import {
  VALIDATION_LIMITS,
  type AutoReplyRuleRecord,
  type MatchType,
} from '../shared/validation';

interface AutoReplyViewProps {
  rules: AutoReplyRuleRecord[];
  t: Translations;
  onCreate: (input: { keyword: string; matchType: MatchType; replyMessage: string }) => Promise<void>;
  onToggle: (id: string, enabled: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function AutoReplyView({ rules, t, onCreate, onToggle, onDelete }: AutoReplyViewProps) {
  const [keyword, setKeyword] = useState('');
  const [matchType, setMatchType] = useState<MatchType>('contains');
  const [replyMessage, setReplyMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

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

  return (
    <div className="space-y-6">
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
