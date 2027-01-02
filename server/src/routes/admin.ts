import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { createPresignedViewUrl } from '../lib/s3.js';
import { AuthedRequest, requireAdminSection, requireAuth } from '../middleware/auth.js';

export const adminRouter = Router();

adminRouter.use(requireAuth('admin'));

async function resolveKey(key: string | null | undefined): Promise<string> {
  if (!key) return '';
  if (key.startsWith('http://') || key.startsWith('https://') || key.startsWith('/assets/')) return key;
  return createPresignedViewUrl({ key, expiresInSeconds: 1800 });
}

async function logAudit(
  req: AuthedRequest,
  action: string,
  entity: string,
  entityId?: string,
  details?: object
) {
  await prisma.auditLog.create({
    data: {
      actorId: req.auth!.sub,
      actorName: req.auth!.isSuperAdmin ? 'Super Admin' : `Staff (${req.auth!.sub})`,
      action,
      entity,
      entityId,
      details: details ?? undefined,
    },
  });
}

adminRouter.get('/bootstrap', async (_req: AuthedRequest, res) => {
  const [
    users,
    creators,
    verifications,
    wallets,
    payouts,
    bookings,
    transactions,
    plans,
    coinPacks,
    gifts,
    banners,
    reports,
    blocks,
    supportTickets,
    liveSessions,
    groupRooms,
    callHistory,
    subAdmins,
    settings,
    notifications,
    galleryMedia,
    reviewsRaw,
    conversationsRaw,
    auditLogsRaw,
  ] = await Promise.all([
    prisma.user.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.femaleProfile.findMany({ include: { user: true }, orderBy: { createdAt: 'desc' } }),
    prisma.verification.findMany(),
    prisma.wallet.findMany(),
    prisma.payout.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.booking.findMany({ include: { member: true, creator: true }, orderBy: { createdAt: 'desc' } }),
    prisma.transaction.findMany({ include: { user: true }, orderBy: { createdAt: 'desc' }, take: 1000 }),
    prisma.plan.findMany({ orderBy: { priceInr: 'asc' } }),
    prisma.coinPack.findMany({ orderBy: { priceInr: 'asc' } }),
    prisma.gift.findMany({ orderBy: { coins: 'asc' } }),
    prisma.banner.findMany({ orderBy: { sortOrder: 'asc' } }),
    prisma.report.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.block.findMany({ include: { blockedUser: true }, orderBy: { createdAt: 'desc' } }),
    prisma.supportTicket.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.liveSession.findMany({ include: { host: true }, orderBy: { startedAt: 'desc' } }),
    prisma.groupRoom.findMany({ orderBy: { createdAt: 'desc' } }),
    prisma.callRecord.findMany({ orderBy: { createdAt: 'desc' }, take: 500 }),
    prisma.staffAdmin.findMany({ where: { isSuperAdmin: false }, orderBy: { createdAt: 'desc' } }),
    prisma.platformSetting.findMany(),
    prisma.notification.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }),
    prisma.mediaAsset.findMany({ where: { purpose: 'gallery' }, orderBy: { createdAt: 'desc' } }),
    prisma.review.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }),
    prisma.conversation.findMany({
      include: { messages: { orderBy: { createdAt: 'asc' } } },
      orderBy: { lastMessageAt: 'desc' },
      take: 100,
    }),
    prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 150 }),
  ]);

  const settingsMap = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const verMap: Record<string, unknown> = {};
  for (const v of verifications) {
    verMap[v.userId] = {
      ...v,
      idDocumentUrl: await resolveKey(v.idDocumentKey),
      selfieUrl: await resolveKey(v.selfieKey),
      submittedAt: v.submittedAt.toISOString(),
      reviewedAt: v.reviewedAt?.toISOString(),
    };
  }

  const walletMap: Record<string, unknown> = {};
  for (const w of wallets) {
    walletMap[w.userId] = w;
  }

  const userByIdMap = new Map(users.map((u) => [u.id, u]));
  const creatorByUserIdMap = new Map(creators.map((c) => [c.userId, c]));

  const enrichedCalls = await Promise.all(
    callHistory.map(async (c) => {
      const receiverCreator = creatorByUserIdMap.get(c.receiverId) ?? creatorByUserIdMap.get(c.callerId);
      const partner = receiverCreator ?? userByIdMap.get(c.receiverId) ?? userByIdMap.get(c.callerId);
      const name = receiverCreator ? receiverCreator.name : (userByIdMap.get(c.receiverId)?.fullName ?? 'Member');
      const avatarKey = receiverCreator ? (receiverCreator.avatarKey ?? receiverCreator.user.avatarKey) : userByIdMap.get(c.receiverId)?.avatarKey;
      return {
        ...c,
        creatorId: receiverCreator?.id ?? c.receiverId,
        creatorName: name,
        creatorAvatar: await resolveKey(avatarKey),
        partnerId: c.receiverId,
        partnerName: name,
        partnerAvatar: await resolveKey(avatarKey),
        coinsSpent: c.coinsOrInr,
        timestamp: c.createdAt.toISOString(),
        dateLabel: c.createdAt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
        createdAt: c.createdAt.toISOString(),
      };
    })
  );

  const chats = await Promise.all(
    conversationsRaw.map(async (conv) => {
      const creator = creatorByUserIdMap.get(conv.femaleUserId);
      const femaleUser = userByIdMap.get(conv.femaleUserId);
      const maleUser = userByIdMap.get(conv.maleUserId);
      const last = conv.messages[conv.messages.length - 1];
      return {
        id: conv.id,
        creatorId: creator?.id ?? conv.femaleUserId,
        creatorName: creator?.name ?? femaleUser?.fullName ?? 'Creator',
        creatorAvatar: await resolveKey(creator?.avatarKey ?? femaleUser?.avatarKey),
        memberName: maleUser?.fullName ?? 'Member',
        lastMessage: last?.text ?? '',
        lastTimestamp: conv.lastMessageAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        messages: conv.messages.map((m) => ({
          id: m.id,
          sender: m.senderId === conv.maleUserId ? (maleUser?.fullName ?? 'Member') : (creator?.name ?? 'Creator'),
          text: m.text,
          timestamp: m.createdAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        })),
      };
    })
  );

  res.json({
    registeredUsers: await Promise.all(
      users.map(async (u) => ({
        ...u,
        passwordHash: undefined,
        avatar: await resolveKey(u.avatarKey),
        createdAt: u.createdAt.toISOString(),
      }))
    ),
    creators: await Promise.all(
      creators.map(async (c) => {
        const photos = await Promise.all(
          galleryMedia
            .filter((m) => m.ownerId === c.userId)
            .map(async (m) => ({
              id: m.id,
              ownerId: m.ownerId,
              type: m.type,
              url: await resolveKey(m.s3Key),
              locked: m.locked,
              requiredTier: m.requiredTier ?? undefined,
              caption: m.caption ?? undefined,
              createdAt: m.createdAt.toISOString(),
            }))
        );
        return {
          ...c,
          avatar: await resolveKey(c.avatarKey ?? c.user.avatarKey),
          photos,
          createdAt: c.createdAt.toISOString(),
        };
      })
    ),
    verifications: verMap,
    wallets: walletMap,
    payouts: payouts.map((p) => {
      const creator = creators.find((c) => c.id === p.creatorId || c.userId === p.creatorId);
      return {
        ...p,
        creatorName: creator?.name ?? p.creatorId,
        creatorHandle: creator?.handle ?? undefined,
        upiId: creator?.upiId ?? undefined,
        accountHolderName: creator?.accountHolderName ?? undefined,
        bankAccountNumber: creator?.bankAccountNumber ?? undefined,
        ifscCode: creator?.ifscCode ?? undefined,
        createdAt: p.createdAt.toISOString(),
        dateLabel: p.createdAt.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
      };
    }),
    bookings: await Promise.all(
      bookings.map(async (b) => ({
        ...b,
        memberName: b.member.fullName,
        memberAvatar: await resolveKey(b.member.avatarKey),
        memberVerified: b.member.verified,
        creatorName: b.creator.name,
        creatorAvatar: await resolveKey(b.creator.avatarKey),
        createdAt: b.createdAt.toISOString(),
      }))
    ),
    creatorTransactions: transactions
      .filter((t) => t.user.role === 'female')
      .map((t) => ({
        ...t,
        createdAt: t.createdAt.toISOString(),
        dateLabel: t.createdAt.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
      })),
    memberTransactions: transactions
      .filter((t) => t.user.role === 'male')
      .map((t) => ({
        ...t,
        createdAt: t.createdAt.toISOString(),
        dateLabel: t.createdAt.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        }),
      })),
    plans,
    coinPacks,
    gifts,
    banners: await Promise.all(
      banners.map(async (b) => ({
        ...b,
        imageUrl: await resolveKey(b.imageKey),
        title: b.headline,
        subtitle: b.highlightText,
        cta: b.ctaText,
        targetScreen: b.actionScreen,
      }))
    ),
    reports: reports.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
    blocks: await Promise.all(
      blocks.map(async (b) => ({
        id: b.id,
        blockerId: b.blockerId,
        blockedUserId: b.blockedUserId,
        blockedUserName: b.blockedUser.fullName,
        blockedUserAvatar: await resolveKey(b.blockedUser.avatarKey),
        reason: b.reason ?? undefined,
        createdAt: b.createdAt.toISOString(),
      }))
    ),
    supportTickets: supportTickets.map((t) => ({ ...t, createdAt: t.createdAt.toISOString() })),
    liveSessions: await Promise.all(
      liveSessions.map(async (s) => ({
        ...s,
        hostName: s.host.name,
        hostAvatar: await resolveKey(s.host.avatarKey),
        verified: s.host.verified,
        startedAtLabel: s.isLive ? 'Live now' : s.startedAt.toLocaleDateString('en-IN'),
      }))
    ),
    groupRooms: await Promise.all(
      groupRooms.map(async (r) => ({
        ...r,
        hostAvatar: await resolveKey(r.hostAvatarKey),
        createdAt: r.createdAt.toISOString(),
      }))
    ),
    callHistory: enrichedCalls,
    chats,
    auditLogs: auditLogsRaw.map((a) => ({ ...a, createdAt: a.createdAt.toISOString() })),
    subAdmins: subAdmins.map((s) => ({
      id: s.id,
      name: s.name,
      email: s.email,
      role: s.role,
      permissions: s.permissions,
      allowedSections: s.allowedSections,
      status: s.status,
      active: s.active,
      createdAt: s.createdAt.toISOString(),
    })),
    notifications: notifications.map((n) => ({
      ...n,
      timeLabel: n.createdAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    })),
    commissionRates: settingsMap.commissionRates,
    servicePricing: settingsMap.servicePricing,
    freeCoinsConfig: settingsMap.freeCoinsConfig,
    randomConnectConfig: settingsMap.randomConnectConfig,
    legalDocs: settingsMap.legalDocs,
    aiAvatarConfig: settingsMap.aiAvatarConfig,
    systemConfig: settingsMap.systemConfig,
    reviews: reviewsRaw.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
  });
});

adminRouter.patch('/approvals/:creatorId', requireAdminSection('female_approvals'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    status: z.enum(['verified', 'rejected', 'reverification']),
    reason: z.string().max(500).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid approval status.' });
    return;
  }

  const creator = await prisma.femaleProfile.findUnique({ where: { id: String(req.params.creatorId) } });
  if (!creator) {
    res.status(404).json({ error: 'Creator not found.' });
    return;
  }

  const isVerified = parsed.data.status === 'verified';
  const cleanReason = isVerified ? null : (parsed.data.reason?.trim() || null);

  await prisma.$transaction([
    prisma.femaleProfile.update({ where: { id: creator.id }, data: { verified: isVerified } }),
    prisma.user.update({
      where: { id: creator.userId },
      data: { verified: isVerified, verificationStatus: parsed.data.status },
    }),
    prisma.verification.upsert({
      where: { userId: creator.userId },
      update: {
        status: parsed.data.status,
        reviewReason: cleanReason,
        reviewedBy: req.auth!.sub,
        reviewedAt: new Date(),
      },
      create: {
        userId: creator.userId,
        ageVerified: true,
        dateOfBirth: '2000-01-01',
        idDocumentType: 'aadhaar',
        idDocumentUploaded: false,
        selfieUploaded: false,
        status: parsed.data.status,
        reviewReason: cleanReason,
        reviewedBy: req.auth!.sub,
        reviewedAt: new Date(),
      },
    }),
    prisma.notification.create({
      data: {
        userId: creator.userId,
        role: 'female',
        title: isVerified
          ? 'Profile Approved!'
          : parsed.data.status === 'reverification'
            ? 'Re-verification Required'
            : 'Verification Rejected',
        body: isVerified
          ? 'Your 18+ KYC is verified. You now have full access to calls, live streaming, and withdrawals.'
          : cleanReason ?? 'Please review your verification status and resubmit KYC.',
        type: 'system',
      },
    }),
  ]);

  await logAudit(req, `kyc_${parsed.data.status}`, 'FemaleProfile', creator.id, { reason: cleanReason });
  res.json({ ok: true });
});

adminRouter.post('/users/:userId/coins', requireAdminSection('males'), async (req: AuthedRequest, res) => {
  const schema = z.object({ delta: z.coerce.number().int().min(-50000).max(50000) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid coin delta.' });
    return;
  }

  const userId = String(req.params.userId);
  const wallet = await prisma.wallet.findUnique({ where: { userId } });
  if (!wallet) {
    res.status(404).json({ error: 'Wallet not found.' });
    return;
  }
  const nextCoins = Math.max(0, wallet.coinsBalance + parsed.data.delta);
  await prisma.wallet.update({ where: { userId }, data: { coinsBalance: nextCoins } });
  await logAudit(req, 'adjust_coins', 'Wallet', userId, { delta: parsed.data.delta, nextCoins });
  res.json({ ok: true, coinsBalance: nextCoins });
});

adminRouter.patch('/payouts/:id', requireAdminSection('payouts'), async (req: AuthedRequest, res) => {
  const schema = z.object({ action: z.enum(['approve', 'refund']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payout action.' });
    return;
  }

  const payout = await prisma.payout.findUnique({
    where: { id: String(req.params.id) },
    include: { creator: true },
  });
  if (!payout) {
    res.status(404).json({ error: 'Payout not found.' });
    return;
  }
  if (payout.status !== 'processing') {
    res.status(409).json({ error: 'Payout has already been processed.' });
    return;
  }

  if (parsed.data.action === 'approve') {
    await prisma.payout.update({ where: { id: payout.id }, data: { status: 'completed' } });
    await logAudit(req, 'payout_approve', 'Payout', payout.id, { amountInr: payout.amountInr });
    res.json({ ok: true, status: 'completed' });
    return;
  }

  await prisma.$transaction([
    prisma.payout.update({ where: { id: payout.id }, data: { status: 'failed' } }),
    prisma.wallet.update({
      where: { userId: payout.creator.userId },
      data: { earningsInrBalance: { increment: payout.amountInr } },
    }),
    prisma.transaction.create({
      data: {
        userId: payout.creator.userId,
        direction: 'credit',
        category: 'payout',
        title: 'Withdrawal Refunded',
        details: payout.destination,
        amountInr: payout.amountInr,
      },
    }),
  ]);
  await logAudit(req, 'payout_refund', 'Payout', payout.id, { amountInr: payout.amountInr });
  res.json({ ok: true, status: 'failed' });
});

adminRouter.put('/settings/:key', async (req: AuthedRequest, res) => {
  const key = String(req.params.key);
  const allowedKeys = new Set([
    'commissionRates',
    'servicePricing',
    'freeCoinsConfig',
    'randomConnectConfig',
    'legalDocs',
  ]);
  if (!allowedKeys.has(key)) {
    res.status(400).json({ error: 'Unknown settings key.' });
    return;
  }
  await prisma.platformSetting.upsert({
    where: { key },
    update: { value: req.body },
    create: { key, value: req.body },
  });
  await logAudit(req, 'update_setting', 'PlatformSetting', key);
  res.json({ ok: true });
});

adminRouter.post('/staff', requireAdminSection('subadmins'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    id: z.string().optional(),
    name: z.string().trim().min(2),
    email: z.string().trim().email().transform((v) => v.toLowerCase()),
    password: z.string().min(6).optional(),
    role: z.string().default('Operations'),
    permissions: z.array(z.string()).default([]),
    allowedSections: z.array(z.string()).default(['dashboard']),
    status: z.enum(['active', 'suspended']).default('active'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid staff member payload.' });
    return;
  }
  const d = parsed.data;
  const active = d.status === 'active';

  if (d.id) {
    const existing = await prisma.staffAdmin.findUnique({ where: { id: d.id } });
    if (existing) {
      const passwordHash = d.password ? await bcrypt.hash(d.password, 12) : existing.passwordHash;
      const updated = await prisma.staffAdmin.update({
        where: { id: d.id },
        data: {
          name: d.name,
          email: d.email,
          passwordHash,
          role: d.role,
          permissions: d.permissions,
          allowedSections: d.allowedSections,
          status: d.status,
          active,
        },
      });
      await logAudit(req, 'update_staff', 'StaffAdmin', updated.id);
      res.json({ staff: { ...updated, passwordHash: undefined } });
      return;
    }
  }

  if (!d.password) {
    res.status(400).json({ error: 'Password is required when creating a new staff account.' });
    return;
  }
  const created = await prisma.staffAdmin.create({
    data: {
      name: d.name,
      email: d.email,
      passwordHash: await bcrypt.hash(d.password, 12),
      role: d.role,
      isSuperAdmin: false,
      permissions: d.permissions,
      allowedSections: d.allowedSections,
      status: d.status,
      active,
    },
  });
  await logAudit(req, 'create_staff', 'StaffAdmin', created.id);
  res.status(201).json({ staff: { ...created, passwordHash: undefined } });
});

adminRouter.delete('/staff/:id', requireAdminSection('subadmins'), async (req: AuthedRequest, res) => {
  await prisma.staffAdmin.deleteMany({
    where: { id: String(req.params.id), isSuperAdmin: false },
  });
  await logAudit(req, 'delete_staff', 'StaffAdmin', String(req.params.id));
  res.json({ ok: true });
});

adminRouter.post('/plans', requireAdminSection('plans'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    id: z.string().min(2),
    name: z.string().min(2),
    priceInr: z.coerce.number().int().min(1),
    durationDays: z.coerce.number().int().min(1),
    durationLabel: z.string().min(1),
    popular: z.boolean().default(false),
    icon: z.enum(['diamond', 'crown']).default('diamond'),
    features: z.array(z.string()).default([]),
    ctaLabel: z.string().default('Subscribe'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid subscription plan payload.' });
    return;
  }
  const plan = await prisma.plan.upsert({
    where: { id: parsed.data.id },
    update: parsed.data,
    create: parsed.data,
  });
  await logAudit(req, 'upsert_plan', 'Plan', plan.id);
  res.json({ plan });
});

adminRouter.post('/gifts', requireAdminSection('gifts'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    id: z.string().optional(),
    name: z.string().min(1),
    emoji: z.string().min(1),
    coins: z.coerce.number().int().min(1),
    inrValue: z.coerce.number().int().min(1),
    accentColor: z.string().default('#FF1469'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid gift payload.' });
    return;
  }
  const gift = parsed.data.id
    ? await prisma.gift.upsert({
        where: { id: parsed.data.id },
        update: parsed.data,
        create: parsed.data,
      })
    : await prisma.gift.create({ data: parsed.data });
  await logAudit(req, 'upsert_gift', 'Gift', gift.id);
  res.json({ gift });
});

adminRouter.patch('/reports/:id', requireAdminSection('reports'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    status: z.enum(['open', 'investigating', 'resolved', 'dismissed']),
    resolutionNote: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid report update.' });
    return;
  }
  const report = await prisma.report.update({
    where: { id: String(req.params.id) },
    data: parsed.data,
  });
  await logAudit(req, 'update_report', 'Report', report.id, parsed.data);
  res.json({ report });
});

adminRouter.patch('/support/:id', requireAdminSection('support'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    status: z.enum(['open', 'in_progress', 'resolved', 'closed']),
    adminReply: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid support ticket update.' });
    return;
  }
  const ticket = await prisma.supportTicket.update({
    where: { id: String(req.params.id) },
    data: parsed.data,
  });
  await logAudit(req, 'update_support_ticket', 'SupportTicket', ticket.id, parsed.data);
  res.json({ ticket });
});

adminRouter.get('/audit-logs', requireAdminSection('audit_exports'), async (_req, res) => {
  const logs = await prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 200 });
  res.json({ logs });
});

adminRouter.patch('/users/:id', requireAdminSection('males'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    fullName: z.string().trim().min(2).max(80).optional(),
    handle: z.string().trim().min(3).max(32).optional(),
    email: z.string().trim().email().transform((v) => v.toLowerCase()).optional(),
    age: z.coerce.number().int().min(18).max(120).optional(),
    dateOfBirth: z.string().optional(),
    phoneNumber: z.string().trim().max(20).nullable().optional(),
    city: z.string().optional(),
    languages: z.array(z.string()).optional(),
    interests: z.array(z.string()).optional(),
    planTier: z.enum(['free', 'basic', 'premium', 'diamond']).optional(),
    verificationStatus: z.enum(['pending', 'verified', 'rejected', 'reverification']).optional(),
    verified: z.boolean().optional(),
    isSuspended: z.boolean().optional(),
    shareLocationOptIn: z.boolean().optional(),
    pushNotificationsEnabled: z.boolean().optional(),
    followersCount: z.coerce.number().int().min(0).optional(),
    followingCount: z.coerce.number().int().min(0).optional(),
    likesCount: z.coerce.number().int().min(0).optional(),
    bio: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid user update payload.' });
    return;
  }
  const uid = String(req.params.id);
  let normalizedHandle: string | undefined;
  if (parsed.data.handle !== undefined) {
    normalizedHandle = `@${parsed.data.handle.replace(/^@/, '').toLowerCase()}`;
    const conflict = await prisma.user.findFirst({
      where: { handle: normalizedHandle, NOT: { id: uid } },
      select: { id: true },
    });
    if (conflict) {
      res.status(409).json({ error: 'This handle is already taken.' });
      return;
    }
  }
  const { handle: _rawHandle, ...rest } = parsed.data;
  const user = await prisma.user.update({
    where: { id: uid },
    data: {
      ...rest,
      ...(normalizedHandle !== undefined ? { handle: normalizedHandle } : {}),
      ...(parsed.data.verificationStatus !== undefined
        ? { verified: parsed.data.verificationStatus === 'verified' }
        : {}),
    },
  });
  await logAudit(req, 'update_user', 'User', user.id, parsed.data);
  res.json({ user: { ...user, passwordHash: undefined } });
});

adminRouter.delete('/users/:id', requireAdminSection('males'), async (req: AuthedRequest, res) => {
  const id = String(req.params.id);
  await prisma.user.delete({ where: { id } });
  await logAudit(req, 'delete_user', 'User', id);
  res.json({ ok: true });
});

adminRouter.patch('/creators/:id', requireAdminSection('creators'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    name: z.string().trim().min(1).optional(),
    handle: z.string().trim().min(3).max(32).optional(),
    age: z.coerce.number().int().min(18).max(120).optional(),
    city: z.string().optional(),
    status: z.enum(['online', 'live', 'busy', 'offline', 'new']).optional(),
    isNew: z.boolean().optional(),
    isLiveHost: z.boolean().optional(),
    approxDistanceKm: z.coerce.number().int().min(0).nullable().optional(),
    locationOptIn: z.boolean().optional(),
    videoCallCoinsPerMin: z.coerce.number().int().min(1).optional(),
    voiceCallCoinsPerMin: z.coerce.number().int().min(1).optional(),
    privateRoomCoinsPerMin: z.coerce.number().int().min(1).optional(),
    videoSessionPriceInr: z.coerce.number().int().min(100).optional(),
    fanRoomActivated: z.boolean().optional(),
    privateSpaceApproved: z.boolean().optional(),
    rating: z.coerce.number().min(1).max(5).optional(),
    ratingsCount: z.coerce.number().int().min(0).optional(),
    followersCount: z.coerce.number().int().min(0).optional(),
    followingCount: z.coerce.number().int().min(0).optional(),
    likesCount: z.coerce.number().int().min(0).optional(),
    aboutMe: z.string().optional(),
    height: z.string().nullable().optional(),
    bodyType: z.string().nullable().optional(),
    topicTags: z.array(z.string()).optional(),
    languages: z.array(z.string()).optional(),
    interests: z.array(z.string()).optional(),
    upiId: z.string().trim().max(120).nullable().optional(),
    bankAccountNumber: z.string().trim().max(40).nullable().optional(),
    ifscCode: z.string().trim().max(20).nullable().optional(),
    accountHolderName: z.string().trim().max(120).nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid creator update payload.' });
    return;
  }
  const cid = String(req.params.id);
  let normalizedHandle: string | undefined;
  if (parsed.data.handle !== undefined) {
    normalizedHandle = `@${parsed.data.handle.replace(/^@/, '').toLowerCase()}`;
    const conflict = await prisma.femaleProfile.findFirst({
      where: { handle: normalizedHandle, NOT: { id: cid } },
      select: { id: true },
    });
    if (conflict) {
      res.status(409).json({ error: 'This creator handle is already taken.' });
      return;
    }
  }
  const { handle: _rawHandle, ...rest } = parsed.data;
  const creator = await prisma.femaleProfile.update({
    where: { id: cid },
    data: {
      ...rest,
      ...(normalizedHandle !== undefined ? { handle: normalizedHandle } : {}),
    },
  });
  if (normalizedHandle !== undefined) {
    await prisma.user.updateMany({
      where: { id: creator.userId },
      data: { handle: normalizedHandle },
    });
  }
  await logAudit(req, 'update_creator', 'FemaleProfile', creator.id, parsed.data);
  res.json({ creator });
});

adminRouter.delete('/creators/:id', requireAdminSection('creators'), async (req: AuthedRequest, res) => {
  const id = String(req.params.id);
  await prisma.femaleProfile.delete({ where: { id } });
  await logAudit(req, 'delete_creator', 'FemaleProfile', id);
  res.json({ ok: true });
});

adminRouter.delete('/plans/:id', requireAdminSection('plans'), async (req: AuthedRequest, res) => {
  const id = String(req.params.id);
  await prisma.plan.delete({ where: { id } });
  await logAudit(req, 'delete_plan', 'Plan', id);
  res.json({ ok: true });
});

adminRouter.delete('/gifts/:id', requireAdminSection('gifts'), async (req: AuthedRequest, res) => {
  const id = String(req.params.id);
  await prisma.gift.delete({ where: { id } });
  await logAudit(req, 'delete_gift', 'Gift', id);
  res.json({ ok: true });
});

adminRouter.post('/coin-packs', requireAdminSection('pricing'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    id: z.string().optional(),
    coins: z.coerce.number().int().min(10),
    bonusCoins: z.coerce.number().int().min(0).optional(),
    bonus: z.coerce.number().int().min(0).optional(),
    priceInr: z.coerce.number().int().min(10),
    popular: z.boolean().default(false),
    tag: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid coin pack payload.' });
    return;
  }
  const data = {
    coins: parsed.data.coins,
    bonusCoins: parsed.data.bonusCoins ?? parsed.data.bonus ?? 0,
    priceInr: parsed.data.priceInr,
    popular: parsed.data.popular || Boolean(parsed.data.tag),
    tag: parsed.data.tag,
  };
  const pack = parsed.data.id
    ? await prisma.coinPack.upsert({ where: { id: parsed.data.id }, update: data, create: { id: parsed.data.id, ...data } })
    : await prisma.coinPack.create({ data });
  await logAudit(req, 'upsert_coin_pack', 'CoinPack', pack.id);
  res.json({ pack });
});

adminRouter.delete('/coin-packs/:id', requireAdminSection('pricing'), async (req: AuthedRequest, res) => {
  const id = String(req.params.id);
  await prisma.coinPack.delete({ where: { id } });
  await logAudit(req, 'delete_coin_pack', 'CoinPack', id);
  res.json({ ok: true });
});

adminRouter.post('/banners', requireAdminSection('banners'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    id: z.string().optional(),
    badge: z.string().default('Featured'),
    headline: z.string().optional(),
    title: z.string().optional(),
    highlightText: z.string().default(''),
    subtitle: z.string().default(''),
    ctaText: z.string().optional(),
    cta: z.string().optional(),
    features: z.array(z.string()).default([]),
    imageKey: z.string().optional(),
    imageUrl: z.string().optional(),
    actionScreen: z.string().optional(),
    targetScreen: z.string().optional(),
    active: z.boolean().default(true),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid banner payload.' });
    return;
  }
  const data = {
    badge: parsed.data.badge,
    headline: parsed.data.headline ?? parsed.data.title ?? 'Mingle Event',
    highlightText: parsed.data.highlightText,
    subtitle: parsed.data.subtitle,
    ctaText: parsed.data.ctaText ?? parsed.data.cta ?? 'Explore Now',
    features: parsed.data.features,
    imageKey: parsed.data.imageKey ?? parsed.data.imageUrl,
    actionScreen: parsed.data.actionScreen ?? parsed.data.targetScreen ?? 'discover',
    active: parsed.data.active,
  };
  const banner = parsed.data.id
    ? await prisma.banner.upsert({ where: { id: parsed.data.id }, update: data, create: { id: parsed.data.id, ...data } })
    : await prisma.banner.create({ data });
  await logAudit(req, 'upsert_banner', 'Banner', banner.id);
  res.json({ banner });
});

adminRouter.delete('/banners/:id', requireAdminSection('banners'), async (req: AuthedRequest, res) => {
  const id = String(req.params.id);
  await prisma.banner.delete({ where: { id } });
  await logAudit(req, 'delete_banner', 'Banner', id);
  res.json({ ok: true });
});

adminRouter.post('/announcements', requireAdminSection('announcements'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    title: z.string().min(2),
    body: z.string().min(2),
    targetRole: z.enum(['all', 'male', 'female']).default('all'),
    type: z.string().default('system'),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid announcement payload.' });
    return;
  }
  const users = await prisma.user.findMany({
    where: parsed.data.targetRole === 'all' ? {} : { role: parsed.data.targetRole },
    select: { id: true, role: true },
  });
  if (users.length > 0) {
    await prisma.notification.createMany({
      data: users.map((u) => ({
        userId: u.id,
        role: u.role,
        title: parsed.data.title,
        body: parsed.data.body,
        type: parsed.data.type,
      })),
    });
  }
  await logAudit(req, 'send_announcement', 'Notification', undefined, { count: users.length });
  res.status(201).json({ ok: true, count: users.length });
});

adminRouter.delete('/announcements/:id', requireAdminSection('announcements'), async (req: AuthedRequest, res) => {
  await prisma.notification.delete({ where: { id: String(req.params.id) } });
  res.json({ ok: true });
});

adminRouter.patch('/bookings/:id', requireAdminSection('bookings'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    sessionType: z.string().trim().min(1).optional(),
    dateLabel: z.string().trim().min(1).optional(),
    timeLabel: z.string().trim().min(1).optional(),
    durationMins: z.coerce.number().int().min(1).optional(),
    priceInr: z.coerce.number().int().min(0).optional(),
    proposedDateLabel: z.string().nullable().optional(),
    proposedTimeLabel: z.string().nullable().optional(),
    note: z.string().nullable().optional(),
    status: z.enum(['requested', 'confirmed', 'completed', 'cancelled', 'rescheduled']).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid booking update.' });
    return;
  }
  const booking = await prisma.booking.update({
    where: { id: String(req.params.id) },
    data: parsed.data,
  });
  await logAudit(req, 'update_booking', 'Booking', booking.id, parsed.data);
  res.json({ booking });
});

adminRouter.delete('/bookings/:id', requireAdminSection('bookings'), async (req: AuthedRequest, res) => {
  await prisma.booking.delete({ where: { id: String(req.params.id) } });
  res.json({ ok: true });
});

adminRouter.patch('/live/:id', requireAdminSection('live'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    title: z.string().trim().min(1).optional(),
    category: z.string().trim().min(1).optional(),
    topicTags: z.array(z.string()).optional(),
    viewersCount: z.coerce.number().int().min(0).optional(),
    giftsCount: z.coerce.number().int().min(0).optional(),
    earningsInr: z.coerce.number().int().min(0).optional(),
    durationLabel: z.string().optional(),
    pinnedNote: z.string().nullable().optional(),
    isLive: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid live session update.' });
    return;
  }
  const session = await prisma.liveSession.update({
    where: { id: String(req.params.id) },
    data: {
      ...parsed.data,
      ...(parsed.data.isLive === false ? { endedAt: new Date() } : parsed.data.isLive === true ? { endedAt: null } : {}),
    },
  });
  await logAudit(req, 'update_live_session', 'LiveSession', session.id, parsed.data);
  res.json({ session });
});

adminRouter.delete('/live/:id', requireAdminSection('live'), async (req: AuthedRequest, res) => {
  await prisma.liveSession.delete({ where: { id: String(req.params.id) } });
  res.json({ ok: true });
});

adminRouter.post('/group-rooms', requireAdminSection('group_rooms'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    id: z.string().optional(),
    title: z.string().min(2),
    hostName: z.string().min(1),
    category: z.string().default('General'),
    language: z.string().default('English'),
    mode: z.enum(['audio', 'video']).default('audio'),
    visibility: z.enum(['public', 'private']).default('public'),
    maxParticipants: z.coerce.number().int().min(2).default(25),
    coinsPerMin: z.coerce.number().int().min(0).default(0),
    isLive: z.boolean().default(true),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid group room payload.' });
    return;
  }
  const room = parsed.data.id
    ? await prisma.groupRoom.update({ where: { id: parsed.data.id }, data: parsed.data })
    : await prisma.groupRoom.create({ data: { ...parsed.data, hostId: req.auth!.sub } });
  res.json({ room });
});

adminRouter.delete('/group-rooms/:id', requireAdminSection('group_rooms'), async (req: AuthedRequest, res) => {
  await prisma.groupRoom.delete({ where: { id: String(req.params.id) } });
  res.json({ ok: true });
});

adminRouter.delete('/reports/:id', requireAdminSection('reports'), async (req: AuthedRequest, res) => {
  await prisma.report.delete({ where: { id: String(req.params.id) } });
  res.json({ ok: true });
});

adminRouter.delete('/support/:id', requireAdminSection('support'), async (req: AuthedRequest, res) => {
  await prisma.supportTicket.delete({ where: { id: String(req.params.id) } });
  res.json({ ok: true });
});

const txCategoryEnum = z.enum([
  'video_call',
  'voice_call',
  'paid_chat',
  'live_stream',
  'fan_gifts',
  'coin_recharge',
  'subscription',
  'payout',
  'session_booking',
]);

adminRouter.post('/transactions', requireAdminSection('finances'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    userId: z.string().min(1),
    direction: z.enum(['credit', 'debit']).default('credit'),
    category: txCategoryEnum.default('coin_recharge'),
    title: z.string().trim().min(1),
    details: z.string().default(''),
    amountInr: z.coerce.number().int().min(0).default(0),
    coins: z.coerce.number().int().nullable().optional(),
    counterpartyName: z.string().nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid transaction payload.' });
    return;
  }
  const tx = await prisma.transaction.create({ data: parsed.data });
  await logAudit(req, 'create_transaction', 'Transaction', tx.id, parsed.data);
  res.status(201).json({ transaction: tx });
});

adminRouter.patch('/transactions/:id', requireAdminSection('finances'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    direction: z.enum(['credit', 'debit']).optional(),
    category: txCategoryEnum.optional(),
    title: z.string().trim().min(1).optional(),
    details: z.string().optional(),
    amountInr: z.coerce.number().int().min(0).optional(),
    coins: z.coerce.number().int().nullable().optional(),
    counterpartyName: z.string().nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid transaction update.' });
    return;
  }
  const tx = await prisma.transaction.update({
    where: { id: String(req.params.id) },
    data: parsed.data,
  });
  await logAudit(req, 'update_transaction', 'Transaction', tx.id, parsed.data);
  res.json({ transaction: tx });
});

adminRouter.delete('/transactions/:id', requireAdminSection('finances'), async (req: AuthedRequest, res) => {
  const id = String(req.params.id);
  await prisma.transaction.delete({ where: { id } });
  await logAudit(req, 'delete_transaction', 'Transaction', id);
  res.json({ ok: true });
});

adminRouter.patch('/blocks/:id', requireAdminSection('blocks'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    reason: z.string().trim().max(300).nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid block update payload.' });
    return;
  }
  const block = await prisma.block.update({
    where: { id: String(req.params.id) },
    data: { reason: parsed.data.reason ?? null },
  });
  await logAudit(req, 'update_block', 'Block', block.id, parsed.data);
  res.json({ block });
});

adminRouter.delete('/blocks/:id', requireAdminSection('blocks'), async (req: AuthedRequest, res) => {
  await prisma.block.delete({ where: { id: String(req.params.id) } });
  res.json({ ok: true });
});

adminRouter.patch('/media/:id', requireAdminSection('media'), async (req: AuthedRequest, res) => {
  const schema = z.object({ locked: z.boolean() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid media update.' });
    return;
  }
  const asset = await prisma.mediaAsset.update({
    where: { id: String(req.params.id) },
    data: { locked: parsed.data.locked },
  });
  res.json({ asset });
});

adminRouter.delete('/media/:id', requireAdminSection('media'), async (req: AuthedRequest, res) => {
  await prisma.mediaAsset.delete({ where: { id: String(req.params.id) } });
  res.json({ ok: true });
});

adminRouter.post('/creators/:id/private-space-review', requireAdminSection('female_approvals'), async (req: AuthedRequest, res) => {
  const schema = z.object({ approved: z.boolean() });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid Private Space review payload.' });
    return;
  }
  const creator = await prisma.femaleProfile.update({
    where: { id: String(req.params.id) },
    data: { privateSpaceApproved: parsed.data.approved },
  });
  await logAudit(req, 'private_space_review', 'FemaleProfile', creator.id, parsed.data);
  res.json({ ok: true, creator });
});

adminRouter.patch('/reviews/:id', requireAdminSection('ratings_logs'), async (req: AuthedRequest, res) => {
  const schema = z.object({ status: z.enum(['visible', 'hidden']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid review status.' });
    return;
  }
  const review = await prisma.review.update({
    where: { id: String(req.params.id) },
    data: { status: parsed.data.status },
  });
  await logAudit(req, 'moderate_review', 'Review', review.id, parsed.data);
  res.json({ ok: true, review });
});

adminRouter.post('/settlements/run', requireAdminSection('finances'), async (req: AuthedRequest, res) => {
  const pendingWallets = await prisma.wallet.findMany({ where: { pendingEarningsInr: { gt: 0 } } });
  let settledTotal = 0;
  for (const w of pendingWallets) {
    settledTotal += w.pendingEarningsInr;
    await prisma.wallet.update({
      where: { id: w.id },
      data: {
        earningsInrBalance: { increment: w.pendingEarningsInr },
        pendingEarningsInr: 0,
      },
    });
  }
  await logAudit(req, 'run_settlement', 'Wallet', undefined, { count: pendingWallets.length, settledTotal });
  res.json({ ok: true, settledCount: pendingWallets.length, settledTotal });
});
