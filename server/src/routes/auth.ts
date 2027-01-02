import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env.js';
import { sendOtpEmail } from '../lib/mailer.js';
import { prisma } from '../lib/prisma.js';
import { kvDel, kvGet, kvSet } from '../lib/redis.js';
import { createPresignedViewUrl } from '../lib/s3.js';
import { hashToken, signAccessToken, signRefreshToken } from '../middleware/auth.js';
import { authLimiter, otpLimiter } from '../middleware/rateLimit.js';

export const authRouter = Router();

function calcAge(dob: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob.trim());
  if (!m) {
    const birth = new Date(dob);
    if (Number.isNaN(birth.getTime())) return 0;
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    const mon = now.getMonth() - birth.getMonth();
    if (mon < 0 || (mon === 0 && now.getDate() < birth.getDate())) age--;
    return Math.max(0, age);
  }
  const yyyy = Number(m[1]);
  const mm = Number(m[2]);
  const dd = Number(m[3]);
  const birth = new Date(yyyy, mm - 1, dd);
  if (
    birth.getFullYear() !== yyyy ||
    birth.getMonth() !== mm - 1 ||
    birth.getDate() !== dd
  ) {
    return 0;
  }
  const now = new Date();
  let age = now.getFullYear() - yyyy;
  const mon = now.getMonth() - (mm - 1);
  if (mon < 0 || (mon === 0 && now.getDate() < dd)) age--;
  return Math.max(0, age);
}

function setRefreshCookie(
  res: import('express').Response,
  token: string,
  panel?: 'male' | 'female' | 'admin'
) {
  const opts = {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: (env.NODE_ENV === 'production' ? 'none' : 'lax') as 'none' | 'lax',
    maxAge: env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
    path: '/api/v1/auth',
  };
  if (panel) {
    res.cookie(`mingle_rt_${panel}`, token, opts);
  }
  res.cookie('mingle_rt', token, opts);
}

function pickRefreshCookie(req: import('express').Request): string | undefined {
  const panel = String(req.headers['x-mingle-panel'] ?? '').toLowerCase();
  if (panel === 'male' || panel === 'female' || panel === 'admin') {
    const specific = req.cookies?.[`mingle_rt_${panel}`];
    if (specific) return specific;
  }
  return req.cookies?.mingle_rt;
}

const emptyToUndefined = (v: unknown) => (v === '' || v === null ? undefined : v);

const registerSchema = z.object({
  role: z.enum(['male', 'female']),
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters.').max(80),
  email: z.string().trim().email('Please enter a valid email address.').transform((v) => v.toLowerCase()),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
  handle: z.string().trim().min(3, 'Handle must be at least 3 characters.').max(32),
  dateOfBirth: z.string().min(8, 'Valid date of birth is required.'),
  city: z.string().trim().max(80).default(''),
  bio: z.string().trim().max(500).default(''),
  avatarKey: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  phoneNumber: z.preprocess(emptyToUndefined, z.string().trim().max(20).optional()),
  idDocumentType: z.enum(['aadhaar', 'pan', 'passport', 'driving_license']).default('aadhaar'),
  idDocumentKey: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  selfieKey: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  introVideoKey: z.preprocess(emptyToUndefined, z.string().min(1).optional()),
  languages: z.array(z.string()).optional(),
  interests: z.array(z.string()).optional(),
  videoSessionPriceInr: z.coerce.number().int().min(100).max(50000).optional(),
  galleryKeys: z.array(z.string()).optional(),
  upiId: z.preprocess(emptyToUndefined, z.string().trim().max(120).optional()),
  bankAccountNumber: z.preprocess(emptyToUndefined, z.string().trim().max(40).optional()),
  ifscCode: z.preprocess(emptyToUndefined, z.string().trim().max(20).optional()),
  accountHolderName: z.preprocess(emptyToUndefined, z.string().trim().max(120).optional()),
  termsAccepted: z.boolean().default(true),
});

authRouter.post('/check-age', (req, res) => {
  const dob = String(req.body?.dateOfBirth ?? '').trim();
  const age = calcAge(dob);
  if (!dob || age < 18) {
    res.status(400).json({
      eligible: false,
      age,
      error: 'You must be at least 18 years old to join Mingle.',
    });
    return;
  }
  res.json({ eligible: true, age });
});

authRouter.get('/check-handle', async (req, res) => {
  const raw = String(req.query.handle ?? '').trim().replace(/^@/, '').toLowerCase();
  if (raw.length < 3) {
    res.json({ available: false });
    return;
  }
  const normalized = `@${raw}`;
  const existing = await prisma.user.findUnique({ where: { handle: normalized }, select: { id: true } });
  res.json({ available: !existing });
});

authRouter.post('/register', authLimiter, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    res.status(400).json({
      error: firstIssue?.message || 'Invalid registration details.',
      details: parsed.error.flatten(),
    });
    return;
  }

  const data = parsed.data;
  if (data.role === 'female' && (!data.idDocumentKey || !data.selfieKey)) {
    res.status(400).json({ error: '18+ Government ID and live selfie are required for creator registration.' });
    return;
  }
  const age = calcAge(data.dateOfBirth);
  if (age < 18) {
    res.status(400).json({ error: 'You must be 18 years or older to join Mingle.' });
    return;
  }

  const cleanHandle = `@${data.handle.replace(/^@/, '').toLowerCase()}`;
  const existingHandle = await prisma.user.findUnique({ where: { handle: cleanHandle } });
  if (existingHandle) {
    res.status(409).json({ error: 'This handle is already taken.' });
    return;
  }

  const passwordHash = await bcrypt.hash(data.password, 12);

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        role: data.role,
        fullName: data.fullName,
        handle: cleanHandle,
        email: data.email,
        passwordHash,
        age,
        dateOfBirth: data.dateOfBirth,
        phoneNumber: data.phoneNumber ?? null,
        avatarKey: data.avatarKey ?? null,
        city: data.city,
        languages: data.languages?.length ? data.languages : ['English'],
        interests: data.interests?.length ? data.interests : [],
        verified: data.role === 'male',
        verificationStatus: data.role === 'male' ? 'verified' : 'pending',
        planTier: 'free',
        bio: data.bio,
        termsAccepted: data.termsAccepted,
        termsAcceptedAt: data.termsAccepted ? new Date() : null,
      },
    });

    await tx.wallet.create({
      data: {
        userId: created.id,
        coinsBalance: data.role === 'male' ? 50 : 0,
        earningsInrBalance: 0,
        rewardsPoints: data.role === 'male' ? 50 : 0,
        freeTalkMinutes: data.role === 'male' ? 5 : 0,
      },
    });

    if (data.role === 'female' || data.idDocumentKey) {
      await tx.verification.create({
        data: {
          userId: created.id,
          ageVerified: true,
          dateOfBirth: data.dateOfBirth,
          idDocumentType: data.idDocumentType,
          idDocumentUploaded: Boolean(data.idDocumentKey),
          idDocumentKey: data.idDocumentKey ?? null,
          selfieUploaded: Boolean(data.selfieKey),
          selfieKey: data.selfieKey ?? null,
          status: data.role === 'female' ? 'pending' : 'verified',
        },
      });
    }

    if (data.role === 'female') {
      await tx.femaleProfile.create({
        data: {
          userId: created.id,
          name: data.fullName.split(' ')[0] || data.fullName,
          handle: cleanHandle,
          age,
          avatarKey: data.avatarKey ?? null,
          status: 'online',
          isNew: true,
          verified: false,
          isLiveHost: true,
          city: data.city,
          aboutMe: data.bio,
          languages: data.languages?.length ? data.languages : ['English', 'Hindi'],
          interests: data.interests?.length ? data.interests : ['Chat', 'Music'],
          videoSessionPriceInr: data.videoSessionPriceInr ?? 1000,
          introVideoKey: data.introVideoKey ?? null,
          upiId: data.upiId ?? null,
          bankAccountNumber: data.bankAccountNumber ?? null,
          ifscCode: data.ifscCode ?? null,
          accountHolderName: data.accountHolderName ?? null,
        },
      });
    }

    if (data.galleryKeys?.length) {
      await tx.mediaAsset.createMany({
        data: data.galleryKeys.map((k) => ({
          ownerId: created.id,
          purpose: 'gallery',
          type: 'photo',
          s3Key: k,
          contentType: 'image/jpeg',
        })),
        skipDuplicates: true,
      });
    }

    return created;
  });

  const accessToken = signAccessToken({ sub: user.id, scope: 'user', role: user.role });
  const refreshToken = signRefreshToken({ sub: user.id, scope: 'user' });
  await prisma.refreshToken.create({
    data: {
      tokenHash: hashToken(refreshToken),
      subjectId: user.id,
      subjectType: 'user',
      expiresAt: new Date(Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 86400000),
    },
  });
  setRefreshCookie(res, refreshToken, user.role === 'female' ? 'female' : 'male');

  const avatarUrl = user.avatarKey
    ? user.avatarKey.startsWith('/assets/') || user.avatarKey.startsWith('http')
      ? user.avatarKey
      : await createPresignedViewUrl({ key: user.avatarKey })
    : '';
  res.status(201).json({
    accessToken,
    user: {
      id: user.id,
      role: user.role,
      fullName: user.fullName,
      handle: user.handle,
      email: user.email,
      age: user.age,
      dateOfBirth: user.dateOfBirth,
      avatar: avatarUrl,
      city: user.city,
      shareLocationOptIn: user.shareLocationOptIn,
      verified: user.verified,
      verificationStatus: user.verificationStatus,
      planTier: user.planTier,
      bio: user.bio,
      followersCount: user.followersCount,
      followingCount: user.followingCount,
      likesCount: user.likesCount,
      createdAt: user.createdAt.toISOString(),
    },
  });
});

const loginSchema = z.object({
  email: z.string().trim().email().transform((v) => v.toLowerCase()),
  password: z.string().min(1),
  role: z.enum(['male', 'female']).optional(),
});

authRouter.post('/login', authLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid email and password are required.' });
    return;
  }

  const candidates = await prisma.user.findMany({
    where: {
      email: parsed.data.email,
      ...(parsed.data.role ? { role: parsed.data.role } : {}),
    },
    orderBy: { createdAt: 'desc' },
  });
  let user: (typeof candidates)[number] | undefined;
  for (const candidate of candidates) {
    if (await bcrypt.compare(parsed.data.password, candidate.passwordHash)) {
      user = candidate;
      break;
    }
  }
  if (!user) {
    res.status(401).json({ error: 'Incorrect email or password.' });
    return;
  }
  if (user.isSuspended) {
    res.status(403).json({ error: 'This account has been suspended. Contact support.' });
    return;
  }

  const accessToken = signAccessToken({ sub: user.id, scope: 'user', role: user.role });
  const refreshToken = signRefreshToken({ sub: user.id, scope: 'user' });
  await prisma.refreshToken.create({
    data: {
      tokenHash: hashToken(refreshToken),
      subjectId: user.id,
      subjectType: 'user',
      expiresAt: new Date(Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 86400000),
    },
  });
  setRefreshCookie(res, refreshToken, user.role === 'female' ? 'female' : 'male');

  const avatarUrl = user.avatarKey
    ? user.avatarKey.startsWith('/assets/') || user.avatarKey.startsWith('http')
      ? user.avatarKey
      : await createPresignedViewUrl({ key: user.avatarKey })
    : '';
  res.json({
    accessToken,
    user: {
      id: user.id,
      role: user.role,
      fullName: user.fullName,
      handle: user.handle,
      email: user.email,
      age: user.age,
      dateOfBirth: user.dateOfBirth,
      avatar: avatarUrl,
      city: user.city,
      shareLocationOptIn: user.shareLocationOptIn,
      verified: user.verified,
      verificationStatus: user.verificationStatus,
      planTier: user.planTier,
      bio: user.bio,
      followersCount: user.followersCount,
      followingCount: user.followingCount,
      likesCount: user.likesCount,
      createdAt: user.createdAt.toISOString(),
    },
  });
});

authRouter.post('/admin/login', authLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid email and password are required.' });
    return;
  }

  const admin = await prisma.staffAdmin.findUnique({ where: { email: parsed.data.email } });
  if (!admin || !(await bcrypt.compare(parsed.data.password, admin.passwordHash))) {
    res.status(401).json({ error: 'Incorrect email or password.' });
    return;
  }
  if (!admin.active || admin.status === 'suspended') {
    res.status(403).json({ error: 'This staff account is suspended. Contact Super Admin.' });
    return;
  }

  const allowedSections = admin.isSuperAdmin ? ['all'] : admin.allowedSections;
  const accessToken = signAccessToken({
    sub: admin.id,
    scope: 'admin',
    isSuperAdmin: admin.isSuperAdmin,
    allowedSections,
  });
  const refreshToken = signRefreshToken({ sub: admin.id, scope: 'admin' });
  await prisma.refreshToken.create({
    data: {
      tokenHash: hashToken(refreshToken),
      subjectId: admin.id,
      subjectType: 'admin',
      expiresAt: new Date(Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 86400000),
    },
  });
  setRefreshCookie(res, refreshToken, 'admin');

  res.json({
    accessToken,
    staff: {
      id: admin.id,
      isSuperAdmin: admin.isSuperAdmin,
      name: admin.name,
      role: admin.role,
      allowedSections: admin.isSuperAdmin ? ['all'] : allowedSections,
    },
    session: {
      id: admin.id,
      role: admin.isSuperAdmin ? 'superadmin' : 'staff',
      name: admin.name,
      department: admin.role,
      allowedSections: admin.isSuperAdmin ? 'all' : allowedSections,
    },
  });
});

async function resolveRefreshSession(token: string | undefined): Promise<
  | {
      ok: true;
      accessToken: string;
      scope: 'user' | 'admin';
      staff?: {
        isSuperAdmin: boolean;
        name: string;
        department: string;
        allowedSections: 'all' | string[];
      };
    }
  | { ok: false; status: 401 | 403; error: string }
> {
  if (!token) {
    return { ok: false, status: 401, error: 'No refresh token provided.' };
  }
  try {
    const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET) as { sub: string; scope: 'user' | 'admin' };
    const stored = await prisma.refreshToken.findUnique({ where: { tokenHash: hashToken(token) } });
    if (!stored || stored.revoked || stored.expiresAt < new Date()) {
      return { ok: false, status: 401, error: 'Refresh session expired.' };
    }
    if (decoded.scope === 'admin') {
      const admin = await prisma.staffAdmin.findUnique({ where: { id: decoded.sub } });
      if (!admin || !admin.active || admin.status === 'suspended') {
        return { ok: false, status: 403, error: 'Admin account unavailable.' };
      }
      return {
        ok: true,
        scope: 'admin',
        accessToken: signAccessToken({
          sub: admin.id,
          scope: 'admin',
          isSuperAdmin: admin.isSuperAdmin,
          allowedSections: admin.isSuperAdmin ? ['all'] : admin.allowedSections,
        }),
        staff: {
          isSuperAdmin: admin.isSuperAdmin,
          name: admin.name,
          department: admin.role,
          allowedSections: admin.isSuperAdmin ? 'all' : admin.allowedSections,
        },
      };
    }
    const user = await prisma.user.findUnique({ where: { id: decoded.sub } });
    if (!user || user.isSuspended) {
      return { ok: false, status: 403, error: 'User account unavailable.' };
    }
    return {
      ok: true,
      scope: 'user',
      accessToken: signAccessToken({ sub: user.id, scope: 'user', role: user.role }),
    };
  } catch {
    return { ok: false, status: 401, error: 'Invalid refresh token.' };
  }
}

authRouter.post('/restore', async (req, res) => {
  const result = await resolveRefreshSession(pickRefreshCookie(req));
  if (!result.ok) {
    res.json({ authenticated: false, accessToken: null });
    return;
  }
  res.json({
    authenticated: true,
    scope: result.scope,
    accessToken: result.accessToken,
    ...(result.staff ? { staff: result.staff } : {}),
  });
});

authRouter.post('/refresh', async (req, res) => {
  const result = await resolveRefreshSession(pickRefreshCookie(req));
  if (!result.ok) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ accessToken: result.accessToken });
});

authRouter.post('/logout', async (req, res) => {
  const token = pickRefreshCookie(req);
  if (token) {
    await prisma.refreshToken.updateMany({
      where: { tokenHash: hashToken(token) },
      data: { revoked: true },
    });
  }
  const panel = String(req.headers['x-mingle-panel'] ?? '').toLowerCase();
  if (panel === 'male' || panel === 'female' || panel === 'admin') {
    res.clearCookie(`mingle_rt_${panel}`, { path: '/api/v1/auth' });
  } else {
    res.clearCookie('mingle_rt', { path: '/api/v1/auth' });
  }
  res.json({ ok: true });
});

const forgotSchema = z.object({
  email: z.string().trim().email().transform((v) => v.toLowerCase()),
  scope: z.enum(['user', 'admin']).default('user'),
});

authRouter.post('/forgot-password', otpLimiter, async (req, res) => {
  const parsed = forgotSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a valid email address.' });
    return;
  }
  const { email, scope } = parsed.data;
  const exists =
    scope === 'admin'
      ? await prisma.staffAdmin.findUnique({ where: { email }, select: { id: true } })
      : await prisma.user.findFirst({ where: { email }, select: { id: true } });

  if (!exists) {
    res.status(404).json({ error: 'No account found with this email address.' });
    return;
  }

  const code = String(crypto.randomInt(100000, 999999));
  await kvSet(`otp:${scope}:${email}`, await bcrypt.hash(code, 8), 600);
  try {
    await sendOtpEmail({
      to: email,
      code,
      context: scope === 'admin' ? 'admin_reset' : 'user_reset',
    });
  } catch (err) {
    res.status(503).json({
      error: err instanceof Error ? err.message : 'Email OTP delivery is not configured yet.',
    });
    return;
  }

  res.json({ ok: true, message: `Verification code sent to ${email}.` });
});

const verifyOtpSchema = z.object({
  email: z.string().trim().email().transform((v) => v.toLowerCase()),
  code: z.string().trim().length(6),
  scope: z.enum(['user', 'admin']).default('user'),
});

authRouter.post('/verify-otp', otpLimiter, async (req, res) => {
  const parsed = verifyOtpSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Enter a valid 6-digit verification code.' });
    return;
  }
  const { email, code, scope } = parsed.data;
  const hashed = await kvGet(`otp:${scope}:${email}`);
  if (!hashed || !(await bcrypt.compare(code, hashed))) {
    res.status(400).json({ error: 'Invalid or expired verification code.' });
    return;
  }

  const resetToken = crypto.randomUUID();
  await kvSet(`reset:${scope}:${email}`, resetToken, 600);
  await kvDel(`otp:${scope}:${email}`);
  res.json({ ok: true, resetToken });
});

const resetPasswordSchema = z.object({
  email: z.string().trim().email().transform((v) => v.toLowerCase()),
  resetToken: z.string().min(10),
  newPassword: z.string().min(6).max(128),
  scope: z.enum(['user', 'admin']).default('user'),
});

authRouter.post('/reset-password', authLimiter, async (req, res) => {
  const parsed = resetPasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid password reset request.' });
    return;
  }
  const { email, resetToken, newPassword, scope } = parsed.data;
  const stored = await kvGet(`reset:${scope}:${email}`);
  if (!stored || stored !== resetToken) {
    res.status(400).json({ error: 'Reset session expired. Please verify your code again.' });
    return;
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  if (scope === 'admin') {
    const admin = await prisma.staffAdmin.update({
      where: { email },
      data: { passwordHash },
    });
    await prisma.refreshToken.updateMany({ where: { subjectId: admin.id }, data: { revoked: true } });
  } else {
    const users = await prisma.user.findMany({ where: { email }, select: { id: true } });
    await prisma.user.updateMany({
      where: { email },
      data: { passwordHash },
    });
    if (users.length > 0) {
      await prisma.refreshToken.updateMany({
        where: { subjectId: { in: users.map((u) => u.id) } },
        data: { revoked: true },
      });
    }
  }
  await kvDel(`reset:${scope}:${email}`);
  res.json({ ok: true, message: 'Password updated successfully.' });
});
