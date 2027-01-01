import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import {
  buildObjectKey,
  createPresignedUploadUrl,
  createPresignedViewUrl,
  deleteS3Object,
  isAllowedMime,
  MediaPurpose,
  verifyObjectExists,
} from '../lib/s3.js';
import { AuthedRequest, requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';

export const mediaRouter = Router();

const onboardingUploadSchema = z.object({
  purpose: z.enum(['avatar', 'kyc_id', 'kyc_selfie', 'gallery']),
  contentType: z.string().refine(isAllowedMime, 'Unsupported media type.'),
});

// Allows pre-registration onboarding uploads directly to S3 (no local disk / no base64).
mediaRouter.post('/onboarding-upload-url', authLimiter, async (req, res) => {
  const parsed = onboardingUploadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid upload request.' });
    return;
  }
  const tempOwner = `onboarding_${crypto.randomUUID()}`;
  const key = buildObjectKey(parsed.data.purpose, tempOwner, parsed.data.contentType);
  const uploadUrl = await createPresignedUploadUrl({
    key,
    contentType: parsed.data.contentType,
    expiresInSeconds: 180,
  });
  res.json({ uploadUrl, objectKey: key });
});

const uploadSchema = z.object({
  purpose: z.enum(['avatar', 'gallery', 'kyc_id', 'kyc_selfie', 'chat', 'banner']),
  contentType: z.string().refine(isAllowedMime, 'Unsupported media type.'),
  type: z.enum(['photo', 'video', 'audio']).default('photo'),
  locked: z.boolean().optional(),
  requiredTier: z.enum(['free', 'basic', 'premium', 'diamond']).optional(),
  caption: z.string().max(240).optional(),
});

mediaRouter.post('/upload-url', requireAuth(), async (req: AuthedRequest, res) => {
  const parsed = uploadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid upload parameters.' });
    return;
  }
  if (parsed.data.purpose === 'banner' && req.auth?.scope !== 'admin') {
    res.status(403).json({ error: 'Only admins can upload promotional banners.' });
    return;
  }
  const key = buildObjectKey(parsed.data.purpose as MediaPurpose, req.auth!.sub, parsed.data.contentType);
  const uploadUrl = await createPresignedUploadUrl({
    key,
    contentType: parsed.data.contentType,
    expiresInSeconds: 180,
  });
  res.json({ uploadUrl, objectKey: key });
});

const confirmSchema = z.object({
  objectKey: z.string().min(5),
  purpose: z.enum(['avatar', 'gallery', 'kyc_id', 'kyc_selfie', 'chat', 'banner']),
  contentType: z.string().refine(isAllowedMime),
  type: z.enum(['photo', 'video', 'audio']).default('photo'),
  locked: z.boolean().optional(),
  requiredTier: z.enum(['free', 'basic', 'premium', 'diamond']).optional(),
  caption: z.string().max(240).optional(),
});

mediaRouter.post('/confirm', requireAuth('user'), async (req: AuthedRequest, res) => {
  const parsed = confirmSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid media confirmation payload.' });
    return;
  }
  const head = await verifyObjectExists(parsed.data.objectKey);
  if (!head.exists) {
    res.status(400).json({ error: 'Uploaded media could not be verified.' });
    return;
  }
  const asset = await prisma.mediaAsset.create({
    data: {
      ownerId: req.auth!.sub,
      purpose: parsed.data.purpose,
      type: parsed.data.type,
      s3Key: parsed.data.objectKey,
      contentType: parsed.data.contentType,
      sizeBytes: head.contentLength,
      locked: Boolean(parsed.data.locked),
      requiredTier: parsed.data.requiredTier,
      caption: parsed.data.caption,
    },
  });
  if (parsed.data.purpose === 'avatar') {
    await prisma.user.update({
      where: { id: req.auth!.sub },
      data: { avatarKey: parsed.data.objectKey },
    });
    await prisma.femaleProfile.updateMany({
      where: { userId: req.auth!.sub },
      data: { avatarKey: parsed.data.objectKey },
    });
  }
  const url = await createPresignedViewUrl({ key: asset.s3Key });
  res.status(201).json({ asset: { ...asset, url } });
});

mediaRouter.get('/view-url', requireAuth(), async (req: AuthedRequest, res) => {
  const key = String(req.query.key ?? '').trim();
  if (!key) {
    res.status(400).json({ error: 'Media key is required.' });
    return;
  }

  // Strictly enforce KYC privacy: only owner or authorized Admin can view private KYC keys.
  if (key.startsWith('private/kyc/')) {
    const isAdminAllowed =
      req.auth!.scope === 'admin' &&
      (req.auth!.isSuperAdmin ||
        req.auth!.allowedSections?.includes('all') ||
        req.auth!.allowedSections?.includes('female_approvals') ||
        req.auth!.allowedSections?.includes('all_users'));
    const ownsKey = key.includes(`/${req.auth!.sub}/`);
    if (!isAdminAllowed && !ownsKey) {
      res.status(403).json({ error: 'Access denied to private verification media.' });
      return;
    }
  }

  const url = await createPresignedViewUrl({ key, expiresInSeconds: 300 });
  res.json({ url });
});

mediaRouter.patch('/:id/lock', requireAuth('user'), async (req: AuthedRequest, res) => {
  const id = String(req.params.id);
  const existing = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!existing || existing.ownerId !== req.auth!.sub) {
    res.status(404).json({ error: 'Media item not found.' });
    return;
  }
  const updated = await prisma.mediaAsset.update({
    where: { id },
    data: { locked: !existing.locked },
  });
  res.json({ ok: true, locked: updated.locked });
});

mediaRouter.delete('/:id', requireAuth('user'), async (req: AuthedRequest, res) => {
  const id = String(req.params.id);
  const existing = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!existing || existing.ownerId !== req.auth!.sub) {
    res.status(404).json({ error: 'Media item not found.' });
    return;
  }
  await prisma.mediaAsset.delete({ where: { id } });
  try {
    await deleteS3Object(existing.s3Key);
  } catch {
    // Ignore S3 cleanup failure if already removed
  }
  res.json({ ok: true });
});
