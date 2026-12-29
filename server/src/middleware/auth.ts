import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export interface AccessPayload {
  sub: string;
  scope: 'user' | 'admin';
  role?: 'male' | 'female';
  isSuperAdmin?: boolean;
  allowedSections?: string[];
}

export interface AuthedRequest extends Request {
  auth?: AccessPayload;
}

export function signAccessToken(payload: AccessPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export function signRefreshToken(payload: { sub: string; scope: 'user' | 'admin' }): string {
  return jwt.sign(payload, env.JWT_REFRESH_SECRET, {
    expiresIn: `${env.JWT_REFRESH_EXPIRES_DAYS}d`,
  });
}

export function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

export function requireAuth(scope?: 'user' | 'admin') {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
    if (!token) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    try {
      const decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessPayload;
      if (scope && decoded.scope !== scope) {
        res.status(403).json({ error: 'Insufficient token scope.' });
        return;
      }
      req.auth = decoded;
      next();
    } catch {
      res.status(401).json({ error: 'Invalid or expired session token.' });
    }
  };
}

export function requireAdminSection(section: string) {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    const auth = req.auth;
    if (!auth || auth.scope !== 'admin') {
      res.status(403).json({ error: 'Admin access required.' });
      return;
    }
    if (auth.isSuperAdmin || auth.allowedSections?.includes('all') || auth.allowedSections?.includes(section)) {
      next();
      return;
    }
    res.status(403).json({ error: `Permission denied for section: ${section}` });
  };
}
