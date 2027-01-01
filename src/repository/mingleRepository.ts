/**
 * Production Repository Layer for Mingle.
 * Zero demo seed data and zero localStorage persistence.
 * All runtime state is hydrated from /api/v1/public/config, /api/v1/bootstrap, and /api/v1/admin/bootstrap.
 */

import configSeed from '../data/config.json';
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
  FollowerUser,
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
  Verification,
  Wallet,
} from '../models/types';

export type PortraitKey = keyof typeof MINGLE_ASSETS.portraits;

export function resolvePortrait(key?: string): string {
  const portraits = MINGLE_ASSETS.portraits as Record<string, string>;
  return (key && portraits[key]) || MINGLE_ASSETS.portraits.ananya;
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
  followers: FollowerUser[];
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
  chats?: Array<{
    id: string;
    creatorId: string;
    creatorName: string;
    creatorAvatar: string;
    memberName?: string;
    lastMessage: string;
    lastTimestamp: string;
    messages: Array<{ id: string; sender: string; text: string; timestamp: string }>;
  }>;
  auditLogs?: Array<{
    id: string;
    actorId: string;
    actorName: string;
    action: string;
    entity: string;
    entityId?: string;
    createdAt: string;
  }>;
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
  privateChatCoinsPerMin: 10,
  privateChatFemaleInrPerMin: 5,
  audioCallCoinsPerMin: 40,
  audioCallFemaleInrPerMin: 18,
  videoCallCoinsPerMin: 80,
  videoCallFemaleInrPerMin: 36,
  randomChatCoinsPerMin: 15,
  randomChatFemaleInrPerMin: 6,
  randomAudioCoinsPerMin: 45,
  randomAudioFemaleInrPerMin: 20,
  randomVideoCoinsPerMin: 90,
  randomVideoFemaleInrPerMin: 40,
  liveStreamCoinsPerMin: 20,
  liveStreamFemaleInrPerMin: 8,
  groupRoomCoinsPerMin: 25,
  groupRoomFemaleInrPerMin: 10,
  minWithdrawalInr: 500,
  referralBonusCoins: 50,
  welcomeBonusCoins: 50,
};

export const DEFAULT_FREE_COINS_CONFIG: FreeCoinsConfig = {
  welcomeBonusCoins: 200,
  dailyCheckInCoins: 50,
  freeTalkMinutes: 5,
  promoEnabled: true,
};

export function buildEmptyState(): PersistedAppState {
  return {
    currentUser: null,
    registeredUsers: [],
    verifications: {},
    creators: [],
    topFans: [],
    wallets: {},
    subscriptions: {},
    likedCreatorIds: [],
    followedCreatorIds: [],
    followers: [],
    maleConversations: [],
    femaleConversations: [],
    creatorTransactions: [],
    memberTransactions: [],
    payouts: [],
    liveSessions: [],
    creatorPastStreams: [],
    bookings: [],
    availability: {
      creatorId: '',
      isAvailable: true,
      selectedDate: '22 Dec, 2026',
      timeWindow: '7:00 PM – 11:00 PM',
      location: 'Hyderabad',
      pricePerSessionInr: 10000,
      pricePresets: [10000, 15000, 20000],
    },
    creatorOnline: false,
    fanRoomActivated: false,
    notifications: [],
    reports: [],
    blocks: [],
    plans: [],
    gifts: [],
    commissionRates: { ...DEFAULT_COMMISSION_RATES },
    coinPacks: [],
    banners: [],
    servicePricing: { ...DEFAULT_SERVICE_PRICING },
    freeCoinsConfig: { ...DEFAULT_FREE_COINS_CONFIG },
    groupRooms: [],
    callHistory: [],
    supportTickets: [],
    subAdmins: [],
    lastDailyCheckIn: null,
    freeTalkMinutes: 0,
    chats: [],
    auditLogs: [],
    legalDocs: configSeed.legalDocs as PersistedAppState['legalDocs'],
    randomConnectConfig: {
      enabled: true,
      allowText: true,
      allowAudio: true,
      allowVideo: true,
    },
  };
}

export const MingleRepository = {
  loadState(): PersistedAppState {
    return buildEmptyState();
  },

  saveState(_state: PersistedAppState): void {
    // Persistence is handled exclusively by the backend API.
  },

  resetState(): PersistedAppState {
    return buildEmptyState();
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
