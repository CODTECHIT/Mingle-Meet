import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  Ban,
  Bell,
  CalendarCheck,
  Coins,
  Crown,
  Eye,
  EyeOff,
  FileText,
  Flag,
  Gift as GiftIcon,
  Headphones,
  HeartHandshake,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquare,
  Percent,
  Phone,
  Radio,
  Receipt,
  RefreshCw,
  RotateCcw,
  Shield,
  Shuffle,
  Sparkles,
  Star,
  TrendingUp,
  UserCheck,
  Users as UsersIcon,
  Video,
  Wallet,
  ExternalLink,
} from 'lucide-react';
import { AppProvider, useApp } from '../context/AppContext';
import { apiRequest, setAccessToken } from '../services/apiClient';
import { MINGLE_ASSETS } from '../theme/theme';
import {
  AnnouncementsPage,
  FemaleApprovalsPage,
  FinancesPage,
  MediaModerationPage,
} from './FinancesAndMedia';
import {
  BannersOffersPage,
  PricingAndRewardsPage,
  SubAdminsPage,
  SupportTicketsPage,
} from './PlatformOps';
import {
  AuditAndExportsPage,
  GiftTransactionsLog,
  LegalCmsPage,
  MeetupsOpsPage,
  RatingsAndGiftsLogPage,
} from './JodParityPages';
import {
  AllUsersPage,
  AudioCallsPage,
  ChatsDirectoryPage,
  FemaleEarningsPage,
  RandomConnectAdminPage,
  RevenueManagementPage,
  VideoCallsPage,
  WalletManagementPage,
} from './JodDedicatedPages';
import {
  Avatar,
  Badge,
  ConfirmDialog,
  DataSection,
  DateTimeCell,
  PersonCell,
  SectionConfig,
  clean,
  fmtDate,
  fmtInr,
} from './ui';

/* -------------------------------------------------------------------------- */
/*  Server-backed Admin & Staff Authentication                                */
/* -------------------------------------------------------------------------- */

interface AdminSession {
  role: 'superadmin' | 'staff';
  name: string;
  department: string;
  allowedSections: 'all' | SectionId[];
}

const LoginScreen: React.FC<{ onLogin: (s: AdminSession) => void }> = ({ onLogin }) => {
  const { hydrateAdminBootstrap } = useApp();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Forgot Password card state
  const [forgotOpen, setForgotOpen] = useState(false);
  const [fpStep, setFpStep] = useState<'email' | 'code' | 'reset'>('email');
  const [fpEmail, setFpEmail] = useState('');
  const [fpCodeInput, setFpCodeInput] = useState('');
  const [fpResetToken, setFpResetToken] = useState('');
  const [fpNewPass, setFpNewPass] = useState('');
  const [fpConfirmPass, setFpConfirmPass] = useState('');
  const [fpShowPass, setFpShowPass] = useState(false);
  const [fpError, setFpError] = useState('');
  const [fpLoading, setFpLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiRequest<{
        accessToken: string;
        staff: { isSuperAdmin?: boolean; name: string; role: string; allowedSections?: string[] };
      }>('/auth/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      setAccessToken(res.accessToken);
      await hydrateAdminBootstrap();
      const isSuper = Boolean(res.staff.isSuperAdmin);
      const allowed = isSuper
        ? ('all' as const)
        : ((res.staff.allowedSections && res.staff.allowedSections.length > 0
            ? res.staff.allowedSections
            : ['dashboard']) as SectionId[]);
      onLogin({
        role: isSuper ? 'superadmin' : 'staff',
        name: res.staff.name,
        department: res.staff.role,
        allowedSections: allowed,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Incorrect email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const openForgot = () => {
    setForgotOpen(true);
    setFpStep('email');
    setFpEmail(email.trim());
    setFpCodeInput('');
    setFpNewPass('');
    setFpConfirmPass('');
    setFpError('');
    setError('');
    setNotice('');
  };

  const sendResetCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setFpError('');
    setFpLoading(true);
    try {
      await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: fpEmail.trim().toLowerCase(), scope: 'admin' }),
      });
      setFpCodeInput('');
      setFpStep('code');
    } catch (err) {
      setFpError(err instanceof Error ? err.message : 'Failed to send verification code.');
    } finally {
      setFpLoading(false);
    }
  };

  const verifyResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setFpError('');
    setFpLoading(true);
    try {
      const res = await apiRequest<{ resetToken: string }>('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email: fpEmail.trim().toLowerCase(), code: fpCodeInput.trim(), scope: 'admin' }),
      });
      setFpResetToken(res.resetToken);
      setFpStep('reset');
    } catch (err) {
      setFpError(err instanceof Error ? err.message : 'Invalid verification code.');
    } finally {
      setFpLoading(false);
    }
  };

  const saveNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fpNewPass.length < 6) {
      setFpError('Password must be at least 6 characters.');
      return;
    }
    if (fpNewPass !== fpConfirmPass) {
      setFpError('Passwords do not match.');
      return;
    }
    setFpError('');
    setFpLoading(true);
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: fpEmail.trim().toLowerCase(),
          resetToken: fpResetToken,
          newPassword: fpNewPass,
          scope: 'admin',
        }),
      });
      setEmail(fpEmail.trim());
      setPassword('');
      setForgotOpen(false);
      setNotice('Password updated successfully! Sign in with your new password.');
    } catch (err) {
      setFpError(err instanceof Error ? err.message : 'Failed to update password.');
    } finally {
      setFpLoading(false);
    }
  };

  const field =
    'w-full rounded-xl bg-[#340821] border border-[#FF4D97]/60 px-4 py-2.5 text-sm text-white placeholder:text-[#E6B8CE] focus:outline-none focus:border-[#FFC928] focus:ring-2 focus:ring-[#FFC928]/30 transition';

  return (
    <div
      className="h-dvh overflow-hidden flex items-center justify-center p-4 bg-[#260518]"
      style={{
        backgroundImage:
          'radial-gradient(circle at 50% 15%, rgba(255,45,122,0.48), transparent 55%), radial-gradient(circle at 80% 85%, rgba(255,201,40,0.26), transparent 48%), linear-gradient(160deg, #32071F 0%, #4A0B2E 52%, #260518 100%)',
      }}
    >
      <div className="w-full max-w-[400px] mingle-panel-pink light-streak-top light-streak-bottom rounded-3xl overflow-hidden">
        {/* Compact Silk Header */}
        <div className="mingle-banner-silk px-6 py-5 text-center border-b border-[#FF2D7A]/40">
          <img
            src={MINGLE_ASSETS.wordmark}
            alt="Mingle"
            className="h-14 mx-auto object-contain drop-shadow-[0_4px_14px_rgba(255,20,105,0.6)]"
          />
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#1C0A0C]/85 border border-[#FFC928]/70 px-3 py-0.5 text-[11px] font-bold text-[#FFE36B] shadow-[0_0_12px_rgba(255,201,40,0.3)]">
            <Crown size={12} className="text-[#FFC928]" fill="#FFC928" />
            Admin Command Center
          </div>
        </div>

        {!forgotOpen ? (
          /* Clean Sign-In Form */
          <form onSubmit={submit} className="p-6 space-y-3.5">
            <div className="text-center">
              <h1 className="text-xl font-extrabold text-white">
                Welcome Back, <span className="pink-text-gradient">Admin</span>
              </h1>
              <p className="text-[11px] text-[#D9C9D0] mt-0.5">
                Sign in to manage Mingle
              </p>
            </div>

            {notice ? (
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/50 px-3 py-2 text-xs font-semibold text-emerald-200">
                {notice}
              </div>
            ) : null}

            <div>
              <label className="block text-xs font-semibold text-[#FFE36B] mb-1">Email Address</label>
              <input
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError('');
                }}
                placeholder="admin@mingle.app"
                className={field}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#FFE36B] mb-1">Password</label>
              <div className="relative">
                <input
                  type={show ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError('');
                  }}
                  placeholder="••••••••"
                  className={`${field} pr-11`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#D9C9D0] hover:text-white cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {show ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            {error ? (
              <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs font-semibold text-rose-200">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full text-sm font-bold text-white mingle-btn-pink cursor-pointer active:scale-[0.99] transition-transform disabled:opacity-60"
            >
              <Lock size={15} /> {submitting ? 'Signing In...' : 'Sign In to Admin Console'}
            </button>

            <button
              type="button"
              onClick={openForgot}
              className="w-full text-center text-xs font-semibold text-[#FFE36B] hover:text-white transition pt-1 cursor-pointer"
            >
              Forgot Password?
            </button>
          </form>
        ) : (
          /* Forgot Password Verification & Reset Flow */
          <div className="p-6 space-y-3.5">
            <div className="text-center">
              <h1 className="text-xl font-extrabold text-white">
                Reset <span className="pink-text-gradient">Password</span>
              </h1>
              <p className="text-[11px] text-[#D9C9D0] mt-0.5">
                {fpStep === 'email'
                  ? 'Enter your admin email to receive a verification code'
                  : fpStep === 'code'
                    ? `Enter the 6-digit code sent to ${fpEmail}`
                    : 'Create a new password for your admin account'}
              </p>
            </div>

            {fpStep === 'email' && (
              <form onSubmit={sendResetCode} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#FFE36B] mb-1">Email Address</label>
                  <input
                    type="email"
                    value={fpEmail}
                    onChange={(e) => {
                      setFpEmail(e.target.value);
                      setFpError('');
                    }}
                    placeholder="admin@mingle.app"
                    className={field}
                    required
                  />
                </div>

                {fpError ? (
                  <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs font-semibold text-rose-200">
                    {fpError}
                  </div>
                ) : null}

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full text-sm font-bold text-white mingle-btn-pink cursor-pointer"
                >
                  Send Verification Code
                </button>
              </form>
            )}

            {fpStep === 'code' && (
              <form onSubmit={verifyResetCode} className="space-y-3.5">
                <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/45 px-3 py-2 text-[11px] text-emerald-200 text-center">
                  Verification code sent to <span className="font-bold">{fpEmail}</span>. Please check your inbox.
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#FFE36B] mb-1">Verification Code</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={fpCodeInput}
                    onChange={(e) => {
                      setFpCodeInput(e.target.value);
                      setFpError('');
                    }}
                    placeholder="Enter 6-digit code"
                    className={`${field} text-center tracking-widest font-bold`}
                    required
                  />
                </div>

                {fpError ? (
                  <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs font-semibold text-rose-200">
                    {fpError}
                  </div>
                ) : null}

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full text-sm font-bold text-white mingle-btn-pink cursor-pointer"
                >
                  Verify Code
                </button>

                <button
                  type="button"
                  onClick={() => sendResetCode()}
                  className="w-full text-center text-[11px] font-semibold text-[#D9C9D0] hover:text-[#FFE36B] cursor-pointer"
                >
                  Resend Verification Code
                </button>
              </form>
            )}

            {fpStep === 'reset' && (
              <form onSubmit={saveNewPassword} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#FFE36B] mb-1">New Password</label>
                  <div className="relative">
                    <input
                      type={fpShowPass ? 'text' : 'password'}
                      value={fpNewPass}
                      onChange={(e) => {
                        setFpNewPass(e.target.value);
                        setFpError('');
                      }}
                      placeholder="Minimum 6 characters"
                      className={`${field} pr-11`}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setFpShowPass((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#D9C9D0] hover:text-white cursor-pointer"
                      aria-label="Toggle password visibility"
                    >
                      {fpShowPass ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#FFE36B] mb-1">Confirm New Password</label>
                  <input
                    type={fpShowPass ? 'text' : 'password'}
                    value={fpConfirmPass}
                    onChange={(e) => {
                      setFpConfirmPass(e.target.value);
                      setFpError('');
                    }}
                    placeholder="Re-enter new password"
                    className={field}
                    required
                  />
                </div>

                {fpError ? (
                  <div className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs font-semibold text-rose-200">
                    {fpError}
                  </div>
                ) : null}

                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full text-sm font-bold text-[#380923] mingle-btn-gold cursor-pointer"
                >
                  Update Password
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={() => setForgotOpen(false)}
              className="w-full text-center text-xs font-semibold text-[#D9C9D0] hover:text-[#FFE36B] transition pt-1 cursor-pointer"
            >
              ← Back to Sign In
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Navigation                                                                */
/* -------------------------------------------------------------------------- */

type SectionId =
  | 'dashboard'
  | 'all_users'
  | 'males'
  | 'creators'
  | 'female_approvals'
  | 'audio_calls'
  | 'video_calls'
  | 'chats'
  | 'live'
  | 'random_connect'
  | 'group_rooms'
  | 'gifts'
  | 'ratings_gifts'
  | 'bookings'
  | 'meetups_ops'
  | 'media'
  | 'wallets'
  | 'revenue'
  | 'female_earnings'
  | 'finances'
  | 'pricing'
  | 'payouts'
  | 'transactions'
  | 'plans'
  | 'banners'
  | 'announcements'
  | 'support'
  | 'reports'
  | 'blocks'
  | 'legal_cms'
  | 'subadmins'
  | 'audit_exports'
  | 'settings';

const FOOTER_LABELS: Record<SectionId, string> = {
  dashboard: 'Dashboard',
  all_users: 'All Users',
  males: 'Male Customers',
  creators: 'Female Creators',
  female_approvals: 'Female Profile Approvals',
  audio_calls: 'Audio Calls',
  video_calls: 'Video Calls',
  chats: 'Chats',
  live: 'Live Streaming',
  random_connect: 'Random Connect',
  group_rooms: 'Groups & Community',
  gifts: 'Virtual Gifts & Logs',
  ratings_gifts: 'Creator Ratings',
  bookings: 'Bookings',
  meetups_ops: 'Meet-Up Profiles',
  media: 'Media & Posts',
  wallets: 'Wallet Management',
  revenue: 'Revenue Management',
  female_earnings: 'Female Earnings',
  finances: 'Commission Rules',
  pricing: 'Pricing, Coins & Rewards',
  payouts: 'Withdrawals',
  transactions: 'Transactions',
  plans: 'Subscription',
  banners: 'Banners & Offers',
  announcements: 'Notifications',
  support: 'Customer Support',
  reports: 'Reports & Complaints',
  blocks: 'Blocked Users',
  legal_cms: 'Legal & Policy Pages',
  subadmins: 'Staff Management',
  audit_exports: 'Download Reports',
  settings: 'Settings',
};

const NAV: { group: string; items: { id: SectionId; label: string; icon: React.ReactNode }[] }[] = [
  {
    group: 'User Management',
    items: [
      { id: 'all_users', label: 'All Users', icon: <UsersIcon size={18} /> },
    ],
  },
  {
    group: 'Service Management',
    items: [
      { id: 'audio_calls', label: 'Audio Calls', icon: <Phone size={18} /> },
      { id: 'video_calls', label: 'Video Calls', icon: <Video size={18} /> },
      { id: 'chats', label: 'Chats', icon: <MessageCircle size={18} /> },
      { id: 'live', label: 'Live Streaming', icon: <Radio size={18} /> },
      { id: 'random_connect', label: 'Random Connect', icon: <Shuffle size={18} /> },
      { id: 'group_rooms', label: 'Groups & Community', icon: <MessageSquare size={18} /> },
      { id: 'gifts', label: 'Virtual Gifts & Logs', icon: <GiftIcon size={18} /> },
      { id: 'ratings_gifts', label: 'Creator Ratings', icon: <Star size={18} /> },
      { id: 'bookings', label: 'Bookings', icon: <CalendarCheck size={18} /> },
      { id: 'meetups_ops', label: 'Meet-Up Profiles', icon: <HeartHandshake size={18} /> },
      { id: 'media', label: 'Media & Posts', icon: <ImageIcon size={18} /> },
    ],
  },
  {
    group: 'Finance Management',
    items: [
      { id: 'wallets', label: 'Wallet Management', icon: <Wallet size={18} /> },
      { id: 'revenue', label: 'Revenue Management', icon: <TrendingUp size={18} /> },
      { id: 'female_earnings', label: 'Female Earnings', icon: <Coins size={18} /> },
      { id: 'finances', label: 'Commission Rules', icon: <Percent size={18} /> },
      { id: 'pricing', label: 'Pricing & Rewards', icon: <Coins size={18} /> },
      { id: 'transactions', label: 'Transactions', icon: <Receipt size={18} /> },
      { id: 'plans', label: 'Subscription', icon: <Crown size={18} /> },
    ],
  },
  {
    group: 'Platform Management',
    items: [
      { id: 'banners', label: 'Banners & Offers', icon: <ImageIcon size={18} /> },
      { id: 'announcements', label: 'Notifications', icon: <Bell size={18} /> },
      { id: 'reports', label: 'Reports & Complaints', icon: <Flag size={18} /> },
      { id: 'support', label: 'Customer Support', icon: <Headphones size={18} /> },
      { id: 'blocks', label: 'Blocked Users', icon: <Ban size={18} /> },
      { id: 'legal_cms', label: 'Legal & Policy Pages', icon: <FileText size={18} /> },
      { id: 'audit_exports', label: 'Download Reports', icon: <Activity size={18} /> },
      { id: 'subadmins', label: 'Staff Management', icon: <Shield size={18} /> },
      { id: 'settings', label: 'Settings', icon: <RotateCcw size={18} /> },
    ],
  },
];

const FOOTER_IDS: SectionId[] = ['dashboard', 'males', 'creators', 'female_approvals', 'payouts'];
const ALL_IDS = [...FOOTER_IDS, ...NAV.flatMap((g) => g.items.map((i) => i.id))];
const readHash = (): SectionId => {
  const h = window.location.hash.replace('#', '') as SectionId;
  return ALL_IDS.includes(h) ? h : 'dashboard';
};

/* -------------------------------------------------------------------------- */
/*  Dashboard                                                                 */
/* -------------------------------------------------------------------------- */

const StatCard: React.FC<{
  label: string;
  value: string | number;
  hint?: string;
  accent: string;
  icon: React.ReactNode;
  onClick?: () => void;
}> = ({ label, value, hint, accent, icon, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="text-left mingle-panel-pink light-streak-top light-streak-bottom rounded-[22px] p-4 sm:p-5 hover:border-[#FFC928]/85 hover:-translate-y-0.5 active:scale-[0.99] transition-all cursor-pointer group"
  >
    <div className="flex items-center justify-between mb-3">
      <div
        className="h-10 w-10 rounded-[13px] flex items-center justify-center text-white shadow-[0_0_16px_rgba(255,20,105,0.35)]"
        style={{ background: accent }}
      >
        {icon}
      </div>
      <span className="text-[11px] font-bold text-[#FFE36B] bg-[#240614] border border-[#FFC928]/40 px-2.5 py-0.5 rounded-full group-hover:bg-[#FFC928] group-hover:text-[#380923] transition">
        View →
      </span>
    </div>
    <div className="text-xs text-[#F1DDE6] font-semibold">{label}</div>
    <div className="text-2xl font-extrabold text-white tracking-tight tabular-nums mt-0.5">{value}</div>
    {hint ? <div className="text-[11px] text-[#D9C9D0] mt-1">{hint}</div> : null}
  </button>
);

const CATEGORY_LABEL: Record<string, string> = {
  video_call: 'Video calls',
  voice_call: 'Voice calls',
  paid_chat: 'Paid chats',
  live_stream: 'Live streams',
  fan_gifts: 'Fan gifts',
};
const CATEGORY_COLOR: Record<string, string> = {
  video_call: '#FF1469',
  voice_call: '#FFC928',
  paid_chat: '#B45CFF',
  live_stream: '#22C55E',
  fan_gifts: '#1EA7FF',
};

const Dashboard: React.FC<{ go: (s: SectionId) => void }> = ({ go }) => {
  const { state } = useApp();
  const [timeframe, setTimeframe] = useState<'Today' | 'Yesterday' | 'This Week' | 'This Month' | 'This Year' | 'All Time'>('This Week');
  const [selectedDayIdx, setSelectedDayIdx] = useState(6);
  const [activityPage, setActivityPage] = useState(1);

  const data = useMemo(() => {
    const users = state.registeredUsers ?? [];
    const creators = state.creators ?? [];
    const supportTickets = state.supportTickets ?? [];
    const payouts = state.payouts ?? [];
    const bookings = state.bookings ?? [];
    const reports = state.reports ?? [];
    const liveSessions = state.liveSessions ?? [];
    const memberTxs = state.memberTransactions ?? [];
    const creatorTxs = state.creatorTransactions ?? [];

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfYesterday = startOfToday - 86400000;
    const startOfWeek = startOfToday - 6 * 86400000;
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    const startOfYear = new Date(now.getFullYear(), 0, 1).getTime();

    const inTimeframe = (iso?: string) => {
      if (timeframe === 'All Time') return true;
      if (!iso) return false;
      const ts = new Date(iso).getTime();
      if (Number.isNaN(ts)) return false;
      if (timeframe === 'Today') return ts >= startOfToday;
      if (timeframe === 'Yesterday') return ts >= startOfYesterday && ts < startOfToday;
      if (timeframe === 'This Week') return ts >= startOfWeek;
      if (timeframe === 'This Month') return ts >= startOfMonth;
      if (timeframe === 'This Year') return ts >= startOfYear;
      return true;
    };

    const scopedMemberTxs = memberTxs.filter((t) => inTimeframe(t.createdAt));
    const scopedCreatorTxs = creatorTxs.filter((t) => inTimeframe(t.createdAt));

    const userById = new Map<string, string>();
    users.forEach((u) => userById.set(u.id, u.fullName));
    creators.forEach((c) => {
      userById.set(c.id, c.name);
      userById.set(c.userId, c.name);
    });

    const malesCount = users.filter((u) => u.role === 'male').length;
    const pendingApprovals = creators.filter(
      (c) => (state.verifications?.[c.userId]?.status ?? (c.verified ? 'verified' : 'pending')) === 'pending'
    ).length;
    const openReports = reports.filter((r) => !r.status || r.status === 'open').length;
    const openTickets = supportTickets.filter((t) => t.status === 'open').length;
    const pendingPayouts = payouts.filter((p) => p.status === 'processing');
    const pendingPayoutInr = pendingPayouts.reduce((s, p) => s + p.amountInr, 0);
    const pendingBookings = bookings.filter((b) => b.status === 'requested').length;
    const liveNow = liveSessions.filter((s) => s.isLive).length;
    const revenue = scopedMemberTxs
      .filter((t) => t.category === 'coin_recharge' || t.category === 'subscription')
      .reduce((sum, t) => sum + t.amountInr, 0);
    const creatorEarnings = scopedCreatorTxs
      .filter((t) => t.direction === 'credit')
      .reduce((sum, t) => sum + t.amountInr, 0);

    let commissionEarned = 0;
    scopedCreatorTxs
      .filter((t) => t.direction === 'credit' && CATEGORY_LABEL[t.category])
      .forEach((t) => {
        const pct = (state.commissionRates as unknown as Record<string, number>)?.[t.category] ?? 0;
        commissionEarned += Math.round((t.amountInr * pct) / 100);
      });

    const byPlan: Record<string, number> = { free: 0, basic: 0, premium: 0, diamond: 0 };
    users.forEach((u) => {
      byPlan[u.planTier] = (byPlan[u.planTier] ?? 0) + 1;
    });

    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const fullDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const orderedDayIdxs = [1, 2, 3, 4, 5, 6, 0];

    const buckets = orderedDayIdxs.map((dow) => ({
      day: dayNames[dow],
      fullDay: fullDays[dow],
      total: 0,
      video: 0,
      audio: 0,
      chat: 0,
      live: 0,
      gifts: 0,
      platform: 0,
    }));

    scopedCreatorTxs
      .filter((t) => t.direction === 'credit')
      .forEach((t, idx) => {
        const dt = new Date(t.createdAt);
        const dow = Number.isNaN(dt.getTime()) ? orderedDayIdxs[idx % 7] : dt.getDay();
        const b = buckets[orderedDayIdxs.indexOf(dow)] ?? buckets[0];
        const amt = t.amountInr;
        b.total += amt;
        if (t.category === 'video_call') b.video += amt;
        else if (t.category === 'voice_call') b.audio += amt;
        else if (t.category === 'paid_chat') b.chat += amt;
        else if (t.category === 'live_stream') b.live += amt;
        else if (t.category === 'fan_gifts') b.gifts += amt;
        const pct = (state.commissionRates as unknown as Record<string, number>)?.[t.category] ?? 0;
        b.platform += Math.round((amt * pct) / 100);
      });

    const chartDays = buckets;

    const feed = [
      ...pendingPayouts.map((p) => ({
        title: `Withdrawal ${fmtInr(p.amountInr)} • ${userById.get(p.creatorId) ?? p.creatorId}`,
        meta: `${p.method} (${p.destination}) • ${p.status}`,
        to: 'payouts' as SectionId,
      })),
      ...supportTickets
        .filter((t) => t.status === 'open')
        .map((t) => ({
          title: `Support: ${t.subject}`,
          meta: `${t.userName} • ${t.category}`,
          to: 'support' as SectionId,
        })),
      ...bookings
        .filter((b) => b.status === 'requested')
        .map((b) => ({
          title: `Booking: ${b.memberName} → ${b.creatorName}`,
          meta: `${b.sessionType} • ${fmtInr(b.priceInr)}`,
          to: 'bookings' as SectionId,
        })),
      ...memberTxs.slice(0, 6).map((t) => ({
        title: `${t.title} • ${fmtInr(t.amountInr)}`,
        meta: `${t.counterpartyName ?? t.category} • ${t.dateLabel}`,
        to: 'transactions' as SectionId,
      })),
    ];

    return {
      users,
      malesCount,
      pendingApprovals,
      openReports,
      openTickets,
      pendingPayouts,
      pendingPayoutInr,
      pendingBookings,
      liveNow,
      revenue,
      creatorEarnings,
      commissionEarned,
      byPlan,
      chartDays,
      feed,
    };
  }, [state, timeframe]);

  const maxChart = Math.max(1, ...data.chartDays.map((d) => d.total));
  const selectedDay = data.chartDays[selectedDayIdx] ?? data.chartDays[0];
  const totalFeedPages = Math.max(1, Math.ceil(data.feed.length / 4));
  const safePage = Math.min(activityPage, totalFeedPages);
  const visibleFeed = data.feed.slice((safePage - 1) * 4, safePage * 4);
  const maxPlan = Math.max(1, ...Object.values(data.byPlan));

  const attention = [
    { n: data.pendingApprovals, text: 'female profiles waiting for approval', to: 'female_approvals' as SectionId },
    { n: data.pendingPayouts.length, text: 'payout requests processing', to: 'payouts' as SectionId },
    { n: data.openReports, text: 'open safety reports', to: 'reports' as SectionId },
    { n: data.pendingBookings, text: 'booking requests to confirm', to: 'bookings' as SectionId },
  ];

  return (
    <div className="space-y-5 w-full max-w-full overflow-x-hidden">
      <div>
        <h2 className="text-2xl font-extrabold text-white flex items-center gap-2">
          <LayoutDashboard size={22} className="text-pink-400" /> Command Dashboard
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Monitor female approvals, commissions, withdrawals, and live activity in real time.
        </p>
      </div>

      {/* Timeframe Filter Pills (Jod pattern) */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(['Today', 'Yesterday', 'This Week', 'This Month', 'This Year', 'All Time'] as const).map((tf) => (
          <button
            key={tf}
            type="button"
            onClick={() => setTimeframe(tf)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
              timeframe === tf ? 'mingle-chip-active text-white' : 'mingle-chip-idle text-[#D9C9D0] hover:border-[#FF3D8B]'
            }`}
          >
            {tf}
          </button>
        ))}
      </div>

      {/* 8-Card KPI Grid (Jod pattern with Mingle neon panels) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          label="Male Customers"
          value={data.malesCount}
          hint="Registered male members"
          accent="linear-gradient(135deg,#FF3D8B,#C8004F)"
          icon={<UsersIcon size={18} />}
          onClick={() => go('males')}
        />
        <StatCard
          label="Female Creators"
          value={state.creators.length}
          hint={`${data.pendingApprovals} awaiting approval`}
          accent="linear-gradient(135deg,#E11D48,#9F1239)"
          icon={<Sparkles size={18} />}
          onClick={() => go('creators')}
        />
        <StatCard
          label="Female Earnings"
          value={fmtInr(data.creatorEarnings)}
          hint={`${timeframe} creator payouts`}
          accent="linear-gradient(135deg,#FF1469,#B8004B)"
          icon={<Wallet size={18} />}
          onClick={() => go('finances')}
        />
        <StatCard
          label="Platform Commission"
          value={fmtInr(data.commissionEarned)}
          hint={`From ${fmtInr(data.revenue)} spend`}
          accent="linear-gradient(135deg,#FFE36B,#F5A300)"
          icon={<Percent size={18} />}
          onClick={() => go('finances')}
        />
        <StatCard
          label="Pending Withdrawals"
          value={fmtInr(data.pendingPayoutInr)}
          hint={`${data.pendingPayouts.length} requests in queue`}
          accent="linear-gradient(135deg,#F43F5E,#BE123C)"
          icon={<Receipt size={18} />}
          onClick={() => go('payouts')}
        />
        <StatCard
          label="Live Rooms"
          value={data.liveNow}
          hint={`${(state.groupRooms ?? []).length} group rooms active`}
          accent="linear-gradient(135deg,#22C55E,#15803D)"
          icon={<Radio size={18} />}
          onClick={() => go('live')}
        />
        <StatCard
          label="Calls & Chat Log"
          value={(state.callHistory ?? []).length}
          hint={`${(state.chats ?? []).length} active chat threads`}
          accent="linear-gradient(135deg,#B45CFF,#7C3AED)"
          icon={<Phone size={18} />}
          onClick={() => go('audio_calls')}
        />
        <StatCard
          label="Support & Reports"
          value={data.openTickets + data.openReports}
          hint={`${data.openTickets} tickets • ${data.openReports} reports`}
          accent="linear-gradient(135deg,#1EA7FF,#0369A1)"
          icon={<Headphones size={18} />}
          onClick={() => go('support')}
        />
      </div>

      {/* 7-Day Interactive Earnings Chart + Paginated Live Activity (Jod 8/4 Split) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-w-0">
        <div className="lg:col-span-8 min-w-0 overflow-hidden mingle-panel-pink light-streak-top light-streak-bottom rounded-3xl p-4 sm:p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-white">Earnings • Last 7 days ({timeframe})</h3>
              <p className="text-xs text-[#D9C9D0]">
                Tap any bar to inspect that day&apos;s detailed category breakdown
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-[#240614] border border-[#FFC928]/60 text-[#FFE36B] text-xs font-extrabold tabular-nums">
              {selectedDay.fullDay}: {fmtInr(selectedDay.total)}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-40 pt-4 pb-1 px-1">
            {data.chartDays.map((d, idx) => {
              const active = idx === selectedDayIdx;
              const pct = Math.max(16, Math.round((d.total / maxChart) * 100));
              return (
                <button
                  key={d.day}
                  type="button"
                  onClick={() => setSelectedDayIdx(idx)}
                  className="flex flex-col items-center justify-end h-full gap-1.5 group cursor-pointer"
                >
                  <span
                    className={`text-[10px] font-extrabold tabular-nums ${
                      active ? 'text-[#FFE36B]' : 'text-[#D9C9D0]'
                    }`}
                  >
                    ₹{(d.total / 1000).toFixed(1)}K
                  </span>
                  <div
                    className={`w-full max-w-[30px] rounded-t-xl rounded-b-md transition-all ${
                      active
                        ? 'bg-gradient-to-t from-[#FF1469] via-[#FF4D97] to-[#FFC928] ring-2 ring-[#FFC928] shadow-[0_0_18px_rgba(255,20,105,0.6)] scale-105'
                        : 'bg-gradient-to-t from-[#8A1A4C] to-[#FF3D8B]/75 opacity-80 group-hover:opacity-100'
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                  <span className={`text-[11px] font-bold ${active ? 'text-white' : 'text-[#D9C9D0]'}`}>
                    {d.day}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[#FF2D7A]/25">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-bold text-white">{selectedDay.fullDay} Detailed Earnings</span>
              <span className="font-bold text-[#FFC928] tabular-nums">Total: {fmtInr(selectedDay.total)}</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {[
                ['Video', selectedDay.video],
                ['Audio', selectedDay.audio],
                ['Chat', selectedDay.chat],
                ['Live', selectedDay.live],
                ['Gifts', selectedDay.gifts],
                ['Platform', selectedDay.platform],
              ].map(([lbl, val]) => (
                <div
                  key={String(lbl)}
                  className="bg-[#2E071D]/90 border border-[#FF2D7A]/35 rounded-xl p-2 text-center"
                >
                  <div className="text-[10px] font-semibold text-[#D9C9D0] truncate">{lbl}</div>
                  <div className="text-xs font-extrabold text-white tabular-nums mt-0.5">
                    {fmtInr(Number(val))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Activity with Pagination (Jod pattern) */}
        <div className="lg:col-span-4 min-w-0 overflow-hidden mingle-panel-gold light-streak-top light-streak-bottom rounded-3xl p-4 sm:p-5 flex flex-col justify-between">
          <div className="min-w-0">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-[#FFE36B]">Live Activity</h3>
              <span className="text-[11px] font-bold text-[#D9C9D0] tabular-nums">
                {safePage} / {totalFeedPages}
              </span>
            </div>
            <div className="space-y-2.5 min-w-0">
              {visibleFeed.length === 0 ? (
                <p className="text-xs text-[#9E8892] py-8 text-center">No recent activity.</p>
              ) : (
                visibleFeed.map((item, i) => (
                  <button
                    key={`${item.title}-${i}`}
                    type="button"
                    onClick={() => go(item.to)}
                    className="w-full min-w-0 text-left flex items-start gap-2.5 p-2.5 rounded-2xl bg-[#2E071D]/90 border border-[#FF2D7A]/35 hover:border-[#FFC928] transition cursor-pointer overflow-hidden"
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-[#FF1469] mt-1 shrink-0 shadow-[0_0_8px_#FF1469]" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-white truncate">{item.title}</p>
                      <p className="text-[10.5px] text-[#D9C9D0] truncate">{item.meta}</p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 mt-4 pt-3 border-t border-[#FFC928]/25">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setActivityPage((p) => Math.max(1, p - 1))}
              className="px-3 py-1 rounded-full bg-[#2E071D] border border-[#FF2D7A]/40 text-white font-bold text-xs disabled:opacity-40 cursor-pointer"
            >
              Prev
            </button>
            <div className="flex items-center gap-1">
              {Array.from({ length: totalFeedPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setActivityPage(p)}
                  className={`w-7 h-7 rounded-full font-bold text-xs cursor-pointer ${
                    p === safePage
                      ? 'mingle-btn-pink text-white'
                      : 'bg-[#2E071D] border border-[#FF2D7A]/35 text-[#D9C9D0]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={safePage >= totalFeedPages}
              onClick={() => setActivityPage((p) => Math.min(totalFeedPages, p + 1))}
              className="px-3 py-1 rounded-full bg-[#2E071D] border border-[#FF2D7A]/40 text-white font-bold text-xs disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Attention Queue & Subscription Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 min-w-0">
        <div className="min-w-0 overflow-hidden mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-4 text-white font-bold text-sm">
            <AlertTriangle size={17} className="text-[#FFC928]" /> Needs Your Attention
          </div>
          <div className="space-y-2">
            {attention.map((a) => (
              <button
                key={a.to}
                type="button"
                onClick={() => go(a.to)}
                className="w-full flex items-center justify-between gap-3 rounded-xl bg-[#2E071D]/85 border border-[#FF2D7A]/30 hover:border-[#FFC928] px-3 py-2.5 text-left cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`min-w-9 h-8 px-2 rounded-lg flex items-center justify-center text-xs font-extrabold ${
                      a.n > 0 ? 'bg-[#FFC928]/20 text-[#FFE36B]' : 'bg-emerald-500/15 text-emerald-300'
                    }`}
                  >
                    {a.n}
                  </span>
                  <span className="text-xs font-semibold text-white">{a.text}</span>
                </div>
                <span className="text-[11px] font-bold text-[#FF8BB3]">Open →</span>
              </button>
            ))}
          </div>
        </div>

        <div className="min-w-0 overflow-hidden mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4 sm:p-5">
          <div className="text-white font-bold text-sm mb-4">Users by Subscription Plan</div>
          <div className="space-y-3">
            {['free', 'basic', 'premium', 'diamond'].map((p) => {
              const v = data.byPlan[p] ?? 0;
              return (
                <div key={p}>
                  <div className="flex justify-between text-xs text-[#F1DDE6] mb-1">
                    <span className="capitalize font-semibold">{p}</span>
                    <span className="font-bold text-[#FFC928]">{v} users</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-[#2E071D] border border-[#FF2D7A]/30 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#FF1469] to-[#FFC928]"
                      style={{ width: `${(v / maxPlan) * 100}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Settings                                                                  */
/* -------------------------------------------------------------------------- */

const SettingsPage: React.FC = () => {
  const { hydrateAdminBootstrap, showToast } = useApp();
  const [refreshing, setRefreshing] = useState(false);
  return (
    <div className="max-w-2xl space-y-4">
      <div>
        <h2 className="text-2xl font-extrabold text-white">Settings</h2>
        <p className="text-sm text-slate-400 mt-1">Maintenance tools for this workspace.</p>
      </div>
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-5 flex items-center justify-between gap-4">
        <div>
          <div className="font-bold text-white">Sync latest live data</div>
          <div className="text-sm text-[#D9C9D0] mt-1">
            Refresh all users, approvals, bookings, payouts, and metrics from the server.
          </div>
        </div>
        <button
          type="button"
          disabled={refreshing}
          onClick={async () => {
            setRefreshing(true);
            try {
              await hydrateAdminBootstrap();
              showToast('Workspace synced with live server.', 'green');
            } finally {
              setRefreshing(false);
            }
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-white/10 hover:bg-white/15 cursor-pointer whitespace-nowrap"
        >
          <RefreshCw size={16} /> {refreshing ? 'Syncing...' : 'Sync Now'}
        </button>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Section configuration                                                     */
/* -------------------------------------------------------------------------- */

const useSections = (): Partial<Record<SectionId, SectionConfig>> => {
  const app = useApp();
  const { state } = app;
  const userById = (id: string) => state.registeredUsers.find((u) => u.id === id);

  const stamp = () => Date.now().toString(36);

  return {
    males: {
      title: 'Male Customers',
      subtitle: 'Manage male members, coin wallets, subscription plans, and total spend.',
      rows: state.registeredUsers.filter((u) => u.role === 'male'),
      getId: (r) => r.id,
      search: (r) => `${r.fullName} ${r.handle} ${r.email} ${r.city}`,
      filterBy: (r) => r.planTier,
      summary: [
        {
          label: 'Total Male Customers',
          value: state.registeredUsers.filter((u) => u.role === 'male').length,
          tone: 'pink',
        },
        {
          label: 'Total Coins Held',
          value: state.registeredUsers
            .filter((u) => u.role === 'male')
            .reduce((s, u) => s + (state.wallets[u.id]?.coinsBalance ?? 0), 0)
            .toLocaleString('en-IN'),
          tone: 'gold',
        },
        {
          label: 'Paid Subscribers',
          value: state.registeredUsers.filter((u) => u.role === 'male' && u.planTier !== 'free').length,
          tone: 'green',
        },
      ],
      cols: [
        {
          label: 'Customer',
          render: (r) => (
            <PersonCell
              avatar={r.avatar}
              name={r.fullName}
              sub={r.handle?.startsWith('@') ? r.handle : `@${r.handle}`}
            />
          ),
        },
        {
          label: 'Coins',
          render: (r) => (
            <span className="font-bold text-amber-300">
              {(state.wallets[r.id]?.coinsBalance ?? 0).toLocaleString('en-IN')}
            </span>
          ),
        },
        {
          label: 'Total Spent',
          render: (r) => {
            const spent = state.memberTransactions
              .filter((t) => t.userId === r.id && (t.category === 'coin_recharge' || t.category === 'subscription'))
              .reduce((s, t) => s + t.amountInr, 0);
            return <span className="font-semibold text-white">{fmtInr(spent)}</span>;
          },
        },
        { label: 'Plan', render: (r) => <Badge value={r.planTier} tone={r.planTier === 'free' ? 'gray' : 'gold'} /> },
        { label: 'KYC', render: (r) => <Badge value={r.verificationStatus} /> },
      ],
      selects: {
        verificationStatus: ['pending', 'verified', 'rejected'],
        planTier: ['free', 'basic', 'premium', 'diamond'],
      },
      modalActions: [
        {
          label: '+500 Coins',
          tone: 'gold',
          run: (r) => app.adminAdjustUserCoins(r.id, 500),
        },
        {
          label: '-500 Coins',
          tone: 'red',
          run: (r) => app.adminAdjustUserCoins(r.id, -500),
        },
      ],
      onSave: (r, isNew) => app.adminUpsertUser(clean(r) as never, isNew),
      onDelete: (r) => app.adminDeleteUser(r.id),
    },

    creators: {
      title: 'Female Creators',
      subtitle: 'Approved creator profiles, call rates, gross earnings, and platform commission.',
      rows: state.creators.filter((c) => c.verified),
      getId: (r) => r.id,
      search: (r) => `${r.name} ${r.handle} ${r.city}`,
      filterBy: (r) => r.status,
      summary: [
        { label: 'Total Creators', value: state.creators.filter((c) => c.verified).length, tone: 'pink' },
        { label: 'Verified', value: state.creators.filter((c) => c.verified).length, tone: 'green' },
        {
          label: 'Live / Online',
          value: state.creators.filter((c) => c.verified && (c.status === 'live' || c.status === 'online')).length,
          tone: 'gold',
        },
      ],
      cols: [
        {
          label: 'Creator',
          render: (r) => (
            <PersonCell
              avatar={r.avatar}
              name={r.name}
              sub={r.handle?.startsWith('@') ? r.handle : `@${r.handle}`}
            />
          ),
        },
        { label: 'Status', render: (r) => <Badge value={r.status} /> },
        { label: 'Meet Rate', render: (r) => fmtInr(r.videoSessionPriceInr) },
        {
          label: 'Gross Earned',
          render: (r) => {
            const gross = state.creatorTransactions
              .filter((t) => t.direction === 'credit' && (t.userId === r.userId || t.userId === r.id))
              .reduce((s, t) => s + t.amountInr, 0);
            return <span className="font-semibold text-white">{fmtInr(gross)}</span>;
          },
        },
        {
          label: 'Wallet',
          render: (r) => (
            <span className="font-bold text-amber-300">
              {fmtInr(state.wallets[r.userId]?.earningsInrBalance ?? 0)}
            </span>
          ),
        },
        { label: 'Verified', render: (r) => <Badge value={r.verified ? 'verified' : 'pending'} /> },
      ],
      selects: { status: ['online', 'live', 'busy', 'offline', 'new'] },
      quick: [
        {
          label: 'Verify',
          tone: 'green',
          show: (r) => !r.verified,
          run: (r) => app.adminReviewFemaleProfile(r.id, 'verified'),
        },
      ],
      onSave: (r, isNew) => app.adminUpsertCreator(clean(r) as never, isNew),
      onDelete: (r) => app.adminDeleteCreator(r.id),
    },

    live: {
      title: 'Live Streams',
      subtitle: 'Monitor streaming rooms. End a stream or put it back live in one click.',
      rows: state.liveSessions,
      getId: (r) => r.id,
      search: (r) => `${r.hostName} ${r.title} ${r.category}`,
      filterBy: (r) => (r.isLive ? 'live' : 'ended'),
      cols: [
        { label: 'Host', render: (r) => <PersonCell avatar={r.hostAvatar} name={r.hostName} /> },
        { label: 'Title', render: (r) => <span className="font-medium">{r.title}</span> },
        { label: 'Category', render: (r) => r.category },
        { label: 'Viewers', render: (r) => r.viewersCount.toLocaleString('en-IN') },
        { label: 'Gifts', render: (r) => r.giftsCount },
        { label: 'Earnings', render: (r) => fmtInr(r.earningsInr) },
        { label: 'State', render: (r) => <Badge value={r.isLive ? 'live' : 'ended'} tone={r.isLive ? 'pink' : 'gray'} /> },
      ],
      selects: { category: ['Trending', 'Popular', 'Nearby', 'Following'] },
      quick: [
        { label: 'End', tone: 'red', show: (r) => r.isLive, run: (r) => app.adminUpsertLiveSession({ ...clean(r), isLive: false } as never) },
        { label: 'Go live', tone: 'green', show: (r) => !r.isLive, run: (r) => app.adminUpsertLiveSession({ ...clean(r), isLive: true } as never) },
      ],
      onSave: (r, isNew) => app.adminUpsertLiveSession(clean(r) as never, isNew),
      onDelete: (r) => app.adminDeleteLiveSession(r.id),
    },

    bookings: {
      title: 'Bookings',
      subtitle: 'One-to-one sessions booked between members and creators.',
      rows: state.bookings,
      getId: (r) => r.id,
      search: (r) => `${r.memberName} ${r.creatorName} ${r.sessionType}`,
      filterBy: (r) => r.status,
      cols: [
        { label: 'Member', render: (r) => <PersonCell avatar={r.memberAvatar} name={r.memberName} /> },
        { label: 'Creator', render: (r) => <PersonCell avatar={r.creatorAvatar} name={r.creatorName} /> },
        { label: 'Session', render: (r) => r.sessionType },
        { label: 'When', render: (r) => <DateTimeCell label={r.dateLabel} time={r.timeLabel} /> },
        { label: 'Duration', render: (r) => `${r.durationMins} min` },
        { label: 'Price', render: (r) => fmtInr(r.priceInr) },
        { label: 'Status', render: (r) => <Badge value={r.status} /> },
      ],
      selects: {
        status: ['requested', 'confirmed', 'completed', 'cancelled'],
        sessionType: [
          'Private Live',
          'Video Call',
          'Voice Call',
          'Group Room',
          '1 Night',
          'Dinner Date',
          'Evening Meetup',
          'Custom Date',
        ],
      },
      quick: [
        { label: 'Confirm', tone: 'green', show: (r) => r.status === 'requested', run: (r) => app.adminUpsertBooking({ ...clean(r), status: 'confirmed' } as never) },
        { label: 'Complete', tone: 'gold', show: (r) => r.status === 'confirmed', run: (r) => app.adminUpsertBooking({ ...clean(r), status: 'completed' } as never) },
        { label: 'Cancel', tone: 'red', show: (r) => r.status === 'requested' || r.status === 'confirmed', run: (r) => app.adminUpsertBooking({ ...clean(r), status: 'cancelled' } as never) },
      ],
      onSave: (r, isNew) => app.adminUpsertBooking(clean(r) as never, isNew),
      onDelete: (r) => app.adminDeleteBooking(r.id),
    },

    transactions: {
      title: 'Transactions',
      subtitle: 'Every coin purchase, call, chat, gift and subscription across the platform.',
      rows: [
        ...state.creatorTransactions.map((t) => ({ ...t, _ledger: 'creator' })),
        ...state.memberTransactions.map((t) => ({ ...t, _ledger: 'member' })),
      ].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      getId: (r) => `${r._ledger}_${r.id}`,
      search: (r) => `${r.title} ${r.details} ${r.counterpartyName ?? ''} ${r.category}`,
      filterBy: (r) => r._ledger,
      cols: [
        { label: 'Date', render: (r) => <DateTimeCell iso={r.createdAt} label={r.dateLabel} /> },
        {
          label: 'Transaction',
          render: (r) => (
            <div className="min-w-[200px]">
              <div className="font-semibold text-white">{r.title}</div>
              <div className="text-xs text-slate-400">{r.counterpartyName ?? r.details}</div>
            </div>
          ),
        },
        { label: 'Ledger', render: (r) => <Badge value={r._ledger} tone={r._ledger === 'creator' ? 'pink' : 'blue'} /> },
        { label: 'Category', render: (r) => <span className="capitalize">{String(r.category).replace(/_/g, ' ')}</span> },
        { label: 'Type', render: (r) => <Badge value={r.direction} /> },
        {
          label: 'Amount',
          render: (r) => (
            <span className={`font-bold ${r.direction === 'credit' ? 'text-emerald-300' : 'text-rose-300'}`}>
              {r.direction === 'credit' ? '+' : '−'}
              {fmtInr(r.amountInr)}
            </span>
          ),
        },
      ],
      selects: {
        direction: ['credit', 'debit'],
        category: [
          'video_call',
          'voice_call',
          'paid_chat',
          'live_stream',
          'fan_gifts',
          'coin_recharge',
          'subscription',
          'payout',
          'session_booking',
        ],
      },
      template: () => ({
        id: `tx_${stamp()}`,
        userId: 'u_priya',
        direction: 'credit',
        category: 'video_call',
        title: '',
        details: '',
        amountInr: 100,
        coins: 0,
        counterpartyName: '',
        createdAt: new Date().toISOString(),
        dateLabel: fmtDate(new Date().toISOString()),
        _ledger: 'creator',
      }),
      addLabel: 'Record transaction',
      onSave: (r, isNew) => {
        const ledger = r._ledger === 'member' ? 'member' : 'creator';
        app.adminUpsertTransaction(clean(r) as never, ledger, isNew);
      },
      onDelete: (r) => app.adminDeleteTransaction(r.id, r._ledger === 'creator' ? 'creator' : 'member'),
    },

    payouts: {
      title: 'Withdrawals & Payouts',
      subtitle: 'Review creator withdrawal requests, verify wallet balance, and approve or refund.',
      rows: state.payouts,
      getId: (r) => r.id,
      search: (r) => `${r.creatorId} ${r.destination} ${r.method}`,
      filterBy: (r) => r.status,
      summary: [
        {
          label: 'Pending Requests',
          value: fmtInr(state.payouts.filter((p) => p.status === 'processing').reduce((s, p) => s + p.amountInr, 0)),
          tone: 'gold',
        },
        {
          label: 'Completed Paid',
          value: fmtInr(state.payouts.filter((p) => p.status === 'completed').reduce((s, p) => s + p.amountInr, 0)),
          tone: 'green',
        },
        {
          label: 'Rejected / Refunded',
          value: fmtInr(state.payouts.filter((p) => p.status === 'failed').reduce((s, p) => s + p.amountInr, 0)),
          tone: 'red',
        },
      ],
      cols: [
        { label: 'Date', render: (r) => <DateTimeCell iso={r.createdAt} label={r.dateLabel} /> },
        {
          label: 'Creator',
          render: (r) => {
            const creator = state.creators.find((c) => c.id === r.creatorId || c.userId === r.creatorId);
            return <PersonCell avatar={creator?.avatar} name={creator?.name ?? r.creatorId} sub={r.method} />;
          },
        },
        { label: 'Requested', render: (r) => <span className="font-bold text-white">{fmtInr(r.amountInr)}</span> },
        {
          label: 'Wallet Bal',
          render: (r) => {
            const creator = state.creators.find((c) => c.id === r.creatorId || c.userId === r.creatorId);
            const bal = state.wallets[r.creatorId]?.earningsInrBalance ?? state.wallets[creator?.userId ?? '']?.earningsInrBalance ?? 0;
            return <span className="text-amber-300 font-semibold">{fmtInr(bal)}</span>;
          },
        },
        {
          label: 'Bank & UPI Details',
          render: (r) => {
            const creator = state.creators.find((c) => c.id === r.creatorId || c.userId === r.creatorId);
            const row = r as typeof r & {
              upiId?: string;
              accountHolderName?: string;
              bankAccountNumber?: string;
              ifscCode?: string;
            };
            const holder = row.accountHolderName ?? creator?.accountHolderName;
            const ac = row.bankAccountNumber ?? creator?.bankAccountNumber;
            const ifsc = row.ifscCode ?? creator?.ifscCode;
            const upi = row.upiId ?? creator?.upiId;
            return (
              <div className="text-[11px] leading-snug space-y-0.5 max-w-[230px]">
                <p className="text-white font-semibold truncate">{r.destination}</p>
                {holder && <p className="text-slate-300 truncate">Holder: {holder}</p>}
                {ac && <p className="text-slate-300 truncate">A/C: {ac}{ifsc ? ` • ${ifsc}` : ''}</p>}
                {upi && <p className="text-amber-300 truncate">UPI: {upi}</p>}
              </div>
            );
          },
        },
        { label: 'Status', render: (r) => <Badge value={r.status} /> },
      ],
      selects: { status: ['processing', 'completed', 'failed'], method: ['UPI', 'Bank Transfer'] },
      quick: [
        {
          label: 'Approve & Pay',
          tone: 'green',
          show: (r) => r.status === 'processing',
          run: (r) => app.adminUpsertPayout({ ...clean(r), status: 'completed' } as never),
        },
        {
          label: 'Reject & Refund',
          tone: 'red',
          show: (r) => r.status === 'processing',
          run: (r) => app.adminRefundPayout(r.id),
        },
      ],
      onSave: (r, isNew) => app.adminUpsertPayout(clean(r) as never, isNew),
      onDelete: (r) => app.adminDeletePayout(r.id),
    },

    plans: {
      title: 'Subscription',
      subtitle: 'Private Space subscription tiers, pricing, duration, CTA labels, subscribers, and perks (one perk per line).',
      rows: state.plans,
      getId: (r) => r.id,
      search: (r) => `${r.name} ${r.id} ${r.durationLabel} ${r.ctaLabel ?? ''} ${r.features.join(' ')}`,
      cols: [
        {
          label: 'Plan',
          render: (r) => (
            <div className="flex items-center gap-2">
              <span className="font-bold text-white">{r.name}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-[#FFE36B] capitalize">
                {r.icon}
              </span>
            </div>
          ),
        },
        { label: 'Tier', render: (r) => <Badge value={r.id} tone="gold" /> },
        { label: 'Price', render: (r) => <span className="font-bold text-white">{fmtInr(r.priceInr)}</span> },
        { label: 'Duration', render: (r) => `${r.durationLabel} (${r.durationDays}d)` },
        { label: 'Badge', render: (r) => (r.popular ? <Badge value="Most Popular" tone="pink" /> : <span className="text-[#9E8892]">Standard</span>) },
        { label: 'CTA Button', render: (r) => <span className="text-[#FFE36B] font-semibold">{r.ctaLabel || 'Subscribe'}</span> },
        {
          label: 'Subscribers',
          render: (r) => {
            const count = (state.registeredUsers ?? []).filter((u) => u.planTier === r.id).length;
            return <span className="font-bold text-emerald-300">{count} active</span>;
          },
        },
        {
          label: 'Perks',
          render: (r) => (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FF1469]/15 border border-[#FF4D97]/40 text-[#FFE36B]">
              {r.features.length} perks
            </span>
          ),
        },
      ],
      selects: {
        icon: ['diamond', 'crown'],
        ctaLabel: ['Subscribe', 'Subscribe Now', 'Upgrade Now'],
      },
      template: () => ({
        id: `plan_${stamp()}`,
        name: '',
        priceInr: 999,
        durationDays: 30,
        durationLabel: '30 Days',
        popular: false,
        icon: 'diamond',
        ctaLabel: 'Subscribe',
        features: ['View All Private Profiles', 'Priority Support'],
      }),
      addLabel: 'Add subscription',
      onSave: (r, isNew) => app.adminUpsertPlan(clean(r) as never, isNew),
      onDelete: (r) => app.adminDeletePlan(r.id),
    },

    gifts: {
      title: 'Virtual Gifts & Logs',
      subtitle: 'Manage the virtual gift catalog and track real-time gift transfers.',
      rows: state.gifts,
      getId: (r) => r.id,
      search: (r) => r.name,
      cols: [
        { label: 'Gift', render: (r) => <span className="text-base"><span className="text-2xl mr-2 align-middle">{r.emoji}</span><span className="font-semibold text-white">{r.name}</span></span> },
        { label: 'Coins', render: (r) => r.coins },
        { label: 'Creator value', render: (r) => fmtInr(r.inrValue) },
        { label: 'Accent', render: (r) => (<span className="inline-flex items-center gap-2"><span className="h-4 w-4 rounded-full border border-white/20" style={{ background: r.accentColor }} />{r.accentColor}</span>) },
      ],
      template: () => ({ id: `g_${stamp()}`, name: '', emoji: '🎁', coins: 10, inrValue: 5, accentColor: '#FF1469' }),
      addLabel: 'Add gift',
      onSave: (r, isNew) => app.adminUpsertGift(clean(r) as never, isNew),
      onDelete: (r) => app.adminDeleteGift(r.id),
    },

    reports: {
      title: 'Reports',
      subtitle: 'Safety reports raised by members. Investigate, then resolve or dismiss.',
      rows: state.reports.map((r) => ({ ...r, status: r.status ?? 'open' })),
      getId: (r) => r.id,
      search: (r) => `${r.targetName} ${r.reason} ${r.details} ${r.context}`,
      filterBy: (r) => r.status,
      cols: [
        { label: 'Reported', render: (r) => <span className="font-semibold text-white">{r.targetName}</span> },
        { label: 'Where', render: (r) => <Badge value={r.context} tone="blue" /> },
        { label: 'Reason', render: (r) => (<div className="min-w-[200px]"><div>{r.reason}</div><div className="text-xs text-slate-400 line-clamp-1">{r.details}</div></div>) },
        { label: 'Date', render: (r) => <DateTimeCell iso={r.createdAt} /> },
        { label: 'Status', render: (r) => <Badge value={r.status} /> },
      ],
      selects: {
        status: ['open', 'investigating', 'resolved', 'dismissed'],
        context: ['profile', 'chat', 'call', 'live'],
      },
      quick: [
        { label: 'Investigate', tone: 'gold', show: (r) => r.status === 'open', run: (r) => app.adminUpsertReport({ ...clean(r), status: 'investigating' } as never) },
        { label: 'Resolve', tone: 'green', show: (r) => r.status === 'open' || r.status === 'investigating', run: (r) => app.adminUpsertReport({ ...clean(r), status: 'resolved' } as never) },
        { label: 'Dismiss', tone: 'red', show: (r) => r.status === 'open' || r.status === 'investigating', run: (r) => app.adminUpsertReport({ ...clean(r), status: 'dismissed' } as never) },
      ],
      onSave: (r, isNew) => app.adminUpsertReport(clean(r) as never, isNew),
      onDelete: (r) => app.adminDeleteReport(r.id),
    },

    blocks: {
      title: 'Blocked Users',
      subtitle: 'Accounts blocked by members. Remove a block to restore contact.',
      rows: state.blocks,
      getId: (r) => r.id,
      search: (r) => `${r.blockedUserName} ${r.reason ?? ''}`,
      cols: [
        { label: 'Blocked user', render: (r) => <PersonCell avatar={r.blockedUserAvatar} name={r.blockedUserName} /> },
        { label: 'Reason', render: (r) => r.reason || '—' },
        { label: 'Blocked on', render: (r) => <DateTimeCell iso={r.createdAt} /> },
      ],
      onSave: (r, isNew) => app.adminUpsertBlock(clean(r) as never, isNew),
      onDelete: (r) => app.adminDeleteBlock(r.id),
    },

    group_rooms: {
      title: 'Group Audio & Video Rooms',
      subtitle: 'Create, moderate, or close public and VIP coin-gated group rooms.',
      rows: state.groupRooms,
      getId: (r) => r.id,
      search: (r) => `${r.title} ${r.hostName} ${r.mode} ${r.visibility}`,
      filterBy: (r) => r.mode,
      cols: [
        { label: 'Room', render: (r) => <span className="font-semibold text-white">{r.title}</span> },
        { label: 'Host', render: (r) => <PersonCell avatar={r.hostAvatar} name={r.hostName} /> },
        { label: 'Mode', render: (r) => <Badge value={r.mode} tone={r.mode === 'video' ? 'pink' : 'gold'} /> },
        { label: 'Visibility', render: (r) => <Badge value={r.visibility} tone={r.visibility === 'private' ? 'pink' : 'blue'} /> },
        { label: 'Participants', render: (r) => `${r.participantsCount}/${r.maxParticipants}` },
        { label: 'Entry Coins', render: (r) => (r.coinsPerMin === 0 ? 'Free' : `${r.coinsPerMin} coins`) },
        { label: 'Status', render: (r) => <Badge value={r.isLive ? 'live' : 'ended'} tone={r.isLive ? 'green' : 'gray'} /> },
      ],
      selects: {
        mode: ['audio', 'video'],
        visibility: ['public', 'private'],
      },
      template: () => ({
        id: `room_${stamp()}`,
        title: '',
        hostName: state.creators[0]?.name ?? 'Ananya',
        hostAvatar: state.creators[0]?.avatar ?? MINGLE_ASSETS.portraits.ananya,
        mode: 'audio',
        visibility: 'public',
        participantsCount: 1,
        maxParticipants: 25,
        coinsPerMin: 0,
        isLive: true,
        createdAt: new Date().toISOString(),
      }),
      addLabel: 'Add group room',
      onSave: (r, isNew) => app.adminUpsertGroupRoom(clean(r) as never, isNew),
      onDelete: (r) => app.adminDeleteGroupRoom(r.id),
    },
  };
};

/* -------------------------------------------------------------------------- */
/*  Console shell                                                             */
/* -------------------------------------------------------------------------- */

const Console: React.FC<{ session: AdminSession; onLogout: () => void }> = ({ session, onLogout }) => {
  const { state, toast, hydrateAdminBootstrap } = useApp();
  const [section, setSection] = useState<SectionId>(readHash);
  const [menuOpen, setMenuOpen] = useState(false);
  const sections = useSections();

  const hydrateRef = React.useRef(hydrateAdminBootstrap);
  hydrateRef.current = hydrateAdminBootstrap;

  useEffect(() => {
    const sync = () => {
      void hydrateRef.current().catch(() => {});
    };
    sync();
    const onFocus = () => sync();
    window.addEventListener('focus', onFocus);
    const timer = window.setInterval(sync, 15000);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.clearInterval(timer);
    };
  }, []);

  const canAccess = (id: SectionId) =>
    session.allowedSections === 'all' || session.allowedSections.includes(id);

  const visibleNav = NAV.map((g) => ({
    ...g,
    items: g.items.filter((i) => canAccess(i.id)),
  })).filter((g) => g.items.length > 0);

  const firstAllowed: SectionId =
    session.allowedSections === 'all'
      ? 'dashboard'
      : (session.allowedSections[0] ?? 'dashboard');

  useEffect(() => {
    if (!canAccess(section)) {
      window.location.hash = firstAllowed;
      setSection(firstAllowed);
    }
  }, [section, session]);

  const badges: Partial<Record<SectionId, number>> = {
    female_approvals: (state.creators ?? []).filter(
      (c) => (state.verifications?.[c.userId]?.status ?? (c.verified ? 'verified' : 'pending')) === 'pending'
    ).length,
    payouts: (state.payouts ?? []).filter((p) => p.status === 'processing').length,
    bookings: (state.bookings ?? []).filter((b) => b.status === 'requested').length,
    support: (state.supportTickets ?? []).filter((t) => t.status === 'open').length,
    reports: (state.reports ?? []).filter((r) => !r.status || r.status === 'open').length,
  };

  useEffect(() => {
    const onHash = () => setSection(readHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = (s: SectionId) => {
    window.location.hash = s;
    setSection(s);
    setMenuOpen(false);
    window.scrollTo({ top: 0 });
  };

  const sidebar = (
    <div
      className="h-full flex flex-col bg-[#2E071D] border-r border-[#FF4D97]/50 shadow-[6px_0_32px_rgba(255,20,105,0.28)]"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 90% 30% at 30% 0%, rgba(255, 45, 122, 0.38) 0%, transparent 70%), radial-gradient(ellipse 80% 24% at 50% 100%, rgba(255, 201, 40, 0.18) 0%, transparent 70%)',
      }}
    >
      <div className="px-5 py-5 flex items-center gap-3 border-b border-[#FF2D7A]/35 bg-gradient-to-r from-[#36071E]/80 to-transparent">
        <img src={MINGLE_ASSETS.icon} alt="Mingle" className="h-10 w-12 object-contain" />
        <div>
          <div className="text-base font-extrabold text-white leading-tight">Mingle</div>
          <div className="text-[11px] font-bold text-[#FFC928] uppercase tracking-widest">Admin Console</div>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {visibleNav.map((g) => (
          <div key={g.group}>
            <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-widest text-pink-200/45">
              {g.group}
            </div>
            {g.items.map((i) => {
              const count = badges[i.id] ?? 0;
              return (
                <button
                  key={i.id}
                  type="button"
                  onClick={() => go(i.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                    section === i.id
                      ? 'bg-gradient-to-r from-[#FF3D8B]/30 to-[#FF1469]/5 text-white border border-[#FF3D8B]/45 shadow-[0_0_18px_rgba(255,20,105,0.2)]'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span className={section === i.id ? 'text-[#FFC928]' : 'text-slate-400'}>{i.icon}</span>
                    <span className="truncate">{i.label}</span>
                  </span>
                  {count > 0 ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#FF1469] text-white shadow-[0_0_8px_rgba(255,20,105,0.6)]">
                      {count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="p-3 border-t border-[#FF2D7A]/20 space-y-1">
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-300 hover:bg-white/5 hover:text-white"
        >
          <ExternalLink size={18} className="text-amber-300" /> Open Mingle app
        </a>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-rose-300 hover:bg-rose-500/10 cursor-pointer"
        >
          <LogOut size={18} /> Sign out
        </button>
      </div>
    </div>
  );

  const config = sections[section];

  return (
    <div
      className="admin-shell h-dvh overflow-hidden bg-[#260518] text-white"
      style={{
        backgroundImage:
          'radial-gradient(circle at 15% 0%, rgba(255, 45, 122, 0.42), transparent 50%), radial-gradient(circle at 86% 12%, rgba(255, 201, 40, 0.22), transparent 45%), radial-gradient(circle at 50% 100%, rgba(230, 0, 103, 0.28), transparent 55%), linear-gradient(160deg, #2D061C 0%, #3E0926 50%, #240517 100%)',
      }}
    >
      <aside className="hidden lg:block fixed inset-y-0 left-0 w-64 z-30">{sidebar}</aside>

      {menuOpen ? (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-72 max-w-[85%] h-full">{sidebar}</div>
          <button
            type="button"
            aria-label="Close menu"
            className="flex-1 bg-black/60 backdrop-blur-sm cursor-pointer"
            onClick={() => setMenuOpen(false)}
          />
        </div>
      ) : null}

      <div className="lg:pl-64 h-dvh flex flex-col overflow-hidden">
        {/* Fixed Header Bar on every page */}
        <header className="shrink-0 relative z-30 flex items-center justify-between gap-3 px-4 sm:px-8 py-3 bg-[#360822]/95 backdrop-blur-md border-b border-[#FF4D97]/55 shadow-[0_4px_24px_rgba(255,20,105,0.28)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-[#2A0717] border border-[#FF2D7A]/45 text-white cursor-pointer shrink-0"
              aria-label="Open menu"
            >
              <Menu size={19} />
            </button>
            <img src={MINGLE_ASSETS.icon} alt="Mingle" className="h-7 w-8 object-contain lg:hidden shrink-0" />
            <div className="text-xs sm:text-sm text-[#D9C9D0] truncate">
              Admin <span className="mx-1">/</span>
              <span className="text-white font-bold">
                {FOOTER_LABELS[section]}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:flex flex-col items-end leading-tight">
              <span className="text-xs font-bold text-white">{session.name}</span>
              <span className="text-[10px] font-semibold text-[#FFC928]">{session.department}</span>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold text-white bg-[#240614] border border-[#FF2D7A]/40 hover:border-[#FFC928] cursor-pointer"
            >
              <RefreshCw size={13} /> Refresh
            </button>
            <Avatar name={session.name} size={32} />
          </div>
        </header>

        <main className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden px-3.5 sm:px-8 py-5 max-w-[1400px] w-full">
          {section === 'dashboard' ? <Dashboard go={go} /> : null}
          {section === 'all_users' ? <AllUsersPage /> : null}
          {section === 'female_approvals' ? <FemaleApprovalsPage /> : null}
          {section === 'audio_calls' ? <AudioCallsPage /> : null}
          {section === 'video_calls' ? <VideoCallsPage /> : null}
          {section === 'chats' ? <ChatsDirectoryPage /> : null}
          {section === 'random_connect' ? <RandomConnectAdminPage /> : null}
          {section === 'wallets' ? <WalletManagementPage /> : null}
          {section === 'revenue' ? <RevenueManagementPage /> : null}
          {section === 'female_earnings' ? <FemaleEarningsPage /> : null}
          {section === 'finances' ? <FinancesPage /> : null}
          {section === 'pricing' ? <PricingAndRewardsPage /> : null}
          {section === 'ratings_gifts' ? <RatingsAndGiftsLogPage /> : null}
          {section === 'meetups_ops' ? <MeetupsOpsPage /> : null}
          {section === 'media' ? <MediaModerationPage /> : null}
          {section === 'banners' ? <BannersOffersPage /> : null}
          {section === 'announcements' ? <AnnouncementsPage /> : null}
          {section === 'support' ? <SupportTicketsPage /> : null}
          {section === 'legal_cms' ? <LegalCmsPage /> : null}
          {section === 'subadmins' ? <SubAdminsPage /> : null}
          {section === 'audit_exports' ? <AuditAndExportsPage /> : null}
          {section === 'settings' ? <SettingsPage /> : null}
          {config ? <DataSection key={section} config={config} /> : null}
          {section === 'gifts' ? <GiftTransactionsLog /> : null}
        </main>

        {/* Fixed Solid Opaque Mingle Admin 5-Button Footer */}
        <nav
          aria-label="Admin primary navigation"
          className="shrink-0 relative z-30 border-t border-[#FF4D97]/70 shadow-[0_-10px_32px_rgba(255,20,105,0.38)] px-2 py-2 light-streak-top"
          style={{
            backgroundColor: '#32071F',
            backgroundImage:
              'radial-gradient(ellipse 75% 80% at 50% 0%, rgba(255, 77, 151, 0.36) 0%, transparent 70%), linear-gradient(180deg, #470A2C 0%, #32071F 55%, #230415 100%)',
          }}
        >
          <div className="max-w-2xl mx-auto grid grid-flow-col auto-cols-fr gap-1 items-center">
            {[
              { id: 'dashboard' as SectionId, label: 'Dashboard', icon: LayoutDashboard, badge: 0 },
              { id: 'males' as SectionId, label: 'Males', icon: UsersIcon, badge: 0 },
              { id: 'creators' as SectionId, label: 'Creators', icon: Sparkles, badge: 0 },
              {
                id: 'female_approvals' as SectionId,
                label: 'Approvals',
                icon: UserCheck,
                badge: badges.female_approvals ?? 0,
              },
              {
                id: 'payouts' as SectionId,
                label: 'Withdrawals',
                icon: Wallet,
                badge: badges.payouts ?? 0,
              },
            ]
              .filter((tab) => canAccess(tab.id))
              .map((tab) => {
              const Icon = tab.icon;
              const active = section === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => go(tab.id)}
                  className={`relative flex flex-col items-center justify-center py-1.5 px-1 rounded-xl transition-all cursor-pointer ${
                    active
                      ? 'bg-gradient-to-b from-[#FF1469]/35 to-[#FF1469]/10 border border-[#FF3D8B]/75 text-[#FFE36B] shadow-[0_0_16px_rgba(255,20,105,0.4)]'
                      : 'border border-transparent text-[#E6D6DD] hover:text-white hover:bg-white/5'
                  }`}
                >
                  <div className="relative">
                    <Icon size={19} className={active ? 'text-[#FFC928]' : 'text-[#F1DDE6]'} />
                    {tab.badge > 0 && (
                      <span className="absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full bg-[#FF1469] ring-2 ring-[#2E071D]" />
                    )}
                  </div>
                  <span
                    className={`text-[10px] font-semibold mt-1 leading-tight truncate max-w-full ${
                      active ? 'text-[#FFE36B]' : 'text-[#D9C9D0]'
                    }`}
                  >
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      </div>

      {toast ? (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[90] px-5 py-3 rounded-2xl text-sm font-semibold shadow-2xl border bg-[#1B0B26] border-pink-400/50 text-white flex items-center gap-3">
          {toast.text}
        </div>
      ) : null}
    </div>
  );
};

const AdminGate: React.FC = () => {
  const { hydrateAdminBootstrap } = useApp();
  const [session, setSession] = useState<AdminSession | null>(null);
  const [restoring, setRestoring] = useState<boolean>(true);
  const [showSplash, setShowSplash] = useState<boolean>(true);

  useEffect(() => {
    document.title = 'Mingle Admin';
    let robots = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    if (!robots) {
      robots = document.createElement('meta');
      robots.name = 'robots';
      document.head.appendChild(robots);
    }
    robots.content = 'noindex, nofollow';
  }, []);

  useEffect(() => {
    let cancelled = false;
    const attemptRestore = async () => {
      const res = await apiRequest<{
        authenticated: boolean;
        scope?: string;
        accessToken: string | null;
        staff?: { isSuperAdmin?: boolean; name: string; department: string; allowedSections: 'all' | SectionId[] };
      }>('/auth/restore', { method: 'POST' });
      if (!cancelled && res.authenticated && res.scope === 'admin' && res.accessToken && res.staff) {
        setAccessToken(res.accessToken);
        await hydrateAdminBootstrap();
        const restoredSession: AdminSession = {
          role: res.staff.isSuperAdmin ? 'superadmin' : 'staff',
          name: res.staff.name,
          department: res.staff.department,
          allowedSections: res.staff.isSuperAdmin ? 'all' : res.staff.allowedSections,
        };
        setSession(restoredSession);
      }
    };
    (async () => {
      if (!getAccessToken('admin')) {
        // Tab was closed / new tab opened: require fresh admin login
        if (!cancelled) setRestoring(false);
        return;
      }
      try {
        await attemptRestore();
      } catch {
        await new Promise((r) => setTimeout(r, 700));
        try {
          if (!cancelled) await attemptRestore();
        } catch {
          // Not signed in
        }
      } finally {
        if (!cancelled) setRestoring(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!showSplash) return;
    const t = setTimeout(() => setShowSplash(false), 1200);
    return () => clearTimeout(t);
  }, [showSplash]);

  if (!session && (showSplash || restoring)) {
    return (
      <button
        type="button"
        onClick={() => setShowSplash(false)}
        aria-label="Skip admin splash"
        className="min-h-dvh w-full bg-[#260518] flex flex-col items-center justify-center p-6 text-center cursor-pointer"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 35%, rgba(255, 45, 122, 0.48), transparent 60%), radial-gradient(circle at 50% 78%, rgba(255, 201, 40, 0.26), transparent 55%), linear-gradient(160deg, #32071F 0%, #4A0B2E 52%, #260518 100%)',
        }}
      >
        <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-3xl px-10 py-8 flex flex-col items-center gap-4 max-w-sm w-full">
          <img
            src={MINGLE_ASSETS.icon}
            alt="Mingle"
            className="w-20 h-20 rounded-2xl object-contain animate-pulse drop-shadow-[0_0_24px_rgba(255,20,105,0.65)]"
          />
          <img
            src={MINGLE_ASSETS.wordmark}
            alt="Mingle Admin"
            className="h-12 w-auto object-contain"
          />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#240614] border border-[#FFC928]/70 px-3.5 py-1 text-[11px] font-bold tracking-widest uppercase text-[#FFE36B]">
            <Crown size={12} className="text-[#FFC928]" fill="#FFC928" />
            Admin Command Center
          </span>
          <div className="w-40 h-1.5 rounded-full bg-[#32071F] border border-[#FF2D7A]/40 overflow-hidden mt-1">
            <div className="h-full w-full bg-gradient-to-r from-[#FF1469] via-[#FF4D97] to-[#FFC928] animate-pulse" />
          </div>
        </div>
      </button>
    );
  }

  if (!session) {
    return (
      <LoginScreen
        onLogin={(s) => {
          setSession(s);
        }}
      />
    );
  }
  return (
    <Console
      session={session}
      onLogout={() => {
        void apiRequest('/auth/logout', { method: 'POST' }).catch(() => {});
        setAccessToken(null);
        setSession(null);
      }}
    />
  );
};

export default function AdminApp() {
  return (
    <AppProvider>
      <AdminGate />
    </AppProvider>
  );
}
