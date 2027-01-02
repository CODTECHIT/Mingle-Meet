import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppScreen,
  Availability,
  BannerSlide,
  Block,
  Booking,
  Call,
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
  Media,
  Payout,
  Plan,
  PlanTier,
  Report,
  ServicePricing,
  SubAdmin,
  SupportTicket,
  Transaction,
  User,
  UserRole,
  Verification,
  Wallet,
} from '../models/types';
import {
  buildEmptyState,
  MingleRepository,
  PersistedAppState,
} from '../repository/mingleRepository';
import { apiRequest, getAccessToken, setAccessToken } from '../services/apiClient';
import { playMessageSound, playNotificationSound } from '../services/soundEffects';
import { connectSocket, disconnectSocket } from '../services/socketClient';

interface ToastMessage {
  id: string;
  text: string;
  tone: 'pink' | 'gold' | 'green' | 'red';
}

interface ReportTarget {
  userId: string;
  name: string;
  avatar: string;
  context: 'profile' | 'chat' | 'call' | 'live';
}

interface AppContextValue {
  state: PersistedAppState;
  restoringSession: boolean;
  screen: AppScreen;
  history: AppScreen[];
  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;
  navigate: (next: AppScreen, opts?: { replace?: boolean; backTo?: AppScreen }) => void;
  goBack: () => void;

  // Selected entities for detail views
  selectedCreatorId: string | null;
  openCreatorProfile: (creatorId: string) => void;
  selectedConversationId: string | null;
  openConversation: (conversationId: string) => void;
  openChatWithCreator: (creator: FemaleProfile) => void;
  openChatWithFan: (fanId: string, fanName: string, fanAvatar: string, badge?: Conversation['badge']) => void;
  markAllConversationsRead: () => void;
  selectedPlanTier: PlanTier;
  openSubscriptionCheckout: (tier: PlanTier) => void;
  cancelSubscription: () => void;
  selectedLiveSessionId: string | null;
  openLiveViewer: (sessionId: string) => void;
  legalDocType: 'about' | 'terms' | 'privacy' | 'guidelines';
  openLegalDoc: (doc: 'about' | 'terms' | 'privacy' | 'guidelines') => void;
  selectedEarningsCategory: string | null;
  setSelectedEarningsCategory: (cat: string | null) => void;

  // Active call modal
  activeCall: Call | null;
  unavailableCreator: { creatorId: string; name: string; avatar: string; status: 'offline' | 'busy' } | null;
  setUnavailableCreator: (val: { creatorId: string; name: string; avatar: string; status: 'offline' | 'busy' } | null) => void;
  startCall: (partnerId: string, partnerName: string, partnerAvatar: string, type: 'voice' | 'video', coinsPerMin: number, incoming?: boolean) => void;
  deductCoinsLive: (coins: number) => void;
  sendGiftInCall: (gift: Gift) => boolean;
  endCall: (durationSec: number) => void;

  // Report & Block modal
  reportTarget: ReportTarget | null;
  openReportBlock: (target: ReportTarget) => void;
  closeReportBlock: () => void;
  submitReport: (reason: string, details: string) => void;
  blockUser: (target: ReportTarget) => void;
  unblockUser: (blockedUserId: string) => void;

  // Auth & Role
  loginWithCredentials: (email: string, password: string, role: UserRole) => Promise<{ ok: boolean; error?: string }>;
  registerUser: (payload: {
    role: UserRole;
    fullName: string;
    email: string;
    password?: string;
    phoneNumber?: string;
    handle: string;
    dateOfBirth: string;
    city?: string;
    bio?: string;
    languages?: string[];
    interests?: string[];
    avatar?: string;
    avatarKey?: string;
    idUploaded: boolean;
    idDocumentType?: Verification['idDocumentType'];
    idDocumentUrl?: string;
    idDocumentKey?: string;
    selfieUploaded: boolean;
    selfieUrl?: string;
    selfieKey?: string;
    introVideoKey?: string;
    galleryKeys?: string[];
    upiId?: string;
    bankAccountNumber?: string;
    ifscCode?: string;
    accountHolderName?: string;
    videoSessionPriceInr?: number;
    termsAccepted?: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  isHandleAvailable: (handle: string) => boolean;
  checkHandleAvailability: (handle: string) => Promise<boolean>;
  logout: () => void;
  hydrateAdminBootstrap: () => Promise<void>;

  // Social & Commerce Actions
  toggleLikeCreator: (creatorId: string) => void;
  toggleFollowCreator: (creatorId: string) => void;
  sendMessage: (
    conversationId: string,
    payload: { kind: 'text' | 'voice' | 'photo' | 'video_invite' | 'gift'; text: string; gift?: Gift; voiceDurationSec?: number; mediaUrl?: string; mediaKey?: string }
  ) => void;
  sendGiftInLive: (sessionId: string, gift: Gift) => boolean;
  rechargeCoins: (coins: number, bonusCoins: number, priceInr: number, packId?: string) => Promise<void>;
  activateSubscription: (planId: PlanTier, priceInr: number, days: number, paymentMethod?: 'upi' | 'card' | 'store') => void;
  bookSession: (creator: FemaleProfile, sessionType: Booking['sessionType'], dateLabel: string, timeLabel: string) => boolean;

  // Female Creator Actions
  toggleCreatorOnline: () => void;
  activateFanRoom: () => void;
  updateAvailability: (patch: Partial<Availability>) => void;
  respondToBooking: (bookingId: string, status: 'confirmed' | 'cancelled' | 'completed') => void;
  rescheduleBooking: (bookingId: string, proposedDateLabel: string, proposedTimeLabel: string, note?: string) => void;
  submitWithdrawal: (amountInr: number, method: 'UPI' | 'Bank Transfer', destination: string) => { ok: boolean; error?: string };
  completeBroadcastSession: (title: string, durationSec: number, viewers: number, giftsCount: number, earningsInr: number) => void;
  updateCreatorStudio: (patch: Partial<FemaleProfile>) => void;
  updateCreatorBankDetails: (patch: { accountHolderName?: string; upiId?: string; bankAccountNumber?: string; ifscCode?: string }) => void;
  addCreatorMedia: (payload: { url: string; caption?: string; locked: boolean; requiredTier?: PlanTier }) => void;
  toggleCreatorMediaLock: (mediaId: string) => void;
  deleteCreatorMedia: (mediaId: string) => void;

  // User settings & notifications
  updateUserProfile: (patch: Partial<User>) => void;
  resubmitKyc: (payload: {
    idDocumentType: 'aadhaar' | 'pan' | 'passport' | 'driving_license';
    idDocumentKey: string;
    selfieKey: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  markAllNotificationsRead: () => void;
  deleteAccount: () => void;

  // Derived helpers
  currentWallet: Wallet;
  isSubscribed: boolean;
  activeSubscriptionPlan: PlanTier;
  visibleCreators: FemaleProfile[];
  activeConversations: Conversation[];
  userCreatorTransactions: Transaction[];
  userMemberTransactions: Transaction[];
  userPayouts: typeof MingleRepository extends never ? never : PersistedAppState['payouts'];
  userPastStreams: LiveSession[];
  unreadNotificationsCount: number;
  toast: ToastMessage | null;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;

  // Admin Panel CRUD mutations (live synced with mobile app)
  adminUpsertUser: (user: User, isNew?: boolean) => void;
  adminDeleteUser: (userId: string) => void;
  adminUpsertCreator: (creator: FemaleProfile, isNew?: boolean) => void;
  adminDeleteCreator: (creatorId: string) => void;
  adminUpsertVerification: (ver: Verification) => void;
  adminDeleteVerification: (userId: string) => void;
  adminUpsertLiveSession: (session: LiveSession, isNew?: boolean) => void;
  adminDeleteLiveSession: (sessionId: string) => void;
  adminUpsertBooking: (booking: Booking, isNew?: boolean) => void;
  adminDeleteBooking: (bookingId: string) => void;
  adminUpsertTransaction: (tx: Transaction, ledger: 'creator' | 'member', isNew?: boolean) => void;
  adminDeleteTransaction: (txId: string, ledger: 'creator' | 'member') => void;
  adminUpsertPayout: (payout: Payout, isNew?: boolean) => void;
  adminDeletePayout: (payoutId: string) => void;
  adminUpsertPlan: (plan: Plan, isNew?: boolean) => void;
  adminDeletePlan: (planId: PlanTier) => void;
  adminUpsertGift: (gift: Gift, isNew?: boolean) => void;
  adminDeleteGift: (giftId: string) => void;
  adminUpsertReport: (report: Report, isNew?: boolean) => void;
  adminDeleteReport: (reportId: string) => void;
  adminUpsertBlock: (block: Block, isNew?: boolean) => void;
  adminDeleteBlock: (blockId: string) => void;
  adminUpdateCommissionRates: (rates: CommissionRates) => void;
  adminRefundPayout: (payoutId: string) => void;
  adminAdjustUserCoins: (userId: string, deltaCoins: number) => void;
  adminToggleMediaLock: (creatorId: string, mediaId: string) => void;
  adminDeleteMedia: (creatorId: string, mediaId: string) => void;
  adminReviewFemaleProfile: (
    creatorId: string,
    status: 'verified' | 'rejected' | 'reverification',
    reason?: string
  ) => void;
  adminSendAnnouncement: (payload: { title: string; body: string; targetRole: 'all' | 'male' | 'female'; type: 'system' | 'live' | 'booking' }) => void;
  adminDeleteNotification: (id: string) => void;
  claimDailyReward: () => boolean;
  createGroupRoom: (payload: {
    title: string;
    description?: string;
    category: string;
    language: string;
    mode: 'audio' | 'video';
    visibility: 'public' | 'private';
    coinsPerMin: number;
    maxParticipants: number;
  }) => Promise<GroupRoom | null>;
  joinGroupRoom: (roomId: string) => Promise<GroupRoom | null>;
  groupRoomAction: (
    roomId: string,
    payload: {
      action:
        | 'join'
        | 'leave'
        | 'request-speak'
        | 'approve-speaker'
        | 'decline-speaker'
        | 'mute'
        | 'remove'
        | 'toggle-lock'
        | 'update-capacity'
        | 'end'
        | 'chat';
      targetUserId?: string;
      capacity?: number;
      text?: string;
    }
  ) => Promise<GroupRoom | null>;
  submitSupportTicket: (payload: { category: SupportTicket['category']; subject: string; message: string }) => void;
  submitCreatorRating: (creatorId: string, stars: number, comment?: string) => void;
  adminReviewPrivateSpace: (creatorId: string, approved: boolean) => void;
  adminRunSettlements: () => Promise<void>;
  adminUpdateServicePricing: (pricing: ServicePricing) => void;
  adminUpdateFreeCoinsConfig: (cfg: FreeCoinsConfig) => void;
  adminUpsertCoinPack: (pack: CoinPack, isNew?: boolean) => void;
  adminDeleteCoinPack: (packId: string) => void;
  adminUpsertGroupRoom: (room: GroupRoom, isNew?: boolean) => void;
  adminDeleteGroupRoom: (roomId: string) => void;
  adminUpdateSupportTicket: (ticket: SupportTicket) => void;
  adminDeleteSupportTicket: (ticketId: string) => void;
  adminUpsertBanner: (banner: BannerSlide, isNew?: boolean) => void;
  adminDeleteBanner: (bannerId: string) => void;
  adminUpsertSubAdmin: (sub: SubAdmin, isNew?: boolean) => void;
  adminDeleteSubAdmin: (subId: string) => void;
  adminUpdateLegalDocs: (docs: NonNullable<PersistedAppState['legalDocs']>) => void;
  adminUpdateRandomConnectConfig: (cfg: NonNullable<PersistedAppState['randomConnectConfig']>) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function nowDateLabel(): string {
  const d = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  return `${d}, ${nowTimeLabel()}`;
}

export function calcAge(dob: string): number {
  if (!dob) return 0;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dob.trim());
  if (!match) {
    const birth = new Date(dob);
    if (Number.isNaN(birth.getTime())) return 0;
    const now = new Date();
    let age = now.getFullYear() - birth.getFullYear();
    const mon = now.getMonth() - birth.getMonth();
    if (mon < 0 || (mon === 0 && now.getDate() < birth.getDate())) age--;
    return Math.max(0, age);
  }
  const yyyy = Number(match[1]);
  const mm = Number(match[2]);
  const dd = Number(match[3]);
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

function initialScreenFromPath(): AppScreen {
  if (typeof window === 'undefined') return 'join';
  const p = window.location.pathname.replace(/\/+$/, '').toLowerCase() || '/';
  const s = new URLSearchParams(window.location.search).get('s') as AppScreen | null;
  if (p === '/male' || p === '/female') return 'login';
  if (
    s === 'onboarding_male' ||
    s === 'onboarding_female' ||
    s === 'login' ||
    s === 'forgot_password'
  ) {
    return s;
  }
  return 'join';
}

function pathForScreen(next: AppScreen, userRole?: UserRole | null): string {
  const stepParam =
    typeof window !== 'undefined' &&
    (next === 'onboarding_male' || next === 'onboarding_female')
      ? new URLSearchParams(window.location.search).get('step')
      : null;

  const buildUrl = (base: string, includeScreen: boolean) => {
    const params = new URLSearchParams();
    if (includeScreen) params.set('s', next);
    if (stepParam) params.set('step', stepParam);
    const qs = params.toString();
    return qs ? `${base}?${qs}` : base;
  };

  if (next === 'join') return '/onboarding';
  if (next === 'onboarding_male' || next === 'onboarding_female') {
    return buildUrl('/onboarding', true);
  }
  if (next === 'login' || next === 'forgot_password') {
    if (typeof window !== 'undefined') {
      const cur = window.location.pathname.replace(/\/+$/, '').toLowerCase();
      if (cur === '/male' || cur === '/female') return cur;
    }
    return buildUrl('/onboarding', next !== 'join');
  }
  if (next.startsWith('female_') || userRole === 'female') {
    return buildUrl('/female', next !== 'female_home');
  }
  if (next.startsWith('male_') || userRole === 'male') {
    return buildUrl('/male', next !== 'male_home');
  }
  return '/onboarding';
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedAppState>(() => buildEmptyState());
  const [screen, setScreen] = useState<AppScreen>(initialScreenFromPath);
  const [history, setHistory] = useState<AppScreen[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [restoringSession, setRestoringSession] = useState(() => {
    if (typeof window === 'undefined') return false;
    const p = window.location.pathname.toLowerCase();
    return p === '/male' || p === '/female';
  });

  const screenRef = React.useRef<AppScreen>(screen);
  const historyRef = React.useRef<AppScreen[]>(history);
  const drawerOpenRef = React.useRef<boolean>(drawerOpen);
  const currentUserRef = React.useRef(state.currentUser);
  screenRef.current = screen;
  historyRef.current = history;
  drawerOpenRef.current = drawerOpen;
  currentUserRef.current = state.currentUser;

  const [selectedCreatorId, setSelectedCreatorId] = useState<string | null>(null);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const selectedConversationIdRef = useRef<string | null>(selectedConversationId);
  selectedConversationIdRef.current = selectedConversationId;
  const [selectedPlanTier, setSelectedPlanTier] = useState<PlanTier>('premium');
  const [selectedLiveSessionId, setSelectedLiveSessionId] = useState<string | null>(null);
  const [legalDocType, setLegalDocType] = useState<'about' | 'terms' | 'privacy' | 'guidelines'>('about');
  const [selectedEarningsCategory, setSelectedEarningsCategory] = useState<string | null>(null);

  const [activeCall, setActiveCall] = useState<Call | null>(null);
  const [unavailableCreator, setUnavailableCreator] = useState<{
    creatorId: string;
    name: string;
    avatar: string;
    status: 'offline' | 'busy';
  } | null>(null);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const hydratePublicConfig = async () => {
    try {
      const cfg = await apiRequest<{
        plans?: Plan[];
        coinPacks?: CoinPack[];
        gifts?: Gift[];
        banners?: BannerSlide[];
        commissionRates?: CommissionRates;
        servicePricing?: ServicePricing;
        freeCoinsConfig?: FreeCoinsConfig;
        randomConnectConfig?: PersistedAppState['randomConnectConfig'];
        legalDocs?: PersistedAppState['legalDocs'];
      }>('/public/config');
      setState((prev) => ({
        ...prev,
        plans: cfg.plans ?? prev.plans,
        coinPacks: cfg.coinPacks ?? prev.coinPacks,
        gifts: cfg.gifts ?? prev.gifts,
        banners: cfg.banners ?? prev.banners,
        commissionRates: cfg.commissionRates ?? prev.commissionRates,
        servicePricing: cfg.servicePricing ?? prev.servicePricing,
        freeCoinsConfig: cfg.freeCoinsConfig ?? prev.freeCoinsConfig,
        randomConnectConfig: cfg.randomConnectConfig ?? prev.randomConnectConfig,
        legalDocs: cfg.legalDocs ?? prev.legalDocs,
      }));
    } catch {
      // Keep empty initial config if offline
    }
  };

  const hydrateUserBootstrap = async (): Promise<User | null> => {
    const data = await apiRequest<{
      currentUser: User;
      wallet: Wallet | null;
      availability?: Availability | null;
      fanRoomActivated?: boolean;
      verification: Verification | null;
      activeSubscription: PersistedAppState['subscriptions'][string] | null;
      plans: Plan[];
      coinPacks: CoinPack[];
      gifts: Gift[];
      banners: BannerSlide[];
      creators: FemaleProfile[];
      bookings: Booking[];
      conversations: Conversation[];
      liveSessions: LiveSession[];
      groupRooms: GroupRoom[];
      transactions: Transaction[];
      payouts: Payout[];
      notifications: NotificationItem[];
      blocks: Block[];
      callHistory: CallRecord[];
      topFans?: PersistedAppState['topFans'];
      supportTickets: SupportTicket[];
      followedIds: string[];
      likedIds: string[];
      followers?: FollowerUser[];
      commissionRates?: CommissionRates;
      servicePricing?: ServicePricing;
      freeCoinsConfig?: FreeCoinsConfig;
      randomConnectConfig?: PersistedAppState['randomConnectConfig'];
      legalDocs?: PersistedAppState['legalDocs'];
    }>('/bootstrap');

    const uid = data.currentUser.id;
    const isFemale = data.currentUser.role === 'female';
    const selfCreator = isFemale ? (data.creators ?? []).find((c) => c.userId === uid) : undefined;
    setState((prev) => {
      if (prev.currentUser?.id === uid) {
        const prevNotifIds = new Set(prev.notifications.map((n) => n.id));
        const newNotifs = (data.notifications ?? []).filter((n) => !n.read && !prevNotifIds.has(n.id));
        if (newNotifs.length > 0) {
          playNotificationSound();
          const nonMsgNotif = newNotifs.find((n) => n.type !== 'message');
          if (nonMsgNotif) {
            window.setTimeout(() => {
              showToast(`🔔 ${nonMsgNotif.title}: ${nonMsgNotif.body}`, 'gold');
            }, 0);
          }
        }

        const prevConvs = isFemale ? prev.femaleConversations : prev.maleConversations;
        const prevMsgIds = new Set(prevConvs.flatMap((c) => c.messages.map((m) => m.id)));
        const newIncomingPairs: Array<{ convId: string; senderName: string; text: string }> = [];
        for (const c of data.conversations ?? []) {
          const isViewingThisChat =
            screenRef.current === 'chat_detail' && selectedConversationIdRef.current === c.id;
          if (isViewingThisChat) continue;
          for (const m of c.messages) {
            if (m.senderId !== uid && !prevMsgIds.has(m.id)) {
              newIncomingPairs.push({
                convId: c.id,
                senderName: c.participantName || 'New message',
                text: m.text || 'Sent you a message',
              });
            }
          }
        }
        if (newIncomingPairs.length > 0) {
          playMessageSound();
          const latest = newIncomingPairs[newIncomingPairs.length - 1];
          const preview = latest.text.length > 48 ? `${latest.text.slice(0, 48)}…` : latest.text;
          window.setTimeout(() => {
            showToast(`💬 ${latest.senderName}: ${preview}`, 'pink');
          }, 0);
        }
      }
      return {
        ...prev,
        currentUser: data.currentUser,
        creatorOnline: selfCreator ? selfCreator.status !== 'offline' : prev.creatorOnline,
        availability: data.availability ?? prev.availability,
        fanRoomActivated: data.fanRoomActivated ?? prev.fanRoomActivated,
      registeredUsers: [data.currentUser],
      wallets: data.wallet ? { ...prev.wallets, [uid]: data.wallet } : prev.wallets,
      lastDailyCheckIn: (data.wallet as (Wallet & { lastDailyCheckIn?: string | null }) | undefined)?.lastDailyCheckIn ?? prev.lastDailyCheckIn,
      freeTalkMinutes: (data.wallet as (Wallet & { freeTalkMinutes?: number }) | undefined)?.freeTalkMinutes ?? prev.freeTalkMinutes,
      verifications: data.verification ? { ...prev.verifications, [uid]: data.verification } : prev.verifications,
      subscriptions: { ...prev.subscriptions, [uid]: data.activeSubscription ?? null },
      plans: data.plans ?? prev.plans,
      coinPacks: data.coinPacks ?? prev.coinPacks,
      gifts: data.gifts ?? prev.gifts,
      banners: data.banners ?? prev.banners,
      creators: data.creators ?? [],
      bookings: data.bookings ?? [],
      maleConversations: isFemale ? [] : (data.conversations ?? []),
      femaleConversations: isFemale ? (data.conversations ?? []) : [],
      liveSessions: (data.liveSessions ?? []).filter((s) => s.isLive),
      creatorPastStreams: (data.liveSessions ?? []).filter(
        (s) => !s.isLive && (s.hostId === uid || (selfCreator && s.hostId === selfCreator.id))
      ),
      groupRooms: data.groupRooms ?? [],
      creatorTransactions: isFemale ? (data.transactions ?? []) : [],
      memberTransactions: isFemale ? [] : (data.transactions ?? []),
      payouts: data.payouts ?? [],
      notifications: data.notifications ?? [],
      blocks: data.blocks ?? [],
      callHistory: data.callHistory ?? [],
      topFans: data.topFans ?? prev.topFans,
      supportTickets: data.supportTickets ?? [],
      followedCreatorIds: data.followedIds ?? [],
      likedCreatorIds: data.likedIds ?? [],
      followers: data.followers ?? [],
      commissionRates: data.commissionRates ?? prev.commissionRates,
      servicePricing: data.servicePricing ?? prev.servicePricing,
      freeCoinsConfig: data.freeCoinsConfig ?? prev.freeCoinsConfig,
      randomConnectConfig: data.randomConnectConfig ?? prev.randomConnectConfig,
      legalDocs: data.legalDocs ?? prev.legalDocs,
      };
    });
    return data.currentUser;
  };

  const hydrateAdminBootstrap = async () => {
    const data = await apiRequest<Partial<PersistedAppState>>('/admin/bootstrap');
    setState((prev) => ({
      ...prev,
      ...data,
      currentUser: prev.currentUser,
    }));
  };

  const didInitRef = React.useRef(false);

  useEffect(() => {
    if (didInitRef.current) return;
    didInitRef.current = true;
    void hydratePublicConfig();
    if (/^\/admin(\/|$)/i.test(window.location.pathname)) return;
    const initPath = window.location.pathname.replace(/\/+$/, '').toLowerCase() || '/';
    if (initPath === '/' || initPath === '/onboarding') {
      return;
    }
    const AUTH_SCREENS = new Set<AppScreen>([
      'join',
      'login',
      'onboarding_male',
      'onboarding_female',
      'forgot_password',
      'verification_status',
    ]);
    const restoreScreen = (role: 'male' | 'female') => {
      const urlScreen = new URLSearchParams(window.location.search).get('s') as AppScreen | null;
      const historyScreen = (window.history.state as { screen?: AppScreen } | null)?.screen;
      const candidate = urlScreen ?? historyScreen;
      if (candidate && !AUTH_SCREENS.has(candidate)) {
        setScreen(candidate);
        return;
      }
      setScreen(role === 'male' ? 'male_home' : 'female_home');
    };
    const matchesPathRole = (role: 'male' | 'female') =>
      (initPath === '/male' && role === 'male') || (initPath === '/female' && role === 'female');
    const tryRestore = async () => {
      const restored = await apiRequest<{ authenticated: boolean; accessToken: string | null }>(
        '/auth/restore',
        { method: 'POST' },
      );
      if (restored?.authenticated && restored.accessToken) {
        setAccessToken(restored.accessToken);
        const user = await hydrateUserBootstrap();
        if (user && matchesPathRole(user.role)) {
          connectSocket();
          restoreScreen(user.role);
        }
      }
    };
    (async () => {
      if (!getAccessToken()) {
        // Tab was closed / new tab opened: stay signed out until user signs in
        setRestoringSession(false);
        return;
      }
      try {
        const user = await hydrateUserBootstrap();
        if (user && matchesPathRole(user.role)) {
          connectSocket();
          restoreScreen(user.role);
          return;
        }
      } catch {
        // fallback to refresh cookie if tab token needed refresh
      }
      try {
        await tryRestore();
      } catch {
        // Retry once after brief delay for flaky mobile networks
        await new Promise((r) => setTimeout(r, 700));
        try {
          await tryRestore();
        } catch {
          // Not logged in
        }
      } finally {
        setRestoringSession(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (restoringSession) return;
    if (/^\/admin(\/|$)/i.test(window.location.pathname)) return;
    const targetUrl = pathForScreen(screen, state.currentUser?.role);
    const currentUrl = window.location.pathname + window.location.search;
    if (currentUrl !== targetUrl || (window.history.state as { screen?: AppScreen } | null)?.screen !== screen) {
      window.history.replaceState({ screen }, '', targetUrl);
    }
  }, [screen, state.currentUser?.role, restoringSession]);

  useEffect(() => {
    const uid = state.currentUser?.id;
    if (!uid) return;
    const sock = connectSocket();
    if (!sock) return;

    const onChatMessage = (payload: { conversationId: string; message: Conversation['messages'][number] }) => {
      const isViewingThisChat =
        screenRef.current === 'chat_detail' &&
        selectedConversationIdRef.current === payload.conversationId;
      if (payload.message.senderId !== uid && !isViewingThisChat) {
        playMessageSound();
      }
      setState((prev) => {
        const key = prev.currentUser?.role === 'female' ? 'femaleConversations' : 'maleConversations';
        const targetConv = prev[key].find((c) => c.id === payload.conversationId);
        if (payload.message.senderId !== uid && !isViewingThisChat) {
          const senderName = targetConv?.participantName || 'New message';
          const rawText = payload.message.text || 'Sent you a message';
          const preview = rawText.length > 48 ? `${rawText.slice(0, 48)}…` : rawText;
          window.setTimeout(() => {
            showToast(`💬 ${senderName}: ${preview}`, 'pink');
          }, 0);
        }
        return {
          ...prev,
          [key]: prev[key].map((c) =>
            c.id === payload.conversationId
              ? {
                  ...c,
                  lastMessageText: payload.message.text,
                  lastMessageTime: payload.message.timeLabel,
                  lastMessageSentByMe: payload.message.senderId === uid,
                  messages: c.messages.some((m) => m.id === payload.message.id)
                    ? c.messages
                    : [...c.messages, payload.message],
                }
              : c
          ),
        };
      });
    };

    const onPresence = (payload: { creatorId: string; status: FemaleProfile['status'] }) => {
      setState((prev) => ({
        ...prev,
        creators: prev.creators.map((c) =>
          c.id === payload.creatorId ? { ...c, status: payload.status } : c
        ),
      }));
    };

    const onGroupUpdated = (payload: { room?: GroupRoom }) => {
      const updated = payload?.room;
      if (!updated?.id) return;
      setState((prev) => {
        const exists = prev.groupRooms.some((r) => r.id === updated.id);
        return {
          ...prev,
          groupRooms: exists
            ? prev.groupRooms.map((r) => (r.id === updated.id ? updated : r))
            : [updated, ...prev.groupRooms],
        };
      });
    };

    sock.on('chat:message', onChatMessage);
    sock.on('presence:update', onPresence);
    sock.on('group:updated', onGroupUpdated);
    return () => {
      sock.off('chat:message', onChatMessage);
      sock.off('presence:update', onPresence);
      sock.off('group:updated', onGroupUpdated);
    };
  }, [state.currentUser?.id]);

  useEffect(() => {
    const uid = state.currentUser?.id;
    if (!uid || /^\/admin(\/|$)/i.test(window.location.pathname)) return;
    const refresh = () => {
      void hydrateUserBootstrap().catch(() => {});
    };
    const onFocus = () => refresh();
    window.addEventListener('focus', onFocus);
    const timer = window.setInterval(refresh, 5000);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.clearInterval(timer);
    };
  }, [state.currentUser?.id]);

  // Poll incoming calls every 2s for online female creators so calls ring immediately over HTTPS
  useEffect(() => {
    const user = state.currentUser;
    if (!user || user.role !== 'female' || activeCall || /^\/admin(\/|$)/i.test(window.location.pathname)) {
      return;
    }
    let cancelled = false;
    const checkIncoming = async () => {
      try {
        const res = await apiRequest<{
          incomingCall: {
            id: string;
            callerId: string;
            callerName: string;
            callerAvatar: string;
            receiverId: string;
            type: 'voice' | 'video';
            ratePerMin: number;
            createdAt: string;
          } | null;
        }>('/calls/incoming');
        if (!cancelled && res.incomingCall) {
          const inc = res.incomingCall;
          setActiveCall({
            id: inc.id,
            callerId: inc.callerId,
            receiverId: inc.receiverId,
            partnerName: inc.callerName,
            partnerAvatar: inc.callerAvatar,
            type: inc.type,
            status: 'ringing',
            incoming: true,
            coinsPerMin: inc.ratePerMin,
            startedAt: inc.createdAt,
            durationSec: 0,
          });
        }
      } catch {
        // ignore transient network errors
      }
    };
    void checkIncoming();
    const timer = window.setInterval(() => void checkIncoming(), 2000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [state.currentUser?.id, state.currentUser?.role, activeCall]);

  useEffect(() => {
    if (/^\/admin(\/|$)/i.test(window.location.pathname)) return;
    window.history.replaceState({ screen: screenRef.current }, '');

    const onPopState = () => {
      if (drawerOpenRef.current) {
        setDrawerOpen(false);
        window.history.pushState({ screen: screenRef.current }, '');
        return;
      }
      const prevHist = historyRef.current;
      const user = currentUserRef.current;
      const home: AppScreen = !user
        ? 'join'
        : user.role === 'male'
          ? 'male_home'
          : 'female_home';

      if (prevHist.length > 0) {
        const prevScreen = prevHist[prevHist.length - 1];
        setHistory(prevHist.slice(0, -1));
        setScreen(prevScreen);
      } else if (screenRef.current !== home) {
        setScreen(home);
        window.history.pushState({ screen: home }, '');
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const showToast = (text: string, tone: ToastMessage['tone'] = 'pink') => {
    const id = `t_${Date.now()}`;
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3000);
  };

  const navigate = (next: AppScreen, opts?: { replace?: boolean; backTo?: AppScreen }) => {
    setDrawerOpen(false);
    const targetPath = pathForScreen(next, currentUserRef.current?.role);
    if (opts?.replace) {
      const nextHistory = opts.backTo ? [opts.backTo] : [];
      setHistory(nextHistory);
      setScreen(next);
      if (!/^\/admin(\/|$)/i.test(window.location.pathname)) {
        window.history.replaceState({ screen: next }, '', targetPath);
        if (opts.backTo) {
          window.history.pushState({ screen: next }, '', targetPath);
        }
      }
      return;
    }
    if (next === screenRef.current) return;
    setHistory((prev) => [...prev.slice(-15), screenRef.current]);
    setScreen(next);
    if (!/^\/admin(\/|$)/i.test(window.location.pathname)) {
      window.history.pushState({ screen: next }, '', targetPath);
    }
  };

  const goBack = () => {
    setDrawerOpen(false);
    setHistory((prev) => {
      if (prev.length === 0) {
        const home: AppScreen = !state.currentUser
          ? 'join'
          : state.currentUser.role === 'male'
            ? 'male_home'
            : 'female_home';
        setScreen(home);
        return [];
      }
      const next = prev[prev.length - 1];
      setScreen(next);
      return prev.slice(0, -1);
    });
  };

  const currentWallet: Wallet = useMemo(() => {
    if (!state.currentUser) {
      return { userId: 'guest', coinsBalance: 0, earningsInrBalance: 0, rewardsPoints: 0, updatedAt: '' };
    }
    return (
      state.wallets[state.currentUser.id] ?? {
        userId: state.currentUser.id,
        coinsBalance: 250,
        earningsInrBalance: 0,
        rewardsPoints: 50,
        updatedAt: new Date().toISOString(),
      }
    );
  }, [state.currentUser, state.wallets]);

  const isSubscribed = useMemo(() => {
    if (!state.currentUser) return false;
    const sub = state.subscriptions[state.currentUser.id];
    return Boolean(sub && sub.status === 'active');
  }, [state.currentUser, state.subscriptions]);

  const activeSubscriptionPlan: PlanTier = useMemo(() => {
    if (!state.currentUser) return 'free';
    const sub = state.subscriptions[state.currentUser.id];
    if (sub && sub.status === 'active') return sub.planId;
    return 'free';
  }, [state.currentUser, state.subscriptions]);

  const blockedIds = useMemo(
    () => new Set(state.blocks.map((b) => b.blockedUserId)),
    [state.blocks]
  );

  const visibleCreators = useMemo(() => {
    const rank: Record<FemaleProfile['status'], number> = {
      live: 0,
      online: 1,
      busy: 2,
      new: 3,
      offline: 4,
    };
    return state.creators
      .filter((c) => !blockedIds.has(c.id) && !blockedIds.has(c.userId))
      .sort((a, b) => (rank[a.status] ?? 4) - (rank[b.status] ?? 4));
  }, [state.creators, blockedIds]);

  const activeConversations = useMemo(() => {
    const list =
      state.currentUser?.role === 'female' ? state.femaleConversations : state.maleConversations;
    return list.filter((c) => !blockedIds.has(c.participantId));
  }, [state.currentUser?.role, state.maleConversations, state.femaleConversations, blockedIds]);

  const userCreatorTransactions = useMemo(() => {
    if (!state.currentUser) return [];
    const uid = state.currentUser.id;
    return state.creatorTransactions.filter((t) => t.userId === uid);
  }, [state.currentUser, state.creatorTransactions]);

  const userMemberTransactions = useMemo(() => {
    if (!state.currentUser) return [];
    const uid = state.currentUser.id;
    return state.memberTransactions.filter((t) => t.userId === uid);
  }, [state.currentUser, state.memberTransactions]);

  const userPayouts = useMemo(() => {
    if (!state.currentUser) return [];
    const uid = state.currentUser.id;
    const myCreatorId = state.creators.find((c) => c.userId === uid)?.id;
    return state.payouts.filter((p) => p.creatorId === uid || (myCreatorId && p.creatorId === myCreatorId));
  }, [state.currentUser, state.payouts, state.creators]);

  const userPastStreams = useMemo(() => {
    if (!state.currentUser) return [];
    const uid = state.currentUser.id;
    const myCreatorId = state.creators.find((c) => c.userId === uid)?.id;
    return state.creatorPastStreams.filter(
      (s) => s.hostId === uid || (myCreatorId && s.hostId === myCreatorId) || (uid === 'u_priya' && s.hostId === 'c_priya')
    );
  }, [state.currentUser, state.creatorPastStreams, state.creators]);

  const unreadNotificationsCount = useMemo(() => {
    if (!state.currentUser) return 0;
    return state.notifications.filter(
      (n) => n.role === state.currentUser?.role && !n.read
    ).length;
  }, [state.currentUser, state.notifications]);

  const requireVerified = (actionLabel: string): boolean => {
    if (!state.currentUser) return false;
    if (state.currentUser.verificationStatus !== 'verified') {
      showToast(`Complete 18+ ID & Selfie verification before you can ${actionLabel}.`, 'gold');
      navigate('verification_status');
      return false;
    }
    return true;
  };

  const openCreatorProfile = (creatorId: string) => {
    setSelectedCreatorId(creatorId);
    navigate('profile_detail');
  };

  const openConversation = (conversationId: string) => {
    setSelectedConversationId(conversationId);
    void apiRequest(`/conversations/${conversationId}/read`, { method: 'POST' }).catch(() => {});
    setState((prev) => {
      const key = prev.currentUser?.role === 'female' ? 'femaleConversations' : 'maleConversations';
      return {
        ...prev,
        [key]: prev[key].map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c)),
      };
    });
    navigate('chat_detail');
  };

  const openChatWithCreator = (creator: FemaleProfile) => {
    const existing = state.maleConversations.find(
      (c) => c.participantId === creator.id || c.participantId === creator.userId,
    );
    if (existing) {
      openConversation(existing.id);
      return;
    }
    const tempId = `conv_${Date.now()}`;
    const newConv: Conversation = {
      id: tempId,
      participantId: creator.userId,
      participantName: creator.name,
      participantAvatar: creator.avatar,
      participantRole: 'female',
      verified: creator.verified,
      online: creator.status === 'online' || creator.status === 'live',
      badge: 'Premium',
      unreadCount: 0,
      lastMessageKind: 'text',
      lastMessageText: `Say hi to ${creator.name}!`,
      lastMessageTime: 'Now',
      messages: [],
    };
    setState((prev) => ({
      ...prev,
      maleConversations: [newConv, ...prev.maleConversations],
    }));
    setSelectedConversationId(tempId);
    navigate('chat_detail');
    void apiRequest<{ conversationId: string }>('/conversations', {
      method: 'POST',
      body: JSON.stringify({ partnerUserId: creator.userId }),
    })
      .then((res) => {
        if (!res?.conversationId) return;
        setState((prev) => ({
          ...prev,
          maleConversations: prev.maleConversations.map((c) =>
            c.id === tempId ? { ...c, id: res.conversationId } : c
          ),
        }));
        setSelectedConversationId((curr) => (curr === tempId ? res.conversationId : curr));
      })
      .catch(() => {});
  };

  const openChatWithFan = (
    fanId: string,
    fanName: string,
    fanAvatar: string,
    badge?: Conversation['badge']
  ) => {
    const firstWord = fanName.split(' ')[0].toLowerCase();
    const existing = state.femaleConversations.find(
      (c) =>
        c.participantId === fanId ||
        c.participantName.toLowerCase().startsWith(firstWord)
    );
    if (existing) {
      openConversation(existing.id);
      return;
    }
    const tempId = `fconv_${Date.now()}`;
    const newConv: Conversation = {
      id: tempId,
      participantId: fanId,
      participantName: fanName,
      participantAvatar: fanAvatar,
      participantRole: 'male',
      verified: true,
      online: true,
      badge: badge ?? 'VIP',
      unreadCount: 0,
      lastMessageKind: 'text',
      lastMessageText: `Start chatting with ${fanName}`,
      lastMessageTime: 'Now',
      messages: [],
    };
    setState((prev) => ({
      ...prev,
      femaleConversations: [newConv, ...prev.femaleConversations],
    }));
    setSelectedConversationId(tempId);
    navigate('chat_detail');
    void apiRequest<{ conversationId: string }>('/conversations', {
      method: 'POST',
      body: JSON.stringify({ partnerUserId: fanId }),
    })
      .then((res) => {
        if (!res?.conversationId) return;
        setState((prev) => ({
          ...prev,
          femaleConversations: prev.femaleConversations.map((c) =>
            c.id === tempId ? { ...c, id: res.conversationId } : c
          ),
        }));
        setSelectedConversationId((curr) => (curr === tempId ? res.conversationId : curr));
      })
      .catch(() => {});
  };

  const openSubscriptionCheckout = (tier: PlanTier) => {
    setSelectedPlanTier(tier);
    navigate('subscription_checkout');
  };

  const cancelSubscription = () => {
    if (!state.currentUser) return;
    syncApi('/subscriptions/cancel', 'POST');
    const uid = state.currentUser.id;
    setState((prev) => {
      const updatedUser: User = { ...prev.currentUser!, planTier: 'free' };
      const existingSub = prev.subscriptions[uid];
      return {
        ...prev,
        currentUser: updatedUser,
        registeredUsers: prev.registeredUsers.map((u) => (u.id === uid ? updatedUser : u)),
        subscriptions: existingSub
          ? {
              ...prev.subscriptions,
              [uid]: { ...existingSub, status: 'cancelled' },
            }
          : prev.subscriptions,
      };
    });
    showToast('Private Space subscription cancelled.', 'pink');
  };

  const openLiveViewer = (sessionId: string) => {
    const liveRate = state.servicePricing?.liveStreamCoinsPerMin ?? 20;
    if (
      state.currentUser?.role === 'male' &&
      liveRate > 0 &&
      currentWallet.coinsBalance < liveRate &&
      state.freeTalkMinutes <= 0
    ) {
      showToast(`Insufficient coins (${liveRate} coins/min required for Live). Please recharge.`, 'gold');
      navigate('wallet');
      return;
    }
    if (!requireVerified('join live rooms')) return;
    setSelectedLiveSessionId(sessionId);
    navigate('live_viewer');
  };

  const openLegalDoc = (doc: 'about' | 'terms' | 'privacy' | 'guidelines') => {
    setLegalDocType(doc);
    navigate('legal_doc');
  };

  const startCall = async (
    partnerId: string,
    partnerName: string,
    partnerAvatar: string,
    type: 'voice' | 'video' | 'random',
    _coinsPerMin: number,
    incoming = false,
    mediaMode?: 'audio' | 'video'
  ) => {
    const targetCreator = state.creators.find((c) => c.id === partnerId || c.userId === partnerId);
    if (!incoming) {
      if (targetCreator?.status === 'offline') {
        setUnavailableCreator({
          creatorId: targetCreator.id,
          name: partnerName,
          avatar: partnerAvatar,
          status: 'offline',
        });
        return;
      }
      if (targetCreator?.status === 'busy') {
        setUnavailableCreator({
          creatorId: targetCreator.id,
          name: partnerName,
          avatar: partnerAvatar,
          status: 'busy',
        });
        return;
      }
    }
    const effectiveRate =
      type === 'video'
        ? (state.servicePricing?.videoCallCoinsPerMin ?? 80)
        : type === 'random'
          ? mediaMode === 'audio'
            ? (state.servicePricing?.randomAudioCoinsPerMin ?? 45)
            : (state.servicePricing?.randomVideoCoinsPerMin ?? 90)
          : (state.servicePricing?.audioCallCoinsPerMin ?? 40);

    if (
      !incoming &&
      state.currentUser?.role === 'male' &&
      effectiveRate > 0 &&
      currentWallet.coinsBalance < effectiveRate &&
      state.freeTalkMinutes <= 0
    ) {
      showToast(`Insufficient coins (${effectiveRate} coins/min required). Please recharge.`, 'gold');
      navigate('wallet');
      return;
    }
    if (!incoming && state.currentUser?.role === 'female') {
      showToast('Only male members can initiate calls.', 'pink');
      return;
    }
    if (!requireVerified(`start a ${type} call`)) return;
    let serverCallId = `call_${Date.now()}`;
    let resolvedReceiverId = targetCreator?.userId ?? partnerId;
    if (!incoming && (targetCreator || partnerId)) {
      try {
        const started = await apiRequest<{ ok: boolean; callId?: string; receiverUserId?: string }>('/calls/start', {
          method: 'POST',
          body: JSON.stringify(
            targetCreator
              ? { creatorId: targetCreator.id, type, ...(mediaMode ? { mediaMode } : {}) }
              : { receiverUserId: partnerId, type, ...(mediaMode ? { mediaMode } : {}) }
          ),
        });
        if (started.callId) serverCallId = started.callId;
        if (started.receiverUserId) resolvedReceiverId = started.receiverUserId;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'User is unavailable.';
        const isOffline = /offline/i.test(msg);
        const isBusy = /busy/i.test(msg);
        if ((isOffline || isBusy) && targetCreator) {
          const nextStatus = isOffline ? 'offline' : 'busy';
          setState((prev) => ({
            ...prev,
            creators: prev.creators.map((c) =>
              c.id === targetCreator.id ? { ...c, status: nextStatus } : c
            ),
          }));
          setUnavailableCreator({
            creatorId: targetCreator.id,
            name: partnerName,
            avatar: partnerAvatar,
            status: nextStatus,
          });
          return;
        }
        showToast(msg, 'gold');
        return;
      }
    }
    setState((prev) => ({
      ...prev,
      creators: prev.creators.map((c) =>
        c.id === partnerId || c.userId === partnerId ? { ...c, status: 'busy' } : c
      ),
    }));
    setActiveCall({
      id: serverCallId,
      callerId: incoming ? partnerId : (state.currentUser?.id ?? 'u_rahul'),
      receiverId: incoming ? (state.currentUser?.id ?? 'u_rahul') : resolvedReceiverId,
      partnerName,
      partnerAvatar,
      type,
      status: 'ringing',
      incoming,
      coinsPerMin: effectiveRate,
      startedAt: new Date().toISOString(),
      durationSec: 0,
      totalCoins: 0,
    });
  };

  const deductCoinsLive = (coins: number) => {
    if (coins <= 0) return;
    setState((prev) => {
      const uid = prev.currentUser?.id;
      if (!uid || prev.currentUser?.role !== 'male') return prev;
      const w = prev.wallets[uid];
      if (!w) return prev;
      return {
        ...prev,
        wallets: {
          ...prev.wallets,
          [uid]: {
            ...w,
            coinsBalance: Math.max(0, w.coinsBalance - coins),
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });
  };

  const sendGiftInCall = (gift: Gift): boolean => {
    if (!state.currentUser || !activeCall) return false;
    const isMale = state.currentUser.role === 'male';
    if (isMale && currentWallet.coinsBalance < gift.coins) {
      showToast('Not enough coins. Recharge your wallet to send this gift.', 'gold');
      return false;
    }
    if (isMale) {
      const targetCreator = state.creators.find(
        (c) => c.id === activeCall.receiverId || c.userId === activeCall.receiverId
      );
      if (targetCreator) {
        syncApi('/gifts/send', 'POST', { creatorId: targetCreator.id, giftId: gift.id, context: 'call' });
      }
    }
    setState((prev) => {
      const uid = prev.currentUser!.id;
      const w = prev.wallets[uid] ?? currentWallet;
      const nextWallets = {
        ...prev.wallets,
        [uid]: isMale
          ? { ...w, coinsBalance: Math.max(0, w.coinsBalance - gift.coins), updatedAt: new Date().toISOString() }
          : { ...w, earningsInrBalance: w.earningsInrBalance + gift.inrValue, updatedAt: new Date().toISOString() },
      };
      const tx: Transaction = {
        id: `tx_${Date.now()}`,
        userId: uid,
        direction: isMale ? 'debit' : 'credit',
        category: 'fan_gifts',
        title: `Call Gift (${gift.name} ${gift.emoji})`,
        details: `${gift.coins} coins with ${activeCall.partnerName}`,
        amountInr: isMale ? 0 : gift.inrValue,
        coins: gift.coins,
        giftsCount: 1,
        counterpartyName: activeCall.partnerName,
        createdAt: new Date().toISOString(),
        dateLabel: nowDateLabel(),
      };
      return {
        ...prev,
        wallets: nextWallets,
        memberTransactions: isMale ? [tx, ...prev.memberTransactions] : prev.memberTransactions,
        creatorTransactions: !isMale ? [tx, ...prev.creatorTransactions] : prev.creatorTransactions,
      };
    });
    showToast(`Sent ${gift.name} ${gift.emoji} (${gift.coins} coins) during call!`, 'gold');
    return true;
  };

  const endCall = (durationSec: number) => {
    if (!activeCall || !state.currentUser) {
      setActiveCall(null);
      return;
    }
    const partnerTargetId =
      activeCall.receiverId === state.currentUser.id ? activeCall.callerId : activeCall.receiverId;
    const restoreCreatorStatus = (prev: PersistedAppState): FemaleProfile[] =>
      prev.creators.map((c) => {
        if (c.id === partnerTargetId || c.userId === partnerTargetId || c.userId === prev.currentUser?.id) {
          if (c.status === 'busy') {
            const isSelf = c.userId === prev.currentUser?.id;
            return { ...c, status: isSelf && !prev.creatorOnline ? 'offline' : 'online' };
          }
        }
        return c;
      });

    const targetCreator = state.creators.find(
      (c) => c.id === partnerTargetId || c.userId === partnerTargetId,
    );
    void apiRequest('/calls/end', {
      method: 'POST',
      body: JSON.stringify({
        callId: activeCall.id,
        ...(targetCreator ? { creatorId: targetCreator.id } : {}),
        type: activeCall.type,
        durationSec,
      }),
    })
      .then(() => hydrateUserBootstrap())
      .catch(() => {});

    const mins = durationSec > 2 ? Math.max(1, Math.ceil(durationSec / 60)) : 0;
    const coinsSpent = mins * activeCall.coinsPerMin;
    const femaleRate =
      activeCall.type === 'video'
        ? (state.servicePricing?.videoCallFemaleInrPerMin ?? 36)
        : (state.servicePricing?.audioCallFemaleInrPerMin ?? 18);
    const inrEarned =
      durationSec < 30
        ? 0
        : durationSec <= 80
          ? Math.round(femaleRate * 0.5)
          : Math.ceil(durationSec / 60) * femaleRate;

    if (coinsSpent > 0) {
      setState((prev) => {
        const uid = prev.currentUser!.id;
        const wallet = prev.wallets[uid] ?? {
          userId: uid,
          coinsBalance: 0,
          earningsInrBalance: 0,
          rewardsPoints: 0,
          updatedAt: new Date().toISOString(),
        };
        const isMale = prev.currentUser!.role === 'male';
        const nextWallet: Wallet = isMale
          ? { ...wallet, updatedAt: new Date().toISOString() }
          : { ...wallet, earningsInrBalance: wallet.earningsInrBalance + inrEarned, updatedAt: new Date().toISOString() };

        const tx: Transaction = {
          id: `tx_${Date.now()}`,
          userId: uid,
          direction: isMale ? 'debit' : 'credit',
          category: activeCall.type === 'video' ? 'video_call' : 'voice_call',
          title: `${activeCall.type === 'video' ? 'Video' : 'Voice'} Call with ${activeCall.partnerName}`,
          details: `${mins} min${mins > 1 ? 's' : ''}`,
          amountInr: isMale ? 0 : inrEarned,
          coins: coinsSpent,
          durationMins: mins,
          counterpartyName: activeCall.partnerName,
          createdAt: new Date().toISOString(),
          dateLabel: nowDateLabel(),
        };

        const record: CallRecord = {
          id: `ch_${Date.now()}`,
          partnerId: activeCall.receiverId === uid ? activeCall.callerId : activeCall.receiverId,
          partnerName: activeCall.partnerName,
          partnerAvatar: activeCall.partnerAvatar,
          type: activeCall.type,
          status: 'completed',
          durationSec,
          coinsOrInr: isMale ? coinsSpent : inrEarned,
          isFemaleEarning: !isMale,
          dateLabel: nowDateLabel(),
        };

        return {
          ...prev,
          creators: restoreCreatorStatus(prev),
          wallets: { ...prev.wallets, [uid]: nextWallet },
          callHistory: [record, ...prev.callHistory],
          memberTransactions: isMale ? [tx, ...prev.memberTransactions] : prev.memberTransactions,
          creatorTransactions: !isMale ? [tx, ...prev.creatorTransactions] : prev.creatorTransactions,
        };
      });
    } else {
      setState((prev) => ({
        ...prev,
        creators: restoreCreatorStatus(prev),
      }));
    }
    setActiveCall(null);
  };

  const openReportBlock = (target: ReportTarget) => setReportTarget(target);
  const closeReportBlock = () => setReportTarget(null);

  const submitReport = (reason: string, details: string) => {
    if (!reportTarget || !state.currentUser) return;
    syncApi('/reports', 'POST', {
      targetUserId: reportTarget.userId,
      targetName: reportTarget.name,
      context: reportTarget.context,
      reason,
      details,
    });
    const report: Report = {
      id: `rep_${Date.now()}`,
      reporterId: state.currentUser.id,
      targetUserId: reportTarget.userId,
      targetName: reportTarget.name,
      context: reportTarget.context,
      reason,
      details,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({ ...prev, reports: [report, ...prev.reports] }));
    setReportTarget(null);
    showToast(`Report submitted for ${reportTarget.name}. Our safety team will review it.`, 'green');
  };

  const blockUser = (target: ReportTarget) => {
    if (!state.currentUser) return;
    syncApi('/blocks', 'POST', { blockedUserId: target.userId, reason: target.context });
    const block: Block = {
      id: `blk_${Date.now()}`,
      blockerId: state.currentUser.id,
      blockedUserId: target.userId,
      blockedUserName: target.name,
      blockedUserAvatar: target.avatar,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      blocks: [block, ...prev.blocks.filter((b) => b.blockedUserId !== target.userId)],
    }));
    setReportTarget(null);
    if (activeCall?.receiverId === target.userId) setActiveCall(null);
    if (screen === 'profile_detail' || screen === 'chat_detail' || screen === 'live_viewer') {
      goBack();
    }
    showToast(`${target.name} has been blocked.`, 'red');
  };

  const unblockUser = (blockedUserId: string) => {
    syncApi(`/blocks/${blockedUserId}`, 'DELETE');
    setState((prev) => ({
      ...prev,
      blocks: prev.blocks.filter((b) => b.blockedUserId !== blockedUserId),
    }));
    showToast('User unblocked.', 'green');
  };

  const loginWithCredentials = async (email: string, password: string, role: UserRole) => {
    if (!email.trim() || !email.includes('@')) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    if (password.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters.' };
    }
    try {
      const res = await apiRequest<{ accessToken: string; user: User }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase(), password, role }),
      });
      setAccessToken(res.accessToken, res.user.role);
      const user = (await hydrateUserBootstrap()) ?? res.user;
      connectSocket();
      setHistory([]);
      setScreen(user.role === 'male' ? 'male_home' : 'female_home');
      showToast(`Signed in as ${user.fullName}`, 'green');
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Sign in failed.' };
    }
  };

  const isHandleAvailable = (handle: string) => {
    const clean = handle.trim().replace(/^@/, '').toLowerCase();
    if (clean.length < 3) return false;
    const taken = new Set([
      ...state.registeredUsers.map((u) => u.handle.replace(/^@/, '').toLowerCase()),
      ...state.creators.map((c) => c.handle.replace(/^@/, '').toLowerCase()),
    ]);
    return !taken.has(clean);
  };

  const checkHandleAvailability = async (handle: string): Promise<boolean> => {
    const clean = handle.trim().replace(/^@/, '').toLowerCase();
    if (clean.length < 3) return false;
    try {
      const res = await apiRequest<{ available: boolean }>(
        `/auth/check-handle?handle=${encodeURIComponent(clean)}`
      );
      return Boolean(res.available);
    } catch {
      return isHandleAvailable(handle);
    }
  };

  const registerUser: AppContextValue['registerUser'] = async (payload) => {
    const age = calcAge(payload.dateOfBirth);
    if (Number.isNaN(age) || age < 18) {
      return { ok: false, error: 'You must be at least 18 years old to join Mingle.' };
    }
    try {
      const res = await apiRequest<{ accessToken: string; user: User }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          role: payload.role,
          fullName: payload.fullName.trim(),
          handle: payload.handle.trim().replace(/^@/, ''),
          email: payload.email.trim().toLowerCase(),
          password: payload.password || undefined,
          phoneNumber: payload.phoneNumber || undefined,
          dateOfBirth: payload.dateOfBirth,
          city: payload.city || 'Hyderabad',
          termsAccepted: payload.termsAccepted ?? true,
          bio: payload.bio,
          languages: payload.languages,
          interests: payload.interests,
          avatarKey: payload.avatarKey || payload.avatar || undefined,
          idDocumentType: payload.idDocumentType ?? 'aadhaar',
          idDocumentKey: payload.idDocumentKey || payload.idDocumentUrl || undefined,
          selfieKey: payload.selfieKey || payload.selfieUrl || undefined,
          introVideoKey: payload.introVideoKey,
          galleryKeys: payload.galleryKeys,
          upiId: payload.upiId,
          bankAccountNumber: payload.bankAccountNumber,
          ifscCode: payload.ifscCode,
          accountHolderName: payload.accountHolderName,
          videoSessionPriceInr: payload.videoSessionPriceInr,
        }),
      });
      setAccessToken(res.accessToken, res.user.role);
      const user = await hydrateUserBootstrap();
      connectSocket();
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Registration failed.' };
    }
  };

  const logout = () => {
    if (state.currentUser?.role === 'female') {
      void apiRequest('/creators/me/status', {
        method: 'POST',
        body: JSON.stringify({ status: 'offline' }),
      }).catch(() => {});
    }
    setDrawerOpen(false);
    setActiveCall(null);
    void apiRequest('/auth/logout', { method: 'POST' }).catch(() => {});
    setAccessToken(null);
    disconnectSocket();
    setState((prev) => ({
      ...buildEmptyState(),
      plans: prev.plans,
      coinPacks: prev.coinPacks,
      gifts: prev.gifts,
      banners: prev.banners,
      commissionRates: prev.commissionRates,
      servicePricing: prev.servicePricing,
      freeCoinsConfig: prev.freeCoinsConfig,
      randomConnectConfig: prev.randomConnectConfig,
      legalDocs: prev.legalDocs,
    }));
    setHistory([]);
    setScreen('join');
  };

  const syncApi = (path: string, method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', body?: unknown) => {
    void apiRequest(path, {
      method,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }).catch(() => {});
  };

  const toggleLikeCreator = (creatorId: string) => {
    syncApi(`/creators/${creatorId}/like`, 'POST');
    setState((prev) => {
      const exists = prev.likedCreatorIds.includes(creatorId);
      return {
        ...prev,
        likedCreatorIds: exists
          ? prev.likedCreatorIds.filter((id) => id !== creatorId)
          : [...prev.likedCreatorIds, creatorId],
      };
    });
  };

  const toggleFollowCreator = (creatorId: string) => {
    syncApi(`/creators/${creatorId}/follow`, 'POST');
    setState((prev) => {
      const exists = prev.followedCreatorIds.includes(creatorId);
      return {
        ...prev,
        followedCreatorIds: exists
          ? prev.followedCreatorIds.filter((id) => id !== creatorId)
          : [...prev.followedCreatorIds, creatorId],
        creators: prev.creators.map((c) =>
          c.id === creatorId
            ? { ...c, followersCount: c.followersCount + (exists ? -1 : 1) }
            : c
        ),
      };
    });
  };

  const sendMessage: AppContextValue['sendMessage'] = (conversationId, payload) => {
    if (!state.currentUser) return;
    const chatRate = state.servicePricing?.privateChatCoinsPerMin ?? 10;
    if (payload.gift) {
      if (state.currentUser.role === 'male' && currentWallet.coinsBalance < payload.gift.coins) {
        showToast('Not enough coins. Recharge your wallet to send this gift.', 'gold');
        navigate('wallet');
        return;
      }
    } else if (state.currentUser.role === 'male' && chatRate > 0 && currentWallet.coinsBalance < chatRate) {
      showToast(`Insufficient coins (${chatRate} coins/min required for chat). Please recharge.`, 'gold');
      navigate('wallet');
      return;
    }
    syncApi(`/conversations/${conversationId}/messages`, 'POST', {
      kind: payload.kind,
      text: payload.text,
      giftId: payload.gift?.id,
      voiceDurationSec: payload.voiceDurationSec,
      mediaKey: payload.mediaKey,
    });
    if (payload.gift && state.currentUser.role === 'male') {
      const conv = state.maleConversations.find((c) => c.id === conversationId);
      const targetCreator = conv
        ? state.creators.find((c) => c.id === conv.participantId || c.userId === conv.participantId)
        : undefined;
      if (targetCreator) {
        syncApi('/gifts/send', 'POST', {
          creatorId: targetCreator.id,
          giftId: payload.gift.id,
          conversationId,
        });
      }
    }
    const timeLabel = nowTimeLabel();
    const msgId = `msg_${Date.now()}`;
    const key = state.currentUser.role === 'female' ? 'femaleConversations' : 'maleConversations';

    setState((prev) => {
      const uid = prev.currentUser!.id;
      let nextWallets = prev.wallets;
      let nextMemberTxs = prev.memberTransactions;
      let nextCreatorTxs = prev.creatorTransactions;

      if (payload.gift) {
        const w = prev.wallets[uid] ?? currentWallet;
        nextWallets = {
          ...prev.wallets,
          [uid]: {
            ...w,
            coinsBalance: Math.max(0, w.coinsBalance - payload.gift.coins),
            updatedAt: new Date().toISOString(),
          },
          u_priya: {
            ...prev.wallets.u_priya,
            earningsInrBalance: (prev.wallets.u_priya?.earningsInrBalance ?? 0) + payload.gift.inrValue,
          },
        };
        const memberTx: Transaction = {
          id: `mtx_${Date.now()}`,
          userId: uid,
          direction: 'debit',
          category: 'fan_gifts',
          title: `Sent ${payload.gift.name} ${payload.gift.emoji}`,
          details: `${payload.gift.coins} coins`,
          amountInr: 0,
          coins: payload.gift.coins,
          createdAt: new Date().toISOString(),
          dateLabel: nowDateLabel(),
        };
        const creatorTx: Transaction = {
          id: `ctx_${Date.now()}`,
          userId: 'u_priya',
          direction: 'credit',
          category: 'fan_gifts',
          title: `Fan Gift (${payload.gift.name})`,
          details: `Sent in chat`,
          amountInr: payload.gift.inrValue,
          giftsCount: 1,
          counterpartyName: prev.currentUser!.fullName,
          createdAt: new Date().toISOString(),
          dateLabel: nowDateLabel(),
        };
        nextMemberTxs = [memberTx, ...prev.memberTransactions];
        nextCreatorTxs = [creatorTx, ...prev.creatorTransactions];
      }

      const nextConversations = prev[key].map((conv) => {
        if (conv.id !== conversationId) return conv;
        const newMsg = {
          id: msgId,
          conversationId,
          senderId: uid,
          kind: payload.kind,
          text: payload.text,
          voiceDurationSec: payload.voiceDurationSec,
          giftId: payload.gift?.id,
          giftCoins: payload.gift?.coins,
          mediaUrl:
            payload.kind === 'photo'
              ? (payload.mediaUrl ?? prev.currentUser!.avatar)
              : undefined,
          createdAt: new Date().toISOString(),
          timeLabel,
          read: true,
        };
        return {
          ...conv,
          lastMessageKind: payload.kind,
          lastMessageText: `You: ${payload.text}`,
          lastMessageTime: timeLabel,
          lastMessageSentByMe: true,
          lastMessageRead: true,
          hasGiftActivity: conv.hasGiftActivity || Boolean(payload.gift),
          messages: [...conv.messages, newMsg],
        };
      });

      return {
        ...prev,
        wallets: nextWallets,
        memberTransactions: nextMemberTxs,
        creatorTransactions: nextCreatorTxs,
        [key]: nextConversations,
      };
    });

    if (payload.gift) {
      showToast(`Sent ${payload.gift.name} ${payload.gift.emoji}!`, 'gold');
    }
  };

  const sendGiftInLive = (sessionId: string, gift: Gift): boolean => {
    if (!state.currentUser) return false;
    if (currentWallet.coinsBalance < gift.coins) {
      showToast('Not enough coins. Recharge wallet to send gifts.', 'gold');
      return false;
    }
    const session = state.liveSessions.find((ls) => ls.id === sessionId);
    const targetCreatorId = session?.hostId ?? state.creators[0]?.id;
    if (targetCreatorId) {
      syncApi('/gifts/send', 'POST', {
        creatorId: targetCreatorId,
        giftId: gift.id,
        liveSessionId: sessionId,
        context: 'live',
      });
    }
    setState((prev) => {
      const uid = prev.currentUser!.id;
      const w = prev.wallets[uid] ?? currentWallet;
      return {
        ...prev,
        wallets: {
          ...prev.wallets,
          [uid]: { ...w, coinsBalance: w.coinsBalance - gift.coins, updatedAt: new Date().toISOString() },
        },
        liveSessions: prev.liveSessions.map((ls) =>
          ls.id === sessionId
            ? { ...ls, giftsCount: ls.giftsCount + 1, earningsInr: ls.earningsInr + gift.inrValue }
            : ls
        ),
        memberTransactions: [
          {
            id: `mtx_${Date.now()}`,
            userId: uid,
            direction: 'debit',
            category: 'fan_gifts',
            title: `Live Gift (${gift.name})`,
            details: `${gift.coins} coins`,
            amountInr: 0,
            coins: gift.coins,
            createdAt: new Date().toISOString(),
            dateLabel: nowDateLabel(),
          },
          ...prev.memberTransactions,
        ],
      };
    });
    return true;
  };

  const rechargeCoins = async (coins: number, bonusCoins: number, priceInr: number, packId?: string) => {
    if (!state.currentUser) return;
    const uid = state.currentUser.id;
    try {
      const res = await apiRequest<{
        ok: boolean;
        coinsBalance: number;
        rewardsPoints: number;
        transaction: Transaction;
      }>('/coins/recharge', {
        method: 'POST',
        body: JSON.stringify({ packId, coins, bonusCoins, priceInr }),
      });
      setState((prev) => {
        const w = prev.wallets[uid] ?? currentWallet;
        return {
          ...prev,
          wallets: {
            ...prev.wallets,
            [uid]: {
              ...w,
              coinsBalance: res.coinsBalance,
              rewardsPoints: res.rewardsPoints,
              updatedAt: new Date().toISOString(),
            },
          },
          memberTransactions: [res.transaction, ...prev.memberTransactions],
        };
      });
      showToast(`+${coins + bonusCoins} coins added to your wallet!`, 'gold');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Coin recharge failed. Please try again.', 'red');
    }
  };

  const activateSubscription = (
    planId: PlanTier,
    priceInr: number,
    days: number,
    paymentMethod: 'upi' | 'card' | 'store' = 'upi'
  ) => {
    if (!state.currentUser) return;
    syncApi('/subscriptions/activate', 'POST', { planId, priceInr, days, paymentMethod });
    const uid = state.currentUser.id;
    const now = new Date();
    const exp = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
    setState((prev) => {
      const updatedUser: User = { ...prev.currentUser!, planTier: planId };
      return {
        ...prev,
        currentUser: updatedUser,
        registeredUsers: prev.registeredUsers.map((u) => (u.id === uid ? updatedUser : u)),
        subscriptions: {
          ...prev.subscriptions,
          [uid]: {
            id: `sub_${Date.now()}`,
            userId: uid,
            planId,
            status: 'active',
            startedAt: now.toISOString(),
            expiresAt: exp.toISOString(),
          },
        },
        memberTransactions: [
          {
            id: `mtx_${Date.now()}`,
            userId: uid,
            direction: 'debit',
            category: 'subscription',
            title: `Private Space ${planId.toUpperCase()} Plan`,
            details: `${days} days access`,
            amountInr: priceInr,
            createdAt: new Date().toISOString(),
            dateLabel: nowDateLabel(),
          },
          ...prev.memberTransactions,
        ],
      };
    });
    showToast(`Private Space ${planId.toUpperCase()} unlocked!`, 'gold');
  };

  const bookSession = (
    creator: FemaleProfile,
    sessionType: Booking['sessionType'],
    dateLabel: string,
    timeLabel: string
  ): boolean => {
    if (!requireVerified('book private online sessions')) return false;
    syncApi('/bookings', 'POST', {
      creatorId: creator.id,
      sessionType,
      dateLabel,
      timeLabel,
      durationMins: 30,
      priceInr: creator.videoSessionPriceInr,
    });
    const user = state.currentUser!;
    const booking: Booking = {
      id: `bk_${Date.now()}`,
      memberId: user.id,
      memberName: user.fullName,
      memberAvatar: user.avatar,
      memberVerified: user.verified,
      creatorId: creator.id,
      creatorName: creator.name,
      creatorAvatar: creator.avatar,
      sessionType,
      dateLabel,
      timeLabel,
      durationMins: 30,
      priceInr: creator.videoSessionPriceInr,
      status: 'requested',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      bookings: [booking, ...prev.bookings],
    }));
    showToast(`${sessionType} request sent to ${creator.name}!`, 'green');
    return true;
  };

  const toggleCreatorOnline = async () => {
    const nextOnline = !state.creatorOnline;
    const nextStatus = nextOnline ? 'online' : 'offline';
    try {
      await apiRequest('/creators/me/status', {
        method: 'POST',
        body: JSON.stringify({ status: nextStatus }),
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update status.', 'red');
      return;
    }
    setState((prev) => {
      const uid = prev.currentUser?.id;
      return {
        ...prev,
        creatorOnline: nextOnline,
        creators: prev.creators.map((c) =>
          c.userId === uid || c.id === uid ? { ...c, status: nextStatus } : c
        ),
      };
    });
    showToast(
      nextOnline
        ? 'You are now Online and available for calls & chats!'
        : 'You are now Offline. Male members will see you as Offline.',
      nextOnline ? 'green' : 'pink'
    );
  };

  const activateFanRoom = () => {
    if (!requireVerified('activate fan sessions')) return;
    syncApi('/creators/me/fan-room', 'POST');
    setState((prev) => ({ ...prev, fanRoomActivated: true }));
    showToast('My Fans profile activated! You can now receive video session requests.', 'green');
  };

  const updateAvailability = (patch: Partial<Availability>) => {
    syncApi('/availability', 'PUT', patch);
    setState((prev) => ({
      ...prev,
      availability: { ...prev.availability, ...patch },
    }));
    showToast('Availability & session rate updated.', 'pink');
  };

  const rescheduleBooking: AppContextValue['rescheduleBooking'] = (bookingId, proposedDateLabel, proposedTimeLabel, note) => {
    syncApi(`/bookings/${bookingId}/reschedule`, 'PATCH', { proposedDateLabel, proposedTimeLabel, note });
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId
          ? { ...b, status: 'rescheduled', proposedDateLabel, proposedTimeLabel, note }
          : b
      ),
    }));
    showToast('Reschedule proposal sent!', 'gold');
  };

  const respondToBooking = (bookingId: string, status: 'confirmed' | 'cancelled' | 'completed') => {
    syncApi(`/bookings/${bookingId}/status`, 'PATCH', { status });
    setState((prev) => {
      const target = prev.bookings.find((b) => b.id === bookingId);
      let nextCreatorTxs = prev.creatorTransactions;
      let nextWallets = prev.wallets;

      if (target && status === 'confirmed' && target.status !== 'confirmed') {
        const tx: Transaction = {
          id: `tx_${Date.now()}`,
          userId: prev.currentUser?.id ?? 'u_priya',
          direction: 'credit',
          category: 'video_call',
          title: `${target.sessionType} (${target.memberName})`,
          details: `${target.durationMins} mins booked`,
          amountInr: target.priceInr,
          durationMins: target.durationMins,
          counterpartyName: target.memberName,
          createdAt: new Date().toISOString(),
          dateLabel: nowDateLabel(),
        };
        nextCreatorTxs = [tx, ...prev.creatorTransactions];
        const uid = prev.currentUser?.id ?? 'u_priya';
        const w = prev.wallets[uid] ?? currentWallet;
        nextWallets = {
          ...prev.wallets,
          [uid]: { ...w, earningsInrBalance: w.earningsInrBalance + target.priceInr },
        };
      }

      return {
        ...prev,
        bookings: prev.bookings.map((b) => (b.id === bookingId ? { ...b, status } : b)),
        creatorTransactions: nextCreatorTxs,
        wallets: nextWallets,
      };
    });
    showToast(
      status === 'confirmed' ? 'Session request accepted!' : 'Session request updated.',
      status === 'confirmed' ? 'green' : 'pink'
    );
  };

  const submitWithdrawal = (amountInr: number, method: 'UPI' | 'Bank Transfer', destination: string) => {
    if (!requireVerified('withdraw earnings')) {
      return { ok: false, error: 'Verification required.' };
    }
    if (amountInr < 500) {
      return { ok: false, error: 'Minimum withdrawal amount is ₹500.' };
    }
    if (amountInr > currentWallet.earningsInrBalance) {
      return { ok: false, error: 'Amount exceeds your available withdrawable balance.' };
    }
    if (!destination.trim()) {
      return { ok: false, error: `Please enter your ${method} details.` };
    }
    const uid = state.currentUser!.id;
    syncApi('/payouts/request', 'POST', { amountInr, method, destination: destination.trim() });
    setState((prev) => ({
      ...prev,
      wallets: {
        ...prev.wallets,
        [uid]: {
          ...prev.wallets[uid],
          earningsInrBalance: prev.wallets[uid].earningsInrBalance - amountInr,
          updatedAt: new Date().toISOString(),
        },
      },
      payouts: [
        {
          id: `po_${Date.now()}`,
          creatorId: uid,
          amountInr,
          method,
          destination: destination.trim(),
          status: 'processing',
          createdAt: new Date().toISOString(),
          dateLabel: nowDateLabel(),
        },
        ...prev.payouts,
      ],
    }));
    showToast(`Withdrawal of ₹${amountInr.toLocaleString('en-IN')} initiated!`, 'green');
    return { ok: true };
  };

  const completeBroadcastSession = (
    title: string,
    durationSec: number,
    viewers: number,
    giftsCount: number,
    earningsInr: number
  ) => {
    if (!state.currentUser) return;
    const mins = Math.max(1, Math.ceil(durationSec / 60));
    const mm = String(Math.floor(durationSec / 60)).padStart(2, '0');
    const ss = String(durationSec % 60).padStart(2, '0');
    const newSession: LiveSession = {
      id: `ps_${Date.now()}`,
      hostId: state.currentUser.id,
      hostName: state.currentUser.fullName,
      hostAvatar: state.currentUser.avatar,
      verified: state.currentUser.verified,
      title: title || 'Live with My Fans 💕',
      topicTags: ['Live', 'Chat'],
      viewersCount: viewers,
      giftsCount,
      earningsInr,
      durationLabel: `${mm}:${ss}`,
      startedAtLabel: nowDateLabel(),
      isLive: false,
      category: 'Trending',
    };
    const tx: Transaction = {
      id: `tx_${Date.now()}`,
      userId: state.currentUser.id,
      direction: 'credit',
      category: 'live_stream',
      title: newSession.title,
      details: `${mins} min (${viewers} viewers)`,
      amountInr: earningsInr,
      durationMins: mins,
      viewersCount: viewers,
      giftsCount,
      createdAt: new Date().toISOString(),
      dateLabel: nowDateLabel(),
    };
    setState((prev) => {
      const uid = prev.currentUser!.id;
      const w = prev.wallets[uid] ?? currentWallet;
      return {
        ...prev,
        creatorPastStreams: [newSession, ...prev.creatorPastStreams],
        creatorTransactions: earningsInr > 0 ? [tx, ...prev.creatorTransactions] : prev.creatorTransactions,
        wallets: {
          ...prev.wallets,
          [uid]: { ...w, earningsInrBalance: w.earningsInrBalance + earningsInr },
        },
      };
    });
  };

  const updateCreatorBankDetails: AppContextValue['updateCreatorBankDetails'] = (patch) => {
    if (!state.currentUser) return;
    syncApi('/creators/me/bank-details', 'PUT', patch);
    const uid = state.currentUser.id;
    setState((prev) => ({
      ...prev,
      creators: prev.creators.map((c) => (c.userId === uid ? { ...c, ...patch } : c)),
    }));
    showToast('Payout & bank details saved!', 'green');
  };

  const updateCreatorStudio = (patch: Partial<FemaleProfile>) => {
    if (!state.currentUser) return;
    syncApi('/creators/me/rates', 'PATCH', patch);
    const uid = state.currentUser.id;
    setState((prev) => {
      const target = prev.creators.find((c) => c.userId === uid) ?? prev.creators[0];
      if (!target) return prev;
      return {
        ...prev,
        creators: prev.creators.map((c) => (c.id === target.id ? { ...c, ...patch } : c)),
        availability:
          patch.videoSessionPriceInr !== undefined
            ? { ...prev.availability, pricePerSessionInr: patch.videoSessionPriceInr }
            : prev.availability,
      };
    });
    showToast('Rates & creator settings saved!', 'green');
  };

  const addCreatorMedia: AppContextValue['addCreatorMedia'] = (payload) => {
    if (!state.currentUser) return;
    const uid = state.currentUser.id;
    setState((prev) => {
      const target = prev.creators.find((c) => c.userId === uid) ?? prev.creators[0];
      if (!target) return prev;
      const newMedia: Media = {
        id: `m_${Date.now()}`,
        ownerId: target.id,
        type: 'photo',
        url: payload.url,
        locked: payload.locked,
        requiredTier: payload.locked ? (payload.requiredTier ?? 'premium') : undefined,
        caption: payload.caption?.trim() || undefined,
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        creators: prev.creators.map((c) =>
          c.id === target.id ? { ...c, photos: [newMedia, ...c.photos] } : c
        ),
      };
    });
    showToast('Photo added to your gallery!', 'green');
  };

  const toggleCreatorMediaLock = (mediaId: string) => {
    if (!state.currentUser) return;
    syncApi(`/media/${mediaId}/lock`, 'PATCH');
    const uid = state.currentUser.id;
    setState((prev) => {
      const target = prev.creators.find((c) => c.userId === uid) ?? prev.creators[0];
      if (!target) return prev;
      return {
        ...prev,
        creators: prev.creators.map((c) =>
          c.id !== target.id
            ? c
            : {
                ...c,
                photos: c.photos.map((p) =>
                  p.id === mediaId
                    ? { ...p, locked: !p.locked, requiredTier: !p.locked ? (p.requiredTier ?? 'premium') : undefined }
                    : p
                ),
              }
        ),
      };
    });
    showToast('Photo visibility updated.', 'pink');
  };

  const deleteCreatorMedia = (mediaId: string) => {
    if (!state.currentUser) return;
    syncApi(`/media/${mediaId}`, 'DELETE');
    const uid = state.currentUser.id;
    setState((prev) => {
      const target = prev.creators.find((c) => c.userId === uid) ?? prev.creators[0];
      if (!target) return prev;
      return {
        ...prev,
        creators: prev.creators.map((c) =>
          c.id === target.id
            ? { ...c, photos: c.photos.filter((p) => p.id !== mediaId) }
            : c
        ),
      };
    });
    showToast('Photo removed from gallery.', 'red');
  };

  const updateUserProfile = async (patch: Partial<User> & { avatarKey?: string }) => {
    if (!state.currentUser) return;
    const uid = state.currentUser.id;
    try {
      const res = await apiRequest<{ ok: boolean; avatar?: string }>('/profile', {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      const finalPatch: Partial<User> = {
        ...patch,
        ...(res.avatar ? { avatar: res.avatar } : {}),
      };
      setState((prev) => {
        const updated = { ...prev.currentUser!, ...finalPatch };
        return {
          ...prev,
          currentUser: updated,
          registeredUsers: prev.registeredUsers.map((u) => (u.id === uid ? updated : u)),
          creators: prev.creators.map((c) =>
            c.userId === uid
              ? {
                  ...c,
                  ...(finalPatch.fullName ? { name: finalPatch.fullName.split(' ')[0] || finalPatch.fullName } : {}),
                  ...(finalPatch.handle ? { handle: finalPatch.handle } : {}),
                  ...(finalPatch.city ? { city: finalPatch.city } : {}),
                  ...(finalPatch.bio !== undefined ? { aboutMe: finalPatch.bio } : {}),
                  ...(finalPatch.avatar ? { avatar: finalPatch.avatar } : {}),
                }
              : c
          ),
        };
      });
      showToast('Profile updated!', 'green');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update profile.', 'red');
    }
  };

  const resubmitKyc: AppContextValue['resubmitKyc'] = async (payload) => {
    if (!state.currentUser) return { ok: false, error: 'Not signed in.' };
    const uid = state.currentUser.id;
    try {
      await apiRequest('/users/me/kyc-resubmit', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setState((prev) => ({
        ...prev,
        currentUser: prev.currentUser
          ? { ...prev.currentUser, verificationStatus: 'pending', verified: false }
          : prev.currentUser,
        verifications: prev.verifications[uid]
          ? {
              ...prev.verifications,
              [uid]: {
                ...prev.verifications[uid],
                idDocumentType: payload.idDocumentType,
                status: 'pending',
                reviewReason: undefined,
                submittedAt: new Date().toISOString(),
              },
            }
          : prev.verifications,
      }));
      void hydrateUserBootstrap().catch(() => {});
      showToast('18+ KYC documents resubmitted for review!', 'green');
      return { ok: true };
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to resubmit KYC.';
      showToast(message, 'red');
      return { ok: false, error: message };
    }
  };

  const markAllNotificationsRead = () => {
    if (!state.currentUser) return;
    syncApi('/notifications/read-all', 'POST');
    const role = state.currentUser.role;
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.role === role ? { ...n, read: true } : n)),
    }));
  };

  const markAllConversationsRead = () => {
    if (!state.currentUser) return;
    syncApi('/conversations/read-all', 'POST');
    const key = state.currentUser.role === 'female' ? 'femaleConversations' : 'maleConversations';
    setState((prev) => ({
      ...prev,
      [key]: prev[key].map((c) => ({
        ...c,
        unreadCount: 0,
        lastMessageRead: true,
        messages: c.messages.map((m) => ({ ...m, read: true })),
      })),
    }));
    showToast('All chats marked as read.', 'green');
  };

  const deleteAccount = () => {
    syncApi('/account', 'DELETE');
    setAccessToken(null);
    disconnectSocket();
    const fresh = MingleRepository.resetState();
    setState((prev) => ({
      ...fresh,
      plans: prev.plans,
      coinPacks: prev.coinPacks,
      gifts: prev.gifts,
      banners: prev.banners,
      commissionRates: prev.commissionRates,
      servicePricing: prev.servicePricing,
      freeCoinsConfig: prev.freeCoinsConfig,
      randomConnectConfig: prev.randomConnectConfig,
      legalDocs: prev.legalDocs,
    }));
    setHistory([]);
    setScreen('join');
    showToast('Account permanently deleted.', 'red');
  };

  // --- Admin Panel Full CRUD Operations ---
  const adminUpsertUser = (user: User, isNew = false) => {
    if (!isNew) {
      syncApi(`/admin/users/${user.id}`, 'PATCH', {
        fullName: user.fullName,
        handle: user.handle,
        city: user.city,
        planTier: user.planTier,
        verificationStatus: user.verificationStatus,
        verified: user.verified,
        isSuspended: user.isSuspended,
        bio: user.bio,
        phoneNumber: user.phoneNumber,
        languages: user.languages,
        interests: user.interests,
      });
    }
    setState((prev) => {
      const exists = prev.registeredUsers.some((u) => u.id === user.id);
      const nextUsers = exists
        ? prev.registeredUsers.map((u) => (u.id === user.id ? user : u))
        : [user, ...prev.registeredUsers];
      const nextCurrent = prev.currentUser?.id === user.id ? user : prev.currentUser;
      const existingVer = prev.verifications[user.id];
      const nextVerifications = existingVer
        ? {
            ...prev.verifications,
            [user.id]: { ...existingVer, status: user.verificationStatus },
          }
        : {
            ...prev.verifications,
            [user.id]: {
              id: `ver_${user.id}`,
              userId: user.id,
              ageVerified: user.age >= 18,
              dateOfBirth: user.dateOfBirth,
              idDocumentType: 'aadhaar' as const,
              idDocumentUploaded: true,
              selfieUploaded: true,
              status: user.verificationStatus,
              submittedAt: new Date().toISOString(),
            },
          };
      const nextWallets = prev.wallets[user.id]
        ? prev.wallets
        : {
            ...prev.wallets,
            [user.id]: {
              userId: user.id,
              coinsBalance: user.role === 'male' ? 500 : 0,
              earningsInrBalance: 0,
              rewardsPoints: 50,
              updatedAt: new Date().toISOString(),
            },
          };
      return {
        ...prev,
        currentUser: nextCurrent,
        registeredUsers: nextUsers,
        verifications: nextVerifications,
        wallets: nextWallets,
      };
    });
    showToast(isNew ? `User ${user.fullName} created.` : `User ${user.fullName} updated.`, 'green');
  };

  const adminDeleteUser = (userId: string) => {
    syncApi(`/admin/users/${userId}`, 'DELETE');
    setState((prev) => {
      const nextVer = { ...prev.verifications };
      delete nextVer[userId];
      return {
        ...prev,
        registeredUsers: prev.registeredUsers.filter((u) => u.id !== userId),
        verifications: nextVer,
        currentUser: prev.currentUser?.id === userId ? null : prev.currentUser,
      };
    });
    showToast('User removed.', 'red');
  };

  const adminUpsertCreator = (creator: FemaleProfile, isNew = false) => {
    if (!isNew) {
      syncApi(`/admin/creators/${creator.id}`, 'PATCH', {
        name: creator.name,
        handle: creator.handle,
        age: creator.age,
        city: creator.city,
        status: creator.status,
        isNew: creator.isNew,
        isLiveHost: creator.isLiveHost,
        videoSessionPriceInr: creator.videoSessionPriceInr,
        videoCallCoinsPerMin: creator.videoCallCoinsPerMin,
        voiceCallCoinsPerMin: creator.voiceCallCoinsPerMin,
        privateRoomCoinsPerMin: creator.privateRoomCoinsPerMin,
        fanRoomActivated: creator.fanRoomActivated,
        rating: creator.rating,
        aboutMe: creator.aboutMe,
        height: creator.height,
        bodyType: creator.bodyType,
        topicTags: creator.topicTags,
        languages: creator.languages,
        interests: creator.interests,
      });
    }
    setState((prev) => {
      const exists = prev.creators.some((c) => c.id === creator.id);
      return {
        ...prev,
        creators: exists
          ? prev.creators.map((c) => (c.id === creator.id ? creator : c))
          : [creator, ...prev.creators],
      };
    });
    showToast(
      isNew ? `Creator ${creator.name} created.` : `Creator ${creator.name} updated.`,
      'green'
    );
  };

  const adminDeleteCreator = (creatorId: string) => {
    syncApi(`/admin/creators/${creatorId}`, 'DELETE');
    setState((prev) => ({
      ...prev,
      creators: prev.creators.filter((c) => c.id !== creatorId),
    }));
    showToast('Creator profile deleted.', 'red');
  };

  const adminUpsertVerification = (ver: Verification) => {
    setState((prev) => {
      const isVerified = ver.status === 'verified';
      const nextUsers = prev.registeredUsers.map((u) =>
        u.id === ver.userId
          ? { ...u, verified: isVerified, verificationStatus: ver.status }
          : u
      );
      const nextCurrent =
        prev.currentUser?.id === ver.userId
          ? { ...prev.currentUser, verified: isVerified, verificationStatus: ver.status }
          : prev.currentUser;
      return {
        ...prev,
        currentUser: nextCurrent,
        registeredUsers: nextUsers,
        verifications: { ...prev.verifications, [ver.userId]: ver },
      };
    });
    showToast(`Verification status updated to ${ver.status}.`, 'green');
  };

  const adminDeleteVerification = (userId: string) => {
    setState((prev) => {
      const nextVer = { ...prev.verifications };
      delete nextVer[userId];
      return { ...prev, verifications: nextVer };
    });
    showToast('Verification record removed.', 'red');
  };

  const adminUpsertLiveSession = (session: LiveSession, isNew = false) => {
    if (!isNew) {
      syncApi(`/admin/live/${session.id}`, 'PATCH', {
        title: session.title,
        category: session.category,
        topicTags: session.topicTags,
        viewersCount: session.viewersCount,
        giftsCount: session.giftsCount,
        earningsInr: session.earningsInr,
        durationLabel: session.durationLabel,
        pinnedNote: session.pinnedNote,
        isLive: session.isLive,
      });
    }
    setState((prev) => {
      const exists = prev.liveSessions.some((s) => s.id === session.id);
      return {
        ...prev,
        liveSessions: exists
          ? prev.liveSessions.map((s) => (s.id === session.id ? session : s))
          : [session, ...prev.liveSessions],
      };
    });
    showToast(isNew ? 'Live session created.' : 'Live session updated.', 'green');
  };

  const adminDeleteLiveSession = (sessionId: string) => {
    syncApi(`/admin/live/${sessionId}`, 'DELETE');
    setState((prev) => ({
      ...prev,
      liveSessions: prev.liveSessions.filter((s) => s.id !== sessionId),
    }));
    showToast('Live session deleted.', 'red');
  };

  const adminUpsertBooking = (booking: Booking, isNew = false) => {
    if (!isNew) {
      syncApi(`/admin/bookings/${booking.id}`, 'PATCH', {
        status: booking.status,
        sessionType: booking.sessionType,
        dateLabel: booking.dateLabel,
        timeLabel: booking.timeLabel,
        durationMins: booking.durationMins,
        priceInr: booking.priceInr,
        proposedDateLabel: booking.proposedDateLabel,
        proposedTimeLabel: booking.proposedTimeLabel,
        note: booking.note,
      });
    }
    setState((prev) => {
      const exists = prev.bookings.some((b) => b.id === booking.id);
      return {
        ...prev,
        bookings: exists
          ? prev.bookings.map((b) => (b.id === booking.id ? booking : b))
          : [booking, ...prev.bookings],
      };
    });
    showToast(isNew ? 'Booking created.' : 'Booking updated.', 'green');
  };

  const adminDeleteBooking = (bookingId: string) => {
    syncApi(`/admin/bookings/${bookingId}`, 'DELETE');
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.filter((b) => b.id !== bookingId),
    }));
    showToast('Booking deleted.', 'red');
  };

  const adminUpsertTransaction = (
    tx: Transaction,
    ledger: 'creator' | 'member',
    isNew = false
  ) => {
    if (isNew) {
      syncApi('/admin/transactions', 'POST', {
        userId: tx.userId,
        direction: tx.direction,
        category: tx.category,
        title: tx.title,
        details: tx.details,
        amountInr: tx.amountInr,
        coins: tx.coins ?? null,
        counterpartyName: tx.counterpartyName ?? null,
      });
    } else {
      syncApi(`/admin/transactions/${tx.id}`, 'PATCH', {
        direction: tx.direction,
        category: tx.category,
        title: tx.title,
        details: tx.details,
        amountInr: tx.amountInr,
        coins: tx.coins ?? null,
        counterpartyName: tx.counterpartyName ?? null,
      });
    }
    setState((prev) => {
      const key = ledger === 'creator' ? 'creatorTransactions' : 'memberTransactions';
      const exists = prev[key].some((t) => t.id === tx.id);
      return {
        ...prev,
        [key]: exists ? prev[key].map((t) => (t.id === tx.id ? tx : t)) : [tx, ...prev[key]],
      };
    });
    showToast(isNew ? 'Transaction recorded.' : 'Transaction updated.', 'green');
  };

  const adminDeleteTransaction = (txId: string, ledger: 'creator' | 'member') => {
    syncApi(`/admin/transactions/${txId}`, 'DELETE');
    setState((prev) => {
      const key = ledger === 'creator' ? 'creatorTransactions' : 'memberTransactions';
      return {
        ...prev,
        [key]: prev[key].filter((t) => t.id !== txId),
      };
    });
    showToast('Transaction deleted.', 'red');
  };

  const adminUpsertPayout = (payout: Payout, isNew = false) => {
    if (!isNew && (payout.status === 'paid' || payout.status === 'completed')) {
      syncApi(`/admin/payouts/${payout.id}`, 'PATCH', { action: 'approve' });
    } else if (!isNew && payout.status === 'failed') {
      syncApi(`/admin/payouts/${payout.id}`, 'PATCH', { action: 'refund' });
    }
    setState((prev) => {
      const exists = prev.payouts.some((p) => p.id === payout.id);
      return {
        ...prev,
        payouts: exists
          ? prev.payouts.map((p) => (p.id === payout.id ? payout : p))
          : [payout, ...prev.payouts],
      };
    });
    showToast(isNew ? 'Payout created.' : 'Payout updated.', 'green');
  };

  const adminDeletePayout = (payoutId: string) => {
    syncApi(`/admin/payouts/${payoutId}`, 'PATCH', { action: 'refund' });
    setState((prev) => ({
      ...prev,
      payouts: prev.payouts.filter((p) => p.id !== payoutId),
    }));
    showToast('Payout deleted.', 'red');
  };

  const adminUpdateCommissionRates = (rates: CommissionRates) => {
    syncApi('/admin/settings/commissionRates', 'PUT', rates);
    setState((prev) => ({
      ...prev,
      commissionRates: rates,
    }));
    showToast('Platform commission rates saved!', 'green');
  };

  const adminRefundPayout = (payoutId: string) => {
    syncApi(`/admin/payouts/${payoutId}`, 'PATCH', { action: 'refund' });
    setState((prev) => {
      const target = prev.payouts.find((p) => p.id === payoutId);
      if (!target || target.status === 'failed') return prev;
      const walletKey =
        prev.wallets[target.creatorId]
          ? target.creatorId
          : prev.creators.find((c) => c.id === target.creatorId)?.userId ?? target.creatorId;
      const existingWallet = prev.wallets[walletKey] ?? {
        userId: walletKey,
        coinsBalance: 0,
        earningsInrBalance: 0,
        rewardsPoints: 0,
        updatedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        payouts: prev.payouts.map((p) =>
          p.id === payoutId ? { ...p, status: 'failed' as const } : p
        ),
        wallets: {
          ...prev.wallets,
          [walletKey]: {
            ...existingWallet,
            earningsInrBalance: existingWallet.earningsInrBalance + target.amountInr,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });
    showToast('Withdrawal rejected and refunded to creator wallet.', 'gold');
  };

  const adminAdjustUserCoins = (userId: string, deltaCoins: number) => {
    syncApi(`/admin/users/${userId}/coins`, 'POST', { delta: deltaCoins });
    setState((prev) => {
      const w = prev.wallets[userId] ?? {
        userId,
        coinsBalance: 0,
        earningsInrBalance: 0,
        rewardsPoints: 0,
        updatedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        wallets: {
          ...prev.wallets,
          [userId]: {
            ...w,
            coinsBalance: Math.max(0, w.coinsBalance + deltaCoins),
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });
    showToast(`Adjusted wallet by ${deltaCoins > 0 ? `+${deltaCoins}` : deltaCoins} coins.`, 'green');
  };

  const adminToggleMediaLock = (creatorId: string, mediaId: string) => {
    const targetCreator = state.creators.find((c) => c.id === creatorId);
    const targetMedia = targetCreator?.photos.find((m) => m.id === mediaId);
    syncApi(`/admin/media/${mediaId}`, 'PATCH', { locked: !targetMedia?.locked });
    setState((prev) => ({
      ...prev,
      creators: prev.creators.map((c) =>
        c.id !== creatorId
          ? c
          : {
              ...c,
              photos: c.photos.map((m) =>
                m.id === mediaId
                  ? { ...m, locked: !m.locked, requiredTier: !m.locked ? (m.requiredTier ?? 'premium') : undefined }
                  : m
              ),
            }
      ),
    }));
    showToast('Photo visibility updated.', 'pink');
  };

  const adminDeleteMedia = (creatorId: string, mediaId: string) => {
    syncApi(`/admin/media/${mediaId}`, 'DELETE');
    setState((prev) => ({
      ...prev,
      creators: prev.creators.map((c) =>
        c.id !== creatorId ? c : { ...c, photos: c.photos.filter((m) => m.id !== mediaId) }
      ),
    }));
    showToast('Media removed.', 'red');
  };

  const adminReviewFemaleProfile = async (
    creatorId: string,
    status: 'verified' | 'rejected' | 'reverification',
    reason?: string
  ) => {
    const isVerified = status === 'verified';
    const cleanReason = reason?.trim() || undefined;
    try {
      await apiRequest(`/admin/approvals/${creatorId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, reason: cleanReason }),
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update approval status.', 'red');
      return;
    }
    setState((prev) => {
      const creator = prev.creators.find((c) => c.id === creatorId);
      const userId = creator?.userId;
      const existingVer = userId ? prev.verifications[userId] : undefined;
      return {
        ...prev,
        creators: prev.creators.map((c) =>
          c.id === creatorId ? { ...c, verified: isVerified } : c
        ),
        registeredUsers: userId
          ? prev.registeredUsers.map((u) =>
              u.id === userId ? { ...u, verified: isVerified, verificationStatus: status } : u
            )
          : prev.registeredUsers,
        currentUser:
          prev.currentUser && userId && prev.currentUser.id === userId
            ? { ...prev.currentUser, verified: isVerified, verificationStatus: status }
            : prev.currentUser,
        verifications: userId
          ? {
              ...prev.verifications,
              [userId]: {
                ...(existingVer ?? {
                  id: `ver_${userId}`,
                  userId,
                  ageVerified: true,
                  dateOfBirth: '2000-01-01',
                  idDocumentType: 'aadhaar' as const,
                  idDocumentUploaded: true,
                  selfieUploaded: true,
                  submittedAt: new Date().toISOString(),
                }),
                status,
                reviewReason: isVerified ? undefined : cleanReason,
                reviewedAt: new Date().toISOString(),
              },
            }
          : prev.verifications,
      };
    });
    showToast(
      isVerified
        ? 'Female creator profile approved!'
        : status === 'reverification'
          ? 'Sent back for re-verification with reason.'
          : 'Female creator profile rejected.',
      isVerified ? 'green' : status === 'reverification' ? 'gold' : 'red'
    );
  };

  const adminSendAnnouncement: AppContextValue['adminSendAnnouncement'] = ({
    title,
    body,
    targetRole,
    type,
  }) => {
    syncApi('/admin/announcements', 'POST', {
      title: title.trim(),
      body: body.trim(),
      targetRole,
      type,
    });
    const roles: UserRole[] = targetRole === 'all' ? ['male', 'female'] : [targetRole];
    const now = nowTimeLabel();
    setState((prev) => {
      const created = roles.map((role, idx) => ({
        id: `notif_${Date.now()}_${idx}`,
        userId: role === 'male' ? 'u_rahul' : 'u_priya',
        role,
        title: title.trim(),
        body: body.trim(),
        timeLabel: `Today, ${now}`,
        type,
        read: false,
      }));
      return {
        ...prev,
        notifications: [...created, ...prev.notifications],
      };
    });
    showToast('Announcement sent to users!', 'green');
  };

  const adminDeleteNotification = (id: string) => {
    syncApi(`/admin/announcements/${id}`, 'DELETE');
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.filter((n) => n.id !== id),
    }));
    showToast('Notification removed.', 'red');
  };

  const claimDailyReward = (): boolean => {
    if (!state.currentUser) return false;
    const today = new Date().toISOString().slice(0, 10);
    if (state.lastDailyCheckIn === today) {
      showToast('You already claimed today’s reward. Come back tomorrow!', 'gold');
      return false;
    }
    syncApi('/rewards/daily-checkin', 'POST');
    const bonus = state.freeCoinsConfig.dailyCheckInCoins;
    const uid = state.currentUser.id;
    setState((prev) => {
      const w = prev.wallets[uid] ?? currentWallet;
      return {
        ...prev,
        lastDailyCheckIn: today,
        wallets: {
          ...prev.wallets,
          [uid]: {
            ...w,
            coinsBalance: w.coinsBalance + bonus,
            rewardsPoints: w.rewardsPoints + 10,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });
    showToast(`Claimed +${bonus} Free Coins & +10 Rewards Points!`, 'gold');
    return true;
  };

  const createGroupRoom: AppContextValue['createGroupRoom'] = async (payload) => {
    if (!state.currentUser) return null;
    try {
      const res = await apiRequest<{ room: GroupRoom }>('/group-rooms', {
        method: 'POST',
        body: JSON.stringify({
          title: payload.title.trim() || 'Live Hangout Room',
          description: payload.description?.trim() || 'Friendly conversation',
          category: payload.category,
          language: payload.language,
          mode: payload.mode,
          visibility: payload.visibility,
          coinsPerMin: payload.coinsPerMin,
          maxParticipants: payload.maxParticipants,
        }),
      });
      setState((prev) => {
        const exists = prev.groupRooms.some((r) => r.id === res.room.id);
        return {
          ...prev,
          groupRooms: exists
            ? prev.groupRooms.map((r) => (r.id === res.room.id ? res.room : r))
            : [res.room, ...prev.groupRooms],
        };
      });
      showToast(`Group Room "${res.room.title}" is now live!`, 'green');
      return res.room;
    } catch (err) {
      showToast((err as Error)?.message || 'Failed to create group room', 'red');
      return null;
    }
  };

  const groupRoomAction: AppContextValue['groupRoomAction'] = async (roomId, payload) => {
    try {
      const res = await apiRequest<{ room: GroupRoom }>(`/group-rooms/${roomId}/action`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setState((prev) => ({
        ...prev,
        groupRooms: prev.groupRooms.map((r) => (r.id === res.room.id ? res.room : r)),
      }));
      return res.room;
    } catch (err) {
      showToast((err as Error)?.message || 'Group room action failed', 'red');
      return null;
    }
  };

  const joinGroupRoom: AppContextValue['joinGroupRoom'] = async (roomId) => {
    if (!requireVerified('join group rooms')) return null;
    return await groupRoomAction(roomId, { action: 'join' });
  };

  const submitSupportTicket: AppContextValue['submitSupportTicket'] = (payload) => {
    if (!state.currentUser) return;
    syncApi('/support/tickets', 'POST', payload);
    const ticket: SupportTicket = {
      id: `sup_${Date.now()}`,
      userId: state.currentUser.id,
      userName: state.currentUser.fullName,
      userRole: state.currentUser.role,
      category: payload.category,
      subject: payload.subject.trim(),
      message: payload.message.trim(),
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      supportTickets: [ticket, ...prev.supportTickets],
    }));
    showToast('Support ticket submitted! Our team will respond shortly.', 'green');
  };

  const submitCreatorRating = (creatorId: string, stars: number, comment?: string) => {
    syncApi(`/creators/${creatorId}/rate`, 'POST', { stars, comment });
    setState((prev) => ({
      ...prev,
      creators: prev.creators.map((c) => {
        if (c.id !== creatorId) return c;
        const total = c.rating * c.ratingsCount + stars;
        const nextCount = c.ratingsCount + 1;
        return {
          ...c,
          rating: Number((total / nextCount).toFixed(1)),
          ratingsCount: nextCount,
        };
      }),
    }));
    showToast(`Thanks for rating ${stars} ★!`, 'gold');
  };

  const adminReviewPrivateSpace = (creatorId: string, approved: boolean) => {
    syncApi(`/admin/creators/${creatorId}/private-space-review`, 'POST', { approved });
    setState((prev) => ({
      ...prev,
      creators: prev.creators.map((c) =>
        c.id === creatorId ? { ...c, privateSpaceApproved: approved } : c
      ),
    }));
    showToast(approved ? 'Private Space profile approved!' : 'Private Space visibility suspended.', approved ? 'green' : 'gold');
  };

  const adminRunSettlements = async () => {
    const res = await apiRequest<{ settledCount: number; settledTotal: number }>('/admin/settlements/run', { method: 'POST' });
    await hydrateAdminBootstrap();
    showToast(`Settled ₹${res.settledTotal.toLocaleString('en-IN')} across ${res.settledCount} creator wallets.`, 'green');
  };

  const adminUpdateServicePricing = (pricing: ServicePricing) => {
    syncApi('/admin/settings/servicePricing', 'PUT', pricing);
    setState((prev) => ({ ...prev, servicePricing: pricing }));
    showToast('Service pricing & earning rates updated!', 'green');
  };

  const adminUpdateFreeCoinsConfig = (cfg: FreeCoinsConfig) => {
    syncApi('/admin/settings/freeCoinsConfig', 'PUT', cfg);
    setState((prev) => ({ ...prev, freeCoinsConfig: cfg }));
    showToast('Free coins & talk time settings updated!', 'green');
  };

  const adminUpsertCoinPack = (pack: CoinPack, isNew = false) => {
    syncApi('/admin/coin-packs', 'POST', pack);
    setState((prev) => {
      const exists = prev.coinPacks.some((p) => p.id === pack.id);
      return {
        ...prev,
        coinPacks: exists
          ? prev.coinPacks.map((p) => (p.id === pack.id ? pack : p))
          : [...prev.coinPacks, pack],
      };
    });
    showToast(isNew ? 'Coin package created.' : 'Coin package updated.', 'green');
  };

  const adminDeleteCoinPack = (packId: string) => {
    syncApi(`/admin/coin-packs/${packId}`, 'DELETE');
    setState((prev) => ({
      ...prev,
      coinPacks: prev.coinPacks.filter((p) => p.id !== packId),
    }));
    showToast('Coin package deleted.', 'red');
  };

  const adminUpsertGroupRoom = (room: GroupRoom, isNew = false) => {
    syncApi('/admin/group-rooms', 'POST', room);
    setState((prev) => {
      const exists = prev.groupRooms.some((r) => r.id === room.id);
      return {
        ...prev,
        groupRooms: exists
          ? prev.groupRooms.map((r) => (r.id === room.id ? room : r))
          : [room, ...prev.groupRooms],
      };
    });
    showToast(isNew ? 'Group room created.' : 'Group room updated.', 'green');
  };

  const adminDeleteGroupRoom = (roomId: string) => {
    syncApi(`/admin/group-rooms/${roomId}`, 'DELETE');
    setState((prev) => ({
      ...prev,
      groupRooms: prev.groupRooms.filter((r) => r.id !== roomId),
    }));
    showToast('Group room removed.', 'red');
  };

  const adminUpdateSupportTicket = (ticket: SupportTicket) => {
    syncApi(`/admin/support/${ticket.id}`, 'PATCH', { status: ticket.status, adminReply: ticket.adminReply });
    setState((prev) => ({
      ...prev,
      supportTickets: prev.supportTickets.map((t) => (t.id === ticket.id ? ticket : t)),
    }));
    showToast(`Ticket marked ${ticket.status.replace('_', ' ')}.`, 'green');
  };

  const adminDeleteSupportTicket = (ticketId: string) => {
    syncApi(`/admin/support/${ticketId}`, 'DELETE');
    setState((prev) => ({
      ...prev,
      supportTickets: prev.supportTickets.filter((t) => t.id !== ticketId),
    }));
    showToast('Support ticket deleted.', 'red');
  };

  const adminUpsertBanner = (banner: BannerSlide, isNew = false) => {
    syncApi('/admin/banners', 'POST', banner);
    setState((prev) => {
      const exists = prev.banners.some((b) => b.id === banner.id);
      return {
        ...prev,
        banners: exists
          ? prev.banners.map((b) => (b.id === banner.id ? banner : b))
          : [...prev.banners, banner],
      };
    });
    showToast(isNew ? 'Banner added.' : 'Banner updated.', 'green');
  };

  const adminDeleteBanner = (bannerId: string) => {
    syncApi(`/admin/banners/${bannerId}`, 'DELETE');
    setState((prev) => ({
      ...prev,
      banners: prev.banners.filter((b) => b.id !== bannerId),
    }));
    showToast('Banner deleted.', 'red');
  };

  const adminUpsertSubAdmin = (sub: SubAdmin, isNew = false) => {
    syncApi('/admin/staff', 'POST', sub);
    setState((prev) => {
      const exists = prev.subAdmins.some((s) => s.id === sub.id);
      return {
        ...prev,
        subAdmins: exists
          ? prev.subAdmins.map((s) => (s.id === sub.id ? sub : s))
          : [sub, ...prev.subAdmins],
      };
    });
    showToast(isNew ? `Sub-admin ${sub.name} added.` : `Sub-admin ${sub.name} updated.`, 'green');
  };

  const adminDeleteSubAdmin = (subId: string) => {
    syncApi(`/admin/staff/${subId}`, 'DELETE');
    setState((prev) => ({
      ...prev,
      subAdmins: prev.subAdmins.filter((s) => s.id !== subId),
    }));
    showToast('Sub-admin removed.', 'red');
  };

  const adminUpsertPlan = (plan: Plan, isNew = false) => {
    syncApi('/admin/plans', 'POST', plan);
    setState((prev) => {
      const exists = prev.plans.some((p) => p.id === plan.id);
      return {
        ...prev,
        plans: exists ? prev.plans.map((p) => (p.id === plan.id ? plan : p)) : [...prev.plans, plan],
      };
    });
    showToast(isNew ? `Plan "${plan.name}" created.` : `Plan "${plan.name}" updated.`, 'green');
  };

  const adminDeletePlan = (planId: PlanTier) => {
    syncApi(`/admin/plans/${planId}`, 'DELETE');
    setState((prev) => ({
      ...prev,
      plans: prev.plans.filter((p) => p.id !== planId),
    }));
    showToast('Subscription plan deleted.', 'red');
  };

  const adminUpsertGift = (gift: Gift, isNew = false) => {
    syncApi('/admin/gifts', 'POST', gift);
    setState((prev) => {
      const exists = prev.gifts.some((g) => g.id === gift.id);
      return {
        ...prev,
        gifts: exists ? prev.gifts.map((g) => (g.id === gift.id ? gift : g)) : [gift, ...prev.gifts],
      };
    });
    showToast(isNew ? `Gift "${gift.name}" created.` : `Gift "${gift.name}" updated.`, 'green');
  };

  const adminDeleteGift = (giftId: string) => {
    syncApi(`/admin/gifts/${giftId}`, 'DELETE');
    setState((prev) => ({
      ...prev,
      gifts: prev.gifts.filter((g) => g.id !== giftId),
    }));
    showToast('Virtual gift deleted.', 'red');
  };

  const adminUpsertReport = (report: Report, isNew = false) => {
    if (!isNew) {
      syncApi(`/admin/reports/${report.id}`, 'PATCH', {
        status: report.status ?? 'open',
        resolutionNote: report.resolutionNote,
      });
    }
    setState((prev) => {
      const exists = prev.reports.some((r) => r.id === report.id);
      return {
        ...prev,
        reports: exists
          ? prev.reports.map((r) => (r.id === report.id ? report : r))
          : [report, ...prev.reports],
      };
    });
    showToast(isNew ? 'Safety report logged.' : 'Safety report updated.', 'green');
  };

  const adminDeleteReport = (reportId: string) => {
    syncApi(`/admin/reports/${reportId}`, 'DELETE');
    setState((prev) => ({
      ...prev,
      reports: prev.reports.filter((r) => r.id !== reportId),
    }));
    showToast('Safety report deleted.', 'red');
  };

  const adminUpsertBlock = (block: Block, isNew = false) => {
    if (!isNew) {
      syncApi(`/admin/blocks/${block.id}`, 'PATCH', { reason: block.reason ?? null });
    }
    setState((prev) => {
      const exists = prev.blocks.some((b) => b.id === block.id);
      return {
        ...prev,
        blocks: exists
          ? prev.blocks.map((b) => (b.id === block.id ? block : b))
          : [block, ...prev.blocks],
      };
    });
    showToast(isNew ? 'User added to blocklist.' : 'Block entry updated.', 'green');
  };

  const adminDeleteBlock = (blockId: string) => {
    syncApi(`/admin/blocks/${blockId}`, 'DELETE');
    setState((prev) => ({
      ...prev,
      blocks: prev.blocks.filter((b) => b.id !== blockId),
    }));
    showToast('User removed from blocklist.', 'green');
  };

  const resetDemoData = () => {
    const fresh = MingleRepository.resetState();
    setState((prev) => ({ ...fresh, currentUser: prev.currentUser }));
    showToast('Admin seed data restored to defaults.', 'gold');
  };

  return (
    <AppContext.Provider
      value={{
        state,
        restoringSession,
        screen,
        history,
        drawerOpen,
        setDrawerOpen,
        navigate,
        goBack,
        selectedCreatorId,
        openCreatorProfile,
        selectedConversationId,
        openConversation,
        openChatWithCreator,
        openChatWithFan,
        markAllConversationsRead,
        selectedPlanTier,
        openSubscriptionCheckout,
        cancelSubscription,
        selectedLiveSessionId,
        openLiveViewer,
        legalDocType,
        openLegalDoc,
        selectedEarningsCategory,
        setSelectedEarningsCategory,
        activeCall,
        unavailableCreator,
        setUnavailableCreator,
        startCall,
        deductCoinsLive,
        sendGiftInCall,
        endCall,
        reportTarget,
        openReportBlock,
        closeReportBlock,
        submitReport,
        blockUser,
        unblockUser,
        loginWithCredentials,
        registerUser,
        isHandleAvailable,
        checkHandleAvailability,
        logout,
        hydrateAdminBootstrap,
        toggleLikeCreator,
        toggleFollowCreator,
        sendMessage,
        sendGiftInLive,
        rechargeCoins,
        activateSubscription,
        bookSession,
        toggleCreatorOnline,
        activateFanRoom,
        updateAvailability,
        respondToBooking,
        rescheduleBooking,
        submitWithdrawal,
        completeBroadcastSession,
        updateCreatorStudio,
        updateCreatorBankDetails,
        addCreatorMedia,
        toggleCreatorMediaLock,
        deleteCreatorMedia,
        updateUserProfile,
        resubmitKyc,
        markAllNotificationsRead,
        deleteAccount,
        currentWallet,
        isSubscribed,
        activeSubscriptionPlan,
        visibleCreators,
        activeConversations,
        userCreatorTransactions,
        userMemberTransactions,
        userPayouts,
        userPastStreams,
        unreadNotificationsCount,
        toast,
        showToast,
        adminUpsertUser,
        adminDeleteUser,
        adminUpsertCreator,
        adminDeleteCreator,
        adminUpsertVerification,
        adminDeleteVerification,
        adminUpsertLiveSession,
        adminDeleteLiveSession,
        adminUpsertBooking,
        adminDeleteBooking,
        adminUpsertTransaction,
        adminDeleteTransaction,
        adminUpsertPayout,
        adminDeletePayout,
        adminUpsertPlan,
        adminDeletePlan,
        adminUpsertGift,
        adminDeleteGift,
        adminUpsertReport,
        adminDeleteReport,
        adminUpsertBlock,
        adminDeleteBlock,
        adminUpdateCommissionRates,
        adminRefundPayout,
        adminAdjustUserCoins,
        adminToggleMediaLock,
        adminDeleteMedia,
        adminReviewFemaleProfile,
        adminSendAnnouncement,
        adminDeleteNotification,
        claimDailyReward,
        createGroupRoom,
        joinGroupRoom,
        groupRoomAction,
        submitSupportTicket,
        submitCreatorRating,
        adminReviewPrivateSpace,
        adminRunSettlements,
        adminUpdateServicePricing,
        adminUpdateFreeCoinsConfig,
        adminUpsertCoinPack,
        adminDeleteCoinPack,
        adminUpsertGroupRoom,
        adminDeleteGroupRoom,
        adminUpdateSupportTicket,
        adminDeleteSupportTicket,
        adminUpsertBanner,
        adminDeleteBanner,
        adminUpsertSubAdmin,
        adminDeleteSubAdmin,
        adminUpdateLegalDocs: (docs) => {
          syncApi('/admin/settings/legalDocs', 'PUT', docs);
          setState((prev) => ({ ...prev, legalDocs: docs }));
          showToast('Legal & policy document updated!', 'green');
        },
        adminUpdateRandomConnectConfig: (cfg) => {
          syncApi('/admin/settings/randomConnectConfig', 'PUT', cfg);
          setState((prev) => ({ ...prev, randomConnectConfig: cfg }));
          showToast('Random Connect settings saved!', 'green');
        },
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
