import fs from 'node:fs';
import path from 'node:path';
import type { Request, Response, NextFunction } from 'express';
import { getApp, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { VALIDATION_PATTERNS } from '../src/shared/validation.ts';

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
  };
}

/**
 * Verifies the Firebase ID token from Authorization: Bearer <token>.
 * Uses only verifyIdToken(), which requires no IAM role and works on all Firebase projects.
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

  try {
    const app = getAdminApp();
    const decoded = await getAuth(app).verifyIdToken(token);
    if (!decoded.uid || !VALIDATION_PATTERNS.SAFE_ID.test(decoded.uid)) {
      res.status(401).json({ error: 'Invalid user identifier.' });
      return;
    }

    req.user = {
      uid: decoded.uid,
      email: typeof decoded.email === 'string' ? decoded.email : '',
      emailVerified: Boolean(decoded.email_verified),
    };
    next();
  } catch {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
}
