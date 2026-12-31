import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { baileysManager } from './server/baileysManager.ts';
import { requireFirebaseAuth, type AuthenticatedRequest } from './server/firebaseConfig.ts';
import { VALIDATION_LIMITS, VALIDATION_PATTERNS } from './src/shared/validation.ts';

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map((item) => item.trim())
  .filter(Boolean);

const pairSchema = z.object({
  phoneNumber: z
    .string()
    .trim()
    .min(VALIDATION_LIMITS.PHONE_MIN)
    .max(24)
    .regex(/^\+?[0-9\s\-()]{7,24}$/),
});

const scheduledMessageSchema = z.object({
  id: z.string().min(1).max(VALIDATION_LIMITS.ID_MAX).regex(VALIDATION_PATTERNS.SAFE_ID),
  ownerId: z.string().min(1).max(VALIDATION_LIMITS.ID_MAX).regex(VALIDATION_PATTERNS.SAFE_ID),
  recipientPhone: z
    .string()
    .min(5)
    .max(VALIDATION_LIMITS.JID_MAX)
    .refine(
      (val) =>
        VALIDATION_PATTERNS.PHONE_E164.test(val) || VALIDATION_PATTERNS.WHATSAPP_GROUP_JID.test(val),
      { message: 'Recipient must be a valid phone number or Group JID (@g.us).' },
    ),
  recipientLabel: z.string().max(VALIDATION_LIMITS.LABEL_MAX).optional(),
  message: z.string().min(VALIDATION_LIMITS.MESSAGE_MIN).max(VALIDATION_LIMITS.MESSAGE_MAX),
  scheduledForIso: z.string().min(10).max(VALIDATION_LIMITS.ISO_MAX),
  repeatMode: z.enum(['once', 'daily', 'weekly', 'monthly', 'yearly']).optional(),
  repeatTime: z.string().regex(VALIDATION_PATTERNS.TIME_HHMM).optional(),
  status: z.enum(['pending', 'sent', 'failed', 'cancelled']),
});

const autoReplySchema = z
  .object({
    id: z.string().min(1).max(VALIDATION_LIMITS.ID_MAX).regex(VALIDATION_PATTERNS.SAFE_ID),
    ownerId: z.string().min(1).max(VALIDATION_LIMITS.ID_MAX).regex(VALIDATION_PATTERNS.SAFE_ID),
    keyword: z.string().max(VALIDATION_LIMITS.KEYWORD_MAX),
    matchType: z.enum(['exact', 'contains', 'any']),
    replyMessage: z.string().max(VALIDATION_LIMITS.MESSAGE_MAX),
    enabled: z.boolean(),
    triggerCount: z.number().min(0).max(1_000_000),
    targetType: z.enum(['all', 'contact', 'group', 'group_member']).optional(),
    targetJid: z
      .string()
      .max(VALIDATION_LIMITS.JID_MAX)
      .refine((v) => v === '' || VALIDATION_PATTERNS.WHATSAPP_JID.test(v), {
        message: 'Invalid target JID.',
      })
      .optional(),
    targetLabel: z.string().max(VALIDATION_LIMITS.LABEL_MAX).optional(),
    targetMemberJid: z
      .string()
      .max(VALIDATION_LIMITS.JID_MAX)
      .refine((v) => v === '' || VALIDATION_PATTERNS.WHATSAPP_MEMBER_TARGET.test(v), {
        message: 'Invalid member phone or JID.',
      })
      .optional(),
    targetMemberLabel: z.string().max(VALIDATION_LIMITS.LABEL_MAX).optional(),
    actionType: z.enum(['reply', 'react']).optional(),
    reactionEmoji: z.string().max(VALIDATION_LIMITS.EMOJI_MAX).optional(),
    useAi: z.boolean().optional(),
    aiPrompt: z.string().max(VALIDATION_LIMITS.AI_PROMPT_MAX).optional(),
  })
  .refine(
    (data) => {
      if ((data.actionType || 'reply') === 'react') {
        return Boolean((data.reactionEmoji || '').trim());
      }
      const needsKeyword = data.matchType !== 'any';
      const hasBody = Boolean(data.useAi) || data.replyMessage.trim().length > 0;
      return hasBody && (!needsKeyword || data.keyword.trim().length > 0);
    },
    { message: 'Reply rules require a message (or AI enabled) and keyword unless set to All Messages; react rules require an emoji.' },
  );

const autoForwardSchema = z.object({
  id: z.string().min(1).max(VALIDATION_LIMITS.ID_MAX).regex(VALIDATION_PATTERNS.SAFE_ID),
  ownerId: z.string().min(1).max(VALIDATION_LIMITS.ID_MAX).regex(VALIDATION_PATTERNS.SAFE_ID),
  sourceJid: z
    .string()
    .min(VALIDATION_LIMITS.JID_MIN)
    .max(VALIDATION_LIMITS.JID_MAX)
    .regex(VALIDATION_PATTERNS.WHATSAPP_JID),
  sourceLabel: z.string().max(VALIDATION_LIMITS.LABEL_MAX),
  targetJid: z
    .string()
    .min(VALIDATION_LIMITS.JID_MIN)
    .max(VALIDATION_LIMITS.JID_MAX)
    .regex(VALIDATION_PATTERNS.WHATSAPP_JID),
  targetLabel: z.string().max(VALIDATION_LIMITS.LABEL_MAX),
  targetJids: z
    .array(
      z
        .string()
        .min(VALIDATION_LIMITS.JID_MIN)
        .max(VALIDATION_LIMITS.JID_MAX)
        .regex(VALIDATION_PATTERNS.WHATSAPP_JID),
    )
    .min(1)
    .max(VALIDATION_LIMITS.MAX_FORWARD_TARGETS)
    .optional(),
  targetLabels: z
    .array(z.string().max(VALIDATION_LIMITS.LABEL_MAX))
    .max(VALIDATION_LIMITS.MAX_FORWARD_TARGETS)
    .optional(),
  filterMode: z.enum(['all', 'greetings', 'contains', 'exact']).optional(),
  filterKeywords: z.string().max(VALIDATION_LIMITS.KEYWORD_MAX).optional(),
  enabled: z.boolean(),
  forwardCount: z.number().min(0).max(1_000_000),
}).refine(
  (data) => {
    const mode = data.filterMode || 'all';
    return mode === 'all' || mode === 'greetings' || Boolean((data.filterKeywords || '').trim());
  },
  { message: 'Filtered auto-forward rules require at least one keyword.' },
);

const targetEntrySchema = z.object({
  jid: z
    .string()
    .min(VALIDATION_LIMITS.JID_MIN)
    .max(VALIDATION_LIMITS.JID_MAX)
    .regex(VALIDATION_PATTERNS.WHATSAPP_JID),
  label: z.string().max(VALIDATION_LIMITS.LABEL_MAX),
});

const autoReplySettingsSchema = z.object({
  ownerId: z.string().min(1).max(VALIDATION_LIMITS.ID_MAX).regex(VALIDATION_PATTERNS.SAFE_ID),
  audienceMode: z.enum(['everyone', 'selected', 'exclude']),
  allowGroups: z.boolean(),
  allowedList: z.array(targetEntrySchema).max(VALIDATION_LIMITS.TARGET_LIST_MAX),
  excludedList: z.array(targetEntrySchema).max(VALIDATION_LIMITS.TARGET_LIST_MAX),
  adminOnlyAutoReact: z.boolean(),
  reactionEmoji: z.string().min(1).max(VALIDATION_LIMITS.EMOJI_MAX),
  aiEnabled: z.boolean().optional(),
  aiApiKey: z.string().max(VALIDATION_LIMITS.API_KEY_MAX),
  aiKnowledgeBase: z.string().max(VALIDATION_LIMITS.KNOWLEDGE_BASE_MAX),
  aiTone: z.enum(['hinglish', 'hindi', 'english', 'professional']),
  cooldownSeconds: z
    .number()
    .min(VALIDATION_LIMITS.COOLDOWN_MIN)
    .max(VALIDATION_LIMITS.COOLDOWN_MAX),
});

const syncSchema = z.object({
  scheduledMessages: z.array(scheduledMessageSchema).max(100),
  autoReplies: z.array(autoReplySchema).max(100),
  autoForwards: z.array(autoForwardSchema).max(100),
  autoReplySettings: autoReplySettingsSchema.optional(),
});

const ackSchema = z.object({
  outcomeIds: z.array(z.string().max(VALIDATION_LIMITS.ID_MAX)).max(100).optional(),
  replyIds: z.array(z.string().max(VALIDATION_LIMITS.ID_MAX)).max(100).optional(),
  forwardIds: z.array(z.string().max(VALIDATION_LIMITS.ID_MAX)).max(100).optional(),
  clearAiError: z.boolean().optional(),
});

const testMessageSchema = z.object({
  recipientPhone: z
    .string()
    .trim()
    .min(VALIDATION_LIMITS.PHONE_MIN)
    .max(24)
    .regex(/^\+?[0-9\s\-()]{7,24}$/),
  message: z.string().trim().min(1).max(VALIDATION_LIMITS.MESSAGE_MAX),
});

async function bootstrap(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '128kb' }));

  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.includes(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Render & UptimeRobot 24/7 keep-alive health check
  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
      ok: true,
      service: 'relaydesk',
      uptimeSeconds: Math.floor(process.uptime()),
      activeSessions: baileysManager.getActiveSessionCount(),
      timestamp: new Date().toISOString(),
    });
  });

  // Protected WhatsApp session status & pending Firestore sync deltas
  app.get('/api/whatsapp/status', requireFirebaseAuth, (req: AuthenticatedRequest, res: Response) => {
    const uid = req.user!.uid;
    res.json(baileysManager.getStatusPayload(uid));
  });

  // Protected recent chats & participating groups for the JID pickers (isolated per UID)
  app.get('/api/whatsapp/recent-chats', requireFirebaseAuth, (req: AuthenticatedRequest, res: Response) => {
    const uid = req.user!.uid;
    res.json({ chats: baileysManager.getRecentChats(uid) });
  });

  // Protected group participants list for Specific Member in Group rules (isolated per UID)
  app.get('/api/whatsapp/group-participants', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
    const groupJid = typeof req.query.groupJid === 'string' ? req.query.groupJid.trim() : '';
    if (!VALIDATION_PATTERNS.WHATSAPP_GROUP_JID.test(groupJid)) {
      res.status(400).json({ error: 'Provide a valid WhatsApp Group JID (@g.us).' });
      return;
    }
    try {
      const participants = await baileysManager.getGroupParticipants(req.user!.uid, groupJid);
      res.json({ participants });
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to load group participants right now.',
      });
    }
  });

  const guestPairRateBuckets = new Map<string, { count: number; windowStart: number }>();

  // Generate 8-digit pairing code (no QR scan required)
  app.post('/api/whatsapp/pair', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
    if (req.user?.isGuest) {
      const ip = req.ip || 'unknown';
      const now = Date.now();
      const windowMs = 15 * 60 * 1000;
      const bucket = guestPairRateBuckets.get(ip);
      if (!bucket || now - bucket.windowStart > windowMs) {
        guestPairRateBuckets.set(ip, { count: 1, windowStart: now });
      } else if (bucket.count >= 6) {
        res.status(429).json({ error: 'Too many pairing requests. Please wait a few minutes and try again.' });
        return;
      } else {
        bucket.count += 1;
      }
    }

    const parsed = pairSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a valid phone number with country code (e.g., 919876543210).' });
      return;
    }

    try {
      const result = await baileysManager.requestPairingCode(req.user!.uid, parsed.data.phoneNumber);
      res.json(result);
    } catch (err) {
      res.status(502).json({
        error: err instanceof Error ? err.message : 'Unable to generate pairing code right now.',
      });
    }
  });

  // Disconnect & delete stored WhatsApp session
  app.post('/api/whatsapp/disconnect', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const snapshot = await baileysManager.disconnectAndDeleteSession(req.user!.uid);
      res.json({ session: snapshot });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to disconnect session.',
      });
    }
  });

  // Sync user's Firestore automation rules & single-recipient scheduled jobs into live engine
  app.post('/api/automation/sync', requireFirebaseAuth, (req: AuthenticatedRequest, res: Response) => {
    const parsed = syncSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid automation payload.' });
      return;
    }

    const uid = req.user!.uid;
    const isGuestUser = Boolean(req.user?.isGuest);
    // Enforce strict tenant isolation: Firebase users only sync their own UID;
    // guest payloads are rewritten to the server-derived SHA-256 guest UID.
    const scheduledMessages = isGuestUser
      ? parsed.data.scheduledMessages.map((item) => ({ ...item, ownerId: uid }))
      : parsed.data.scheduledMessages.filter((item) => item.ownerId === uid);
    const autoReplies = isGuestUser
      ? parsed.data.autoReplies.map((item) => ({ ...item, ownerId: uid }))
      : parsed.data.autoReplies.filter((item) => item.ownerId === uid);
    const autoForwards = isGuestUser
      ? parsed.data.autoForwards.map((item) => ({ ...item, ownerId: uid }))
      : parsed.data.autoForwards.filter((item) => item.ownerId === uid);
    const autoReplySettings = parsed.data.autoReplySettings
      ? isGuestUser
        ? { ...parsed.data.autoReplySettings, ownerId: uid }
        : parsed.data.autoReplySettings.ownerId === uid
          ? parsed.data.autoReplySettings
          : undefined
      : undefined;

    baileysManager.syncUserAutomation(uid, {
      scheduledMessages,
      autoReplies,
      autoForwards,
      autoReplySettings,
    });

    res.json({ ok: true });
  });

  // Acknowledge delivery outcomes & rule counter deltas persisted to Firestore
  app.post('/api/automation/ack', requireFirebaseAuth, (req: AuthenticatedRequest, res: Response) => {
    const parsed = ackSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid acknowledgement payload.' });
      return;
    }
    baileysManager.acknowledgeSync(req.user!.uid, parsed.data);
    res.json({ ok: true });
  });

  // Send a single direct message immediately (still subject to rate limit & composing delay)
  app.post('/api/automation/test-message', requireFirebaseAuth, async (req: AuthenticatedRequest, res: Response) => {
    const parsed = testMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Provide a single phone number and message text.' });
      return;
    }

    try {
      await baileysManager.sendSingleTestMessage(
        req.user!.uid,
        parsed.data.recipientPhone,
        parsed.data.message,
      );
      res.json({ ok: true, session: baileysManager.getSnapshot(req.user!.uid) });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to send message.';
      const status = msg.includes('rate limit') ? 429 : 400;
      res.status(status).json({ error: msg });
    }
  });

  // Reject unknown API endpoints cleanly
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint not found.' });
  });

  // Explicit SEO static file headers (ensures valid MIME types in dev & Render prod)
  const resolvePublicFile = (filename: string): string => {
    const distFile = path.resolve(process.cwd(), 'dist', filename);
    if (IS_PRODUCTION && fs.existsSync(distFile)) return distFile;
    return path.resolve(process.cwd(), 'public', filename);
  };

  app.get('/robots.txt', (_req: Request, res: Response) => {
    const file = resolvePublicFile('robots.txt');
    if (fs.existsSync(file)) {
      res.type('text/plain; charset=utf-8').sendFile(file);
      return;
    }
    res.status(404).end();
  });

  app.get('/sitemap.xml', (_req: Request, res: Response) => {
    const file = resolvePublicFile('sitemap.xml');
    if (fs.existsSync(file)) {
      res.type('application/xml; charset=utf-8').sendFile(file);
      return;
    }
    res.status(404).end();
  });

  app.get('/favicon.svg', (_req: Request, res: Response) => {
    const file = resolvePublicFile('favicon.svg');
    if (fs.existsSync(file)) {
      res.type('image/svg+xml').setHeader('Cache-Control', 'public, max-age=604800').sendFile(file);
      return;
    }
    res.status(404).end();
  });

  app.get('/googlec79f8e7dea3b0bab.html', (_req: Request, res: Response) => {
    const file = resolvePublicFile('googlec79f8e7dea3b0bab.html');
    if (fs.existsSync(file)) {
      res.type('text/html; charset=utf-8').setHeader('Cache-Control', 'no-cache').sendFile(file);
      return;
    }
    res.status(404).end();
  });

  app.get('/sw.js', (_req: Request, res: Response) => {
    const file = resolvePublicFile('sw.js');
    if (fs.existsSync(file)) {
      res
        .type('application/javascript; charset=utf-8')
        .setHeader('Cache-Control', 'no-cache')
        .setHeader('Service-Worker-Allowed', '/')
        .sendFile(file);
      return;
    }
    res.status(404).end();
  });

  if (!IS_PRODUCTION) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(
        express.static(distDir, {
          maxAge: '1d',
          setHeaders: (res, filePath) => {
            if (filePath.endsWith('index.html')) {
              res.setHeader('Cache-Control', 'no-cache');
            }
          },
        }),
      );
      app.get('*', (_req: Request, res: Response) => {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  baileysManager.startScheduler();

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`RelayDesk server listening on port ${PORT}`);
    void baileysManager.restoreConnectedSessions();
  });

  server.on('error', (err) => {
    console.error('Server failed to start:', err.message);
    process.exit(1);
  });

  const shutdown = () => {
    baileysManager.stopAll();
    server.close(() => process.exit(0));
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

void bootstrap();
