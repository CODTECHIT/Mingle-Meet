/**
 * Swappable Repository Layer for Mingle.
 * Seeded from structured JSON files and persisted to localStorage.
 * Designed so a Firebase/Firestore or REST implementation can drop in without altering UI screens.
 */

import profilesSeed from '../data/profiles.json';
import plansSeed from '../data/plans.json';
import giftsSeed from '../data/gifts.json';
import configSeed from '../data/config.json';
import activitySeed from '../data/seedActivity.json';
import { MINGLE_ASSETS } from '../theme/theme';
import {
  Availability,
  BannerSlide,
  Block,
  Booking,
  CallRecord,
  CoinPack,
  CommissionRates,
  Conversation,
  FemaleProfile,
  FreeCoinsConfig,
  Gift,
  GroupRoom,
  LiveSession,
  MenuItemConfig,
  NotificationItem,
  Payout,
  Plan,
  Report,
  ServicePricing,
  SubAdmin,
  Subscription,
  SupportTicket,
  Transaction,
  User,
  UserRole,
  Verification,
  Wallet,
} from '../models/types';

export type PortraitKey = keyof typeof MINGLE_ASSETS.portraits;

export function resolvePortrait(key: string): string {
  const portraits = MINGLE_ASSETS.portraits as Record<string, string>;
  return portraits[key] ?? MINGLE_ASSETS.portraits.ananya;
}

export interface TopFan {
  id: string;
  name: string;
  avatar: string;
  spentInr: number;
  rank: number;
  online: boolean;
  badge: string;
}

export interface PersistedAppState {
  currentUser: User | null;
  registeredUsers: User[];
  verifications: Record<string, Verification>;
  creators: FemaleProfile[];
  topFans: TopFan[];
  wallets: Record<string, Wallet>;
  subscriptions: Record<string, Subscription | null>;
  likedCreatorIds: string[];
  followedCreatorIds: string[];
  maleConversations: Conversation[];
  femaleConversations: Conversation[];
  creatorTransactions: Transaction[];
  memberTransactions: Transaction[];
  payouts: Payout[];
  liveSessions: LiveSession[];
  creatorPastStreams: LiveSession[];
  bookings: Booking[];
  availability: Availability;
  creatorOnline: boolean;
  fanRoomActivated: boolean;
  notifications: NotificationItem[];
  reports: Report[];
  blocks: Block[];
  plans: Plan[];
  gifts: Gift[];
  commissionRates: CommissionRates;
  coinPacks: CoinPack[];
  banners: BannerSlide[];
  servicePricing: ServicePricing;
  freeCoinsConfig: FreeCoinsConfig;
  groupRooms: GroupRoom[];
  callHistory: CallRecord[];
  supportTickets: SupportTicket[];
  subAdmins: SubAdmin[];
  lastDailyCheckIn: string | null;
  freeTalkMinutes: number;
  legalDocs?: Record<'about' | 'terms' | 'privacy' | 'guidelines', { title: string; points: string[] }>;
  randomConnectConfig?: { enabled: boolean; allowText: boolean; allowAudio: boolean; allowVideo: boolean };
}

export const DEFAULT_COMMISSION_RATES: CommissionRates = {
  video_call: 25,
  voice_call: 20,
  paid_chat: 20,
  live_stream: 25,
  fan_gifts: 30,
};

export const DEFAULT_SERVICE_PRICING: ServicePricing = {
  privateChatCoinsPerMin: 5,
  privateChatFemaleInrPerMin: 2,
  audioCallCoinsPerMin: 10,
  audioCallFemaleInrPerMin: 4,
  videoCallCoinsPerMin: 20,
  videoCallFemaleInrPerMin: 8,
  randomChatCoinsPerMin: 5,
  randomVideoCoinsPerMin: 20,
  liveStreamCoinsPerMin: 5,
  groupRoomCoinsPerMin: 5,
};

export const DEFAULT_FREE_COINS_CONFIG: FreeCoinsConfig = {
  welcomeBonusCoins: 200,
  dailyCheckInCoins: 50,
  freeTalkMinutes: 5,
  promoEnabled: true,
};

const STORAGE_KEY = 'mingle_app_state_v5';

export function buildInitialState(): PersistedAppState {
  const maleDemo: User = {
    ...profilesSeed.demoUsers.male,
    role: 'male',
    verificationStatus: 'verified',
    planTier: 'free',
    avatar: resolvePortrait(profilesSeed.demoUsers.male.avatarKey),
  };

  const femaleDemo: User = {
    ...profilesSeed.demoUsers.female,
    role: 'female',
    verificationStatus: 'verified',
    planTier: 'premium',
    avatar: resolvePortrait(profilesSeed.demoUsers.female.avatarKey),
  };

  const creators: FemaleProfile[] = profilesSeed.creators.map((c) => ({
    id: c.id,
    userId: c.userId,
    name: c.name,
    handle: c.handle,
    age: c.age,
    avatar: resolvePortrait(c.avatarKey),
    status: c.status as FemaleProfile['status'],
    isNew: c.isNew,
    verified: c.verified,
    isLiveHost: c.isLiveHost,
    city: c.city,
    approxDistanceKm: c.approxDistanceKm,
    locationOptIn: c.locationOptIn,
    rating: c.rating,
    ratingsCount: c.ratingsCount,
    followersCount: c.followersCount,
    followingCount: c.followingCount,
    likesCount: c.likesCount,
    aboutMe: c.aboutMe,
    height: c.height,
    bodyType: c.bodyType,
    languages: c.languages,
    interests: c.interests,
    photos: c.galleryKeys.map((gk, idx) => ({
      id: `${c.id}_m_${idx}`,
      ownerId: c.userId,
      type: idx === 4 ? 'video' : 'photo',
      url: resolvePortrait(gk),
      locked: idx === 4,
      requiredTier: idx === 4 ? 'premium' : undefined,
      caption: idx === 4 ? 'Exclusive Live Replay' : `${c.name} Moment ${idx + 1}`,
      createdAt: '2026-12-18T12:00:00.000Z',
    })),
    privateRoomCoinsPerMin: c.privateRoomCoinsPerMin,
    videoCallCoinsPerMin: c.videoCallCoinsPerMin,
    voiceCallCoinsPerMin: c.voiceCallCoinsPerMin,
    videoSessionPriceInr: c.videoSessionPriceInr,
    fanRoomActivated: c.fanRoomActivated,
    topicTags: c.topicTags,
    currentViewers: c.currentViewers,
  }));

  const topFans: TopFan[] = profilesSeed.topFans.map((f) => ({
    id: f.id,
    name: f.name,
    avatar: resolvePortrait(f.avatarKey),
    spentInr: f.spentInr,
    rank: f.rank,
    online: f.online,
    badge: f.badge,
  }));

  interface SeedConversation {
    id: string;
    participantId: string;
    participantName: string;
    avatarKey: string;
    participantRole: string;
    verified: boolean;
    online: boolean;
    badge?: string;
    isRequest?: boolean;
    unreadCount: number;
    lastMessageKind: string;
    lastMessageText: string;
    lastMessageTime: string;
    lastMessageSentByMe?: boolean;
    lastMessageRead?: boolean;
    hasGiftActivity?: boolean;
    messages: Array<{
      id: string;
      conversationId: string;
      senderId: string;
      kind: string;
      text: string;
      voiceDurationSec?: number;
      giftId?: string;
      giftCoins?: number;
      createdAt: string;
      timeLabel: string;
      read: boolean;
    }>;
  }

  const mapConversations = (list: SeedConversation[]): Conversation[] =>
    list.map((conv) => ({
      id: conv.id,
      participantId: conv.participantId,
      participantName: conv.participantName,
      participantAvatar: resolvePortrait(conv.avatarKey),
      participantRole: conv.participantRole as UserRole,
      verified: conv.verified,
      online: conv.online,
      badge: conv.badge as Conversation['badge'],
      isRequest: conv.isRequest,
      unreadCount: conv.unreadCount,
      lastMessageKind: conv.lastMessageKind as Conversation['lastMessageKind'],
      lastMessageText: conv.lastMessageText,
      lastMessageTime: conv.lastMessageTime,
      lastMessageSentByMe: conv.lastMessageSentByMe,
      lastMessageRead: conv.lastMessageRead,
      hasGiftActivity: conv.hasGiftActivity,
      messages: conv.messages.map((m) => ({
        ...m,
        kind: m.kind as Conversation['lastMessageKind'],
        mediaUrl: m.kind === 'photo' ? resolvePortrait(conv.avatarKey) : undefined,
      })),
    }));

  const mapStreams = (list: typeof activitySeed.liveSessions): LiveSession[] =>
    list.map((s) => ({
      id: s.id,
      hostId: s.hostId,
      hostName: s.hostName,
      hostAvatar: resolvePortrait(s.avatarKey),
      verified: s.verified,
      title: s.title,
      topicTags: s.topicTags,
      viewersCount: s.viewersCount,
      giftsCount: s.giftsCount,
      earningsInr: s.earningsInr,
      durationLabel: s.durationLabel,
      startedAtLabel: s.startedAtLabel,
      isLive: s.isLive,
      category: s.category as LiveSession['category'],
    }));

  const bookings: Booking[] = activitySeed.bookings.map((b) => ({
    id: b.id,
    memberId: b.memberId,
    memberName: b.memberName,
    memberAvatar: resolvePortrait(b.memberAvatarKey),
    memberVerified: b.memberVerified,
    creatorId: b.creatorId,
    creatorName: b.creatorName,
    creatorAvatar: resolvePortrait(b.creatorAvatarKey),
    sessionType: b.sessionType as Booking['sessionType'],
    dateLabel: b.dateLabel,
    timeLabel: b.timeLabel,
    durationMins: b.durationMins,
    priceInr: b.priceInr,
    status: b.status as Booking['status'],
    createdAt: b.createdAt,
  }));

  const extraUsers: User[] = [
    {
      id: 'u_arjun',
      role: 'male',
      fullName: 'Arjun Verma',
      handle: '@arjun_v',
      email: 'arjun.verma@mingle.app',
      age: 29,
      dateOfBirth: '1997-03-11',
      avatar: resolvePortrait('rahul'),
      city: 'Bengaluru',
      shareLocationOptIn: true,
      verified: true,
      verificationStatus: 'verified',
      planTier: 'diamond',
      bio: 'Music & live stream regular.',
      followersCount: 48,
      followingCount: 19,
      likesCount: 92,
      createdAt: '2026-08-14T09:15:00.000Z',
    },
    {
      id: 'u_vikram',
      role: 'male',
      fullName: 'Vikram Singh',
      handle: '@vikram_s',
      email: 'vikram.singh@mingle.app',
      age: 31,
      dateOfBirth: '1995-11-04',
      avatar: resolvePortrait('rahul'),
      city: 'Mumbai',
      shareLocationOptIn: false,
      verified: true,
      verificationStatus: 'verified',
      planTier: 'premium',
      bio: 'Tech founder & evening caller.',
      followersCount: 62,
      followingCount: 24,
      likesCount: 114,
      createdAt: '2026-09-02T14:20:00.000Z',
    },
    {
      id: 'u_rohit',
      role: 'male',
      fullName: 'Rohit Patel',
      handle: '@rohit_p',
      email: 'rohit.patel@mingle.app',
      age: 26,
      dateOfBirth: '2000-01-27',
      avatar: resolvePortrait('rahul'),
      city: 'Pune',
      shareLocationOptIn: false,
      verified: false,
      verificationStatus: 'pending',
      planTier: 'basic',
      bio: 'New member awaiting 18+ review.',
      followersCount: 8,
      followingCount: 12,
      likesCount: 15,
      createdAt: '2026-12-19T11:45:00.000Z',
    },
    {
      id: 'u_karan',
      role: 'male',
      fullName: 'Karan Mehta',
      handle: '@karan_m',
      email: 'karan.mehta@mingle.app',
      age: 27,
      dateOfBirth: '1999-07-08',
      avatar: resolvePortrait('rahul'),
      city: 'Delhi',
      shareLocationOptIn: true,
      verified: true,
      verificationStatus: 'verified',
      planTier: 'premium',
      bio: 'Enjoys weekend trivia live rooms.',
      followersCount: 33,
      followingCount: 17,
      likesCount: 74,
      createdAt: '2026-10-10T18:00:00.000Z',
    },
    {
      id: 'u_dev',
      role: 'male',
      fullName: 'Dev Malhotra',
      handle: '@dev_m',
      email: 'dev.malhotra@mingle.app',
      age: 25,
      dateOfBirth: '2001-04-22',
      avatar: resolvePortrait('rahul'),
      city: 'Hyderabad',
      shareLocationOptIn: false,
      verified: false,
      verificationStatus: 'pending',
      planTier: 'free',
      bio: 'Just joined Mingle.',
      followersCount: 4,
      followingCount: 6,
      likesCount: 9,
      createdAt: '2026-12-21T16:10:00.000Z',
    },
    {
      id: 'u_ananya',
      role: 'female',
      fullName: 'Ananya Rao',
      handle: '@AnanyaLive',
      email: 'ananya.rao@mingle.app',
      age: 24,
      dateOfBirth: '2002-05-19',
      avatar: resolvePortrait('ananya'),
      city: 'Hyderabad',
      shareLocationOptIn: true,
      verified: true,
      verificationStatus: 'verified',
      planTier: 'premium',
      bio: 'Singer, acoustic sessions & live chats.',
      followersCount: 12500,
      followingCount: 128,
      likesCount: 48200,
      createdAt: '2026-03-04T10:00:00.000Z',
    },
    {
      id: 'u_sneha',
      role: 'female',
      fullName: 'Sneha Reddy',
      handle: '@SnehaTalks',
      email: 'sneha.reddy@mingle.app',
      age: 23,
      dateOfBirth: '2003-08-12',
      avatar: resolvePortrait('sneha'),
      city: 'Bengaluru',
      shareLocationOptIn: true,
      verified: true,
      verificationStatus: 'verified',
      planTier: 'premium',
      bio: 'Q&A host and book club creator.',
      followersCount: 9400,
      followingCount: 84,
      likesCount: 31500,
      createdAt: '2026-04-18T12:00:00.000Z',
    },
    {
      id: 'u_divya',
      role: 'female',
      fullName: 'Divya Menon',
      handle: '@DivyaVibes',
      email: 'divya.menon@mingle.app',
      age: 25,
      dateOfBirth: '2001-02-09',
      avatar: resolvePortrait('divya'),
      city: 'Chennai',
      shareLocationOptIn: true,
      verified: true,
      verificationStatus: 'verified',
      planTier: 'diamond',
      bio: 'Chill evening talk shows & gaming.',
      followersCount: 11200,
      followingCount: 102,
      likesCount: 39800,
      createdAt: '2026-05-22T15:30:00.000Z',
    },
    {
      id: 'u_megha',
      role: 'female',
      fullName: 'Megha Nair',
      handle: '@MeghaGames',
      email: 'megha.nair@mingle.app',
      age: 27,
      dateOfBirth: '1999-10-30',
      avatar: resolvePortrait('megha'),
      city: 'Kochi',
      shareLocationOptIn: false,
      verified: true,
      verificationStatus: 'verified',
      planTier: 'premium',
      bio: 'Board games, trivia & lively video chats.',
      followersCount: 8700,
      followingCount: 91,
      likesCount: 28900,
      createdAt: '2026-06-11T11:20:00.000Z',
    },
    {
      id: 'u_tara',
      role: 'female',
      fullName: 'Tara Kapoor',
      handle: '@TaraCreates',
      email: 'tara.kapoor@mingle.app',
      age: 24,
      dateOfBirth: '2002-09-14',
      avatar: resolvePortrait('ananya'),
      city: 'Jaipur',
      shareLocationOptIn: false,
      verified: false,
      verificationStatus: 'pending',
      planTier: 'free',
      bio: 'Artist & host awaiting KYC approval.',
      followersCount: 120,
      followingCount: 18,
      likesCount: 310,
      createdAt: '2026-12-20T09:00:00.000Z',
    },
    {
      id: 'u_nisha',
      role: 'female',
      fullName: 'Nisha Joshi',
      handle: '@NishaLive',
      email: 'nisha.joshi@mingle.app',
      age: 26,
      dateOfBirth: '2000-12-01',
      avatar: resolvePortrait('priya'),
      city: 'Ahmedabad',
      shareLocationOptIn: false,
      verified: false,
      verificationStatus: 'rejected',
      planTier: 'free',
      bio: 'Blurry ID upload — resubmission requested.',
      followersCount: 45,
      followingCount: 11,
      likesCount: 80,
      createdAt: '2026-12-18T14:40:00.000Z',
    },
  ];

  const allRegisteredUsers = [maleDemo, femaleDemo, ...extraUsers];

  const extraVerifications: Record<string, Verification> = {};
  extraUsers.forEach((u, idx) => {
    const idTypes: Verification['idDocumentType'][] = ['aadhaar', 'pan', 'passport', 'driving_license'];
    extraVerifications[u.id] = {
      id: `ver_${u.id}`,
      userId: u.id,
      ageVerified: u.age >= 18,
      dateOfBirth: u.dateOfBirth,
      idDocumentType: idTypes[idx % idTypes.length],
      idDocumentUploaded: true,
      idDocumentUrl: u.avatar,
      selfieUploaded: true,
      selfieUrl: u.avatar,
      status: u.verificationStatus,
      submittedAt: u.createdAt,
      reviewedAt: u.verificationStatus !== 'pending' ? '2026-12-21T10:00:00.000Z' : undefined,
    };
  });

  const extraBookings: Booking[] = [
    {
      id: 'bk_4',
      memberId: 'u_arjun',
      memberName: 'Arjun Verma',
      memberAvatar: resolvePortrait('rahul'),
      memberVerified: true,
      creatorId: 'c_ananya',
      creatorName: 'Ananya',
      creatorAvatar: resolvePortrait('ananya'),
      sessionType: 'Private Live',
      dateLabel: '23 Dec, 8:00 PM',
      timeLabel: '8:00 PM – 8:30 PM',
      durationMins: 30,
      priceInr: 1200,
      status: 'confirmed',
      createdAt: '2026-12-21T14:00:00.000Z',
    },
    {
      id: 'bk_5',
      memberId: 'u_vikram',
      memberName: 'Vikram Singh',
      memberAvatar: resolvePortrait('rahul'),
      memberVerified: true,
      creatorId: 'c_sneha',
      creatorName: 'Sneha',
      creatorAvatar: resolvePortrait('sneha'),
      sessionType: 'Video Call',
      dateLabel: '21 Dec, 9:00 PM',
      timeLabel: '9:00 PM – 9:30 PM',
      durationMins: 30,
      priceInr: 900,
      status: 'completed',
      createdAt: '2026-12-20T18:30:00.000Z',
    },
    {
      id: 'bk_6',
      memberId: 'u_karan',
      memberName: 'Karan Mehta',
      memberAvatar: resolvePortrait('rahul'),
      memberVerified: true,
      creatorId: 'c_divya',
      creatorName: 'Divya',
      creatorAvatar: resolvePortrait('divya'),
      sessionType: 'Voice Call',
      dateLabel: '24 Dec, 7:00 PM',
      timeLabel: '7:00 PM – 7:30 PM',
      durationMins: 30,
      priceInr: 800,
      status: 'requested',
      createdAt: '2026-12-22T10:15:00.000Z',
    },
    {
      id: 'bk_7',
      memberId: 'u_rahul',
      memberName: 'Rahul Sharma',
      memberAvatar: resolvePortrait('rahul'),
      memberVerified: true,
      creatorId: 'c_megha',
      creatorName: 'Megha',
      creatorAvatar: resolvePortrait('megha'),
      sessionType: 'Group Room',
      dateLabel: '20 Dec, 10:00 PM',
      timeLabel: '10:00 PM – 10:45 PM',
      durationMins: 45,
      priceInr: 750,
      status: 'completed',
      createdAt: '2026-12-19T12:00:00.000Z',
    },
    {
      id: 'bk_8',
      memberId: 'u_rohit',
      memberName: 'Rohit Patel',
      memberAvatar: resolvePortrait('rahul'),
      memberVerified: false,
      creatorId: 'c_priya',
      creatorName: 'Priya',
      creatorAvatar: resolvePortrait('priya'),
      sessionType: 'Video Call',
      dateLabel: '22 Dec, 6:30 PM',
      timeLabel: '6:30 PM – 7:00 PM',
      durationMins: 30,
      priceInr: 1000,
      status: 'cancelled',
      createdAt: '2026-12-21T08:40:00.000Z',
    },
    {
      id: 'bk_9',
      memberId: 'u_arjun',
      memberName: 'Arjun Verma',
      memberAvatar: resolvePortrait('rahul'),
      memberVerified: true,
      creatorId: 'c_priya',
      creatorName: 'Priya',
      creatorAvatar: resolvePortrait('priya'),
      sessionType: 'Private Live',
      dateLabel: '25 Dec, 8:30 PM',
      timeLabel: '8:30 PM – 9:00 PM',
      durationMins: 30,
      priceInr: 1500,
      status: 'requested',
      createdAt: '2026-12-22T15:20:00.000Z',
    },
  ];

  const extraPayouts: Payout[] = [
    {
      id: 'po_4',
      creatorId: 'u_ananya',
      amountInr: 14500,
      method: 'UPI',
      destination: 'ananya.rao@okhdfc',
      status: 'completed',
      createdAt: '2026-12-18T11:00:00.000Z',
      dateLabel: '18 Dec, 11:00 AM',
    },
    {
      id: 'po_5',
      creatorId: 'u_sneha',
      amountInr: 8200,
      method: 'Bank Transfer',
      destination: 'ICIC0001822 • ****9041',
      status: 'processing',
      createdAt: '2026-12-21T17:45:00.000Z',
      dateLabel: '21 Dec, 05:45 PM',
    },
    {
      id: 'po_6',
      creatorId: 'u_divya',
      amountInr: 19000,
      method: 'UPI',
      destination: 'divya.menon@ybl',
      status: 'completed',
      createdAt: '2026-12-16T09:30:00.000Z',
      dateLabel: '16 Dec, 09:30 AM',
    },
    {
      id: 'po_7',
      creatorId: 'u_megha',
      amountInr: 6400,
      method: 'Bank Transfer',
      destination: 'SBIN0004410 • ****3188',
      status: 'processing',
      createdAt: '2026-12-22T13:10:00.000Z',
      dateLabel: '22 Dec, 01:10 PM',
    },
    {
      id: 'po_8',
      creatorId: 'u_nisha',
      amountInr: 1200,
      method: 'UPI',
      destination: 'nisha.j@okicici',
      status: 'failed',
      createdAt: '2026-12-14T16:20:00.000Z',
      dateLabel: '14 Dec, 04:20 PM',
    },
  ];

  const seedReports: Report[] = [
    {
      id: 'rep_1',
      reporterId: 'u_priya',
      targetUserId: 'u_dev',
      targetName: 'Dev Malhotra',
      context: 'chat',
      reason: 'Asking for off-platform contact info',
      details: 'Repeatedly asked for personal phone number in private chat.',
      status: 'open',
      createdAt: '2026-12-22T19:10:00.000Z',
    },
    {
      id: 'rep_2',
      reporterId: 'u_ananya',
      targetUserId: 'u_rohit',
      targetName: 'Rohit Patel',
      context: 'live',
      reason: 'Spam messages in live chat',
      details: 'Posted promotional links repeatedly during acoustic live room.',
      status: 'investigating',
      resolutionNote: 'Temporary chat mute applied while reviewing logs.',
      createdAt: '2026-12-22T14:25:00.000Z',
    },
    {
      id: 'rep_3',
      reporterId: 'u_rahul',
      targetUserId: 'u_nisha',
      targetName: 'Nisha Joshi',
      context: 'profile',
      reason: 'Unverified profile image mismatch',
      details: 'Flagged for manual KYC photo match review.',
      status: 'resolved',
      resolutionNote: 'KYC rejected and account restricted until valid ID submitted.',
      createdAt: '2026-12-20T11:40:00.000Z',
    },
    {
      id: 'rep_4',
      reporterId: 'u_sneha',
      targetUserId: 'u_karan',
      targetName: 'Karan Mehta',
      context: 'call',
      reason: 'Rude language during voice call',
      details: 'Used disrespectful tone; creator ended call early.',
      status: 'open',
      createdAt: '2026-12-21T22:05:00.000Z',
    },
    {
      id: 'rep_5',
      reporterId: 'u_divya',
      targetUserId: 'u_dev',
      targetName: 'Dev Malhotra',
      context: 'live',
      reason: 'Harassment in live comments',
      details: 'Inappropriate comments during Q&A session.',
      status: 'open',
      createdAt: '2026-12-22T20:15:00.000Z',
    },
    {
      id: 'rep_6',
      reporterId: 'u_vikram',
      targetUserId: 'u_tara',
      targetName: 'Tara Kapoor',
      context: 'profile',
      reason: 'Requested offline meetup',
      details: 'Violates 100% online-only platform guideline.',
      status: 'dismissed',
      resolutionNote: 'Reviewed chat transcript — user only mentioned online watch party.',
      createdAt: '2026-12-19T16:50:00.000Z',
    },
  ];

  const seedBlocks: Block[] = [
    {
      id: 'blk_1',
      blockerId: 'u_priya',
      blockedUserId: 'u_spam_91',
      blockedUserName: 'Ramesh K.',
      blockedUserAvatar: resolvePortrait('rahul'),
      reason: 'Repeated unsolicited messages',
      createdAt: '2026-12-18T10:15:00.000Z',
    },
    {
      id: 'blk_2',
      blockerId: 'u_ananya',
      blockedUserId: 'u_spam_92',
      blockedUserName: 'Deepak S.',
      blockedUserAvatar: resolvePortrait('rahul'),
      reason: 'Disruptive in live room',
      createdAt: '2026-12-19T21:00:00.000Z',
    },
    {
      id: 'blk_3',
      blockerId: 'u_sneha',
      blockedUserId: 'u_spam_93',
      blockedUserName: 'Mohit G.',
      blockedUserAvatar: resolvePortrait('rahul'),
      reason: 'Off-platform solicitation',
      createdAt: '2026-12-20T15:30:00.000Z',
    },
    {
      id: 'blk_4',
      blockerId: 'u_divya',
      blockedUserId: 'u_spam_94',
      blockedUserName: 'Suresh B.',
      blockedUserAvatar: resolvePortrait('rahul'),
      reason: 'Harassment during call',
      createdAt: '2026-12-21T19:45:00.000Z',
    },
  ];

  return {
    currentUser: null,
    registeredUsers: allRegisteredUsers,
    verifications: {
      u_rahul: {
        id: 'ver_rahul',
        userId: 'u_rahul',
        ageVerified: true,
        dateOfBirth: '1998-06-14',
        idDocumentType: 'aadhaar',
        idDocumentUploaded: true,
        selfieUploaded: true,
        status: 'verified',
        submittedAt: '2026-04-12T10:05:00.000Z',
        reviewedAt: '2026-04-12T10:30:00.000Z',
      },
      u_priya: {
        id: 'ver_priya',
        userId: 'u_priya',
        ageVerified: true,
        dateOfBirth: '2000-09-21',
        idDocumentType: 'pan',
        idDocumentUploaded: true,
        selfieUploaded: true,
        status: 'pending',
        submittedAt: '2026-02-05T10:05:00.000Z',
      },
      ...extraVerifications,
    },
    creators: creators.map((c) => ({ ...c, verified: false })),
    topFans,
    wallets: activitySeed.wallets as Record<string, Wallet>,
    subscriptions: {
      u_rahul: null,
      u_priya: {
        id: 'sub_priya',
        userId: 'u_priya',
        planId: 'premium',
        status: 'active',
        startedAt: '2026-12-01T00:00:00.000Z',
        expiresAt: '2026-12-31T00:00:00.000Z',
      },
      u_arjun: {
        id: 'sub_arjun',
        userId: 'u_arjun',
        planId: 'diamond',
        status: 'active',
        startedAt: '2026-11-15T00:00:00.000Z',
        expiresAt: '2027-02-13T00:00:00.000Z',
      },
    },
    likedCreatorIds: ['c_ananya', 'c_priya'],
    followedCreatorIds: ['c_ananya', 'c_divya', 'c_ishita'],
    commissionRates: { ...DEFAULT_COMMISSION_RATES },
    coinPacks: plansSeed.coinPacks as CoinPack[],
    banners: configSeed.banners as BannerSlide[],
    servicePricing: { ...DEFAULT_SERVICE_PRICING },
    freeCoinsConfig: { ...DEFAULT_FREE_COINS_CONFIG },
    groupRooms: [
      {
        id: 'gr_1',
        hostId: 'c_ananya',
        hostName: 'Ananya',
        hostAvatar: resolvePortrait('ananya'),
        title: 'Late Night Music & Chill',
        category: 'Music',
        language: 'Hindi / English',
        mode: 'video',
        visibility: 'public',
        participantsCount: 18,
        maxParticipants: 30,
        coinsPerMin: 5,
        isLive: true,
        createdAt: '2026-12-22T20:00:00.000Z',
      },
      {
        id: 'gr_2',
        hostId: 'c_priya',
        hostName: 'Priya',
        hostAvatar: resolvePortrait('priya'),
        title: 'Q&A Lounge with VIP Fans',
        category: 'Talk & Q&A',
        language: 'English / Telugu',
        mode: 'audio',
        visibility: 'public',
        participantsCount: 24,
        maxParticipants: 40,
        coinsPerMin: 5,
        isLive: true,
        createdAt: '2026-12-22T21:00:00.000Z',
      },
      {
        id: 'gr_3',
        hostId: 'c_sneha',
        hostName: 'Sneha',
        hostAvatar: resolvePortrait('sneha'),
        title: 'Coffee & Weekend Vibes',
        category: 'Social',
        language: 'English / Kannada',
        mode: 'video',
        visibility: 'private',
        participantsCount: 9,
        maxParticipants: 15,
        coinsPerMin: 10,
        isLive: true,
        createdAt: '2026-12-22T21:30:00.000Z',
      },
    ],
    callHistory: [
      {
        id: 'call_101',
        partnerId: 'u_rahul',
        partnerName: 'Rahul Sharma',
        partnerAvatar: resolvePortrait('rahul'),
        type: 'video',
        status: 'completed',
        durationSec: 740,
        coinsOrInr: 0,
        isFemaleEarning: false,
        dateLabel: '22 Dec, 09:40 PM',
      },
      {
        id: 'call_102',
        partnerId: 'c_ananya',
        partnerName: 'Ananya',
        partnerAvatar: resolvePortrait('ananya'),
        type: 'voice',
        status: 'completed',
        durationSec: 520,
        coinsOrInr: 0,
        isFemaleEarning: false,
        dateLabel: '22 Dec, 08:15 PM',
      },
      {
        id: 'call_103',
        partnerId: 'c_sneha',
        partnerName: 'Sneha',
        partnerAvatar: resolvePortrait('sneha'),
        type: 'video',
        status: 'completed',
        durationSec: 1120,
        coinsOrInr: 0,
        isFemaleEarning: false,
        dateLabel: '21 Dec, 11:05 PM',
      },
      {
        id: 'call_104',
        partnerId: 'c_divya',
        partnerName: 'Divya',
        partnerAvatar: resolvePortrait('divya'),
        type: 'voice',
        status: 'missed',
        durationSec: 0,
        coinsOrInr: 0,
        isFemaleEarning: false,
        dateLabel: '21 Dec, 06:30 PM',
      },
      {
        id: 'call_105',
        partnerId: 'c_megha',
        partnerName: 'Megha',
        partnerAvatar: resolvePortrait('megha'),
        type: 'random',
        status: 'completed',
        durationSec: 390,
        coinsOrInr: 0,
        isFemaleEarning: false,
        dateLabel: '20 Dec, 10:20 PM',
      },
    ],
    supportTickets: [
      {
        id: 'tkt_101',
        userId: 'u_arjun',
        userName: 'Arjun Verma',
        category: 'Payment',
        subject: 'Diamond Plan activation delay after UPI payment',
        message: 'Paid ₹2,999 via UPI 5 minutes ago. Please confirm subscription activation.',
        status: 'open',
        createdAt: '2026-12-22T18:20:00.000Z',
      },
      {
        id: 'tkt_102',
        userId: 'u_sneha',
        userName: 'Sneha',
        category: 'Withdrawal',
        subject: 'Bank transfer payout #po_5 status check',
        message: 'Requested ₹8,200 payout to ICICI account yesterday. Kindly update settlement ETA.',
        status: 'in_progress',
        adminReply: 'Verified KYC & payout batch queued for NEFT settlement today.',
        createdAt: '2026-12-22T11:45:00.000Z',
      },
      {
        id: 'tkt_103',
        userId: 'u_riya',
        userName: 'Riya Kapoor',
        category: 'Verification',
        subject: 'PAN & live selfie review request',
        message: 'Uploaded clear PAN card and live selfie for creator approval.',
        status: 'open',
        createdAt: '2026-12-21T16:10:00.000Z',
      },
      {
        id: 'tkt_104',
        userId: 'u_ananya',
        userName: 'Ananya',
        category: 'Safety',
        subject: 'Spam user in acoustic live stream',
        message: 'Reported @rohit_p for posting promotional links in live chat.',
        status: 'resolved',
        adminReply: 'User warned and muted in live streams. Thank you for reporting!',
        createdAt: '2026-12-20T21:00:00.000Z',
      },
    ],
    subAdmins: [
      {
        id: 'staff_1',
        name: 'Aarav Nair',
        email: 'aarav.ops@mingle.app',
        password: 'Mingle@123',
        role: 'Operations',
        permissions: ['Approvals', 'Creators', 'Reports'],
        allowedSections: ['dashboard', 'users_all', 'users_males', 'users_females', 'users_approvals', 'reports', 'support', 'blocks'],
        status: 'active',
        active: true,
        createdAt: '2026-11-10T09:00:00.000Z',
      },
      {
        id: 'staff_2',
        name: 'Meera Iyer',
        email: 'meera.finance@mingle.app',
        password: 'Finance@123',
        role: 'Finance',
        permissions: ['Withdrawals', 'Revenue', 'Transactions'],
        allowedSections: ['dashboard', 'fin_revenue', 'fin_earnings', 'fin_withdrawals', 'fin_transactions', 'fin_commissions'],
        status: 'active',
        active: true,
        createdAt: '2026-11-18T11:30:00.000Z',
      },
      {
        id: 'staff_3',
        name: 'Kabir Shah',
        email: 'kabir.mod@mingle.app',
        password: 'Mod@123',
        role: 'Moderation',
        permissions: ['Reports', 'Blocks', 'Support'],
        allowedSections: ['dashboard', 'svc_live', 'svc_chats', 'reports', 'support', 'blocks'],
        status: 'suspended',
        active: false,
        createdAt: '2026-12-01T14:15:00.000Z',
      },
    ],
    lastDailyCheckIn: null,
    freeTalkMinutes: 5,
    legalDocs: {
      about: {
        title: 'About Mingle',
        points: [
          'Mingle (Meet • Talk • Connect) is an 18+ social community for live streaming, private chat, voice calls, video calls, and creator gifting.',
          'All members and creators complete 18+ age & identity verification prior to calling, streaming, or withdrawing earnings.',
        ],
      },
      terms: {
        title: 'Terms & Conditions',
        points: [
          'Users must be 18 years or older with valid identity verification.',
          'Access to creator calls, chats, and live streams is governed by active subscription plans and platform rules.',
        ],
      },
      privacy: {
        title: 'Privacy Policy',
        points: [
          'Exact GPS coordinates are never exposed to other users. Approximate distance is displayed only when enabled.',
          'Identity verification documents are encrypted and used solely for 18+ age and safety verification.',
        ],
      },
      guidelines: {
        title: '18+ Community Guidelines',
        points: [
          'Zero tolerance for harassment, underage accounts, or non-consensual behavior.',
          'Female creators have instant Report and Block controls across chats, calls, and meet-up requests.',
        ],
      },
    },
    randomConnectConfig: { enabled: true, allowText: true, allowAudio: true, allowVideo: true },
    maleConversations: mapConversations(activitySeed.maleConversations),
    femaleConversations: mapConversations(activitySeed.femaleConversations),
    creatorTransactions: activitySeed.creatorTransactions as Transaction[],
    memberTransactions: [
      {
        id: 'mtx_1',
        userId: 'u_arjun',
        direction: 'debit',
        category: 'subscription',
        title: 'Diamond Plan (90 Days)',
        details: 'VIP Private Rooms • Priority Chat & Video Calls',
        amountInr: 2999,
        counterpartyName: 'Arjun Verma',
        createdAt: '2026-12-22T18:10:00.000Z',
        dateLabel: '22 Dec, 06:10 PM',
      },
      {
        id: 'mtx_2',
        userId: 'u_rahul',
        direction: 'debit',
        category: 'subscription',
        title: 'Premium Plan (30 Days)',
        details: 'All Private Live Rooms • Video Call Requests',
        amountInr: 1499,
        counterpartyName: 'Rahul Sharma',
        createdAt: '2026-12-21T15:30:00.000Z',
        dateLabel: '21 Dec, 03:30 PM',
      },
      {
        id: 'mtx_3',
        userId: 'u_vikram',
        direction: 'debit',
        category: 'coin_recharge',
        title: '500 Gift Coins Pack',
        details: 'UPI Recharge for Virtual Gifts',
        amountInr: 499,
        coins: 500,
        counterpartyName: 'Vikram Singh',
        createdAt: '2026-12-20T20:45:00.000Z',
        dateLabel: '20 Dec, 08:45 PM',
      },
      {
        id: 'mtx_4',
        userId: 'u_karan',
        direction: 'debit',
        category: 'subscription',
        title: 'Basic Plan (7 Days)',
        details: 'Chat & Call Access • Basic Filters',
        amountInr: 499,
        counterpartyName: 'Karan Mehta',
        createdAt: '2026-12-19T12:15:00.000Z',
        dateLabel: '19 Dec, 12:15 PM',
      },
      {
        id: 'mtx_5',
        userId: 'u_arjun',
        direction: 'debit',
        category: 'fan_gifts',
        title: 'Sent Super Fan Trophy to Ananya',
        details: 'Live Stream Virtual Gift',
        amountInr: 499,
        coins: 500,
        giftsCount: 1,
        counterpartyName: 'Ananya',
        createdAt: '2026-12-22T20:05:00.000Z',
        dateLabel: '22 Dec, 08:05 PM',
      },
    ],
    payouts: [...(activitySeed.payouts as Payout[]), ...extraPayouts],
    liveSessions: mapStreams(activitySeed.liveSessions),
    creatorPastStreams: mapStreams(activitySeed.creatorPastStreams),
    bookings: [
      ...bookings,
      ...extraBookings,
      {
        id: 'bk_10',
        memberId: 'u_arjun',
        memberName: 'Arjun Verma',
        memberAvatar: resolvePortrait('rahul'),
        memberVerified: true,
        creatorId: 'c_ananya',
        creatorName: 'Ananya',
        creatorAvatar: resolvePortrait('ananya'),
        sessionType: 'Dinner Date',
        dateLabel: '26 Dec, 8:00 PM',
        timeLabel: '8:00 PM – 10:30 PM',
        durationMins: 150,
        priceInr: 10000,
        locationLabel: 'Jubilee Hills, Hyderabad',
        status: 'confirmed',
        createdAt: '2026-12-22T17:30:00.000Z',
      },
      {
        id: 'bk_11',
        memberId: 'u_vikram',
        memberName: 'Vikram Singh',
        memberAvatar: resolvePortrait('rahul'),
        memberVerified: true,
        creatorId: 'c_sneha',
        creatorName: 'Sneha',
        creatorAvatar: resolvePortrait('sneha'),
        sessionType: 'Evening Meetup',
        dateLabel: '27 Dec, 6:30 PM',
        timeLabel: '6:30 PM – 8:30 PM',
        durationMins: 120,
        priceInr: 8000,
        locationLabel: 'Indiranagar, Bengaluru',
        status: 'requested',
        createdAt: '2026-12-22T19:00:00.000Z',
      },
    ],
    availability: {
      creatorId: 'u_priya',
      isAvailable: true,
      selectedDate: '22 Dec, 2026',
      timeWindow: '7:00 PM – 11:00 PM',
      location: 'Hyderabad',
      pricePerSessionInr: 10000,
      pricePresets: [10000, 15000, 20000],
    },
    creatorOnline: true,
    fanRoomActivated: false,
    notifications: activitySeed.notifications as NotificationItem[],
    reports: seedReports,
    blocks: seedBlocks,
    plans: plansSeed.plans as Plan[],
    gifts: giftsSeed as Gift[],
  };
}

export const MingleRepository = {
  loadState(): PersistedAppState {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return buildInitialState();
      const parsed = JSON.parse(raw) as Partial<PersistedAppState>;
      const fallback = buildInitialState();
      return {
        ...fallback,
        ...parsed,
        creators: parsed.creators?.length ? parsed.creators : fallback.creators,
        topFans: parsed.topFans?.length ? parsed.topFans : fallback.topFans,
        plans: parsed.plans?.length ? parsed.plans : fallback.plans,
        gifts: parsed.gifts?.length ? parsed.gifts : fallback.gifts,
        commissionRates: {
          ...DEFAULT_COMMISSION_RATES,
          ...(parsed.commissionRates ?? {}),
        },
        availability: {
          ...fallback.availability,
          ...(parsed.availability ?? {}),
          location: parsed.availability?.location ?? 'Hyderabad',
        },
        coinPacks: parsed.coinPacks?.length ? parsed.coinPacks : fallback.coinPacks,
        banners: parsed.banners?.length ? parsed.banners : fallback.banners,
        servicePricing: { ...DEFAULT_SERVICE_PRICING, ...(parsed.servicePricing ?? {}) },
        freeCoinsConfig: { ...DEFAULT_FREE_COINS_CONFIG, ...(parsed.freeCoinsConfig ?? {}) },
        groupRooms: parsed.groupRooms ?? fallback.groupRooms,
        callHistory: parsed.callHistory ?? fallback.callHistory,
        supportTickets: parsed.supportTickets ?? fallback.supportTickets,
        subAdmins: parsed.subAdmins ?? fallback.subAdmins,
        lastDailyCheckIn: parsed.lastDailyCheckIn ?? null,
        freeTalkMinutes: parsed.freeTalkMinutes ?? fallback.freeTalkMinutes,
        legalDocs: parsed.legalDocs ?? fallback.legalDocs,
        randomConnectConfig: parsed.randomConnectConfig ?? fallback.randomConnectConfig,
      };
    } catch {
      return buildInitialState();
    }
  },

  saveState(state: PersistedAppState): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in private browsing
    }
  },

  resetState(): PersistedAppState {
    localStorage.removeItem(STORAGE_KEY);
    return buildInitialState();
  },

  getPlans(): Plan[] {
    return plansSeed.plans as Plan[];
  },

  getCoinPacks(): CoinPack[] {
    return plansSeed.coinPacks as CoinPack[];
  },

  getGifts(): Gift[] {
    return giftsSeed as Gift[];
  },

  getBanners(): BannerSlide[] {
    return configSeed.banners as BannerSlide[];
  },

  getConfig() {
    return configSeed;
  },

  getMaleDrawerItems(): MenuItemConfig[] {
    return configSeed.maleDrawerItems as MenuItemConfig[];
  },

  getFemaleDrawerItems(): MenuItemConfig[] {
    return configSeed.femaleDrawerItems as MenuItemConfig[];
  },
};
