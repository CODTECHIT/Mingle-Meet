import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';
import { kvGet, kvSet } from '../lib/redis.js';
import { createPresignedViewUrl } from '../lib/s3.js';
import { AuthedRequest, requireAuth } from '../middleware/auth.js';
import { getIO } from '../socket/realtime.js';

export const appRouter = Router();

async function resolveKey(key: string | null | undefined): Promise<string> {
  if (!key) return '';
  if (key.startsWith('http://') || key.startsWith('https://') || key.startsWith('/assets/')) return key;
  return createPresignedViewUrl({ key, expiresInSeconds: 3600 });
}

appRouter.get('/public/config', async (_req, res) => {
  const [plans, coinPacks, gifts, banners, settings] = await Promise.all([
    prisma.plan.findMany({ where: { active: true }, orderBy: { priceInr: 'asc' } }),
    prisma.coinPack.findMany({ where: { active: true }, orderBy: { priceInr: 'asc' } }),
    prisma.gift.findMany({ where: { active: true }, orderBy: { coins: 'asc' } }),
    prisma.banner.findMany({ where: { active: true }, orderBy: { sortOrder: 'asc' } }),
    prisma.platformSetting.findMany(),
  ]);
  const settingsMap = Object.fromEntries(settings.map((s) => [s.key, s.value]));
  const now = new Date();
  const activeBanners = banners.filter(
    (b) => (!b.startsAt || b.startsAt <= now) && (!b.endsAt || b.endsAt >= now)
  );
  res.json({
    plans,
    coinPacks,
    gifts,
    banners: await Promise.all(
      activeBanners.map(async (b) => ({
        ...b,
        imageUrl: await resolveKey(b.imageKey),
        title: b.headline,
        subtitle: b.highlightText,
        cta: b.ctaText,
        targetScreen: b.actionScreen,
        titleScript: b.headline,
        titleAccent: b.highlightText,
        ctaLabel: b.ctaText,
      }))
    ),
    commissionRates: settingsMap.commissionRates,
    servicePricing: settingsMap.servicePricing,
    freeCoinsConfig: settingsMap.freeCoinsConfig,
    randomConnectConfig: settingsMap.randomConnectConfig,
    legalDocs: settingsMap.legalDocs,
    aiAvatarConfig: settingsMap.aiAvatarConfig,
    systemConfig: settingsMap.systemConfig,
  });
});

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
      include: { host: true, comments: { orderBy: { createdAt: 'asc' }, take: 50 } },
      orderBy: { startedAt: 'desc' },
      take: 100,
    }),
    prisma.groupRoom.findMany({ where: { isLive: true }, orderBy: { createdAt: 'desc' } }),
    prisma.transaction.findMany({ where: { userId: uid }, orderBy: { createdAt: 'desc' }, take: 500 }),
    prisma.payout.findMany({
      where: { creator: { userId: uid } },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.notification.findMany({ where: { userId: uid }, orderBy: { createdAt: 'desc' }, take: 100 }),
    prisma.block.findMany({ where: { blockerId: uid }, include: { blockedUser: true } }),
    prisma.callRecord.findMany({
      where: { OR: [{ callerId: uid }, { receiverId: uid }] },
      orderBy: { createdAt: 'desc' },
      take: 100,
    }),
    prisma.supportTicket.findMany({ where: { userId: uid }, orderBy: { createdAt: 'desc' } }),
    prisma.follow.findMany({ where: { followerId: uid } }),
    prisma.like.findMany({ where: { userId: uid } }),
  ]);

  const settingsMap = Object.fromEntries(settings.map((s) => [s.key, s.value]));

  const creatorUserIds = creatorsRaw.map((c) => c.userId);
  const allGalleryMedia =
    creatorUserIds.length > 0
      ? await prisma.mediaAsset.findMany({
          where: { ownerId: { in: creatorUserIds }, purpose: 'gallery' },
          orderBy: { createdAt: 'desc' },
        })
      : [];
  const galleryByOwner = new Map<string, typeof allGalleryMedia>();
  for (const m of allGalleryMedia) {
    const arr = galleryByOwner.get(m.ownerId) ?? [];
    arr.push(m);
    galleryByOwner.set(m.ownerId, arr);
  }

  const creators = await Promise.all(
    creatorsRaw.map(async (c) => {
      const media = galleryByOwner.get(c.userId) ?? [];
      const photos = await Promise.all(
        media.map(async (m) => ({
          id: m.id,
          ownerId: m.ownerId,
          type: m.type,
          url: await resolveKey(m.s3Key),
          locked: m.locked,
          requiredTier: m.requiredTier ?? undefined,
          caption: m.caption ?? undefined,
          likedByMe: m.likedByIds.includes(uid),
          likesCount: m.likedByIds.length,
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
        availability: c.availability ?? undefined,
        topicTags: c.topicTags,
        currentViewers: c.currentViewers,
        ...(c.userId === uid
          ? {
              upiId: c.upiId ?? undefined,
              bankAccountNumber: c.bankAccountNumber ?? undefined,
              ifscCode: c.ifscCode ?? undefined,
              accountHolderName: c.accountHolderName ?? undefined,
            }
          : {}),
      };
    })
  );

  // Compute Top Fans for female creators from recent credit transactions
  const topFans: Array<{
    id: string;
    name: string;
    avatar: string;
    spentInr: number;
    rank: number;
    online: boolean;
    badge: string;
  }> = [];
  if (user.role === 'female') {
    const fanTotals = new Map<string, number>();
    for (const t of transactionsRaw) {
      if (t.direction === 'credit' && t.counterpartyName) {
        fanTotals.set(t.counterpartyName, (fanTotals.get(t.counterpartyName) ?? 0) + t.amountInr);
      }
    }
    const sortedFans = [...fanTotals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
    if (sortedFans.length > 0) {
      const fanUsers = await prisma.user.findMany({
        where: { fullName: { in: sortedFans.map(([name]) => name) }, role: 'male' },
      });
      const fanUserMap = new Map(fanUsers.map((u) => [u.fullName, u]));
      for (let idx = 0; idx < sortedFans.length; idx++) {
        const [name, spentInr] = sortedFans[idx];
        const fu = fanUserMap.get(name);
        topFans.push({
          id: fu?.id ?? `fan_${idx}`,
          name,
          avatar: await resolveKey(fu?.avatarKey),
          spentInr,
          rank: idx + 1,
          online: true,
          badge: fu?.planTier === 'diamond' ? 'Diamond' : fu?.planTier === 'premium' ? 'VIP' : 'Top Fan',
        });
      }
    }
  }

  // Enrich callHistory with partnerName, partnerAvatar, dateLabel
  const callPartnerIds = [...new Set(callHistoryRaw.map((c) => (c.callerId === uid ? c.receiverId : c.callerId)))];
  const callPartners = callPartnerIds.length
    ? await prisma.user.findMany({ where: { id: { in: callPartnerIds } } })
    : [];
  const callPartnerMap = new Map(callPartners.map((u) => [u.id, u]));
  const callHistory = await Promise.all(
    callHistoryRaw.map(async (c) => {
      const partnerId = c.callerId === uid ? c.receiverId : c.callerId;
      const partner = callPartnerMap.get(partnerId);
      return {
        id: c.id,
        partnerId,
        partnerName: partner?.fullName ?? 'Member',
        partnerAvatar: await resolveKey(partner?.avatarKey),
        type: c.type,
        status: c.status,
        durationSec: c.durationSec,
        coinsOrInr: c.coinsOrInr,
        isFemaleEarning: c.isFemaleEarning,
        dateLabel: c.createdAt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
      };
    })
  );

  const partnerIds = conversationsRaw.map((c) => (user.role === 'male' ? c.femaleUserId : c.maleUserId));
  const partnerUsers = await prisma.user.findMany({ where: { id: { in: partnerIds } } });
  const partnerMap = new Map(partnerUsers.map((p) => [p.id, p]));

  const creatorByUserMap = new Map(creators.map((c) => [c.userId, c]));
  const conversations = await Promise.all(
    conversationsRaw.map(async (conv) => {
      const partnerId = user.role === 'male' ? conv.femaleUserId : conv.maleUserId;
      const partner = partnerMap.get(partnerId);
      const partnerCreator = creatorByUserMap.get(partnerId);
      const last = conv.messages[conv.messages.length - 1];
      const badge =
        partner?.role === 'male'
          ? partner.planTier && partner.planTier !== 'free'
            ? partner.planTier.charAt(0).toUpperCase() + partner.planTier.slice(1)
            : undefined
          : partnerCreator?.verified
            ? 'Verified'
            : undefined;
      return {
        id: conv.id,
        participantId: partnerId,
        participantName: partner?.fullName ?? 'Member',
        participantAvatar: await resolveKey(partner?.avatarKey),
        participantRole: partner?.role ?? (user.role === 'male' ? 'female' : 'male'),
        verified: partner?.verified ?? false,
        online: partnerCreator ? partnerCreator.status !== 'offline' : true,
        badge,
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

  const selfCreator = user.role === 'female' ? creators.find((c) => c.userId === uid) : undefined;
  const followerTargets = selfCreator ? [selfCreator.id, uid] : [uid];
  const followerRecords = await prisma.follow.findMany({
    where: { followingId: { in: followerTargets } },
    orderBy: { createdAt: 'desc' },
  });
  const followerUserIds = Array.from(new Set(followerRecords.map((f) => f.followerId)));
  const followerUsers =
    followerUserIds.length > 0
      ? await prisma.user.findMany({ where: { id: { in: followerUserIds } } })
      : [];
  const followerUserMap = new Map(followerUsers.map((u) => [u.id, u]));
  const followers = await Promise.all(
    followerUserIds
      .map((id) => followerUserMap.get(id))
      .filter((u): u is NonNullable<typeof u> => Boolean(u))
      .map(async (u) => ({
        id: u.id,
        name: u.fullName,
        handle: u.handle,
        avatar: await resolveKey(u.avatarKey),
        city: u.city,
        verified: u.verified,
        role: u.role,
        creatorId: creatorByUserMap.get(u.id)?.id,
      }))
  );

  res.json({
    currentUser: {
      ...user,
      avatar: await resolveKey(user.avatarKey),
      createdAt: user.createdAt.toISOString(),
    },
    wallet,
    availability: selfCreator?.availability ?? null,
    fanRoomActivated: selfCreator?.fanRoomActivated ?? false,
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
        title: b.headline,
        subtitle: b.highlightText,
        cta: b.ctaText,
        targetScreen: b.actionScreen,
        titleScript: b.headline,
        titleAccent: b.highlightText,
        ctaLabel: b.ctaText,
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
        comments: s.comments.map((cm) => ({
          id: cm.id,
          userId: cm.userId,
          userName: cm.userName,
          badge: cm.isVip ? 'VIP' : undefined,
          text: cm.text,
          giftEmoji: cm.isGift ? '🎁' : undefined,
          createdAt: cm.createdAt.toISOString(),
        })),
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
    callHistory,
    topFans,
    supportTickets: supportTicketsRaw.map((t) => ({ ...t, createdAt: t.createdAt.toISOString() })),
    followedIds: followsRaw.map((f) => f.followingId),
    likedIds: likesRaw.map((l) => l.targetId),
    followers,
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
    pushNotificationsEnabled: z.boolean().optional(),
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

async function notifyUser(
  userId: string,
  role: 'male' | 'female',
  title: string,
  body: string,
  type: string
): Promise<void> {
  try {
    const n = await prisma.notification.create({
      data: { userId, role, title, body, type },
    });
    getIO()?.to(`user:${userId}`).emit('notification:new', {
      id: n.id,
      title: n.title,
      body: n.body,
      type: n.type,
      read: false,
      timeLabel: n.createdAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    });
  } catch {
    // non-fatal notification failure
  }
}

async function notifyFollowersOfCreator(
  creatorId: string,
  title: string,
  body: string,
  type: string
): Promise<void> {
  try {
    const follows = await prisma.follow.findMany({
      where: { followingId: creatorId },
      select: { followerId: true },
    });
    if (follows.length === 0) return;
    await prisma.notification.createMany({
      data: follows.map((f) => ({
        userId: f.followerId,
        role: 'male' as const,
        title,
        body,
        type,
      })),
    });
    for (const f of follows) {
      getIO()?.to(`user:${f.followerId}`).emit('notification:new', {
        title,
        body,
        type,
        read: false,
      });
    }
  } catch {
    // non-fatal notification failure
  }
}

const updateCreatorStatusHandler = async (req: AuthedRequest, res: import('express').Response) => {
  const schema = z.object({ status: z.enum(['online', 'offline', 'busy', 'live']) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid status.' });
    return;
  }
  const existing = await prisma.femaleProfile.findUnique({ where: { userId: req.auth!.sub } });
  const creator = await prisma.femaleProfile.update({
    where: { userId: req.auth!.sub },
    data: { status: parsed.data.status },
  });
  getIO()?.emit('presence:update', { creatorId: creator.id, status: creator.status });
  if (existing && existing.status !== 'online' && creator.status === 'online') {
    const timeLabel = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    void notifyFollowersOfCreator(
      creator.id,
      `${creator.name} is now online`,
      `${creator.name} came online at ${timeLabel}. Tap to chat or call!`,
      'presence'
    );
  }
  res.json({ ok: true, status: creator.status });
};

appRouter.post('/creators/me/status', requireAuth('user'), updateCreatorStatusHandler);
appRouter.patch('/creators/me/status', requireAuth('user'), updateCreatorStatusHandler);

appRouter.post('/media/:id/like', requireAuth('user'), async (req: AuthedRequest, res) => {
  const mediaId = String(req.params.id);
  const uid = req.auth!.sub;
  const asset = await prisma.mediaAsset.findUnique({ where: { id: mediaId } });
  if (!asset) {
    res.status(404).json({ error: 'Post not found.' });
    return;
  }
  const already = asset.likedByIds.includes(uid);
  const nextLiked = already
    ? asset.likedByIds.filter((id) => id !== uid)
    : [...asset.likedByIds, uid];
  await prisma.mediaAsset.update({
    where: { id: mediaId },
    data: { likedByIds: nextLiked },
  });
  res.json({ ok: true, liked: !already, likesCount: nextLiked.length });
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
  const [follower, targetCreator] = await Promise.all([
    prisma.user.findUnique({ where: { id: req.auth!.sub }, select: { fullName: true } }),
    prisma.femaleProfile.findUnique({ where: { id: creatorId }, select: { userId: true } }),
  ]);
  if (targetCreator?.userId) {
    const followerName = follower?.fullName || 'Someone';
    void notifyUser(
      targetCreator.userId,
      'female',
      'New Follower',
      `${followerName} started following you!`,
      'follow'
    );
  }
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
    paymentMethod: z.enum(['upi', 'card', 'store']).default('upi'),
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
        paymentMethod: parsed.data.paymentMethod,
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
    liveSessionId: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid gift request.' });
    return;
  }

  const result = await prisma.$transaction(async (tx) => {
    const [gift, creator, senderWallet, commissionSetting, senderUser] = await Promise.all([
      tx.gift.findUnique({ where: { id: parsed.data.giftId } }),
      tx.femaleProfile.findUnique({ where: { id: parsed.data.creatorId } }),
      tx.wallet.findUnique({ where: { userId: req.auth!.sub } }),
      tx.platformSetting.findUnique({ where: { key: 'commissionRates' } }),
      tx.user.findUnique({ where: { id: req.auth!.sub }, select: { fullName: true } }),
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
          counterpartyName: senderUser?.fullName ?? 'Member',
        },
      ],
    });

    let liveStats: { giftsCount: number; earningsInr: number } | undefined;
    if (parsed.data.liveSessionId) {
      const updatedSession = await tx.liveSession.update({
        where: { id: parsed.data.liveSessionId },
        data: {
          giftsCount: { increment: 1 },
          earningsInr: { increment: creatorNetInr },
        },
        select: { giftsCount: true, earningsInr: true },
      }).catch(() => null);
      if (updatedSession) {
        liveStats = updatedSession;
      }
    }

    return {
      coinsBalance: senderWallet.coinsBalance - gift.coins,
      creatorNetInr,
      liveStats,
      senderName: senderUser?.fullName ?? 'Member',
      giftName: gift.name,
      giftEmoji: gift.emoji,
      giftCoins: gift.coins,
    };
  });

  if (parsed.data.liveSessionId && result.liveStats) {
    getIO()?.to(`live:${parsed.data.liveSessionId}`).emit('live:stats', {
      sessionId: parsed.data.liveSessionId,
      giftsCount: result.liveStats.giftsCount,
      earningsInr: result.liveStats.earningsInr,
    });
    getIO()?.to(`live:${parsed.data.liveSessionId}`).emit('live:gift', {
      sessionId: parsed.data.liveSessionId,
      senderName: result.senderName,
      giftName: result.giftName,
      giftEmoji: result.giftEmoji,
      coins: result.giftCoins,
      creatorNetInr: result.creatorNetInr,
    });
  }

  res.json({ ok: true, coinsBalance: result.coinsBalance, creatorNetInr: result.creatorNetInr });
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

  let chatCoinsCharged = 0;
  let chatFemaleInr = 0;
  if (conv.maleUserId === req.auth!.sub && parsed.data.kind !== 'gift') {
    const femaleRepliedCount = await prisma.message.count({
      where: { conversationId: convId, senderId: conv.femaleUserId },
    });
    // Female creator only earns once both male and female have started chatting (she has replied)
    if (femaleRepliedCount > 0) {
      const [pricingSetting, maleWallet] = await Promise.all([
        prisma.platformSetting.findUnique({ where: { key: 'servicePricing' } }),
        prisma.wallet.findUnique({ where: { userId: req.auth!.sub } }),
      ]);
      const sp = (pricingSetting?.value as Record<string, number> | null) ?? {};
      const chatCost = Number(sp.privateChatCoinsPerMin ?? 10);
      const femaleShare = Number(sp.privateChatFemaleInrPerMin ?? 5);
      if (chatCost > 0) {
        if (!maleWallet || maleWallet.coinsBalance < chatCost) {
          res.status(402).json({ error: `Insufficient coins (${chatCost} coins/min required for chat).` });
          return;
        }
        chatCoinsCharged = chatCost;
        chatFemaleInr = femaleShare;
      }
    }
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

  if (chatCoinsCharged > 0) {
    await prisma.$transaction([
      prisma.wallet.update({
        where: { userId: conv.maleUserId },
        data: { coinsBalance: { decrement: chatCoinsCharged } },
      }),
      prisma.wallet.update({
        where: { userId: conv.femaleUserId },
        data: { earningsInrBalance: { increment: chatFemaleInr } },
      }),
      prisma.transaction.create({
        data: {
          userId: conv.maleUserId,
          direction: 'debit',
          category: 'paid_chat',
          title: 'Private Chat',
          details: `${chatCoinsCharged} coins`,
          amountInr: 0,
          coins: chatCoinsCharged,
        },
      }),
      prisma.transaction.create({
        data: {
          userId: conv.femaleUserId,
          direction: 'credit',
          category: 'paid_chat',
          title: 'Private Chat Earning',
          details: 'Chat session share',
          amountInr: chatFemaleInr,
        },
      }),
    ]);
  }

  const recipientId = conv.maleUserId === req.auth!.sub ? conv.femaleUserId : conv.maleUserId;
  const recipientRole: 'male' | 'female' = conv.maleUserId === req.auth!.sub ? 'female' : 'male';
  const sender = await prisma.user.findUnique({
    where: { id: req.auth!.sub },
    select: { fullName: true },
  });
  const mediaUrl = msg.mediaKey ? await resolveKey(msg.mediaKey) : undefined;
  const messagePayload = {
    ...msg,
    mediaUrl,
    createdAt: msg.createdAt.toISOString(),
    timeLabel: msg.createdAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
  };
  const senderName = sender?.fullName || 'Member';
  const preview =
    parsed.data.kind === 'photo'
      ? 'Sent you a photo'
      : parsed.data.text.trim().slice(0, 80) || 'Sent you a message';
  void notifyUser(
    recipientId,
    recipientRole,
    `${senderName} messaged you`,
    preview,
    'message'
  );
  getIO()?.to(`user:${recipientId}`).emit('chat:message', {
    conversationId: convId,
    message: messagePayload,
  });

  res.status(201).json({ message: messagePayload });
});

appRouter.get('/calls/ice-servers', requireAuth('user'), (_req, res) => {
  const iceServers: Array<{ urls: string | string[]; username?: string; credential?: string }> = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
    {
      urls: ['turn:16.112.140.28:443?transport=tcp'],
      username: process.env.TURN_USERNAME || 'mingleturn',
      credential: process.env.TURN_CREDENTIAL || 'MingleTurn2027!',
    },
  ];
  const turnUrls = process.env.TURN_URLS?.split(',').map((u) => u.trim()).filter(Boolean);
  if (turnUrls && turnUrls.length > 0 && process.env.TURN_USERNAME && process.env.TURN_CREDENTIAL) {
    iceServers.push({
      urls: turnUrls,
      username: process.env.TURN_USERNAME,
      credential: process.env.TURN_CREDENTIAL,
    });
  }
  res.json({ iceServers });
});

appRouter.post('/random-connect/match', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    excludeIds: z.array(z.string()).default([]),
    mode: z.enum(['text', 'audio', 'video']).default('video'),
  });
  const parsed = schema.safeParse(req.body ?? {});
  const excludeIds = parsed.success ? parsed.data.excludeIds : [];
  const blocks = await prisma.block.findMany({
    where: { OR: [{ blockerId: req.auth!.sub }, { blockedUserId: req.auth!.sub }] },
    select: { blockerId: true, blockedUserId: true },
  });
  const blockedUserIds = new Set(blocks.flatMap((b) => [b.blockerId, b.blockedUserId]));

  const candidates = await prisma.femaleProfile.findMany({
    where: {
      verified: true,
      status: { in: ['online', 'live'] },
      id: { notIn: excludeIds },
      userId: { not: req.auth!.sub },
    },
    include: { availability: true },
  });

  const eligible = candidates.filter(
    (c) =>
      !blockedUserIds.has(c.userId) &&
      (c.availability?.allowRandom ?? true)
  );
  if (eligible.length === 0) {
    res.json({ creatorId: null });
    return;
  }
  const picked = eligible[Math.floor(Math.random() * eligible.length)];
  res.json({ creatorId: picked.id });
});

appRouter.post('/calls/start', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    creatorId: z.string().min(1).optional(),
    receiverUserId: z.string().min(1).optional(),
    type: z.enum(['voice', 'video', 'random']),
    mediaMode: z.enum(['audio', 'video']).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success || (!parsed.data.creatorId && !parsed.data.receiverUserId)) {
    res.status(400).json({ error: 'Invalid call request.' });
    return;
  }

  const [wallet, pricingSetting, caller, creator] = await Promise.all([
    prisma.wallet.findUnique({ where: { userId: req.auth!.sub } }),
    prisma.platformSetting.findUnique({ where: { key: 'servicePricing' } }),
    prisma.user.findUnique({
      where: { id: req.auth!.sub },
      select: { fullName: true, avatarKey: true, role: true },
    }),
    parsed.data.creatorId
      ? prisma.femaleProfile.findUnique({ where: { id: parsed.data.creatorId } })
      : Promise.resolve(null),
  ]);

  const sp = (pricingSetting?.value as Record<string, number> | null) ?? {};
  if (caller?.role !== 'male') {
    res.status(403).json({ error: 'Only male members can initiate calls.' });
    return;
  }
  const ratePerMin =
    parsed.data.type === 'video'
      ? Number(sp.videoCallCoinsPerMin ?? 80)
      : parsed.data.type === 'random'
        ? parsed.data.mediaMode === 'audio'
          ? Number(sp.randomAudioCoinsPerMin ?? 45)
          : Number(sp.randomVideoCoinsPerMin ?? 90)
        : Number(sp.audioCallCoinsPerMin ?? 40);

  if (caller?.role === 'male' && (!wallet || wallet.coinsBalance < ratePerMin) && (wallet?.freeTalkMinutes ?? 0) <= 0) {
    res.status(402).json({ error: `Insufficient coins (${ratePerMin} coins/min required). Please recharge.` });
    return;
  }

  let targetReceiverId = parsed.data.receiverUserId;
  if (parsed.data.creatorId) {
    if (!creator || creator.status === 'offline') {
      res.status(409).json({ error: 'Creator is currently offline.' });
      return;
    }
    if (creator.status === 'busy') {
      res.status(409).json({ error: 'Creator is currently busy in another call.' });
      return;
    }
    targetReceiverId = creator.userId;
  }
  if (!targetReceiverId) {
    res.status(404).json({ error: 'Call recipient not found.' });
    return;
  }

  const callerAvatar = await resolveKey(caller?.avatarKey);
  const callRec = await prisma.callRecord.create({
    data: {
      callerId: req.auth!.sub,
      receiverId: targetReceiverId,
      type: parsed.data.type,
      status: 'ringing',
      durationSec: 0,
      coinsOrInr: ratePerMin,
      isFemaleEarning: false,
    },
  });
  const callId = callRec.id;
  const incomingPayload = {
    id: callId,
    callerId: req.auth!.sub,
    callerName: caller?.fullName ?? 'Member',
    callerAvatar,
    receiverId: targetReceiverId,
    creatorId: creator?.id,
    type: parsed.data.type,
    ratePerMin,
    status: 'ringing',
    createdAt: callRec.createdAt.toISOString(),
  };

  if (creator) {
    await prisma.femaleProfile.update({ where: { id: creator.id }, data: { status: 'busy' } });
    getIO()?.emit('presence:update', { creatorId: creator.id, status: 'busy' });
  }
  getIO()?.to(`user:${targetReceiverId}`).emit('call:incoming', incomingPayload);
  res.json({ ok: true, callId, creatorId: creator?.id, receiverUserId: targetReceiverId, ratePerMin });
});

appRouter.get('/calls/incoming', requireAuth('user'), async (req: AuthedRequest, res) => {
  const cutoff = new Date(Date.now() - 30000);
  const rec = await prisma.callRecord.findFirst({
    where: {
      receiverId: req.auth!.sub,
      status: 'ringing',
      createdAt: { gt: cutoff },
    },
    orderBy: { createdAt: 'desc' },
  });
  if (!rec) {
    res.json({ incomingCall: null });
    return;
  }
  const caller = await prisma.user.findUnique({
    where: { id: rec.callerId },
    select: { fullName: true, avatarKey: true },
  });
  res.json({
    incomingCall: {
      id: rec.id,
      callerId: rec.callerId,
      callerName: caller?.fullName ?? 'Member',
      callerAvatar: await resolveKey(caller?.avatarKey),
      receiverId: rec.receiverId,
      type: rec.type,
      ratePerMin: rec.coinsOrInr,
      status: rec.status,
      createdAt: rec.createdAt.toISOString(),
    },
  });
});

appRouter.get('/calls/:callId/status', requireAuth('user'), async (req: AuthedRequest, res) => {
  const rec = await prisma.callRecord.findUnique({
    where: { id: String(req.params.callId) },
    select: { id: true, status: true, createdAt: true, callerId: true, receiverId: true, type: true },
  });
  if (rec && rec.status === 'ringing' && Date.now() - rec.createdAt.getTime() > 30000) {
    const updated = await prisma.callRecord.updateMany({
      where: { id: rec.id, status: 'ringing' },
      data: { status: 'missed' },
    });
    if (updated.count > 0) {
      const [creator, caller] = await Promise.all([
        prisma.femaleProfile.findUnique({ where: { userId: rec.receiverId } }),
        prisma.user.findUnique({ where: { id: rec.callerId }, select: { fullName: true } }),
      ]);
      if (creator && creator.status === 'busy') {
        await prisma.femaleProfile.update({ where: { id: creator.id }, data: { status: 'online' } });
        getIO()?.emit('presence:update', { creatorId: creator.id, status: 'online' });
      }
      if (creator) {
        const timeLabel = rec.createdAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
        void notifyUser(
          rec.receiverId,
          'female',
          'Missed Call',
          `${caller?.fullName || 'A member'} called you (${rec.type}) at ${timeLabel}.`,
          'call'
        );
      }
    }
    res.json({ status: 'missed' });
    return;
  }
  res.json({ status: rec?.status ?? 'ended' });
});

appRouter.post('/calls/:callId/answer', requireAuth('user'), async (req: AuthedRequest, res) => {
  const callId = String(req.params.callId);
  await prisma.callRecord.updateMany({
    where: { id: callId, receiverId: req.auth!.sub },
    data: { status: 'connected' },
  });
  const rec = await prisma.callRecord.findUnique({ where: { id: callId }, select: { callerId: true } });
  if (rec) {
    getIO()?.to(`user:${rec.callerId}`).emit('call:answered', { callId });
  }
  res.json({ ok: true });
});

appRouter.post('/calls/:callId/decline', requireAuth('user'), async (req: AuthedRequest, res) => {
  const callId = String(req.params.callId);
  const rec = await prisma.callRecord.findUnique({
    where: { id: callId },
    select: { callerId: true, receiverId: true, status: true, createdAt: true, type: true },
  });
  const changed = await prisma.callRecord.updateMany({
    where: { id: callId, status: 'ringing' },
    data: { status: req.auth!.sub === rec?.receiverId ? 'declined' : 'missed' },
  });
  if (rec) {
    getIO()?.to(`user:${rec.callerId}`).emit('call:declined', { callId });
    getIO()?.to(`user:${rec.receiverId}`).emit('call:declined', { callId });
    if (changed.count > 0 && req.auth!.sub === rec.callerId) {
      const [creator, caller] = await Promise.all([
        prisma.femaleProfile.findUnique({ where: { userId: rec.receiverId } }),
        prisma.user.findUnique({ where: { id: rec.callerId }, select: { fullName: true } }),
      ]);
      if (creator) {
        const timeLabel = rec.createdAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
        void notifyUser(
          rec.receiverId,
          'female',
          'Missed Call',
          `${caller?.fullName || 'A member'} called you (${rec.type}) at ${timeLabel}.`,
          'call'
        );
      }
    }
  }
  const creator = await prisma.femaleProfile.findUnique({ where: { userId: rec?.receiverId ?? req.auth!.sub } });
  if (creator) {
    await prisma.femaleProfile.update({ where: { id: creator.id }, data: { status: 'online' } });
    getIO()?.emit('presence:update', { creatorId: creator.id, status: 'online' });
  }
  res.json({ ok: true });
});

const callSignalQueues = new Map<string, Promise<void>>();

function enqueueCallSignalUpdate(callId: string, task: () => Promise<void>): Promise<void> {
  const prev = callSignalQueues.get(callId) ?? Promise.resolve();
  const next = prev.then(task, task).finally(() => {
    if (callSignalQueues.get(callId) === next) {
      callSignalQueues.delete(callId);
    }
  });
  callSignalQueues.set(callId, next);
  return next;
}

appRouter.post('/calls/:callId/signal', requireAuth('user'), async (req: AuthedRequest, res) => {
  const callId = String(req.params.callId);
  const schema = z.object({
    type: z.enum(['offer', 'answer', 'ice']),
    sdp: z.unknown().optional(),
    candidate: z.unknown().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid WebRTC signal payload.' });
    return;
  }

  let notFound = false;
  await enqueueCallSignalUpdate(callId, async () => {
    await prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<Array<{ callerId: string; signalData: unknown }>>`
        SELECT "callerId", "signalData" FROM "CallRecord" WHERE "id" = ${callId} FOR UPDATE
      `;
      const rec = rows[0];
      if (!rec) {
        notFound = true;
        return;
      }
      const isCaller = rec.callerId === req.auth!.sub;
      const sig = ((rec.signalData as Record<string, unknown> | null) ?? {}) as {
        offer?: unknown;
        answer?: unknown;
        callerIce?: unknown[];
        receiverIce?: unknown[];
      };
      const next = {
        offer: sig.offer ?? null,
        answer: sig.answer ?? null,
        callerIce: Array.isArray(sig.callerIce) ? [...sig.callerIce] : [],
        receiverIce: Array.isArray(sig.receiverIce) ? [...sig.receiverIce] : [],
      };
      if (parsed.data.type === 'offer') {
        next.offer = parsed.data.sdp ?? null;
      } else if (parsed.data.type === 'answer') {
        next.answer = parsed.data.sdp ?? null;
      } else if (parsed.data.type === 'ice' && parsed.data.candidate) {
        if (isCaller) next.callerIce.push(parsed.data.candidate);
        else next.receiverIce.push(parsed.data.candidate);
      }
      await tx.callRecord.update({
        where: { id: callId },
        data: { signalData: next as object },
      });
    });
  });

  if (notFound) {
    res.status(404).json({ error: 'Call not found.' });
    return;
  }
  res.json({ ok: true });
});

appRouter.get('/calls/:callId/signals', requireAuth('user'), async (req: AuthedRequest, res) => {
  const callId = String(req.params.callId);
  const rec = await prisma.callRecord.findUnique({
    where: { id: callId },
    select: { callerId: true, receiverId: true, signalData: true },
  });
  if (!rec) {
    res.json({ offer: null, answer: null, remoteIce: [] });
    return;
  }
  const isCaller = rec.callerId === req.auth!.sub;
  const sig = ((rec.signalData as Record<string, unknown> | null) ?? {}) as {
    offer?: unknown;
    answer?: unknown;
    callerIce?: unknown[];
    receiverIce?: unknown[];
  };
  res.json({
    offer: sig.offer ?? null,
    answer: sig.answer ?? null,
    remoteIce: isCaller
      ? Array.isArray(sig.receiverIce)
        ? sig.receiverIce
        : []
      : Array.isArray(sig.callerIce)
        ? sig.callerIce
        : [],
  });
});

appRouter.post('/calls/end', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    callId: z.string().optional(),
    creatorId: z.string().optional(),
    type: z.enum(['voice', 'video', 'random']),
    mediaMode: z.enum(['audio', 'video']).optional(),
    durationSec: z.coerce.number().int().min(0),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid call end payload.' });
    return;
  }

  const existingCall = parsed.data.callId
    ? await prisma.callRecord.findUnique({ where: { id: parsed.data.callId } })
    : null;

  const [creatorById, creatorFromCall, pricingSetting] = await Promise.all([
    parsed.data.creatorId
      ? prisma.femaleProfile.findUnique({ where: { id: parsed.data.creatorId } })
      : Promise.resolve(null),
    !parsed.data.creatorId && existingCall
      ? prisma.femaleProfile.findFirst({
          where: { userId: { in: [existingCall.callerId, existingCall.receiverId] } },
        })
      : Promise.resolve(null),
    prisma.platformSetting.findUnique({ where: { key: 'servicePricing' } }),
  ]);

  const creator = creatorById ?? creatorFromCall;
  const maleUserId =
    existingCall && creator
      ? existingCall.callerId === creator.userId
        ? existingCall.receiverId
        : existingCall.callerId
      : req.auth!.sub;

  const [callerWallet, callerUser] = await Promise.all([
    prisma.wallet.findUnique({ where: { userId: maleUserId } }),
    prisma.user.findUnique({ where: { id: maleUserId }, select: { fullName: true } }),
  ]);

  if (existingCall && (existingCall.status === 'completed' || existingCall.status === 'missed')) {
    if (creator) {
      await prisma.femaleProfile.update({ where: { id: creator.id }, data: { status: 'online' } });
      getIO()?.emit('presence:update', { creatorId: creator.id, status: 'online' });
    }
    res.json({ ok: true, alreadyEnded: true });
    return;
  }

  if (creator) {
    const sp = (pricingSetting?.value as Record<string, number> | null) ?? {};
    const maleCoinsPerMin =
      parsed.data.type === 'video'
        ? Number(sp.videoCallCoinsPerMin ?? 80)
        : parsed.data.type === 'random'
          ? parsed.data.mediaMode === 'audio'
            ? Number(sp.randomAudioCoinsPerMin ?? 45)
            : Number(sp.randomVideoCoinsPerMin ?? 90)
          : Number(sp.audioCallCoinsPerMin ?? 40);
    const femaleInrPerMin =
      parsed.data.type === 'video'
        ? Number(sp.videoCallFemaleInrPerMin ?? 36)
        : parsed.data.type === 'random'
          ? parsed.data.mediaMode === 'audio'
            ? Number(sp.randomAudioFemaleInrPerMin ?? 20)
            : Number(sp.randomVideoFemaleInrPerMin ?? 40)
          : Number(sp.audioCallFemaleInrPerMin ?? 18);

    const minsBilled = parsed.data.durationSec > 2 ? Math.max(1, Math.ceil(parsed.data.durationSec / 60)) : 0;
    const rawCoins = minsBilled * maleCoinsPerMin;
    const coinsCharged = Math.min(rawCoins, callerWallet?.coinsBalance ?? 0);

    // Duration-based female payout rule: <30s => 0, 30s..80s => half-min, >80s => full rate
    let femaleEarnedInr = 0;
    if (parsed.data.durationSec >= 30 && parsed.data.durationSec <= 80) {
      femaleEarnedInr = Math.round(femaleInrPerMin * 0.5);
    } else if (parsed.data.durationSec > 80) {
      femaleEarnedInr = Math.ceil(parsed.data.durationSec / 60) * femaleInrPerMin;
    }

    const category = parsed.data.type === 'voice' ? 'voice_call' : 'video_call';
    await prisma.$transaction(async (tx) => {
      await tx.femaleProfile.update({ where: { id: creator.id }, data: { status: 'online' } });
      const finalStatus = parsed.data.durationSec > 2 ? 'completed' : 'missed';
      if (parsed.data.callId) {
        await tx.callRecord.upsert({
          where: { id: parsed.data.callId },
          update: {
            status: finalStatus,
            durationSec: parsed.data.durationSec,
            coinsOrInr: coinsCharged,
            isFemaleEarning: femaleEarnedInr > 0,
          },
          create: {
            callerId: maleUserId,
            receiverId: creator.userId,
            type: parsed.data.type,
            status: finalStatus,
            durationSec: parsed.data.durationSec,
            coinsOrInr: coinsCharged,
            isFemaleEarning: femaleEarnedInr > 0,
          },
        });
      } else {
        await tx.callRecord.create({
          data: {
            callerId: maleUserId,
            receiverId: creator.userId,
            type: parsed.data.type,
            status: finalStatus,
            durationSec: parsed.data.durationSec,
            coinsOrInr: coinsCharged,
            isFemaleEarning: femaleEarnedInr > 0,
          },
        });
      }
      if (coinsCharged > 0 && maleUserId !== creator.userId) {
        await tx.wallet.update({
          where: { userId: maleUserId },
          data: { coinsBalance: { decrement: coinsCharged } },
        });
        await tx.transaction.create({
          data: {
            userId: maleUserId,
            direction: 'debit',
            category,
            title: `${parsed.data.type === 'voice' ? 'Audio' : 'Video'} Call (${creator.name})`,
            details: `${minsBilled} min @ ${maleCoinsPerMin} coins/min`,
            amountInr: 0,
            coins: coinsCharged,
            durationMins: minsBilled,
            counterpartyName: creator.name,
          },
        });
      }
      if (femaleEarnedInr > 0) {
        await tx.wallet.update({
          where: { userId: creator.userId },
          data: { earningsInrBalance: { increment: femaleEarnedInr } },
        });
        await tx.transaction.create({
          data: {
            userId: creator.userId,
            direction: 'credit',
            category,
            title: `${parsed.data.type === 'voice' ? 'Audio' : 'Video'} Call Earning`,
            details: `${Math.floor(parsed.data.durationSec / 60)}m ${parsed.data.durationSec % 60}s`,
            amountInr: femaleEarnedInr,
            durationMins: minsBilled,
            counterpartyName: callerUser?.fullName ?? 'Member',
          },
        });
      }
    });
    getIO()?.emit('presence:update', { creatorId: creator.id, status: 'online' });
  } else if (parsed.data.callId) {
    const finalStatus = parsed.data.durationSec > 2 ? 'completed' : 'missed';
    await prisma.callRecord.updateMany({
      where: { id: parsed.data.callId },
      data: { status: finalStatus, durationSec: parsed.data.durationSec },
    });
  }
  if (existingCall) {
    getIO()?.to(`user:${existingCall.callerId}`).emit('call:ended', { callId: existingCall.id });
    getIO()?.to(`user:${existingCall.receiverId}`).emit('call:ended', { callId: existingCall.id });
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
      userRole: user?.role ?? 'male',
      ...parsed.data,
    },
  });
  res.status(201).json({ ticket });
});

appRouter.post('/creators/:id/rate', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    stars: z.coerce.number().int().min(1).max(5),
    comment: z.string().trim().max(500).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
    return;
  }
  const [creator, reviewer] = await Promise.all([
    prisma.femaleProfile.findUnique({ where: { id: String(req.params.id) } }),
    prisma.user.findUnique({ where: { id: req.auth!.sub }, select: { fullName: true } }),
  ]);
  if (!creator) {
    res.status(404).json({ error: 'Creator not found.' });
    return;
  }
  const nextCount = creator.ratingsCount + 1;
  const nextRating = Number(((creator.rating * creator.ratingsCount + parsed.data.stars) / nextCount).toFixed(2));
  const [updated] = await prisma.$transaction([
    prisma.femaleProfile.update({
      where: { id: creator.id },
      data: { rating: nextRating, ratingsCount: nextCount },
    }),
    prisma.review.create({
      data: {
        creatorId: creator.id,
        reviewerId: req.auth!.sub,
        reviewerName: reviewer?.fullName ?? 'Member',
        stars: parsed.data.stars,
        comment: parsed.data.comment || null,
      },
    }),
  ]);
  res.json({ ok: true, rating: updated.rating, ratingsCount: updated.ratingsCount });
});

appRouter.patch('/creators/me/rates', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    videoCallCoinsPerMin: z.coerce.number().int().min(0).optional(),
    voiceCallCoinsPerMin: z.coerce.number().int().min(0).optional(),
    privateRoomCoinsPerMin: z.coerce.number().int().min(0).optional(),
    videoSessionPriceInr: z.coerce.number().int().min(100).optional(),
    topicTags: z.array(z.string()).optional(),
    languages: z.array(z.string()).optional(),
    interests: z.array(z.string()).optional(),
    aboutMe: z.string().max(500).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid creator rates payload.' });
    return;
  }
  const updated = await prisma.femaleProfile.update({
    where: { userId: req.auth!.sub },
    data: parsed.data,
  });
  res.json({ ok: true, creator: updated });
});

appRouter.post('/creators/me/fan-room', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({ activated: z.boolean().default(true) });
  const parsed = schema.safeParse(req.body);
  const activated = parsed.success ? parsed.data.activated : true;
  const updated = await prisma.femaleProfile.update({
    where: { userId: req.auth!.sub },
    data: { fanRoomActivated: activated },
  });
  res.json({ ok: true, fanRoomActivated: updated.fanRoomActivated });
});

appRouter.put('/creators/me/bank-details', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    accountHolderName: z.string().trim().min(2).max(120).optional(),
    upiId: z.string().trim().max(120).optional(),
    bankAccountNumber: z.string().trim().max(40).optional(),
    ifscCode: z.string().trim().max(20).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid bank details payload.' });
    return;
  }
  const updated = await prisma.femaleProfile.update({
    where: { userId: req.auth!.sub },
    data: parsed.data,
  });
  res.json({
    ok: true,
    upiId: updated.upiId,
    bankAccountNumber: updated.bankAccountNumber,
    ifscCode: updated.ifscCode,
    accountHolderName: updated.accountHolderName,
  });
});

appRouter.put('/availability', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    isAvailable: z.boolean().optional(),
    selectedDate: z.string().optional(),
    timeWindow: z.string().optional(),
    location: z.string().optional(),
    pricePerSessionInr: z.coerce.number().int().min(100).optional(),
    pricePresets: z.array(z.coerce.number().int().min(100)).optional(),
    allowChat: z.boolean().optional(),
    allowAudio: z.boolean().optional(),
    allowVideo: z.boolean().optional(),
    allowRandom: z.boolean().optional(),
    allowGroup: z.boolean().optional(),
    quietHoursStart: z.string().optional(),
    quietHoursEnd: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid availability payload.' });
    return;
  }
  const creator = await prisma.femaleProfile.findUnique({ where: { userId: req.auth!.sub } });
  if (!creator) {
    res.status(404).json({ error: 'Creator profile not found.' });
    return;
  }
  const availability = await prisma.availability.upsert({
    where: { creatorId: creator.id },
    update: parsed.data,
    create: { creatorId: creator.id, ...parsed.data },
  });
  res.json({ ok: true, availability });
});

appRouter.post('/subscriptions/cancel', requireAuth('user'), async (req: AuthedRequest, res) => {
  await prisma.$transaction([
    prisma.subscription.updateMany({
      where: { userId: req.auth!.sub, status: 'active' },
      data: { status: 'cancelled' },
    }),
    prisma.user.update({
      where: { id: req.auth!.sub },
      data: { planTier: 'free' },
    }),
  ]);
  res.json({ ok: true });
});

appRouter.post('/coins/recharge', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    packId: z.string().min(1).optional(),
    coins: z.coerce.number().int().min(1).optional(),
    bonusCoins: z.coerce.number().int().min(0).optional(),
    priceInr: z.coerce.number().int().min(1).optional(),
    gatewayOrderId: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success || (!parsed.data.packId && (!parsed.data.coins || !parsed.data.priceInr))) {
    res.status(400).json({ error: 'Invalid coin pack recharge request.' });
    return;
  }
  const pack = parsed.data.packId
    ? await prisma.coinPack.findUnique({ where: { id: parsed.data.packId } })
    : await prisma.coinPack.findFirst({
        where: { coins: parsed.data.coins, priceInr: parsed.data.priceInr },
      });
  if (!pack) {
    res.status(404).json({ error: 'Coin pack not found.' });
    return;
  }
  const totalCoins = pack.coins + pack.bonusCoins;
  const bonusRewards = Math.round(pack.bonusCoins / 2);
  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.wallet.upsert({
      where: { userId: req.auth!.sub },
      update: {
        coinsBalance: { increment: totalCoins },
        rewardsPoints: { increment: bonusRewards },
      },
      create: {
        userId: req.auth!.sub,
        coinsBalance: totalCoins,
        earningsInrBalance: 0,
        rewardsPoints: bonusRewards,
        freeTalkMinutes: 0,
      },
    });
    const createdTx = await tx.transaction.create({
      data: {
        userId: req.auth!.sub,
        direction: 'credit',
        category: 'coin_recharge',
        title: 'Coin Pack Recharge',
        details: `${pack.coins} + ${pack.bonusCoins} bonus coins`,
        amountInr: pack.priceInr,
        coins: totalCoins,
        gatewayOrderId: parsed.data.gatewayOrderId,
      },
    });
    return { wallet: updated, transaction: createdTx };
  });
  res.json({
    ok: true,
    coinsBalance: result.wallet.coinsBalance,
    rewardsPoints: result.wallet.rewardsPoints,
    transaction: {
      ...result.transaction,
      createdAt: result.transaction.createdAt.toISOString(),
      dateLabel: result.transaction.createdAt.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
    },
  });
});

appRouter.post('/rewards/daily-checkin', requireAuth('user'), async (req: AuthedRequest, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const [wallet, cfgSetting] = await Promise.all([
    prisma.wallet.findUnique({ where: { userId: req.auth!.sub } }),
    prisma.platformSetting.findUnique({ where: { key: 'freeCoinsConfig' } }),
  ]);
  if (!wallet) {
    res.status(404).json({ error: 'Wallet not found.' });
    return;
  }
  if (wallet.lastDailyCheckIn === today) {
    res.status(409).json({ error: 'Daily check-in already claimed today.' });
    return;
  }
  const cfg = (cfgSetting?.value as { dailyCheckInCoins?: number } | null) ?? {};
  const bonus = cfg.dailyCheckInCoins ?? 15;
  const updated = await prisma.wallet.update({
    where: { userId: req.auth!.sub },
    data: {
      coinsBalance: { increment: bonus },
      rewardsPoints: { increment: 10 },
      lastDailyCheckIn: today,
    },
  });
  res.json({ ok: true, coinsBalance: updated.coinsBalance, lastDailyCheckIn: today, bonus });
});

appRouter.post('/conversations', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({ partnerUserId: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Partner user ID required.' });
    return;
  }
  const me = await prisma.user.findUnique({ where: { id: req.auth!.sub } });
  if (!me) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  const maleUserId = me.role === 'male' ? me.id : parsed.data.partnerUserId;
  const femaleUserId = me.role === 'female' ? me.id : parsed.data.partnerUserId;
  const conv = await prisma.conversation.upsert({
    where: { maleUserId_femaleUserId: { maleUserId, femaleUserId } },
    update: {},
    create: { maleUserId, femaleUserId },
  });
  res.json({ conversationId: conv.id });
});

appRouter.post('/conversations/read-all', requireAuth('user'), async (req: AuthedRequest, res) => {
  const uid = req.auth!.sub;
  const convs = await prisma.conversation.findMany({
    where: { OR: [{ maleUserId: uid }, { femaleUserId: uid }] },
    select: { id: true },
  });
  const convIds = convs.map((c) => c.id);
  if (convIds.length > 0) {
    await prisma.message.updateMany({
      where: { conversationId: { in: convIds }, senderId: { not: uid }, read: false },
      data: { read: true },
    });
  }
  res.json({ ok: true });
});

appRouter.post('/conversations/:id/read', requireAuth('user'), async (req: AuthedRequest, res) => {
  await prisma.message.updateMany({
    where: { conversationId: String(req.params.id), senderId: { not: req.auth!.sub }, read: false },
    data: { read: true },
  });
  res.json({ ok: true });
});

appRouter.post('/live/start', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    title: z.string().trim().min(2).max(120),
    category: z.string().default('Trending'),
    topicTags: z.array(z.string()).default(['Live', 'Chat']),
    pinnedNote: z.string().max(240).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid live stream payload.' });
    return;
  }
  const creator = await prisma.femaleProfile.findUnique({ where: { userId: req.auth!.sub } });
  if (!creator) {
    res.status(403).json({ error: 'Creator profile required to go live.' });
    return;
  }
  const session = await prisma.liveSession.create({
    data: {
      hostId: creator.id,
      title: parsed.data.title,
      category: parsed.data.category,
      topicTags: parsed.data.topicTags,
      pinnedNote: parsed.data.pinnedNote,
      isLive: true,
    },
  });
  await prisma.femaleProfile.update({ where: { id: creator.id }, data: { status: 'busy' } });
  getIO()?.emit('presence:update', { creatorId: creator.id, status: 'busy' });
  void notifyFollowersOfCreator(
    creator.id,
    `${creator.name} started a Live Stream!`,
    `${creator.name} is live now: "${session.title}". Tap to join!`,
    'live'
  );
  res.status(201).json({ session });
});

appRouter.post('/live/:id/end', requireAuth('user'), async (req: AuthedRequest, res) => {
  const sessionId = String(req.params.id);
  const creator = await prisma.femaleProfile.findUnique({ where: { userId: req.auth!.sub } });
  if (!creator) {
    res.status(403).json({ error: 'Creator profile required.' });
    return;
  }
  await prisma.liveSession.updateMany({
    where: { id: sessionId, hostId: creator.id },
    data: { isLive: false, endedAt: new Date() },
  });
  await prisma.femaleProfile.update({ where: { id: creator.id }, data: { status: 'online' } });
  getIO()?.emit('presence:update', { creatorId: creator.id, status: 'online' });
  res.json({ ok: true });
});

appRouter.patch('/live/:id/pinned-note', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    pinnedNote: z.string().max(240).nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid pinned note payload.' });
    return;
  }
  const sessionId = String(req.params.id);
  const creator = await prisma.femaleProfile.findUnique({ where: { userId: req.auth!.sub } });
  if (!creator) {
    res.status(403).json({ error: 'Creator profile required.' });
    return;
  }
  const nextNote = parsed.data.pinnedNote?.trim() || null;
  await prisma.liveSession.updateMany({
    where: { id: sessionId, hostId: creator.id },
    data: { pinnedNote: nextNote },
  });
  getIO()?.to(`live:${sessionId}`).emit('live:pinned_note', {
    sessionId,
    pinnedNote: nextNote,
  });
  res.json({ ok: true, pinnedNote: nextNote });
});

appRouter.post('/live/:id/comment', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({ text: z.string().trim().min(1).max(300) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Comment text required.' });
    return;
  }
  const user = await prisma.user.findUnique({ where: { id: req.auth!.sub } });
  const comment = await prisma.liveComment.create({
    data: {
      sessionId: String(req.params.id),
      userId: req.auth!.sub,
      userName: user?.fullName ?? 'Member',
      text: parsed.data.text,
      isVip: user?.planTier === 'diamond' || user?.planTier === 'premium',
    },
  });
  getIO()?.to(`live:${req.params.id}`).emit('live:comment', {
    ...comment,
    sessionId: String(req.params.id),
    badge: comment.isVip ? 'VIP' : undefined,
  });
  res.status(201).json({ comment });
});

interface LiveRtcViewerState {
  lastSeen: number;
  offer: unknown;
  answer: unknown;
  hostIce: unknown[];
  viewerIce: unknown[];
}

interface LiveRtcRoomState {
  viewers: Record<string, LiveRtcViewerState>;
}

async function readLiveRtcState(sessionId: string): Promise<LiveRtcRoomState> {
  const raw = await kvGet(`live:rtc:${sessionId}`);
  if (!raw) return { viewers: {} };
  try {
    const parsed = JSON.parse(raw) as LiveRtcRoomState;
    return { viewers: parsed?.viewers ?? {} };
  } catch {
    return { viewers: {} };
  }
}

async function writeLiveRtcState(sessionId: string, state: LiveRtcRoomState): Promise<void> {
  await kvSet(`live:rtc:${sessionId}`, JSON.stringify(state), 7200);
}

appRouter.post('/live/:id/viewer-join', requireAuth('user'), async (req: AuthedRequest, res) => {
  const sessionId = String(req.params.id);
  const viewerId = req.auth!.sub;
  const rtcState = await readLiveRtcState(sessionId);
  const existing = rtcState.viewers[viewerId];
  rtcState.viewers[viewerId] = {
    lastSeen: Date.now(),
    offer: existing?.offer ?? null,
    answer: existing?.answer ?? null,
    hostIce: Array.isArray(existing?.hostIce) ? existing.hostIce : [],
    viewerIce: Array.isArray(existing?.viewerIce) ? existing.viewerIce : [],
  };
  const now = Date.now();
  for (const [k, v] of Object.entries(rtcState.viewers)) {
    if (now - v.lastSeen > 30000) delete rtcState.viewers[k];
  }
  await writeLiveRtcState(sessionId, rtcState);
  const viewersCount = Object.keys(rtcState.viewers).length;
  await prisma.liveSession.updateMany({ where: { id: sessionId }, data: { viewersCount } });
  res.json({ ok: true, viewersCount });
});

appRouter.post('/live/:id/viewer-leave', requireAuth('user'), async (req: AuthedRequest, res) => {
  const sessionId = String(req.params.id);
  const viewerId = req.auth!.sub;
  const rtcState = await readLiveRtcState(sessionId);
  delete rtcState.viewers[viewerId];
  await writeLiveRtcState(sessionId, rtcState);
  const viewersCount = Object.keys(rtcState.viewers).length;
  await prisma.liveSession.updateMany({ where: { id: sessionId }, data: { viewersCount } });
  res.json({ ok: true, viewersCount });
});

appRouter.post('/live/:id/signal', requireAuth('user'), async (req: AuthedRequest, res) => {
  const sessionId = String(req.params.id);
  const schema = z.object({
    targetUserId: z.string().optional(),
    type: z.enum(['offer', 'answer', 'ice']),
    sdp: z.unknown().optional(),
    candidate: z.unknown().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid live signal payload.' });
    return;
  }
  const session = await prisma.liveSession.findUnique({
    where: { id: sessionId },
    include: { host: { select: { userId: true } } },
  });
  if (!session) {
    res.status(404).json({ error: 'Live session not found.' });
    return;
  }
  const isHost = session.host.userId === req.auth!.sub;
  const viewerId = isHost ? parsed.data.targetUserId : req.auth!.sub;
  if (!viewerId) {
    res.status(400).json({ error: 'targetUserId is required for host signals.' });
    return;
  }
  const rtcState = await readLiveRtcState(sessionId);
  const entry: LiveRtcViewerState = rtcState.viewers[viewerId] ?? {
    lastSeen: Date.now(),
    offer: null,
    answer: null,
    hostIce: [],
    viewerIce: [],
  };
  if (isHost) {
    if (parsed.data.type === 'offer') {
      entry.offer = parsed.data.sdp ?? null;
      entry.answer = null;
      entry.hostIce = [];
      entry.viewerIce = [];
    } else if (parsed.data.type === 'ice' && parsed.data.candidate) {
      entry.hostIce.push(parsed.data.candidate);
    }
  } else {
    entry.lastSeen = Date.now();
    if (parsed.data.type === 'answer') {
      entry.answer = parsed.data.sdp ?? null;
    } else if (parsed.data.type === 'ice' && parsed.data.candidate) {
      entry.viewerIce.push(parsed.data.candidate);
    }
  }
  rtcState.viewers[viewerId] = entry;
  await writeLiveRtcState(sessionId, rtcState);
  res.json({ ok: true });
});

appRouter.get('/live/:id/signals', requireAuth('user'), async (req: AuthedRequest, res) => {
  const sessionId = String(req.params.id);
  const session = await prisma.liveSession.findUnique({
    where: { id: sessionId },
    include: {
      host: { select: { userId: true } },
      comments: { orderBy: { createdAt: 'asc' }, take: 25 },
    },
  });
  if (!session) {
    res.json({ isLive: false, viewersCount: 0 });
    return;
  }
  const rtcState = await readLiveRtcState(sessionId);
  const now = Date.now();
  for (const [k, v] of Object.entries(rtcState.viewers)) {
    if (now - v.lastSeen > 30000) delete rtcState.viewers[k];
  }
  const isHost = session.host.userId === req.auth!.sub;
  if (isHost) {
    await writeLiveRtcState(sessionId, rtcState);
    const viewersCount = Object.keys(rtcState.viewers).length;
    res.json({
      isLive: session.isLive,
      viewersCount,
      viewerIds: Object.keys(rtcState.viewers),
      viewers: rtcState.viewers,
      comments: session.comments.map((c) => ({
        id: c.id,
        userId: c.userId,
        userName: c.userName,
        text: c.text,
        badge: c.isVip ? 'VIP' : undefined,
        createdAt: c.createdAt.toISOString(),
      })),
    });
    return;
  }

  const viewerId = req.auth!.sub;
  const entry: LiveRtcViewerState = rtcState.viewers[viewerId] ?? {
    lastSeen: now,
    offer: null,
    answer: null,
    hostIce: [],
    viewerIce: [],
  };
  entry.lastSeen = now;
  rtcState.viewers[viewerId] = entry;
  await writeLiveRtcState(sessionId, rtcState);
  const viewersCount = Object.keys(rtcState.viewers).length;

  res.json({
    isLive: session.isLive,
    viewersCount,
    pinnedNote: session.pinnedNote,
    offer: entry.offer,
    hostIce: entry.hostIce,
    comments: session.comments.map((c) => ({
      id: c.id,
      userId: c.userId,
      userName: c.userName,
      text: c.text,
      badge: c.isVip ? 'VIP' : undefined,
      createdAt: c.createdAt.toISOString(),
    })),
  });
});

interface GroupParticipantItem {
  userId: string;
  name: string;
  initial: string;
  avatar?: string;
  role: 'Host' | 'Speaker' | 'Listener';
  muted: boolean;
}

interface GroupSpeakerRequestItem {
  userId: string;
  name: string;
  initial: string;
  requestedAt: string;
}

interface GroupMessageItem {
  id: string;
  userId: string;
  userName: string;
  text: string;
  createdAt: string;
}

async function serializeGroupRoom(room: {
  id: string;
  title: string;
  description: string;
  hostId: string;
  hostName: string;
  hostAvatarKey: string | null;
  category: string;
  language: string;
  mode: string;
  visibility: string;
  participantsCount: number;
  maxParticipants: number;
  coinsPerMin: number;
  isLive: boolean;
  locked: boolean;
  speakerRequestIds: string[];
  participants: unknown;
  speakerRequests: unknown;
  messages: unknown;
  roomIncomeInr: number;
  giftIncomeInr: number;
  durationSeconds: number;
  createdAt: Date;
}) {
  return {
    ...room,
    hostAvatar: await resolveKey(room.hostAvatarKey),
    participants: Array.isArray(room.participants) ? (room.participants as GroupParticipantItem[]) : [],
    speakerRequests: Array.isArray(room.speakerRequests) ? (room.speakerRequests as GroupSpeakerRequestItem[]) : [],
    messages: Array.isArray(room.messages) ? (room.messages as GroupMessageItem[]) : [],
    createdAt: room.createdAt.toISOString(),
  };
}

appRouter.post('/group-rooms', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    title: z.string().trim().min(2).max(100),
    description: z.string().trim().max(240).optional(),
    category: z.string().default('General'),
    language: z.string().default('English'),
    mode: z.enum(['audio', 'video']).default('audio'),
    visibility: z.enum(['public', 'private']).default('public'),
    coinsPerMin: z.coerce.number().int().min(0).default(0),
    maxParticipants: z.coerce.number().int().min(2).max(100).default(25),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid group room payload.' });
    return;
  }
  const user = await prisma.user.findUnique({ where: { id: req.auth!.sub } });
  if (!user || user.role !== 'female') {
    res.status(403).json({ error: 'Only female creators can host group rooms.' });
    return;
  }
  const creator = await prisma.femaleProfile.findUnique({ where: { userId: user.id } });
  if (!creator || (!creator.verified && user.verificationStatus !== 'verified')) {
    res.status(403).json({ error: 'Your creator profile must be approved before hosting group rooms.' });
    return;
  }
  const hostAvatar = await resolveKey(user.avatarKey);
  const hostParticipant: GroupParticipantItem = {
    userId: user.id,
    name: user.fullName,
    initial: (user.fullName || 'H')[0].toUpperCase(),
    avatar: hostAvatar,
    role: 'Host',
    muted: false,
  };
  const room = await prisma.groupRoom.create({
    data: {
      title: parsed.data.title,
      description: parsed.data.description?.trim() || 'Friendly conversation',
      category: parsed.data.category,
      language: parsed.data.language,
      mode: parsed.data.mode,
      visibility: parsed.data.visibility,
      coinsPerMin: parsed.data.coinsPerMin,
      maxParticipants: parsed.data.maxParticipants,
      hostId: req.auth!.sub,
      hostName: user.fullName,
      hostAvatarKey: user.avatarKey,
      participantsCount: 1,
      participants: [hostParticipant] as unknown as object,
      speakerRequests: [] as unknown as object,
      messages: [] as unknown as object,
    },
  });
  await prisma.femaleProfile.update({ where: { id: creator.id }, data: { status: 'busy' } });
  getIO()?.emit('presence:update', { creatorId: creator.id, status: 'busy' });
  const serialized = await serializeGroupRoom(room);
  getIO()?.emit('group:updated', { room: serialized });
  res.status(201).json({ room: serialized });
});

appRouter.post('/group-rooms/:id/action', requireAuth('user'), async (req: AuthedRequest, res) => {
  const roomId = String(req.params.id);
  const schema = z.object({
    action: z.enum([
      'join',
      'leave',
      'request-speak',
      'approve-speaker',
      'decline-speaker',
      'mute',
      'remove',
      'toggle-lock',
      'update-capacity',
      'end',
      'chat',
    ]),
    targetUserId: z.string().optional(),
    capacity: z.coerce.number().int().optional(),
    text: z.string().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid group room action.' });
    return;
  }
  const { action, targetUserId, capacity, text } = parsed.data;
  const [room, actor] = await Promise.all([
    prisma.groupRoom.findUnique({ where: { id: roomId } }),
    prisma.user.findUnique({ where: { id: req.auth!.sub } }),
  ]);
  if (!room || !actor) {
    res.status(404).json({ error: 'Group room not found.' });
    return;
  }

  let participants: GroupParticipantItem[] = Array.isArray(room.participants)
    ? [...(room.participants as unknown as GroupParticipantItem[])]
    : [];
  let speakerRequests: GroupSpeakerRequestItem[] = Array.isArray(room.speakerRequests)
    ? [...(room.speakerRequests as unknown as GroupSpeakerRequestItem[])]
    : [];
  let speakerRequestIds = [...room.speakerRequestIds];
  let messages: GroupMessageItem[] = Array.isArray(room.messages)
    ? [...(room.messages as unknown as GroupMessageItem[])]
    : [];
  let locked = room.locked;
  let maxParticipants = room.maxParticipants;
  let isLive = room.isLive;

  const isHost = room.hostId === actor.id;

  if (action === 'join') {
    if (!room.isLive) {
      res.status(410).json({ error: 'This group room has ended.' });
      return;
    }
    if (room.locked && !isHost) {
      res.status(403).json({ error: 'Room is locked by host.' });
      return;
    }
    if (participants.length >= room.maxParticipants && !participants.some((p) => p.userId === actor.id)) {
      res.status(409).json({ error: 'Room is at full capacity.' });
      return;
    }
    if (!participants.some((p) => p.userId === actor.id)) {
      const avatar = await resolveKey(actor.avatarKey);
      participants.push({
        userId: actor.id,
        name: actor.fullName,
        initial: (actor.fullName || 'M')[0].toUpperCase(),
        avatar,
        role: isHost ? 'Host' : 'Listener',
        muted: !isHost,
      });
    }
  } else if (action === 'leave') {
    participants = participants.filter((p) => p.userId !== actor.id);
    speakerRequests = speakerRequests.filter((r) => r.userId !== actor.id);
    speakerRequestIds = speakerRequestIds.filter((id) => id !== actor.id);
  } else if (action === 'request-speak') {
    if (!speakerRequests.some((r) => r.userId === actor.id)) {
      speakerRequests.push({
        userId: actor.id,
        name: actor.fullName,
        initial: (actor.fullName || 'M')[0].toUpperCase(),
        requestedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      });
    }
    if (!speakerRequestIds.includes(actor.id)) {
      speakerRequestIds.push(actor.id);
    }
  } else if (action === 'approve-speaker' && targetUserId) {
    if (!isHost) {
      res.status(403).json({ error: 'Only host can approve speakers.' });
      return;
    }
    speakerRequests = speakerRequests.filter((r) => r.userId !== targetUserId);
    speakerRequestIds = speakerRequestIds.filter((id) => id !== targetUserId);
    const p = participants.find((x) => x.userId === targetUserId);
    if (p) {
      p.role = 'Speaker';
      p.muted = false;
    }
  } else if (action === 'decline-speaker' && targetUserId) {
    if (!isHost) {
      res.status(403).json({ error: 'Only host can decline speakers.' });
      return;
    }
    speakerRequests = speakerRequests.filter((r) => r.userId !== targetUserId);
    speakerRequestIds = speakerRequestIds.filter((id) => id !== targetUserId);
  } else if (action === 'mute') {
    const uid = targetUserId || actor.id;
    if (!isHost && uid !== actor.id) {
      res.status(403).json({ error: 'Only host can mute other participants.' });
      return;
    }
    const p = participants.find((x) => x.userId === uid);
    if (p) p.muted = !p.muted;
  } else if (action === 'remove' && targetUserId) {
    if (!isHost) {
      res.status(403).json({ error: 'Only host can remove participants.' });
      return;
    }
    participants = participants.filter((x) => x.userId !== targetUserId);
    speakerRequests = speakerRequests.filter((r) => r.userId !== targetUserId);
    speakerRequestIds = speakerRequestIds.filter((id) => id !== targetUserId);
  } else if (action === 'toggle-lock') {
    if (!isHost) {
      res.status(403).json({ error: 'Only host can lock/unlock room.' });
      return;
    }
    locked = !locked;
  } else if (action === 'update-capacity') {
    if (!isHost) {
      res.status(403).json({ error: 'Only host can update room capacity.' });
      return;
    }
    maxParticipants = Math.max(participants.length, Math.min(100, Math.round(Number(capacity) || maxParticipants)));
  } else if (action === 'end') {
    if (!isHost) {
      res.status(403).json({ error: 'Only host can end the room.' });
      return;
    }
    isLive = false;
    const hostCreator = await prisma.femaleProfile.findUnique({ where: { userId: room.hostId } });
    if (hostCreator) {
      await prisma.femaleProfile.update({ where: { id: hostCreator.id }, data: { status: 'online' } });
      getIO()?.emit('presence:update', { creatorId: hostCreator.id, status: 'online' });
    }
  } else if (action === 'chat' && text?.trim()) {
    messages.push({
      id: `gm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: actor.id,
      userName: actor.fullName,
      text: text.trim().slice(0, 300),
      createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    });
    if (messages.length > 100) {
      messages = messages.slice(-100);
    }
  }

  const updated = await prisma.groupRoom.update({
    where: { id: roomId },
    data: {
      participants: participants as unknown as object,
      participantsCount: Math.max(isLive ? 1 : 0, participants.length),
      speakerRequests: speakerRequests as unknown as object,
      speakerRequestIds,
      messages: messages as unknown as object,
      locked,
      maxParticipants,
      isLive,
    },
  });

  const serialized = await serializeGroupRoom(updated);
  getIO()?.emit('group:updated', { room: serialized });
  res.json({ room: serialized });
});

appRouter.post('/group-rooms/:id/bill', requireAuth('user'), async (req: AuthedRequest, res) => {
  const roomId = String(req.params.id);
  const seconds = Math.max(0, Math.round(Number(req.body?.seconds) || 0));
  const room = await prisma.groupRoom.findUnique({ where: { id: roomId } });
  const [user, maleWallet] = await Promise.all([
    prisma.user.findUnique({ where: { id: req.auth!.sub } }),
    prisma.wallet.findUnique({ where: { userId: req.auth!.sub } }),
  ]);
  if (!room || !user || user.role !== 'male' || !maleWallet || seconds < 5 || room.coinsPerMin <= 0) {
    res.json({ ok: true, coinsCharged: 0 });
    return;
  }
  const billableMinutes = Math.max(1, Math.ceil(seconds / 60));
  const coinsCharged = Math.min(maleWallet.coinsBalance, billableMinutes * room.coinsPerMin);
  if (coinsCharged <= 0) {
    res.json({ ok: true, coinsCharged: 0 });
    return;
  }
  const hostInr = Math.max(1, Math.round(coinsCharged * 0.6));

  await prisma.$transaction(async (tx) => {
    await tx.wallet.update({
      where: { userId: user.id },
      data: { coinsBalance: { decrement: coinsCharged } },
    });
    await tx.transaction.create({
      data: {
        userId: user.id,
        direction: 'debit',
        category: 'live_stream',
        title: `Group Room: ${room.title}`,
        details: `${billableMinutes} min`,
        amountInr: 0,
        coins: coinsCharged,
        durationMins: billableMinutes,
      },
    });
    await tx.wallet.upsert({
      where: { userId: room.hostId },
      update: { earningsInrBalance: { increment: hostInr } },
      create: { userId: room.hostId, earningsInrBalance: hostInr },
    });
    await tx.transaction.create({
      data: {
        userId: room.hostId,
        direction: 'credit',
        category: 'live_stream',
        title: `Group Room Earning (${room.title})`,
        details: `${billableMinutes} min`,
        amountInr: hostInr,
        coins: coinsCharged,
        durationMins: billableMinutes,
      },
    });
    await tx.groupRoom.update({
      where: { id: room.id },
      data: {
        roomIncomeInr: { increment: hostInr },
        durationSeconds: { increment: seconds },
      },
    });
  });
  res.json({ ok: true, coinsCharged, hostInr });
});

appRouter.post('/group-rooms/:id/join', requireAuth('user'), async (req: AuthedRequest, res) => {
  const room = await prisma.groupRoom.update({
    where: { id: String(req.params.id) },
    data: { participantsCount: { increment: 1 } },
  });
  res.json({ room });
});

appRouter.post('/group-rooms/:id/mic-request', requireAuth('user'), async (req: AuthedRequest, res) => {
  const roomId = String(req.params.id);
  const uid = req.auth!.sub;
  const room = await prisma.groupRoom.findUnique({ where: { id: roomId } });
  if (!room) {
    res.status(404).json({ error: 'Group room not found.' });
    return;
  }
  const already = room.speakerRequestIds.includes(uid);
  const nextIds = already
    ? room.speakerRequestIds.filter((id) => id !== uid)
    : [...room.speakerRequestIds, uid];
  await prisma.groupRoom.update({
    where: { id: roomId },
    data: { speakerRequestIds: nextIds },
  });
  res.json({ ok: true, requested: !already, speakerRequestIds: nextIds });
});

appRouter.post('/notifications/read-all', requireAuth('user'), async (req: AuthedRequest, res) => {
  await prisma.notification.updateMany({
    where: { userId: req.auth!.sub, read: false },
    data: { read: true },
  });
  res.json({ ok: true });
});

appRouter.patch('/bookings/:id/reschedule', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    proposedDateLabel: z.string().min(2).max(60),
    proposedTimeLabel: z.string().min(2).max(60),
    note: z.string().max(300).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid reschedule payload.' });
    return;
  }
  const booking = await prisma.booking.update({
    where: { id: String(req.params.id) },
    data: {
      status: 'rescheduled',
      proposedDateLabel: parsed.data.proposedDateLabel,
      proposedTimeLabel: parsed.data.proposedTimeLabel,
      note: parsed.data.note,
    },
  });
  res.json({ ok: true, booking });
});

appRouter.post('/banners/:id/track', async (req, res) => {
  const type = req.body?.type === 'click' ? 'clicks' : 'impressions';
  await prisma.banner.update({
    where: { id: String(req.params.id) },
    data: { [type]: { increment: 1 } },
  }).catch(() => {});
  res.json({ ok: true });
});

appRouter.patch('/profile', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    fullName: z.string().trim().min(2).max(80).optional(),
    handle: z.string().trim().min(3).max(32).optional(),
    city: z.string().trim().max(80).optional(),
    bio: z.string().trim().max(500).optional(),
    shareLocationOptIn: z.boolean().optional(),
    pushNotificationsEnabled: z.boolean().optional(),
    avatarKey: z.string().min(1).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile update.' });
    return;
  }
  const uid = req.auth!.sub;
  let nextHandle: string | undefined;
  if (parsed.data.handle) {
    nextHandle = `@${parsed.data.handle.replace(/^@/, '').toLowerCase()}`;
    const conflict = await prisma.user.findFirst({
      where: { handle: nextHandle, NOT: { id: uid } },
      select: { id: true },
    });
    if (conflict) {
      res.status(409).json({ error: 'This handle is already taken.' });
      return;
    }
  }
  const updated = await prisma.user.update({
    where: { id: uid },
    data: {
      ...(parsed.data.fullName !== undefined ? { fullName: parsed.data.fullName } : {}),
      ...(nextHandle !== undefined ? { handle: nextHandle } : {}),
      ...(parsed.data.city !== undefined ? { city: parsed.data.city } : {}),
      ...(parsed.data.bio !== undefined ? { bio: parsed.data.bio } : {}),
      ...(parsed.data.shareLocationOptIn !== undefined ? { shareLocationOptIn: parsed.data.shareLocationOptIn } : {}),
      ...(parsed.data.pushNotificationsEnabled !== undefined
        ? { pushNotificationsEnabled: parsed.data.pushNotificationsEnabled }
        : {}),
      ...(parsed.data.avatarKey !== undefined ? { avatarKey: parsed.data.avatarKey } : {}),
    },
  });
  await prisma.femaleProfile.updateMany({
    where: { userId: uid },
    data: {
      ...(parsed.data.fullName !== undefined ? { name: parsed.data.fullName.split(' ')[0] || parsed.data.fullName } : {}),
      ...(nextHandle !== undefined ? { handle: nextHandle } : {}),
      ...(parsed.data.city !== undefined ? { city: parsed.data.city } : {}),
      ...(parsed.data.bio !== undefined ? { aboutMe: parsed.data.bio } : {}),
      ...(parsed.data.shareLocationOptIn !== undefined ? { locationOptIn: parsed.data.shareLocationOptIn } : {}),
      ...(parsed.data.avatarKey !== undefined ? { avatarKey: parsed.data.avatarKey } : {}),
    },
  });
  res.json({
    ok: true,
    avatar: await resolveKey(updated.avatarKey),
  });
});

appRouter.post('/profile/ai-avatar', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({ avatarKey: z.string().min(1) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Avatar key required.' });
    return;
  }
  await prisma.user.update({
    where: { id: req.auth!.sub },
    data: { avatarKey: parsed.data.avatarKey },
  });
  res.json({ ok: true, avatarUrl: await resolveKey(parsed.data.avatarKey) });
});

appRouter.post('/notifications/subscribe', requireAuth('user'), async (req: AuthedRequest, res) => {
  const schema = z.object({
    endpoint: z.string().url(),
    keys: z.record(z.string()),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid push subscription.' });
    return;
  }
  await prisma.pushSubscription.upsert({
    where: { endpoint: parsed.data.endpoint },
    update: { userId: req.auth!.sub, keys: parsed.data.keys },
    create: { userId: req.auth!.sub, endpoint: parsed.data.endpoint, keys: parsed.data.keys },
  });
  res.json({ ok: true });
});

appRouter.delete('/account', requireAuth('user'), async (req: AuthedRequest, res) => {
  await prisma.user.delete({ where: { id: req.auth!.sub } });
  res.clearCookie('mingle_rt', { path: '/' });
  res.json({ ok: true });
});
