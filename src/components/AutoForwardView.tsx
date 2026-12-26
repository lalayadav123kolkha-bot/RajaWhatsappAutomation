import { useState, type FormEvent } from 'react';
import { ArrowRight, Trash2 } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import {
  normalizeJid,
  VALIDATION_LIMITS,
  VALIDATION_PATTERNS,
  type AutoForwardRuleRecord,
} from '../shared/validation';

interface AutoForwardViewProps {
  rules: AutoForwardRuleRecord[];
  t: Translations;
  onCreate: (input: {
    sourceJid: string;
    sourceLabel: string;
    targetJid: string;
    targetLabel: string;
  }) => Promise<void>;
  onToggle: (id: string, enabled: boolean) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function AutoForwardView({ rules, t, onCreate, onToggle, onDelete }: AutoForwardViewProps) {
  const [sourceInput, setSourceInput] = useState('');
  const [sourceLabel, setSourceLabel] = useState('');
  const [targetInput, setTargetInput] = useState('');
  const [targetLabel, setTargetLabel] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setNotice('');

    const sourceJid = normalizeJid(sourceInput);
    const targetJid = normalizeJid(targetInput);

    if (!VALIDATION_PATTERNS.WHATSAPP_JID.test(sourceJid)) {
      setError(t.errInvalidSourceJid);
      return;
    }
    if (!VALIDATION_PATTERNS.WHATSAPP_JID.test(targetJid)) {
      setError(t.errInvalidTargetJid);
      return;
    }
    if (sourceJid === targetJid) {
      setError(t.errSameJid);
      return;
    }

    setSubmitting(true);
    try {
      await onCreate({
        sourceJid,
        sourceLabel: sourceLabel.trim().slice(0, VALIDATION_LIMITS.LABEL_MAX),
        targetJid,
        targetLabel: targetLabel.trim().slice(0, VALIDATION_LIMITS.LABEL_MAX),
      });
      setSourceInput('');
      setSourceLabel('');
      setTargetInput('');
      setTargetLabel('');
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

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="space-y-1">
          <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t.fwdHeading}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">{t.fwdSub}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label
                htmlFor="fwd-source"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                {t.sourceJidLabel}
              </label>
              <input
                id="fwd-source"
                type="text"
                required
                value={sourceInput}
                onChange={(e) => setSourceInput(e.target.value)}
                placeholder="919876543210 or 1203630...@g.us"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="fwd-source-label"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                {t.sourceLabelOptional}
              </label>
              <input
                id="fwd-source-label"
                type="text"
                maxLength={VALIDATION_LIMITS.LABEL_MAX}
                value={sourceLabel}
                onChange={(e) => setSourceLabel(e.target.value)}
                placeholder={t.sourceLabelPlaceholder}
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="fwd-target"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                {t.targetJidLabel}
              </label>
              <input
                id="fwd-target"
                type="text"
                required
                value={targetInput}
                onChange={(e) => setTargetInput(e.target.value)}
                placeholder="919876543211 or 1203630...@g.us"
                className="w-full min-h-[44px] px-3.5 py-2 text-sm font-mono bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="fwd-target-label"
                className="block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                {t.targetLabelOptional}
              </label>
              <input
                id="fwd-target-label"
                type="text"
                maxLength={VALIDATION_LIMITS.LABEL_MAX}
                value={targetLabel}
                onChange={(e) => setTargetLabel(e.target.value)}
                placeholder={t.targetLabelPlaceholder}
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-300 dark:border-slate-700 rounded-lg placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-emerald-600 dark:focus:border-emerald-500 outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end">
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
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.emptyFwdDesc}</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm text-slate-900 dark:text-slate-100">
                    <span className="font-semibold">
                      {rule.sourceLabel || rule.sourceJid.split('@')[0]}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="font-semibold">
                      {rule.targetLabel || rule.targetJid.split('@')[0]}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono break-all">
                    {rule.sourceJid} → {rule.targetJid} ·{' '}
                    <span className="tabular-nums">{rule.forwardCount}</span>{' '}
                    {t.forwardedSuffix}
                  </p>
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
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
