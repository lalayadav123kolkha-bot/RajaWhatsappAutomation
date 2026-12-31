import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, sendEmailVerification, signOut, type User } from 'firebase/auth';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Clock,
  Forward,
  Menu,
  MessageSquare,
} from 'lucide-react';
import {
  auth,
  db,
  formatReadableFirestoreError,
  handleFirestoreError,
  OperationType,
} from './firebase';
import { api } from './lib/api';
import { formatFriendlyError } from './shared/errorMessages';
import { useTheme } from './hooks/useTheme';
import { useLanguage } from './hooks/useLanguage';
import { AuthScreen } from './components/AuthScreen';
import { HelpModal } from './components/HelpModal';
import { MenuDrawer } from './components/MenuDrawer';
import { PairingCard } from './components/PairingCard';
import { SchedulerView } from './components/SchedulerView';
import { AutoReplyView, type CreateAutoReplyInput } from './components/AutoReplyView';
import { AutoForwardView } from './components/AutoForwardView';
import { AdSlot } from './components/AdSlot';
import { InfoPolicyModal, type InfoModalKey } from './components/SiteFooter';
import {
  clearGuestWorkspace,
  hasGuestItems,
  isGuestSessionActive,
  loadGuestWorkspace,
  makeGuestId,
  saveGuestWorkspace,
  setGuestSessionActive,
} from './lib/guestStore';
import {
  createDefaultAutoReplySettings,
  VALIDATION_LIMITS,
  type AiReplyTone,
  type AudienceMode,
  type AutoForwardRuleRecord,
  type AutoReplyRuleRecord,
  type AutoReplySettingsRecord,
  type ForwardFilterMode,
  type MatchType,
  type RuleActionType,
  type RuleTargetType,
  type ScheduledMessageRecord,
  type ScheduleRepeatMode,
  type SessionSnapshot,
  type TargetEntry,
} from './shared/validation';

type TabKey = 'scheduler' | 'replies' | 'forwarding';

const INITIAL_SESSION: SessionSnapshot = {
  status: 'disconnected',
  phoneNumber: '',
  pairingCode: '',
  messagesThisMinute: 0,
  rateLimitPerMinute: VALIDATION_LIMITS.RATE_LIMIT_PER_MINUTE,
  lastConnectedAtIso: '',
  lastError: '',
};

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const { lang, setLang, toggleLanguage, t } = useLanguage();
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<TabKey>('scheduler');

  const [session, setSession] = useState<SessionSnapshot>(INITIAL_SESSION);
  const [statusLoaded, setStatusLoaded] = useState(false);
  const [scheduledMessages, setScheduledMessages] = useState<ScheduledMessageRecord[]>([]);
  const [autoReplies, setAutoReplies] = useState<AutoReplyRuleRecord[]>([]);
  const [autoReplySettings, setAutoReplySettings] = useState<AutoReplySettingsRecord>(() =>
    createDefaultAutoReplySettings(''),
  );
  const [autoForwards, setAutoForwards] = useState<AutoForwardRuleRecord[]>([]);
  const [dataError, setDataError] = useState('');
  const [lastAiError, setLastAiError] = useState('');
  const [verificationSent, setVerificationSent] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [infoModal, setInfoModal] = useState<InfoModalKey | null>(null);
  const [disconnecting, setDisconnecting] = useState(false);
  const [isGuestMode, setIsGuestMode] = useState(() => isGuestSessionActive());
  const [guestPairingModalOpen, setGuestPairingModalOpen] = useState(false);
  const [guestNotice, setGuestNotice] = useState('');

  const isPollingRef = useRef(false);
  const migratingGuestRef = useRef(false);
  const guestAutoOpenedRef = useRef(false);
  const langRef = useRef(lang);
  langRef.current = lang;
  const uid = user?.uid ?? '';
  const emailVerified = Boolean(user?.emailVerified);
  const isGuest = !user && isGuestMode;

  const persistGuestSnapshot = useCallback(
    (patch: {
      scheduledMessages?: ScheduledMessageRecord[];
      autoReplies?: AutoReplyRuleRecord[];
      autoForwards?: AutoForwardRuleRecord[];
      autoReplySettings?: AutoReplySettingsRecord;
    }) => {
      const next = {
        scheduledMessages: patch.scheduledMessages ?? scheduledMessages,
        autoReplies: patch.autoReplies ?? autoReplies,
        autoForwards: patch.autoForwards ?? autoForwards,
        autoReplySettings: patch.autoReplySettings ?? autoReplySettings,
      };
      saveGuestWorkspace(next);
      return next;
    },
    [scheduledMessages, autoReplies, autoForwards, autoReplySettings],
  );

  // Track Firebase Auth readiness
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        setIsGuestMode(false);
        setGuestSessionActive(false);
        setGuestPairingModalOpen(false);
        guestAutoOpenedRef.current = false;
        return;
      }
      setSession(INITIAL_SESSION);
      setStatusLoaded(false);
      setDataError('');
      setMenuOpen(false);
      setHelpOpen(false);
      if (isGuestSessionActive()) {
        const ws = loadGuestWorkspace();
        setScheduledMessages(ws.scheduledMessages);
        setAutoReplies(ws.autoReplies);
        setAutoForwards(ws.autoForwards);
        setAutoReplySettings(ws.autoReplySettings);
        setIsGuestMode(true);
        if (!guestAutoOpenedRef.current) {
          guestAutoOpenedRef.current = true;
          setGuestPairingModalOpen(true);
        }
      } else {
        setScheduledMessages([]);
        setAutoReplies([]);
        setAutoReplySettings(createDefaultAutoReplySettings(''));
        setAutoForwards([]);
        setIsGuestMode(false);
        setGuestPairingModalOpen(false);
        guestAutoOpenedRef.current = false;
      }
    });
    return unsubscribe;
  }, []);

  // Auto-close guest WhatsApp pairing popup once connected
  useEffect(() => {
    if (isGuest && session.status === 'connected' && guestPairingModalOpen) {
      setGuestPairingModalOpen(false);
    }
  }, [isGuest, session.status, guestPairingModalOpen]);

  // Allow Escape key to close guest pairing popup (when HelpModal is not on top)
  useEffect(() => {
    if (!guestPairingModalOpen || helpOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setGuestPairingModalOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [guestPairingModalOpen, helpOpen]);

  // Ensure owner profile document exists & auto-import any saved Guest Mode items
  useEffect(() => {
    if (!authReady || !user || !emailVerified) return;
    const profileRef = doc(db, 'users', user.uid);
    void (async () => {
      try {
        const snap = await getDoc(profileRef);
        if (!snap.exists()) {
          const email = (user.email || 'user@example.com').slice(0, VALIDATION_LIMITS.EMAIL_MAX);
          const displayName = (user.displayName || email.split('@')[0] || 'RelayDesk User').slice(
            0,
            VALIDATION_LIMITS.DISPLAY_NAME_MAX,
          );
          await setDoc(profileRef, {
            uid: user.uid,
            email,
            displayName,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        if (!migratingGuestRef.current) {
          const guestWs = loadGuestWorkspace();
          if (hasGuestItems(guestWs)) {
            migratingGuestRef.current = true;
            let importedCount = 0;

            for (const msg of guestWs.scheduledMessages) {
              if (msg.status !== 'pending') continue;
              const body: Record<string, unknown> = {
                ownerId: user.uid,
                recipientPhone: msg.recipientPhone,
                message: msg.message.slice(0, VALIDATION_LIMITS.MESSAGE_MAX),
                scheduledForIso: msg.scheduledForIso,
                repeatMode: msg.repeatMode || 'once',
                status: 'pending',
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              };
              if (msg.repeatMode && msg.repeatMode !== 'once' && msg.repeatTime) {
                body.repeatTime = msg.repeatTime;
              }
              if (msg.recipientLabel?.trim()) {
                body.recipientLabel = msg.recipientLabel.trim().slice(0, VALIDATION_LIMITS.LABEL_MAX);
              }
              try {
                await addDoc(collection(db, `users/${user.uid}/scheduledMessages`), body);
                importedCount += 1;
              } catch {
                // Skip invalid guest draft without blocking remaining items
              }
            }

            for (const rule of guestWs.autoReplies) {
              try {
                await addDoc(collection(db, `users/${user.uid}/autoReplies`), {
                  ownerId: user.uid,
                  keyword: rule.keyword.slice(0, VALIDATION_LIMITS.KEYWORD_MAX),
                  matchType: rule.matchType,
                  replyMessage: rule.replyMessage.slice(0, VALIDATION_LIMITS.MESSAGE_MAX),
                  targetType: rule.targetType || 'all',
                  targetJid: (rule.targetJid || '').slice(0, VALIDATION_LIMITS.JID_MAX),
                  targetLabel: (rule.targetLabel || '').slice(0, VALIDATION_LIMITS.LABEL_MAX),
                  targetMemberJid: (rule.targetMemberJid || '').slice(0, VALIDATION_LIMITS.JID_MAX),
                  targetMemberLabel: (rule.targetMemberLabel || '').slice(0, VALIDATION_LIMITS.LABEL_MAX),
                  actionType: rule.actionType || 'reply',
                  reactionEmoji: (rule.reactionEmoji || '👍').slice(0, VALIDATION_LIMITS.EMOJI_MAX),
                  useAi: Boolean(rule.useAi),
                  aiPrompt: (rule.aiPrompt || '').slice(0, VALIDATION_LIMITS.AI_PROMPT_MAX),
                  enabled: Boolean(rule.enabled),
                  triggerCount: 0,
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                });
                importedCount += 1;
              } catch {
                // Skip invalid guest draft
              }
            }

            for (const fwd of guestWs.autoForwards) {
              const targetJids = (
                Array.isArray(fwd.targetJids) && fwd.targetJids.length > 0
                  ? fwd.targetJids
                  : [fwd.targetJid]
              )
                .filter(Boolean)
                .slice(0, VALIDATION_LIMITS.MAX_FORWARD_TARGETS);
              if (targetJids.length === 0) continue;
              const targetLabels = targetJids.map((jid, idx) =>
                ((fwd.targetLabels && fwd.targetLabels[idx]) || fwd.targetLabel || jid.split('@')[0])
                  .trim()
                  .slice(0, VALIDATION_LIMITS.LABEL_MAX),
              );
              try {
                await addDoc(collection(db, `users/${user.uid}/autoForwards`), {
                  ownerId: user.uid,
                  sourceJid: fwd.sourceJid,
                  sourceLabel: (fwd.sourceLabel || '').slice(0, VALIDATION_LIMITS.LABEL_MAX),
                  targetJid: targetJids[0],
                  targetLabel: targetLabels[0],
                  targetJids,
                  targetLabels,
                  filterMode: fwd.filterMode || 'all',
                  filterKeywords:
                    (fwd.filterMode || 'all') === 'all'
                      ? ''
                      : (fwd.filterKeywords || '').slice(0, VALIDATION_LIMITS.KEYWORD_MAX),
                  enabled: Boolean(fwd.enabled),
                  forwardCount: 0,
                  createdAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                });
                importedCount += 1;
              } catch {
                // Skip invalid guest draft
              }
            }

            clearGuestWorkspace();
            migratingGuestRef.current = false;
            if (importedCount > 0) {
              setGuestNotice(`${importedCount} · ${t.guestImportedNotice}`);
            }
          }
        }
      } catch (err) {
        setDataError(formatReadableFirestoreError(err, langRef.current));
      }
    })();
  }, [authReady, user, emailVerified, t.guestImportedNotice]);

  // Real-time Firestore listeners (strictly scoped by ownerId and bounded with limit)
  useEffect(() => {
    if (!authReady || !uid) return;

    const schedPath = `users/${uid}/scheduledMessages`;
    const schedQuery = query(
      collection(db, schedPath),
      where('ownerId', '==', uid),
      limit(100),
    );
    const unsubSched = onSnapshot(
      schedQuery,
      (snap) => {
        const items: ScheduledMessageRecord[] = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            ownerId: String(raw.ownerId || uid),
            recipientPhone: String(raw.recipientPhone || ''),
            recipientLabel: typeof raw.recipientLabel === 'string' ? raw.recipientLabel : undefined,
            message: String(raw.message || ''),
            scheduledForIso: String(raw.scheduledForIso || ''),
            repeatMode:
              raw.repeatMode === 'daily' ||
              raw.repeatMode === 'weekly' ||
              raw.repeatMode === 'monthly' ||
              raw.repeatMode === 'yearly'
                ? (raw.repeatMode as ScheduleRepeatMode)
                : 'once',
            repeatTime: typeof raw.repeatTime === 'string' ? raw.repeatTime : undefined,
            status: (raw.status || 'pending') as ScheduledMessageRecord['status'],
            lastError: typeof raw.lastError === 'string' ? raw.lastError : undefined,
            sentAtIso: typeof raw.sentAtIso === 'string' ? raw.sentAtIso : undefined,
          };
        });
        setScheduledMessages(items);
      },
      (err) => {
        setDataError(formatReadableFirestoreError(err, langRef.current));
        handleFirestoreError(err, OperationType.LIST, schedPath);
      },
    );

    const replyPath = `users/${uid}/autoReplies`;
    const replyQuery = query(
      collection(db, replyPath),
      where('ownerId', '==', uid),
      limit(100),
    );
    const unsubReplies = onSnapshot(
      replyQuery,
      (snap) => {
        const items: AutoReplyRuleRecord[] = snap.docs.map((d) => {
          const raw = d.data();
          const rawTargetType = String(raw.targetType || 'all');
          const targetType: RuleTargetType =
            rawTargetType === 'contact' ||
            rawTargetType === 'group' ||
            rawTargetType === 'group_member'
              ? rawTargetType
              : 'all';
          const actionType: RuleActionType =
            raw.actionType === 'react' ? 'react' : 'reply';
          return {
            id: d.id,
            ownerId: String(raw.ownerId || uid),
            keyword: String(raw.keyword || ''),
            matchType: (raw.matchType || 'contains') as MatchType,
            replyMessage: String(raw.replyMessage || ''),
            targetType,
            targetJid: typeof raw.targetJid === 'string' ? raw.targetJid : '',
            targetLabel: typeof raw.targetLabel === 'string' ? raw.targetLabel : '',
            targetMemberJid: typeof raw.targetMemberJid === 'string' ? raw.targetMemberJid : '',
            targetMemberLabel: typeof raw.targetMemberLabel === 'string' ? raw.targetMemberLabel : '',
            actionType,
            reactionEmoji: typeof raw.reactionEmoji === 'string' ? raw.reactionEmoji : '👍',
            useAi: Boolean(raw.useAi),
            aiPrompt: typeof raw.aiPrompt === 'string' ? raw.aiPrompt : '',
            enabled: Boolean(raw.enabled),
            triggerCount: typeof raw.triggerCount === 'number' ? raw.triggerCount : 0,
          };
        });
        setAutoReplies(items);
      },
      (err) => {
        setDataError(formatReadableFirestoreError(err, langRef.current));
        handleFirestoreError(err, OperationType.LIST, replyPath);
      },
    );

    const fwdPath = `users/${uid}/autoForwards`;
    const fwdQuery = query(
      collection(db, fwdPath),
      where('ownerId', '==', uid),
      limit(100),
    );
    const unsubForwards = onSnapshot(
      fwdQuery,
      (snap) => {
        const items: AutoForwardRuleRecord[] = snap.docs.map((d) => {
          const raw = d.data();
          const legacyTargetJid = String(raw.targetJid || '');
          const legacyTargetLabel = String(raw.targetLabel || '');
          const targetJids =
            Array.isArray(raw.targetJids) && raw.targetJids.length > 0
              ? raw.targetJids.map((v) => String(v || '')).filter(Boolean).slice(0, VALIDATION_LIMITS.MAX_FORWARD_TARGETS)
              : legacyTargetJid
                ? [legacyTargetJid]
                : [];
          const targetLabels =
            Array.isArray(raw.targetLabels) && raw.targetLabels.length > 0
              ? raw.targetLabels.map((v) => String(v || '')).slice(0, VALIDATION_LIMITS.MAX_FORWARD_TARGETS)
              : legacyTargetLabel
                ? [legacyTargetLabel]
                : [];
          return {
            id: d.id,
            ownerId: String(raw.ownerId || uid),
            sourceJid: String(raw.sourceJid || ''),
            sourceLabel: String(raw.sourceLabel || ''),
            targetJid: legacyTargetJid || targetJids[0] || '',
            targetLabel: legacyTargetLabel || targetLabels[0] || '',
            targetJids,
            targetLabels,
            filterMode:
              raw.filterMode === 'greetings' ||
              raw.filterMode === 'contains' ||
              raw.filterMode === 'exact'
                ? (raw.filterMode as ForwardFilterMode)
                : 'all',
            filterKeywords: typeof raw.filterKeywords === 'string' ? raw.filterKeywords : '',
            enabled: Boolean(raw.enabled),
            forwardCount: typeof raw.forwardCount === 'number' ? raw.forwardCount : 0,
          };
        });
        setAutoForwards(items);
      },
      (err) => {
        setDataError(formatReadableFirestoreError(err, langRef.current));
        handleFirestoreError(err, OperationType.LIST, fwdPath);
      },
    );

    const settingsPath = `users/${uid}/autoReplySettings/config`;
    const settingsRef = doc(db, 'users', uid, 'autoReplySettings', 'config');
    const normalizeList = (rawList: unknown): TargetEntry[] => {
      if (!Array.isArray(rawList)) return [];
      return rawList
        .slice(0, VALIDATION_LIMITS.TARGET_LIST_MAX)
        .map((entry) => {
          const item = (entry ?? {}) as Record<string, unknown>;
          return {
            jid: String(item.jid || '').trim().slice(0, VALIDATION_LIMITS.JID_MAX),
            label: String(item.label || '').trim().slice(0, VALIDATION_LIMITS.LABEL_MAX),
          };
        })
        .filter((entry) => entry.jid.length > 0);
    };
    const unsubSettings = onSnapshot(
      settingsRef,
      (snap) => {
        if (!snap.exists()) {
          setAutoReplySettings(createDefaultAutoReplySettings(uid));
          return;
        }
        const raw = snap.data();
        const rawMode = String(raw.audienceMode || 'everyone');
        const audienceMode: AudienceMode =
          rawMode === 'selected' || rawMode === 'exclude' ? rawMode : 'everyone';
        const rawTone = String(raw.aiTone || 'hinglish');
        const aiTone: AiReplyTone =
          rawTone === 'hindi' || rawTone === 'english' || rawTone === 'professional'
            ? rawTone
            : 'hinglish';
        const rawCooldown = Number(raw.cooldownSeconds);
        const cooldownSeconds = Number.isFinite(rawCooldown)
          ? Math.min(
              VALIDATION_LIMITS.COOLDOWN_MAX,
              Math.max(VALIDATION_LIMITS.COOLDOWN_MIN, Math.round(rawCooldown)),
            )
          : 15;
        setAutoReplySettings({
          ownerId: uid,
          audienceMode,
          allowGroups: Boolean(raw.allowGroups),
          allowedList: normalizeList(raw.allowedList),
          excludedList: normalizeList(raw.excludedList),
          adminOnlyAutoReact:
            typeof raw.adminOnlyAutoReact === 'boolean' ? raw.adminOnlyAutoReact : true,
          reactionEmoji:
            String(raw.reactionEmoji || '👍').trim().slice(0, VALIDATION_LIMITS.EMOJI_MAX) || '👍',
          aiEnabled: false,
          aiApiKey: String(raw.aiApiKey || '').trim().slice(0, VALIDATION_LIMITS.API_KEY_MAX),
          aiKnowledgeBase: String(raw.aiKnowledgeBase || '')
            .trim()
            .slice(0, VALIDATION_LIMITS.KNOWLEDGE_BASE_MAX),
          aiTone,
          cooldownSeconds,
        });
      },
      (err) => {
        setDataError(formatReadableFirestoreError(err, langRef.current));
        handleFirestoreError(err, OperationType.GET, settingsPath);
      },
    );

    return () => {
      unsubSched();
      unsubReplies();
      unsubForwards();
      unsubSettings();
    };
  }, [authReady, uid]);

  // Keep live Baileys engine in sync with Firestore/Guest rules & pending single-recipient jobs
  useEffect(() => {
    if (!authReady || (!uid && !isGuest)) return;
    const timer = setTimeout(() => {
      void api
        .syncAutomation({
          scheduledMessages,
          autoReplies,
          autoForwards,
          autoReplySettings: {
            ...autoReplySettings,
            ownerId: uid || 'guest',
          },
        })
        .catch(() => {
          // Transient network hiccup; retried on next change
        });
    }, 250);
    return () => clearTimeout(timer);
  }, [authReady, uid, isGuest, scheduledMessages, autoReplies, autoForwards, autoReplySettings]);

  // Persist non-secret WhatsApp connection metadata into Firestore
  const persistSessionState = useCallback(
    async (next: SessionSnapshot) => {
      if (!uid || !emailVerified) return;
      const sessionPath = `users/${uid}/whatsappSession/state`;
      const ref = doc(db, 'users', uid, 'whatsappSession', 'state');
      try {
        await setDoc(ref, {
          ownerId: uid,
          status: next.status,
          phoneNumber: next.phoneNumber.slice(0, 20),
          pairingCode: next.pairingCode.slice(0, 16),
          messagesThisMinute: Math.min(50, Math.max(0, next.messagesThisMinute)),
          lastConnectedAtIso: next.lastConnectedAtIso.slice(0, 40),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, sessionPath);
      }
    },
    [uid, emailVerified],
  );

  // Poll backend for live pairing status and Firestore/Guest outcome deltas
  const refreshSession = useCallback(async () => {
    if ((!uid && !isGuest) || isPollingRef.current) return;
    isPollingRef.current = true;
    try {
      const payload = await api.getStatus();
      setSession(payload.session);
      setLastAiError(typeof payload.lastAiError === 'string' ? payload.lastAiError : '');

      if (isGuest) {
        const ackOutcomeIds: string[] = [];
        const ackReplyIds: string[] = [];
        const ackForwardIds: string[] = [];
        const hasOutcomes = payload.schedulerOutcomes.length > 0;
        const hasReplies = payload.replyDeltas.some((d) => d.count > 0);
        const hasForwards = payload.forwardDeltas.some((d) => d.count > 0);

        if (hasOutcomes || hasReplies || hasForwards) {
          const ws = loadGuestWorkspace();
          let nextSched = ws.scheduledMessages;
          if (hasOutcomes) {
            const outcomeMap = new Map(payload.schedulerOutcomes.map((o) => [o.id, o]));
            nextSched = ws.scheduledMessages.map((item) => {
              const outcome = outcomeMap.get(item.id);
              if (!outcome) return item;
              ackOutcomeIds.push(outcome.id);
              return {
                ...item,
                status: outcome.status,
                scheduledForIso: outcome.nextScheduledForIso
                  ? outcome.nextScheduledForIso.slice(0, VALIDATION_LIMITS.ISO_MAX)
                  : item.scheduledForIso,
                lastError:
                  typeof outcome.lastError === 'string'
                    ? outcome.lastError.slice(0, VALIDATION_LIMITS.ERROR_MAX)
                    : item.lastError,
                sentAtIso: outcome.sentAtIso
                  ? outcome.sentAtIso.slice(0, VALIDATION_LIMITS.ISO_MAX)
                  : item.sentAtIso,
              };
            });
            for (const o of payload.schedulerOutcomes) {
              if (!ackOutcomeIds.includes(o.id)) ackOutcomeIds.push(o.id);
            }
          }

          let nextReplies = ws.autoReplies;
          if (hasReplies) {
            const replyMap = new Map(payload.replyDeltas.map((d) => [d.id, d.count]));
            nextReplies = ws.autoReplies.map((rule) => {
              const inc = replyMap.get(rule.id) ?? 0;
              if (inc <= 0) return rule;
              ackReplyIds.push(rule.id);
              return { ...rule, triggerCount: rule.triggerCount + inc };
            });
            for (const d of payload.replyDeltas) {
              if (d.count > 0 && !ackReplyIds.includes(d.id)) ackReplyIds.push(d.id);
            }
          }

          let nextForwards = ws.autoForwards;
          if (hasForwards) {
            const fwdMap = new Map(payload.forwardDeltas.map((d) => [d.id, d.count]));
            nextForwards = ws.autoForwards.map((rule) => {
              const inc = fwdMap.get(rule.id) ?? 0;
              if (inc <= 0) return rule;
              ackForwardIds.push(rule.id);
              return { ...rule, forwardCount: rule.forwardCount + inc };
            });
            for (const d of payload.forwardDeltas) {
              if (d.count > 0 && !ackForwardIds.includes(d.id)) ackForwardIds.push(d.id);
            }
          }

          saveGuestWorkspace({
            scheduledMessages: nextSched,
            autoReplies: nextReplies,
            autoForwards: nextForwards,
            autoReplySettings: ws.autoReplySettings,
          });
          if (hasOutcomes) setScheduledMessages(nextSched);
          if (hasReplies) setAutoReplies(nextReplies);
          if (hasForwards) setAutoForwards(nextForwards);

          if (ackOutcomeIds.length || ackReplyIds.length || ackForwardIds.length) {
            await api.acknowledgeSync({
              outcomeIds: ackOutcomeIds,
              replyIds: ackReplyIds,
              forwardIds: ackForwardIds,
            });
          }
        }
      } else if (emailVerified && uid) {
        const ackOutcomeIds: string[] = [];
        for (const outcome of payload.schedulerOutcomes) {
          const msgRef = doc(db, 'users', uid, 'scheduledMessages', outcome.id);
          try {
            const updateBody: Record<string, unknown> = {
              status: outcome.status,
              updatedAt: serverTimestamp(),
            };
            if (outcome.nextScheduledForIso) {
              updateBody.scheduledForIso = outcome.nextScheduledForIso.slice(0, VALIDATION_LIMITS.ISO_MAX);
            }
            if (typeof outcome.lastError === 'string') {
              updateBody.lastError = outcome.lastError.slice(0, VALIDATION_LIMITS.ERROR_MAX);
            }
            if (outcome.sentAtIso) {
              updateBody.sentAtIso = outcome.sentAtIso.slice(0, VALIDATION_LIMITS.ISO_MAX);
            }
            await updateDoc(msgRef, updateBody);
            ackOutcomeIds.push(outcome.id);
          } catch {
            ackOutcomeIds.push(outcome.id);
          }
        }

        const ackReplyIds: string[] = [];
        for (const delta of payload.replyDeltas) {
          if (delta.count <= 0) continue;
          const ruleRef = doc(db, 'users', uid, 'autoReplies', delta.id);
          try {
            await updateDoc(ruleRef, {
              triggerCount: increment(delta.count),
              updatedAt: serverTimestamp(),
            });
            ackReplyIds.push(delta.id);
          } catch {
            ackReplyIds.push(delta.id);
          }
        }

        const ackForwardIds: string[] = [];
        for (const delta of payload.forwardDeltas) {
          if (delta.count <= 0) continue;
          const fwdRef = doc(db, 'users', uid, 'autoForwards', delta.id);
          try {
            await updateDoc(fwdRef, {
              forwardCount: increment(delta.count),
              updatedAt: serverTimestamp(),
            });
            ackForwardIds.push(delta.id);
          } catch {
            ackForwardIds.push(delta.id);
          }
        }

        if (ackOutcomeIds.length || ackReplyIds.length || ackForwardIds.length) {
          await api.acknowledgeSync({
            outcomeIds: ackOutcomeIds,
            replyIds: ackReplyIds,
            forwardIds: ackForwardIds,
          });
        }
      }
    } catch {
      // Transient backend poll error ignored
    } finally {
      isPollingRef.current = false;
      setStatusLoaded(true);
    }
  }, [uid, isGuest, emailVerified]);

  useEffect(() => {
    if (!authReady || (!uid && !isGuest)) return;
    void refreshSession();
    const interval = setInterval(() => {
      void refreshSession();
    }, 4000);
    return () => clearInterval(interval);
  }, [authReady, uid, isGuest, refreshSession]);

  async function handleDisconnect() {
    setDisconnecting(true);
    setDataError('');
    try {
      const { session: next } = await api.disconnectSession();
      setSession(next);
      await persistSessionState(next);
      await refreshSession();
    } catch (err) {
      setDataError(formatFriendlyError(err, lang));
    } finally {
      setDisconnecting(false);
    }
  }

  // Firestore (or localStorage Guest Mode) CRUD handlers
  async function handleCreateScheduled(input: {
    recipientPhone: string;
    recipientLabel?: string;
    message: string;
    scheduledForIso: string;
    repeatMode: ScheduleRepeatMode;
    repeatTime?: string;
  }) {
    const cleanLabel = input.recipientLabel?.trim().slice(0, VALIDATION_LIMITS.LABEL_MAX);
    if (isGuest) {
      const nextItem: ScheduledMessageRecord = {
        id: makeGuestId('sched'),
        ownerId: 'guest',
        recipientPhone: input.recipientPhone,
        recipientLabel: cleanLabel || undefined,
        message: input.message,
        scheduledForIso: input.scheduledForIso,
        repeatMode: input.repeatMode,
        repeatTime: input.repeatMode !== 'once' ? input.repeatTime : undefined,
        status: 'pending',
      };
      const nextList = [nextItem, ...scheduledMessages];
      setScheduledMessages(nextList);
      persistGuestSnapshot({ scheduledMessages: nextList });
      return;
    }
    if (!uid) return;
    const path = `users/${uid}/scheduledMessages`;
    const docBody: Record<string, unknown> = {
      ownerId: uid,
      recipientPhone: input.recipientPhone,
      message: input.message,
      scheduledForIso: input.scheduledForIso,
      repeatMode: input.repeatMode,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.repeatMode !== 'once' && input.repeatTime) {
      docBody.repeatTime = input.repeatTime;
    }
    if (cleanLabel) {
      docBody.recipientLabel = cleanLabel;
    }
    try {
      await addDoc(collection(db, path), docBody);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }

  async function handleCancelScheduled(id: string) {
    if (isGuest) {
      const nextList = scheduledMessages.map((item) =>
        item.id === id ? { ...item, status: 'cancelled' as const } : item,
      );
      setScheduledMessages(nextList);
      persistGuestSnapshot({ scheduledMessages: nextList });
      return;
    }
    if (!uid) return;
    const path = `users/${uid}/scheduledMessages/${id}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'scheduledMessages', id), {
        status: 'cancelled',
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  async function handleDeleteScheduled(id: string) {
    if (isGuest) {
      const nextList = scheduledMessages.filter((item) => item.id !== id);
      setScheduledMessages(nextList);
      persistGuestSnapshot({ scheduledMessages: nextList });
      return;
    }
    if (!uid) return;
    const path = `users/${uid}/scheduledMessages/${id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'scheduledMessages', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }

  async function handleCreateAutoReply(input: CreateAutoReplyInput) {
    if (isGuest) {
      const nextItem: AutoReplyRuleRecord = {
        id: makeGuestId('reply'),
        ownerId: 'guest',
        keyword: input.keyword.slice(0, VALIDATION_LIMITS.KEYWORD_MAX),
        matchType: input.matchType,
        replyMessage: input.replyMessage.slice(0, VALIDATION_LIMITS.MESSAGE_MAX),
        targetType: input.targetType,
        targetJid: input.targetJid.slice(0, VALIDATION_LIMITS.JID_MAX),
        targetLabel: input.targetLabel.slice(0, VALIDATION_LIMITS.LABEL_MAX),
        targetMemberJid: input.targetMemberJid.slice(0, VALIDATION_LIMITS.JID_MAX),
        targetMemberLabel: input.targetMemberLabel.slice(0, VALIDATION_LIMITS.LABEL_MAX),
        actionType: input.actionType,
        reactionEmoji: (input.reactionEmoji.trim() || '👍').slice(0, VALIDATION_LIMITS.EMOJI_MAX),
        useAi: Boolean(input.useAi),
        aiPrompt: (input.aiPrompt || '').trim().slice(0, VALIDATION_LIMITS.AI_PROMPT_MAX),
        enabled: true,
        triggerCount: 0,
      };
      const nextList = [nextItem, ...autoReplies];
      setAutoReplies(nextList);
      persistGuestSnapshot({ autoReplies: nextList });
      return;
    }
    if (!uid) return;
    const path = `users/${uid}/autoReplies`;
    try {
      await addDoc(collection(db, path), {
        ownerId: uid,
        keyword: input.keyword.slice(0, VALIDATION_LIMITS.KEYWORD_MAX),
        matchType: input.matchType,
        replyMessage: input.replyMessage.slice(0, VALIDATION_LIMITS.MESSAGE_MAX),
        targetType: input.targetType,
        targetJid: input.targetJid.slice(0, VALIDATION_LIMITS.JID_MAX),
        targetLabel: input.targetLabel.slice(0, VALIDATION_LIMITS.LABEL_MAX),
        targetMemberJid: input.targetMemberJid.slice(0, VALIDATION_LIMITS.JID_MAX),
        targetMemberLabel: input.targetMemberLabel.slice(0, VALIDATION_LIMITS.LABEL_MAX),
        actionType: input.actionType,
        reactionEmoji: (input.reactionEmoji.trim() || '👍').slice(0, VALIDATION_LIMITS.EMOJI_MAX),
        useAi: Boolean(input.useAi),
        aiPrompt: (input.aiPrompt || '').trim().slice(0, VALIDATION_LIMITS.AI_PROMPT_MAX),
        enabled: true,
        triggerCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }

  async function handleToggleAutoReply(id: string, enabled: boolean) {
    if (isGuest) {
      const nextList = autoReplies.map((item) =>
        item.id === id ? { ...item, enabled } : item,
      );
      setAutoReplies(nextList);
      persistGuestSnapshot({ autoReplies: nextList });
      return;
    }
    if (!uid) return;
    const path = `users/${uid}/autoReplies/${id}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'autoReplies', id), {
        enabled,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  async function handleUpdateAutoReplyAi(id: string, useAi: boolean, aiPrompt: string) {
    const cleanPrompt = aiPrompt.trim().slice(0, VALIDATION_LIMITS.AI_PROMPT_MAX);
    if (isGuest) {
      const nextList = autoReplies.map((item) =>
        item.id === id ? { ...item, useAi: Boolean(useAi), aiPrompt: cleanPrompt } : item,
      );
      setAutoReplies(nextList);
      persistGuestSnapshot({ autoReplies: nextList });
      return;
    }
    if (!uid) return;
    const path = `users/${uid}/autoReplies/${id}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'autoReplies', id), {
        useAi: Boolean(useAi),
        aiPrompt: cleanPrompt,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  async function handleDismissAiError() {
    setLastAiError('');
    try {
      await api.acknowledgeSync({ clearAiError: true });
    } catch {
      // Ignore transient network errors when clearing banner
    }
  }

  async function handleDeleteAutoReply(id: string) {
    if (isGuest) {
      const nextList = autoReplies.filter((item) => item.id !== id);
      setAutoReplies(nextList);
      persistGuestSnapshot({ autoReplies: nextList });
      return;
    }
    if (!uid) return;
    const path = `users/${uid}/autoReplies/${id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'autoReplies', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }

  async function handleSaveAutoReplySettings(next: AutoReplySettingsRecord) {
    const sanitizeTargets = (items: TargetEntry[]): TargetEntry[] =>
      items
        .slice(0, VALIDATION_LIMITS.TARGET_LIST_MAX)
        .map((entry) => ({
          jid: entry.jid.trim().slice(0, VALIDATION_LIMITS.JID_MAX),
          label: entry.label.trim().slice(0, VALIDATION_LIMITS.LABEL_MAX),
        }))
        .filter((entry) => entry.jid.length > 0);
    const clampedCooldown = Math.min(
      VALIDATION_LIMITS.COOLDOWN_MAX,
      Math.max(VALIDATION_LIMITS.COOLDOWN_MIN, Math.round(Number(next.cooldownSeconds) || 0)),
    );
    if (isGuest) {
      const nextSettings: AutoReplySettingsRecord = {
        ...next,
        ownerId: 'guest',
        allowedList: sanitizeTargets(next.allowedList),
        excludedList: sanitizeTargets(next.excludedList),
        reactionEmoji: next.reactionEmoji.trim().slice(0, VALIDATION_LIMITS.EMOJI_MAX) || '👍',
        cooldownSeconds: clampedCooldown,
      };
      setAutoReplySettings(nextSettings);
      persistGuestSnapshot({ autoReplySettings: nextSettings });
      return;
    }
    if (!uid) return;
    const path = `users/${uid}/autoReplySettings/config`;
    try {
      await setDoc(doc(db, 'users', uid, 'autoReplySettings', 'config'), {
        ownerId: uid,
        audienceMode: next.audienceMode,
        allowGroups: Boolean(next.allowGroups),
        allowedList: sanitizeTargets(next.allowedList),
        excludedList: sanitizeTargets(next.excludedList),
        adminOnlyAutoReact: Boolean(next.adminOnlyAutoReact),
        reactionEmoji: next.reactionEmoji.trim().slice(0, VALIDATION_LIMITS.EMOJI_MAX) || '👍',
        aiEnabled: false,
        aiApiKey: next.aiApiKey.trim().slice(0, VALIDATION_LIMITS.API_KEY_MAX),
        aiKnowledgeBase: next.aiKnowledgeBase.trim().slice(0, VALIDATION_LIMITS.KNOWLEDGE_BASE_MAX),
        aiTone: next.aiTone,
        cooldownSeconds: clampedCooldown,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      setDataError(formatReadableFirestoreError(err, lang));
      handleFirestoreError(err, OperationType.WRITE, path);
    }
  }

  async function handleCreateAutoForward(input: {
    sourceJid: string;
    sourceLabel: string;
    targetJids: string[];
    targetLabels: string[];
    filterMode: ForwardFilterMode;
    filterKeywords: string;
  }) {
    const cleanTargetJids = input.targetJids.slice(0, VALIDATION_LIMITS.MAX_FORWARD_TARGETS);
    const cleanTargetLabels = cleanTargetJids.map((jid, idx) =>
      (input.targetLabels[idx] || jid.split('@')[0]).trim().slice(0, VALIDATION_LIMITS.LABEL_MAX),
    );
    const cleanKeywords =
      input.filterMode === 'all'
        ? ''
        : input.filterKeywords.trim().slice(0, VALIDATION_LIMITS.KEYWORD_MAX);
    if (isGuest) {
      const nextItem: AutoForwardRuleRecord = {
        id: makeGuestId('fwd'),
        ownerId: 'guest',
        sourceJid: input.sourceJid,
        sourceLabel: input.sourceLabel,
        targetJid: cleanTargetJids[0],
        targetLabel: cleanTargetLabels[0],
        targetJids: cleanTargetJids,
        targetLabels: cleanTargetLabels,
        filterMode: input.filterMode,
        filterKeywords: cleanKeywords,
        enabled: true,
        forwardCount: 0,
      };
      const nextList = [nextItem, ...autoForwards];
      setAutoForwards(nextList);
      persistGuestSnapshot({ autoForwards: nextList });
      return;
    }
    if (!uid) return;
    const path = `users/${uid}/autoForwards`;
    try {
      await addDoc(collection(db, path), {
        ownerId: uid,
        sourceJid: input.sourceJid,
        sourceLabel: input.sourceLabel,
        targetJid: cleanTargetJids[0],
        targetLabel: cleanTargetLabels[0],
        targetJids: cleanTargetJids,
        targetLabels: cleanTargetLabels,
        filterMode: input.filterMode,
        filterKeywords: cleanKeywords,
        enabled: true,
        forwardCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }

  async function handleToggleAutoForward(id: string, enabled: boolean) {
    if (isGuest) {
      const nextList = autoForwards.map((item) =>
        item.id === id ? { ...item, enabled } : item,
      );
      setAutoForwards(nextList);
      persistGuestSnapshot({ autoForwards: nextList });
      return;
    }
    if (!uid) return;
    const path = `users/${uid}/autoForwards/${id}`;
    try {
      await updateDoc(doc(db, 'users', uid, 'autoForwards', id), {
        enabled,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  async function handleDeleteAutoForward(id: string) {
    if (isGuest) {
      const nextList = autoForwards.filter((item) => item.id !== id);
      setAutoForwards(nextList);
      persistGuestSnapshot({ autoForwards: nextList });
      return;
    }
    if (!uid) return;
    const path = `users/${uid}/autoForwards/${id}`;
    try {
      await deleteDoc(doc(db, 'users', uid, 'autoForwards', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }

  async function handleResendVerification() {
    if (!user) return;
    try {
      await sendEmailVerification(user);
      setVerificationSent(true);
    } catch (err) {
      setDataError(formatFriendlyError(err, lang));
    }
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#f6f7f9] dark:bg-[#0b1120] flex items-center justify-center">
        <div className="text-sm text-slate-500 dark:text-slate-400">Loading workspace...</div>
      </div>
    );
  }

  if (!user && !isGuestMode) {
    return (
      <AuthScreen
        theme={theme}
        onToggleTheme={toggleTheme}
        lang={lang}
        onToggleLanguage={toggleLanguage}
        t={t}
        onContinueAsGuest={() => {
          setGuestSessionActive(true);
          const ws = loadGuestWorkspace();
          setScheduledMessages(ws.scheduledMessages);
          setAutoReplies(ws.autoReplies);
          setAutoForwards(ws.autoForwards);
          setAutoReplySettings(ws.autoReplySettings);
          setIsGuestMode(true);
          guestAutoOpenedRef.current = true;
          setGuestPairingModalOpen(true);
        }}
      />
    );
  }

  const isConnected = session.status === 'connected';
  const pendingCount = scheduledMessages.filter((m) => m.status === 'pending').length;
  const activeRepliesCount = autoReplies.filter((r) => r.enabled).length;
  const activeForwardsCount = autoForwards.filter((f) => f.enabled).length;
  const totalRepliesTriggered = autoReplies.reduce((sum, r) => sum + r.triggerCount, 0);
  const totalForwardsCount = autoForwards.reduce((sum, f) => sum + f.forwardCount, 0);

  const navItems: Array<{ key: TabKey; label: string; icon: typeof Clock; count: number }> = [
    { key: 'scheduler', label: t.tabSchedule, icon: Clock, count: pendingCount },
    { key: 'replies', label: t.tabAutoReply, icon: MessageSquare, count: activeRepliesCount },
    { key: 'forwarding', label: t.tabAutoForward, icon: Forward, count: activeForwardsCount },
  ];

  async function handleConnectOtherNumber() {
    await handleDisconnect();
    setMenuOpen(false);
  }

  async function handleDisconnectAndDelete() {
    await handleDisconnect();
    setMenuOpen(false);
  }

  return (
    <div className="min-h-screen bg-[#f6f7f9] dark:bg-[#0b1120] text-slate-900 dark:text-slate-100 flex flex-col pb-24">
      {/* Clean Non-Sticky Top Header Bar (kept free of controls so floating top ads never block clicks) */}
      <header className="h-14 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 relative">
        <div className="max-w-4xl h-full mx-auto flex items-center justify-between gap-3">
          <a
            href="/"
            className="text-base sm:text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            RelayDesk
          </a>
        </div>
      </header>

      {/* Top Responsive Ad Slot (below header, clear of pairing code & controls) */}
      <div className="w-full max-w-4xl mx-auto px-4 pt-5 sm:px-6">
        <AdSlot placement="top" lang={lang} />
      </div>

      {/* Main Mobile-First Workspace */}
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 py-6 sm:px-6 sm:py-8 flex flex-col gap-6">
        {guestNotice && (
          <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/70 rounded-xl px-4 py-3 text-sm text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-3">
            <span>{guestNotice}</span>
            <button
              type="button"
              onClick={() => setGuestNotice('')}
              className="text-xs font-medium underline shrink-0 cursor-pointer"
            >
              {t.dismiss}
            </button>
          </div>
        )}

        {!isGuest && !emailVerified && (
          <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-amber-900 dark:text-amber-200 leading-relaxed">
              {t.verifyEmailNotice}
              {verificationSent && ` ${t.verificationSent}`}
            </p>
            <button
              type="button"
              onClick={handleResendVerification}
              className="min-h-[38px] px-4 py-1.5 text-xs font-medium text-amber-950 dark:text-amber-100 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 hover:bg-amber-100 dark:hover:bg-slate-800 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.resendEmail}
            </button>
          </div>
        )}

        {dataError && (
          <div
            role="alert"
            className="bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/70 rounded-xl px-4 py-3 text-sm text-red-700 dark:text-red-300 flex items-center justify-between gap-3"
          >
            <span>{dataError}</span>
            <button
              type="button"
              onClick={() => setDataError('')}
              className="text-xs font-medium underline shrink-0 cursor-pointer"
            >
              {t.dismiss}
            </button>
          </div>
        )}

        {!isGuest && !statusLoaded ? (
          <div className="flex-1 flex items-center justify-center py-16">
            <p className="text-sm text-slate-500 dark:text-slate-400">{t.checkingSession}</p>
          </div>
        ) : !isGuest && !isConnected ? (
          /* Case A: User is NOT Connected — centered onboarding card, dashboard tabs hidden */
          <div className="flex-1 flex flex-col items-center justify-center py-6 sm:py-10">
            <PairingCard
              session={session}
              lang={lang}
              t={t}
              onOpenHelp={() => setHelpOpen(true)}
              onSessionRefresh={refreshSession}
              onPersistSessionState={persistSessionState}
            />
          </div>
        ) : (
          /* Case B: Connected User OR Guest Mode — Main Dashboard & Live Stats directly */
          <>
            {/* Live Stats Overview */}
            <section
              aria-label={t.statStatus}
              className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
            >
              {isGuest && !isConnected ? (
                <button
                  type="button"
                  onClick={() => setGuestPairingModalOpen(true)}
                  className="bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/70 p-4 sm:p-5 flex flex-col justify-between gap-1.5 min-w-0 text-left transition-colors cursor-pointer"
                >
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                    {t.statStatus}
                  </span>
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        session.status === 'connecting' ? 'bg-amber-500' : 'bg-slate-400'
                      }`}
                    />
                    <span className="text-base sm:text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100 truncate">
                      {session.status === 'connecting' ? t.statusConnecting : t.statusDisconnected}
                    </span>
                  </div>
                  <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 truncate">
                    {t.guestConnectBtn} →
                  </span>
                </button>
              ) : (
                <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 flex flex-col justify-between gap-1.5 min-w-0">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                    {t.statStatus}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)] shrink-0" />
                    <span className="text-base sm:text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-100 truncate">
                      {t.statActive}
                    </span>
                  </div>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate tabular-nums">
                    {session.phoneNumber || '—'}
                  </span>
                </div>
              )}

              <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 flex flex-col justify-between gap-1.5 min-w-0">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                  {t.statScheduled}
                </span>
                <span className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
                  {scheduledMessages.length}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {pendingCount} {t.statPendingSub}
                </span>
              </div>

              <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 flex flex-col justify-between gap-1.5 min-w-0">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                  {t.statReplies}
                </span>
                <span className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
                  {autoReplies.length}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {activeRepliesCount} {t.statActiveSub} · {totalRepliesTriggered} {t.statSentShort}
                </span>
              </div>

              <div className="bg-white dark:bg-slate-900 p-4 sm:p-5 flex flex-col justify-between gap-1.5 min-w-0">
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
                  {t.statForwards}
                </span>
                <span className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 tabular-nums">
                  {autoForwards.length}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {activeForwardsCount} {t.statActiveSub} · {totalForwardsCount} {t.statForwardedShort}
                </span>
              </div>
            </section>

            {/* Clean 3-tab workspace switcher */}
            <nav
              aria-label="Automation workspace tabs"
              className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-xl overflow-x-auto"
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setActiveTab(item.key)}
                    className={`flex-1 min-h-[42px] px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                    {item.count > 0 && (
                      <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        ({item.count})
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Active Tab View */}
            {activeTab === 'scheduler' && (
              <SchedulerView
                messages={scheduledMessages}
                isConnected={isConnected}
                ownPhoneNumber={session.phoneNumber}
                lang={lang}
                t={t}
                onCreate={handleCreateScheduled}
                onCancel={handleCancelScheduled}
                onDelete={handleDeleteScheduled}
              />
            )}

            {activeTab === 'replies' && (
              <AutoReplyView
                rules={autoReplies}
                settings={autoReplySettings}
                lang={lang}
                lastAiError={lastAiError}
                t={t}
                onSaveSettings={handleSaveAutoReplySettings}
                onCreate={handleCreateAutoReply}
                onToggle={handleToggleAutoReply}
                onUpdateAiConfig={handleUpdateAutoReplyAi}
                onDelete={handleDeleteAutoReply}
                onDismissAiError={handleDismissAiError}
              />
            )}

            {activeTab === 'forwarding' && (
              <AutoForwardView
                rules={autoForwards}
                lang={lang}
                t={t}
                onCreate={handleCreateAutoForward}
                onToggle={handleToggleAutoForward}
                onDelete={handleDeleteAutoForward}
              />
            )}
          </>
        )}
      </main>

      {/* Bottom Responsive Ad Slot */}
      <div className="w-full max-w-4xl mx-auto px-4 pb-6 sm:px-6">
        <AdSlot placement="bottom" lang={lang} />
      </div>

      {/* Fixed Bottom Control Bar (always clickable, clear of sticky top ads) */}
      <nav
        aria-label={lang === 'en' ? 'Quick controls' : 'क्विक कंट्रोल'}
        className="fixed bottom-0 inset-x-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs border-t border-slate-200 dark:border-slate-800 px-4 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(15,23,42,0.06)] dark:shadow-[0_-4px_20px_rgba(0,0,0,0.35)]"
      >
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          {/* Connection status trigger */}
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label={
              isConnected
                ? `${t.statusConnected}${session.phoneNumber ? ` ${session.phoneNumber}` : ''}`
                : session.status === 'connecting'
                  ? t.statusConnecting
                  : t.statusDisconnected
            }
            className="min-h-[42px] px-3 rounded-xl flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer min-w-0"
          >
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                isConnected
                  ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.75)]'
                  : session.status === 'connecting'
                    ? 'bg-amber-500 animate-pulse'
                    : 'bg-slate-400 dark:bg-slate-500'
              }`}
            />
            <span className="truncate">
              {isConnected
                ? t.statusConnected
                : session.status === 'connecting'
                  ? t.statusConnecting
                  : t.statusDisconnected}
            </span>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            {/* Quick Language Switcher (EN / हिं) */}
            <button
              type="button"
              onClick={toggleLanguage}
              aria-label={t.language}
              title={lang === 'en' ? 'Switch to Hindi' : 'Switch to English'}
              className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.langToggleShort}
            </button>

            {/* Slide-Out Menu Bar (Hamburger Drawer) Trigger */}
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label={t.openMenu}
              title={t.openMenu}
              className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white flex items-center gap-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Menu className="w-4 h-4 shrink-0" />
              <span>{lang === 'en' ? 'Menu' : 'मेनू'}</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Slide-out Hamburger Menu Drawer */}
      <MenuDrawer
        open={menuOpen}
        session={session}
        theme={theme}
        lang={lang}
        t={t}
        userEmail={user?.email || ''}
        isGuest={isGuest}
        disconnecting={disconnecting}
        onClose={() => setMenuOpen(false)}
        onToggleTheme={toggleTheme}
        onSelectLanguage={setLang}
        onOpenHelp={() => {
          setMenuOpen(false);
          setHelpOpen(true);
        }}
        onOpenInfo={(key) => setInfoModal(key)}
        onSignIn={() => setGuestPairingModalOpen(true)}
        onConnectOtherNumber={handleConnectOtherNumber}
        onDisconnectAndDelete={handleDisconnectAndDelete}
        onLogout={async () => {
          setMenuOpen(false);
          if (isGuest) {
            setGuestSessionActive(false);
            setIsGuestMode(false);
            setGuestPairingModalOpen(false);
            guestAutoOpenedRef.current = false;
            return;
          }
          await signOut(auth);
        }}
      />

      {/* Guest Mode: Connect Your WhatsApp Number Popup */}
      {isGuest && guestPairingModalOpen && !isConnected && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.connectHeading}
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onClick={() => setGuestPairingModalOpen(false)}
        >
          <div className="w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
            <PairingCard
              session={session}
              lang={lang}
              t={t}
              isModal={true}
              title={t.connectHeading}
              onClose={() => setGuestPairingModalOpen(false)}
              onOpenHelp={() => setHelpOpen(true)}
              onSessionRefresh={refreshSession}
              onPersistSessionState={persistSessionState}
            />
          </div>
        </div>
      )}

      {/* How to Connect Step-by-Step Help Modal */}
      <HelpModal
        open={helpOpen}
        t={t}
        onClose={() => setHelpOpen(false)}
      />

      {/* Side-Menu About Us & Legal Policies Modal */}
      <InfoPolicyModal
        activeKey={infoModal}
        lang={lang}
        onSelectKey={setInfoModal}
        onClose={() => setInfoModal(null)}
      />
    </div>
  );
}
