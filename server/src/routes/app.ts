import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { createPresignedViewUrl } from '../lib/s3.js';
import { AuthedRequest, requireAuth } from '../middleware/auth.js';
import { getIO } from '../socket/realtime.js';

export const appRouter = Router();

async function resolveKey(key: string | null | undefined): Promise<string> {
  if (!key) return '';
  if (key.startsWith('http://') || key.startsWith('https://')) return key;
  return createPresignedViewUrl({ key, expiresInSeconds: 3600 });
}

appRouter.get('/bootstrap', requireAuth('user'), async (req: AuthedRequest, res) => {
  const uid = req.auth!.sub;
  const user = await prisma.user.findUnique({ where: { id: uid } });
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  const [
    wallet,
    verification,
    activeSub,
    plans,
    coinPacks,
    gifts,
    banners,
    settings,
    creatorsRaw,
    bookingsRaw,
    conversationsRaw,
    liveSessionsRaw,
    groupRoomsRaw,
    transactionsRaw,
    payoutsRaw,
    notificationsRaw,
    blocksRaw,
    callHistoryRaw,
    supportTicketsRaw,
    followsRaw,
    likesRaw,
  ] = await Promise.all([
    prisma.wallet.findUnique({ where: { userId: uid } }),
    prisma.verification.findUnique({ where: { userId: uid } }),
    prisma.subscription.findFirst({
      where: { userId: uid, status: 'active', expiresAt: { gt: new Date() } },
      orderBy: { expiresAt: 'desc' },
    }),
    prisma.plan.findMany({ where: { active: true }, orderBy: { priceInr: 'asc' } }),
    prisma.coinPack.findMany({ where: { active: true }, orderBy: { priceInr: 'asc' } }),
    prisma.gift.findMany({ where: { active: true }, orderBy: { coins: 'asc' } }),
    prisma.banner.findMany({ where: { active: true }, orderBy: { sortOrder: 'asc' } }),
    prisma.platformSetting.findMany(),
    prisma.femaleProfile.findMany({
      include: { user: true, availability: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.booking.findMany({
      where: user.role === 'male' ? { memberId: uid } : { creator: { userId: uid } },
      include: { member: true, creator: true },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.conversation.findMany({
      where: user.role === 'male' ? { maleUserId: uid } : { femaleUserId: uid },
      include: { messages: { orderBy: { createdAt: 'asc' } } },
      orderBy: { lastMessageAt: 'desc' },
    }),
    prisma.liveSession.findMany({
      include: { host: true },
      orderBy: { startedAt: 'desc' },
      take: 30,
    }),
    prisma.groupRoom.findMany({ where: { isLive: true }, orderBy: { createdAt: 'desc' } }),
    prisma.transaction.findMany({ where: { userId: uid }, orderBy: { createdAt: 'desc' }, take: 50 }),
    prisma.payout.findMany({
      where: { creator: { userId: uid } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.notification.findMany({ where: { userId: uid }, orderBy: { createdAt: 'desc' }, take: 30 }),
    prisma.block.findMany({ where: { blockerId: uid }, include: { blockedUser: true } }),
    prisma.callRecord.findMany({
      where: { OR: [{ callerId: uid }, { receiverId: uid }] },
      orderBy: { createdAt: 'desc' },
      take: 30,
    }),
    prisma.supportTicket.findMany({ where: { userId: uid }, orderBy: { createdAt: 'desc' } }),
    prisma.follow.findMany({ where: { followerId: uid } }),
    prisma.like.findMany({ where: { userId: uid } }),
  ]);

  const settingsMap = Object.fromEntries(settings.map((s) => [s.key, s.value]));

  const creators = await Promise.all(
    creatorsRaw.map(async (c) => {
      const media = await prisma.mediaAsset.findMany({
        where: { ownerId: c.userId, purpose: 'gallery' },
        orderBy: { createdAt: 'desc' },
      });
      const photos = await Promise.all(
        media.map(async (m) => ({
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
        id: c.id,
        userId: c.userId,
        name: c.name,
        handle: c.handle,
        age: c.age,
        avatar: await resolveKey(c.avatarKey ?? c.user.avatarKey),
        status: c.status,
        isNew: c.isNew,
        verified: c.verified,
        isLiveHost: c.isLiveHost,
        city: c.city,
        approxDistanceKm: c.approxDistanceKm ?? undefined,
        locationOptIn: c.locationOptIn,
        rating: c.rating,
        ratingsCount: c.ratingsCount,
        followersCount: c.followersCount,
        followingCount: c.followingCount,
        likesCount: c.likesCount,
        aboutMe: c.aboutMe,
        height: c.height ?? undefined,
        bodyType: c.bodyType ?? undefined,
        languages: c.languages,
        interests: c.interests,
        photos,
        privateRoomCoinsPerMin: c.privateRoomCoinsPerMin,
        videoCallCoinsPerMin: c.videoCallCoinsPerMin,
        voiceCallCoinsPerMin: c.voiceCallCoinsPerMin,
        videoSessionPriceInr: c.videoSessionPriceInr,
        fanRoomActivated: c.fanRoomActivated,
        topicTags: c.topicTags,
        currentViewers: c.currentViewers,
      };
    })
  );

  const partnerIds = conversationsRaw.map((c) => (user.role === 'male' ? c.femaleUserId : c.maleUserId));
  const partnerUsers = await prisma.user.findMany({ where: { id: { in: partnerIds } } });
  const partnerMap = new Map(partnerUsers.map((p) => [p.id, p]));

  const conversations = await Promise.all(
    conversationsRaw.map(async (conv) => {
      const partnerId = user.role === 'male' ? conv.femaleUserId : conv.maleUserId;
      const partner = partnerMap.get(partnerId);
      const last = conv.messages[conv.messages.length - 1];
      return {
        id: conv.id,
        participantId: partnerId,
        participantName: partner?.fullName ?? 'Member',
        participantAvatar: await resolveKey(partner?.avatarKey),
        participantRole: partner?.role ?? (user.role === 'male' ? 'female' : 'male'),
        verified: partner?.verified ?? false,
        online: true,
        isRequest: conv.isRequest,
        unreadCount: conv.messages.filter((m) => m.senderId !== uid && !m.read).length,
        lastMessageKind: last?.kind ?? 'text',
        lastMessageText: last?.text ?? '',
        lastMessageTime: conv.lastMessageAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        lastMessageSentByMe: last ? last.senderId === uid : false,
        lastMessageRead: last?.read ?? true,
        hasGiftActivity: conv.hasGiftActivity,
        messages: await Promise.all(
          conv.messages.map(async (m) => ({
            id: m.id,
            conversationId: m.conversationId,
            senderId: m.senderId,
            kind: m.kind,
            text: m.text,
            mediaUrl: m.mediaKey ? await resolveKey(m.mediaKey) : undefined,
            voiceDurationSec: m.voiceDurationSec ?? undefined,
            giftId: m.giftId ?? undefined,
            giftCoins: m.giftCoins ?? undefined,
            createdAt: m.createdAt.toISOString(),
            timeLabel: m.createdAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
            read: m.read,
          }))
        ),
      };
    })
  );

  res.json({
    currentUser: {
      ...user,
      avatar: await resolveKey(user.avatarKey),
      createdAt: user.createdAt.toISOString(),
    },
    wallet,
    verification: verification
      ? {
          ...verification,
          idDocumentUrl: await resolveKey(verification.idDocumentKey),
          selfieUrl: await resolveKey(verification.selfieKey),
          submittedAt: verification.submittedAt.toISOString(),
          reviewedAt: verification.reviewedAt?.toISOString(),
        }
      : null,
    activeSubscription: activeSub,
    plans,
    coinPacks,
    gifts,
    banners: await Promise.all(
      banners.map(async (b) => ({
        ...b,
        imageUrl: await resolveKey(b.imageKey),
      }))
    ),
    creators,
    bookings: await Promise.all(
      bookingsRaw.map(async (b) => ({
        ...b,
        memberName: b.member.fullName,
        memberAvatar: await resolveKey(b.member.avatarKey),
        memberVerified: b.member.verified,
        creatorName: b.creator.name,
        creatorAvatar: await resolveKey(b.creator.avatarKey),
        createdAt: b.createdAt.toISOString(),
      }))
    ),
    conversations,
    liveSessions: await Promise.all(
      liveSessionsRaw.map(async (s) => ({
        ...s,
        hostName: s.host.name,
        hostAvatar: await resolveKey(s.host.avatarKey),
        verified: s.host.verified,
        startedAtLabel: s.isLive ? 'Live now' : s.startedAt.toLocaleDateString('en-IN'),
      }))
    ),
    groupRooms: await Promise.all(
      groupRoomsRaw.map(async (r) => ({
        ...r,
        hostAvatar: await resolveKey(r.hostAvatarKey),
        createdAt: r.createdAt.toISOString(),
      }))
    ),
    transactions: transactionsRaw.map((t) => ({
      ...t,
      createdAt: t.createdAt.toISOString(),
      dateLabel: t.createdAt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
    })),
    payouts: payoutsRaw.map((p) => ({
      ...p,
      createdAt: p.createdAt.toISOString(),
      dateLabel: p.createdAt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
    })),
    notifications: notificationsRaw.map((n) => ({
      ...n,
      timeLabel: n.createdAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    })),
    blocks: await Promise.all(
      blocksRaw.map(async (b) => ({
        id: b.id,
        blockerId: b.blockerId,
        blockedUserId: b.blockedUserId,
        blockedUserName: b.blockedUser.fullName,
        blockedUserAvatar: await resolveKey(b.blockedUser.avatarKey),
        reason: b.reason ?? undefined,
        createdAt: b.createdAt.toISOString(),
      }))
    ),
    callHistory: callHistoryRaw,
    supportTickets: supportTicketsRaw.map((t) => ({ ...t, createdAt: t.createdAt.toISOString() })),
    followedIds: followsRaw.map((f) => f.followingId),
    likedIds: likesRaw.map((l) => l.targetId),
    commissionRates: settingsMap.commissionRates,
    servicePricing: settingsMap.servicePricing,
    freeCoinsConfig: settingsMap.freeCoinsConfig,
    randomConnectConfig: settingsMap.randomConnectConfig,
    legalDocs: settingsMap.legalDocs,
  });
});

appRouter.patch('/users/me', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    fullName: z.string().trim().min(2).max(80).optional(),
    city: z.string().trim().max(80).optional(),
    bio: z.string().trim().max(500).optional(),
    avatarKey: z.string().min(1).optional(),
    shareLocationOptIn: z.boolean().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid profile update payload.' });
    return;
  }

  const updated = await prisma.user.update({
    where: { id: req.auth!.sub },
    data: parsed.data,
  });

  if (updated.role === 'female') {
    await prisma.femaleProfile.updateMany({
      where: { userId: updated.id },
      data: {
        ...(parsed.data.fullName ? { name: parsed.data.fullName.split(' ')[0] } : {}),
        ...(parsed.data.city !== undefined ? { city: parsed.data.city } : {}),
        ...(parsed.data.bio !== undefined ? { aboutMe: parsed.data.bio } : {}),
        ...(parsed.data.avatarKey ? { avatarKey: parsed.data.avatarKey } : {}),
      },
    });
  }

  res.json({ ok: true, avatar: await resolveKey(updated.avatarKey) });
});

appRouter.post('/users/me/kyc-resubmit', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    idDocumentType: z.enum(['aadhaar', 'pan', 'passport', 'driving_license']),
    idDocumentKey: z.string().min(1),
    selfieKey: z.string().min(1),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'ID document and live selfie are required.' });
    return;
  }
  await prisma.$transaction([
    prisma.verification.update({
      where: { userId: req.auth!.sub },
      data: {
        idDocumentType: parsed.data.idDocumentType,
        idDocumentKey: parsed.data.idDocumentKey,
        idDocumentUploaded: true,
        selfieKey: parsed.data.selfieKey,
        selfieUploaded: true,
        status: 'pending',
        reviewReason: null,
        submittedAt: new Date(),
      },
    }),
    prisma.user.update({
      where: { id: req.auth!.sub },
      data: { verificationStatus: 'pending', verified: false },
    }),
  ]);
  res.json({ ok: true });
});

appRouter.post('/creators/me/status', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({ status: z.enum(['online', 'offline', 'busy', 'live']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status.' });
    return;
  }
  const creator = await prisma.femaleProfile.update({
    where: { userId: req.auth!.sub },
    data: { status: parsed.data.status },
  });
  getIO()?.emit('presence:update', { creatorId: creator.id, status: creator.status });
  res.json({ ok: true, status: creator.status });
});

appRouter.post('/creators/:id/follow', requireAuth('user'), async (req: AuthedRequest, res) => {
  const creatorId = String(req.params.id);
  const existing = await prisma.follow.findUnique({
    where: { followerId_followingId: { followerId: req.auth!.sub, followingId: creatorId } },
  });
  if (existing) {
    await prisma.$transaction([
      prisma.follow.delete({ where: { id: existing.id } }),
      prisma.femaleProfile.update({ where: { id: creatorId }, data: { followersCount: { decrement: 1 } } }),
    ]);
    res.json({ following: false });
    return;
  }
  await prisma.$transaction([
    prisma.follow.create({ data: { followerId: req.auth!.sub, followingId: creatorId } }),
    prisma.femaleProfile.update({ where: { id: creatorId }, data: { followersCount: { increment: 1 } } }),
  ]);
  res.json({ following: true });
});

appRouter.post('/creators/:id/like', requireAuth('user'), async (req: AuthedRequest, res) => {
  const creatorId = String(req.params.id);
  const existing = await prisma.like.findUnique({
    where: { userId_targetId: { userId: req.auth!.sub, targetId: creatorId } },
  });
  if (existing) {
    await prisma.$transaction([
      prisma.like.delete({ where: { id: existing.id } }),
      prisma.femaleProfile.update({ where: { id: creatorId }, data: { likesCount: { decrement: 1 } } }),
    ]);
    res.json({ liked: false });
    return;
  }
  await prisma.$transaction([
    prisma.like.create({ data: { userId: req.auth!.sub, targetId: creatorId } }),
    prisma.femaleProfile.update({ where: { id: creatorId }, data: { likesCount: { increment: 1 } } }),
  ]);
  res.json({ liked: true });
});

appRouter.post('/subscriptions/activate', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    planId: z.string().min(1),
    gatewayOrderId: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid subscription request.' });
    return;
  }
  const plan = await prisma.plan.findUnique({ where: { id: parsed.data.planId } });
  if (!plan) {
    res.status(404).json({ error: 'Subscription plan not found.' });
    return;
  }

  const expiresAt = new Date(Date.now() + plan.durationDays * 86400000);
  const sub = await prisma.$transaction(async (tx) => {
    await tx.subscription.updateMany({
      where: { userId: req.auth!.sub, status: 'active' },
      data: { status: 'expired' },
    });
    const created = await tx.subscription.create({
      data: {
        userId: req.auth!.sub,
        planId: plan.id,
        planName: plan.name,
        priceInr: plan.priceInr,
        expiresAt,
        gatewayOrderId: parsed.data.gatewayOrderId,
      },
    });
    await tx.user.update({
      where: { id: req.auth!.sub },
      data: { planTier: plan.id as 'basic' | 'premium' | 'diamond' },
    });
    await tx.transaction.create({
      data: {
        userId: req.auth!.sub,
        direction: 'debit',
        category: 'subscription',
        title: `${plan.name} Plan (${plan.durationLabel})`,
        details: plan.features.slice(0, 2).join(' • '),
        amountInr: plan.priceInr,
        gatewayOrderId: parsed.data.gatewayOrderId,
      },
    });
    return created;
  });

  res.status(201).json({ subscription: sub });
});

appRouter.post('/payments/webhook', async (req, res) => {
  if (!env.RAZORPAY_WEBHOOK_SECRET) {
    res.status(501).json({ error: 'Payment webhook secret not configured.' });
    return;
  }
  const sig = String(req.headers['x-razorpay-signature'] ?? '');
  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
    .update(JSON.stringify(req.body))
    .digest('hex');
  if (sig !== expected) {
    res.status(400).json({ error: 'Invalid webhook signature.' });
    return;
  }
  res.json({ received: true });
});

appRouter.post('/gifts/send', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    creatorId: z.string().min(1),
    giftId: z.string().min(1),
    conversationId: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid gift request.' });
    return;
  }

  const result = await prisma.$transaction(async (tx) => {
    const [gift, creator, senderWallet, commissionSetting] = await Promise.all([
      tx.gift.findUnique({ where: { id: parsed.data.giftId } }),
      tx.femaleProfile.findUnique({ where: { id: parsed.data.creatorId } }),
      tx.wallet.findUnique({ where: { userId: req.auth!.sub } }),
      tx.platformSetting.findUnique({ where: { key: 'commissionRates' } }),
    ]);

    if (!gift || !creator || !senderWallet) {
      throw new Error('Gift, creator, or wallet not found.');
    }
    if (senderWallet.coinsBalance < gift.coins) {
      throw new Error('INSUFFICIENT_COINS');
    }

    const rates = (commissionSetting?.value as Record<string, number> | null) ?? {};
    const commissionPct = rates.fan_gifts ?? 20;
    const creatorNetInr = Math.max(1, Math.round(gift.inrValue * (1 - commissionPct / 100)));

    await tx.wallet.update({
      where: { userId: req.auth!.sub },
      data: { coinsBalance: { decrement: gift.coins } },
    });
    await tx.wallet.update({
      where: { userId: creator.userId },
      data: { earningsInrBalance: { increment: creatorNetInr } },
    });

    await tx.transaction.createMany({
      data: [
        {
          userId: req.auth!.sub,
          direction: 'debit',
          category: 'fan_gifts',
          title: `Sent ${gift.name} ${gift.emoji} to ${creator.name}`,
          details: `${gift.coins} coins`,
          amountInr: gift.inrValue,
          coins: gift.coins,
          giftsCount: 1,
          counterpartyName: creator.name,
        },
        {
          userId: creator.userId,
          direction: 'credit',
          category: 'fan_gifts',
          title: `Gift ${gift.name} ${gift.emoji}`,
          details: `${gift.coins} coins (${commissionPct}% platform fee)`,
          amountInr: creatorNetInr,
          coins: gift.coins,
          giftsCount: 1,
        },
      ],
    });

    return { coinsBalance: senderWallet.coinsBalance - gift.coins, creatorNetInr };
  });

  res.json({ ok: true, ...result });
});

appRouter.post('/payouts/request', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    amountInr: z.coerce.number().int().min(100),
    method: z.enum(['UPI', 'Bank Transfer']),
    destination: z.string().trim().min(4).max(120),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid payout request.' });
    return;
  }

  const payout = await prisma.$transaction(async (tx) => {
    const [wallet, creator] = await Promise.all([
      tx.wallet.findUnique({ where: { userId: req.auth!.sub } }),
      tx.femaleProfile.findUnique({ where: { userId: req.auth!.sub } }),
    ]);
    if (!creator || !wallet) throw new Error('Creator wallet not found.');
    if (!creator.verified) throw new Error('KYC_REQUIRED');
    if (wallet.earningsInrBalance < parsed.data.amountInr) throw new Error('INSUFFICIENT_BALANCE');

    await tx.wallet.update({
      where: { userId: req.auth!.sub },
      data: { earningsInrBalance: { decrement: parsed.data.amountInr } },
    });

    const created = await tx.payout.create({
      data: {
        creatorId: creator.id,
        amountInr: parsed.data.amountInr,
        method: parsed.data.method,
        destination: parsed.data.destination,
        status: 'processing',
      },
    });
    await tx.transaction.create({
      data: {
        userId: req.auth!.sub,
        direction: 'debit',
        category: 'payout',
        title: `Withdrawal Request (${parsed.data.method})`,
        details: parsed.data.destination,
        amountInr: parsed.data.amountInr,
      },
    });
    return created;
  });

  res.status(201).json({ payout });
});

appRouter.post('/bookings', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    creatorId: z.string().min(1),
    sessionType: z.string().min(2),
    dateLabel: z.string().min(2),
    timeLabel: z.string().min(2),
    durationMins: z.coerce.number().int().min(15).max(720),
    priceInr: z.coerce.number().int().min(100),
    locationLabel: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid booking request.' });
    return;
  }
  const booking = await prisma.booking.create({
    data: {
      memberId: req.auth!.sub,
      ...parsed.data,
      status: 'requested',
    },
  });
  res.status(201).json({ booking });
});

appRouter.patch('/bookings/:id/status', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({ status: z.enum(['confirmed', 'completed', 'cancelled']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid booking status.' });
    return;
  }
  const booking = await prisma.booking.update({
    where: { id: String(req.params.id) },
    data: { status: parsed.data.status },
  });
  res.json({ booking });
});

appRouter.post('/conversations/:id/messages', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    kind: z.enum(['text', 'voice', 'photo', 'video_invite', 'gift']).default('text'),
    text: z.string().max(2000).default(''),
    mediaKey: z.string().optional(),
    voiceDurationSec: z.coerce.number().int().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid message payload.' });
    return;
  }

  const convId = String(req.params.id);
  const conv = await prisma.conversation.findUnique({ where: { id: convId } });
  if (!conv || (conv.maleUserId !== req.auth!.sub && conv.femaleUserId !== req.auth!.sub)) {
    res.status(403).json({ error: 'Conversation access denied.' });
    return;
  }

  const msg = await prisma.message.create({
    data: {
      conversationId: convId,
      senderId: req.auth!.sub,
      kind: parsed.data.kind,
      text: parsed.data.text,
      mediaKey: parsed.data.mediaKey,
      voiceDurationSec: parsed.data.voiceDurationSec,
    },
  });
  await prisma.conversation.update({
    where: { id: convId },
    data: { lastMessageAt: new Date() },
  });

  const recipientId = conv.maleUserId === req.auth!.sub ? conv.femaleUserId : conv.maleUserId;
  const mediaUrl = msg.mediaKey ? await resolveKey(msg.mediaKey) : undefined;
  getIO()?.to(`user:${recipientId}`).emit('chat:message', { ...msg, mediaUrl });

  res.status(201).json({ message: { ...msg, mediaUrl } });
});

appRouter.post('/calls/start', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    creatorId: z.string().min(1),
    type: z.enum(['voice', 'video', 'random']),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid call request.' });
    return;
  }

  const [sub, creator] = await Promise.all([
    prisma.subscription.findFirst({
      where: { userId: req.auth!.sub, status: 'active', expiresAt: { gt: new Date() } },
    }),
    prisma.femaleProfile.findUnique({ where: { id: parsed.data.creatorId } }),
  ]);

  if (!sub) {
    res.status(402).json({ error: 'Active Private Space subscription required to call.' });
    return;
  }
  if (!creator || creator.status === 'offline') {
    res.status(409).json({ error: 'Creator is currently offline.' });
    return;
  }
  if (creator.status === 'busy') {
    res.status(409).json({ error: 'Creator is currently busy in another call.' });
    return;
  }

  await prisma.femaleProfile.update({ where: { id: creator.id }, data: { status: 'busy' } });
  getIO()?.emit('presence:update', { creatorId: creator.id, status: 'busy' });
  res.json({ ok: true, creatorId: creator.id });
});

appRouter.post('/calls/end', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    creatorId: z.string().min(1),
    type: z.enum(['voice', 'video', 'random']),
    durationSec: z.coerce.number().int().min(0),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid call end payload.' });
    return;
  }

  const creator = await prisma.femaleProfile.findUnique({ where: { id: parsed.data.creatorId } });
  if (creator) {
    await prisma.femaleProfile.update({ where: { id: creator.id }, data: { status: 'online' } });
    await prisma.callRecord.create({
      data: {
        callerId: req.auth!.sub,
        receiverId: creator.userId,
        type: parsed.data.type,
        status: parsed.data.durationSec > 2 ? 'completed' : 'missed',
        durationSec: parsed.data.durationSec,
        coinsOrInr: 0,
        isFemaleEarning: false,
      },
    });
    getIO()?.emit('presence:update', { creatorId: creator.id, status: 'online' });
  }
  res.json({ ok: true });
});

appRouter.post('/reports', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    targetUserId: z.string().min(1),
    targetName: z.string().min(1),
    context: z.enum(['profile', 'chat', 'call', 'live']),
    reason: z.string().min(2).max(200),
    details: z.string().max(1000).default(''),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid report payload.' });
    return;
  }
  const report = await prisma.report.create({
    data: { reporterId: req.auth!.sub, ...parsed.data },
  });
  res.status(201).json({ report });
});

appRouter.post('/blocks', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    blockedUserId: z.string().min(1),
    reason: z.string().max(250).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid block request.' });
    return;
  }
  const block = await prisma.block.upsert({
    where: { blockerId_blockedUserId: { blockerId: req.auth!.sub, blockedUserId: parsed.data.blockedUserId } },
    update: { reason: parsed.data.reason },
    create: { blockerId: req.auth!.sub, blockedUserId: parsed.data.blockedUserId, reason: parsed.data.reason },
  });
  res.status(201).json({ block });
});

appRouter.delete('/blocks/:targetId', requireAuth('user'), async (req: AuthedRequest, res) => {
  await prisma.block.deleteMany({
    where: { blockerId: req.auth!.sub, blockedUserId: String(req.params.targetId) },
  });
  res.json({ ok: true });
});

appRouter.post('/support/tickets', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    category: z.string().min(2),
    subject: z.string().min(2).max(160),
    message: z.string().min(2).max(2000),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid support ticket.' });
    return;
  }
  const user = await prisma.user.findUnique({ where: { id: req.auth!.sub } });
  const ticket = await prisma.supportTicket.create({
    data: {
      userId: req.auth!.sub,
      userName: user?.fullName ?? 'Member',
      ...parsed.data,
    },
  });
  res.status(201).json({ ticket });
});
