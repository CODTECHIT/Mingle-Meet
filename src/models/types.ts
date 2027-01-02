/**
 * Complete domain models for Mingle (admin-panel ready).
 * Entities: User, FemaleProfile, Verification, Media, Follow, Like, Conversation,
 * Message, Call, LiveSession, Gift, Wallet, Transaction, Plan, Subscription,
 * Booking, Availability, Payout, Notification, Report, Block.
 */

export type UserRole = 'male' | 'female';
export type PresenceStatus = 'online' | 'live' | 'busy' | 'offline' | 'new';
export type VerificationStatus = 'pending' | 'verified' | 'rejected' | 'reverification';
export type PlanTier = 'free' | 'basic' | 'premium' | 'diamond';

export interface Verification {
  id: string;
  userId: string;
  ageVerified: boolean;
  dateOfBirth: string;
  idDocumentType: 'aadhaar' | 'pan' | 'passport' | 'driving_license';
  idDocumentUploaded: boolean;
  idDocumentUrl?: string;
  selfieUploaded: boolean;
  selfieUrl?: string;
  status: VerificationStatus;
  reviewReason?: string;
  submittedAt: string;
  reviewedAt?: string;
}

export interface Media {
  id: string;
  ownerId: string;
  type: 'photo' | 'video';
  url: string;
  thumbnailUrl?: string;
  locked: boolean;
  requiredTier?: PlanTier;
  caption?: string;
  likedByMe?: boolean;
  likesCount?: number;
  createdAt: string;
}

export interface User {
  id: string;
  role: UserRole;
  fullName: string;
  handle: string;
  email: string;
  age: number;
  dateOfBirth: string;
  avatar: string;
  phoneNumber?: string;
  city: string;
  languages?: string[];
  interests?: string[];
  shareLocationOptIn: boolean;
  verified: boolean;
  verificationStatus: VerificationStatus;
  planTier: PlanTier;
  bio: string;
  followersCount: number;
  followingCount: number;
  likesCount: number;
  isSuspended?: boolean;
  pushNotificationsEnabled?: boolean;
  createdAt: string;
}

export interface FemaleProfile {
  id: string;
  userId: string;
  name: string;
  handle: string;
  age: number;
  avatar: string;
  status: PresenceStatus;
  isNew?: boolean;
  verified: boolean;
  isLiveHost: boolean;
  city: string;
  approxDistanceKm?: number;
  locationOptIn: boolean;
  rating: number;
  ratingsCount: number;
  followersCount: number;
  followingCount: number;
  likesCount: number;
  aboutMe: string;
  height?: string;
  bodyType?: string;
  languages: string[];
  interests: string[];
  photos: Media[];
  privateRoomCoinsPerMin: number;
  videoCallCoinsPerMin: number;
  voiceCallCoinsPerMin: number;
  videoSessionPriceInr: number;
  fanRoomActivated: boolean;
  topicTags: string[];
  currentViewers?: number;
  badgeLabel?: string;
  introVideoUrl?: string;
  privateSpaceApproved?: boolean;
  upiId?: string;
  bankAccountNumber?: string;
  ifscCode?: string;
  accountHolderName?: string;
}

export interface Follow {
  id: string;
  followerId: string;
  targetUserId: string;
  createdAt: string;
}

export interface Like {
  id: string;
  userId: string;
  targetUserId: string;
  createdAt: string;
}

export type MessageKind = 'text' | 'voice' | 'photo' | 'video_invite' | 'gift';

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  kind: MessageKind;
  text: string;
  mediaUrl?: string;
  voiceDurationSec?: number;
  giftId?: string;
  giftCoins?: number;
  createdAt: string;
  timeLabel: string;
  read: boolean;
}

export interface Conversation {
  id: string;
  participantId: string;
  participantName: string;
  participantAvatar: string;
  participantRole: UserRole;
  verified: boolean;
  online: boolean;
  badge?: 'Premium' | 'Diamond' | 'Gold' | 'VIP' | 'Top Fan' | 'Regular';
  isRequest?: boolean;
  unreadCount: number;
  lastMessageKind: MessageKind;
  lastMessageText: string;
  lastMessageTime: string;
  lastMessageSentByMe?: boolean;
  lastMessageRead?: boolean;
  hasGiftActivity?: boolean;
  messages: Message[];
}

export interface Call {
  id: string;
  callerId: string;
  receiverId: string;
  partnerName: string;
  partnerAvatar: string;
  type: 'voice' | 'video';
  status: 'ringing' | 'active' | 'ended' | 'missed';
  incoming?: boolean;
  coinsPerMin: number;
  startedAt: string;
  durationSec: number;
  totalCoins: number;
}

export interface LiveComment {
  id: string;
  userId: string;
  userName: string;
  badge?: string;
  text: string;
  giftEmoji?: string;
  createdAt: string;
}

export interface LiveSession {
  id: string;
  hostId: string;
  hostName: string;
  hostAvatar: string;
  verified: boolean;
  title: string;
  topicTags: string[];
  viewersCount: number;
  giftsCount: number;
  earningsInr: number;
  durationLabel: string;
  startedAtLabel: string;
  pinnedNote?: string;
  comments?: LiveComment[];
  isLive: boolean;
  isPrivateRoom?: boolean;
  coinsPerMin?: number;
  category: 'Trending' | 'Popular' | 'Nearby' | 'Following';
}

export interface Gift {
  id: string;
  name: string;
  emoji: string;
  coins: number;
  inrValue: number;
  accentColor: string;
}

export interface Wallet {
  userId: string;
  coinsBalance: number;
  earningsInrBalance: number;
  pendingEarningsInr?: number;
  rewardsPoints: number;
  updatedAt: string;
}

export type EarningCategory =
  | 'video_call'
  | 'voice_call'
  | 'paid_chat'
  | 'live_stream'
  | 'fan_gifts';

export interface Transaction {
  id: string;
  userId: string;
  direction: 'credit' | 'debit';
  category: EarningCategory | 'coin_recharge' | 'subscription' | 'payout' | 'session_booking';
  title: string;
  details: string;
  amountInr: number;
  coins?: number;
  durationMins?: number;
  messagesCount?: number;
  viewersCount?: number;
  giftsCount?: number;
  counterpartyName?: string;
  createdAt: string; // ISO date string
  dateLabel: string;
}

export interface Plan {
  id: PlanTier;
  name: string;
  priceInr: number;
  durationDays: number;
  durationLabel: string;
  popular?: boolean;
  icon: 'diamond' | 'crown';
  monthlyRequestQuota?: number;
  features: string[];
  ctaLabel: string;
}

export interface CoinPack {
  id: string;
  coins: number;
  bonusCoins: number;
  bonus?: number;
  priceInr: number;
  popular?: boolean;
  tag?: string;
}

export interface Subscription {
  id: string;
  userId: string;
  planId: PlanTier;
  status: 'active' | 'expired' | 'cancelled';
  startedAt: string;
  expiresAt: string;
}

export type BookingStatus = 'requested' | 'confirmed' | 'rescheduled' | 'completed' | 'cancelled';

export interface Booking {
  id: string;
  memberId: string;
  memberName: string;
  memberAvatar: string;
  memberVerified: boolean;
  creatorId: string;
  creatorName: string;
  creatorAvatar: string;
  sessionType:
    | 'Private Live'
    | 'Video Call'
    | 'Voice Call'
    | 'Group Room'
    | '1 Night'
    | 'Dinner Date'
    | 'Evening Meetup'
    | 'Custom Date';
  dateLabel: string;
  timeLabel: string;
  durationMins: number;
  priceInr: number;
  locationLabel?: string;
  proposedDateLabel?: string;
  proposedTimeLabel?: string;
  note?: string;
  status: BookingStatus;
  createdAt: string;
}

export interface Availability {
  creatorId: string;
  isAvailable: boolean;
  selectedDate: string;
  timeWindow: string;
  location?: string;
  pricePerSessionInr: number;
  pricePresets: number[];
  allowChat?: boolean;
  allowAudio?: boolean;
  allowVideo?: boolean;
  allowRandom?: boolean;
  allowGroup?: boolean;
  quietHoursStart?: string;
  quietHoursEnd?: string;
}

export interface Payout {
  id: string;
  creatorId: string;
  amountInr: number;
  method: 'UPI' | 'Bank Transfer';
  destination: string;
  status: 'completed' | 'processing' | 'failed';
  rejectionReason?: string;
  payoutRef?: string;
  createdAt: string;
  dateLabel: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  role: UserRole;
  title: string;
  body: string;
  timeLabel: string;
  type: 'gift' | 'call' | 'live' | 'booking' | 'system' | 'message';
  read: boolean;
}

export interface Report {
  id: string;
  reporterId: string;
  targetUserId: string;
  targetName: string;
  context: 'profile' | 'chat' | 'call' | 'live';
  reason: string;
  details: string;
  status?: 'open' | 'investigating' | 'resolved' | 'dismissed';
  resolutionNote?: string;
  createdAt: string;
}

export interface Block {
  id: string;
  blockerId: string;
  blockedUserId: string;
  blockedUserName: string;
  blockedUserAvatar: string;
  reason?: string;
  createdAt: string;
}

export interface BannerSlide {
  id: string;
  titleScript: string;
  titleAccent: string;
  features: string[];
  subtitle: string;
  ctaLabel: string;
  portraitKey: 'ananya' | 'priya' | 'sneha';
}

export interface MenuItemConfig {
  id: string;
  label: string;
  icon: string;
  badgeText?: string;
  badgeType?: 'pill-pink' | 'count' | 'crown';
  route: string;
}

export interface CommissionRates {
  video_call: number;
  voice_call: number;
  paid_chat: number;
  live_stream: number;
  fan_gifts: number;
}

export interface ServicePricing {
  privateChatCoinsPerMin: number;
  privateChatFemaleInrPerMin: number;
  audioCallCoinsPerMin: number;
  audioCallFemaleInrPerMin: number;
  videoCallCoinsPerMin: number;
  videoCallFemaleInrPerMin: number;
  randomChatCoinsPerMin: number;
  randomChatFemaleInrPerMin?: number;
  randomAudioCoinsPerMin?: number;
  randomAudioFemaleInrPerMin?: number;
  randomVideoCoinsPerMin: number;
  randomVideoFemaleInrPerMin?: number;
  liveStreamCoinsPerMin: number;
  liveStreamFemaleInrPerMin?: number;
  groupRoomCoinsPerMin: number;
  groupRoomFemaleInrPerMin?: number;
  minWithdrawalInr?: number;
  referralBonusCoins?: number;
  welcomeBonusCoins?: number;
}

export interface FreeCoinsConfig {
  welcomeBonusCoins: number;
  dailyCheckInCoins: number;
  freeTalkMinutes: number;
  promoEnabled: boolean;
}

export interface GroupRoomParticipant {
  userId: string;
  name: string;
  initial: string;
  avatar?: string;
  role: 'Host' | 'Speaker' | 'Listener';
  muted: boolean;
}

export interface GroupRoomSpeakerRequest {
  userId: string;
  name: string;
  initial: string;
  requestedAt: string;
}

export interface GroupRoomMessage {
  id: string;
  userId: string;
  userName: string;
  text: string;
  createdAt: string;
}

export interface GroupRoom {
  id: string;
  hostId: string;
  hostName: string;
  hostAvatar: string;
  title: string;
  description?: string;
  category: string;
  language: string;
  mode: 'audio' | 'video';
  visibility: 'public' | 'private';
  participantsCount: number;
  maxParticipants: number;
  coinsPerMin: number;
  isLive: boolean;
  locked?: boolean;
  speakerRequestIds?: string[];
  participants?: GroupRoomParticipant[];
  speakerRequests?: GroupRoomSpeakerRequest[];
  messages?: GroupRoomMessage[];
  roomIncomeInr?: number;
  giftIncomeInr?: number;
  durationSeconds?: number;
  createdAt: string;
}

export interface CallRecord {
  id: string;
  partnerId: string;
  partnerName: string;
  partnerAvatar: string;
  type: 'voice' | 'video' | 'random';
  status: 'completed' | 'missed';
  durationSec: number;
  coinsOrInr: number;
  isFemaleEarning: boolean;
  dateLabel: string;
}

export interface SupportTicket {
  id: string;
  userId: string;
  userName: string;
  userRole?: UserRole;
  category: 'Payment' | 'Withdrawal' | 'Verification' | 'Safety' | 'Technical';
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  adminReply?: string;
  createdAt: string;
}

export interface FollowerUser {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  city: string;
  verified: boolean;
  role: UserRole;
  creatorId?: string;
}

export interface SubAdmin {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: 'Super Admin' | 'Finance Manager' | 'KYC Reviewer' | 'Moderator' | 'Support Agent' | 'Operations' | 'Finance' | 'Moderation' | 'Support';
  permissions: string[];
  allowedSections?: string[];
  status?: 'active' | 'suspended';
  active?: boolean;
  createdAt: string;
}

export type AppScreen =
  | 'join'
  | 'login'
  | 'forgot_password'
  | 'onboarding_female'
  | 'onboarding_male'
  // Male tabs
  | 'male_home'
  | 'male_discover'
  | 'male_private_space'
  | 'male_live_streams'
  | 'male_chats'
  // Female tabs
  | 'female_home'
  | 'female_earnings'
  | 'female_go_live'
  | 'female_chats'
  | 'female_my_fans'
  // Sub-pages
  | 'profile_detail'
  | 'chat_detail'
  | 'wallet'
  | 'subscription_checkout'
  | 'withdraw'
  | 'notifications'
  | 'edit_profile'
  | 'followers'
  | 'following'
  | 'liked_profiles'
  | 'blocked_users'
  | 'bookings'
  | 'settings'
  | 'verification_status'
  | 'help_support'
  | 'legal_doc'
  | 'live_viewer'
  | 'live_broadcaster'
  | 'private_feed'
  | 'creator_studio'
  | 'transaction_history'
  | 'random_connect'
  | 'group_rooms'
  | 'rewards'
  | 'call_history'
  | 'bank_details'
  | 'ai_avatar'
  // Full-width Admin Panel
  | 'admin_panel';
