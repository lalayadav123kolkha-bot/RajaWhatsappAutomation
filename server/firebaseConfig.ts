import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response, NextFunction } from 'express';
import { getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { VALIDATION_PATTERNS } from '../src/shared/validation.ts';

const GUEST_TOKEN_PREFIX = 'guest.';
const GUEST_TOKEN_REGEX = /^[A-Za-z0-9_-]{32,128}$/;

interface FirebaseAppletConfig {
  projectId?: string;
  firestoreDatabaseId?: string;
}

function loadProjectId(): string {
  const envProjectId = process.env.FIREBASE_PROJECT_ID?.trim();
  if (envProjectId) {
    return envProjectId;
  }

  const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    try {
      const raw = fs.readFileSync(configPath, 'utf8');
      const parsed = JSON.parse(raw) as FirebaseAppletConfig;
      if (parsed.projectId && parsed.projectId !== 'remixed-project-id') {
        return parsed.projectId;
      }
    } catch {
      // Fall through to empty projectId error below
    }
  }

  return '';
}

let cachedApp: App | null = null;

function getAdminApp(): App {
  if (cachedApp) {
    return cachedApp;
  }
  const projectId = loadProjectId();
  if (!projectId) {
    throw new Error('Firebase project ID is not configured. Set FIREBASE_PROJECT_ID or provide firebase-applet-config.json.');
  }
  cachedApp = getApps().length ? getApp() : initializeApp({ projectId });
  return cachedApp;
}

export interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    email: string;
    emailVerified: boolean;
    isGuest?: boolean;
  };
}

/**
 * Verifies either:
 * 1) A Firebase ID token (`Authorization: Bearer <jwt>`), or
 * 2) A high-entropy guest session token (`Authorization: Bearer guest.<32..128 base64url chars>`),
 *    mapped via SHA-256 to an isolated `guest_<24-hex>` namespace that can never collide with Firebase UIDs.
 */
export async function requireFirebaseAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Missing Bearer token.' });
    return;
  }

  const token = header.slice('Bearer '.length).trim();
  if (!token || token.length > 8192) {
    res.status(401).json({ error: 'Invalid authentication token.' });
    return;
  }

  if (token.startsWith(GUEST_TOKEN_PREFIX)) {
    const guestSecret = token.slice(GUEST_TOKEN_PREFIX.length);
    if (!GUEST_TOKEN_REGEX.test(guestSecret)) {
      res.status(401).json({ error: 'Invalid guest session token.' });
      return;
    }
    const hash = crypto.createHash('sha256').update(guestSecret).digest('hex').slice(0, 24);
    req.user = {
      uid: `guest_${hash}`,
      email: '',
      emailVerified: false,
      isGuest: true,
    };
    next();
    return;
  }

  try {
    const app = getAdminApp();
    const decoded = await getAuth(app).verifyIdToken(token);
    if (!decoded.uid || !VALIDATION_PATTERNS.SAFE_ID.test(decoded.uid) || decoded.uid.startsWith('guest_')) {
      res.status(401).json({ error: 'Invalid user identifier.' });
      return;
    }

    req.user = {
      uid: decoded.uid,
      email: typeof decoded.email === 'string' ? decoded.email : '',
      emailVerified: Boolean(decoded.email_verified),
      isGuest: false,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
}
