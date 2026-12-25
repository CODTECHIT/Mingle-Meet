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
  Flag,
  Gift as GiftIcon,
  Headphones,
  Image as ImageIcon,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  MessageSquare,
  Percent,
  Phone,
  Radio,
  Receipt,
  RefreshCw,
  RotateCcw,
  Shield,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users as UsersIcon,
  Wallet,
  ExternalLink,
} from 'lucide-react';
import { AppProvider, useApp } from '../context/AppContext';
import { MINGLE_ASSETS } from '../theme/theme';
import {
  AnnouncementsPage,
  FemaleApprovalsPage,
  FinancesPage,
  MediaModerationPage,
} from './FinancesAndMedia';
import {
  PricingAndRewardsPage,
  SubAdminsPage,
  SupportAndBannersPage,
} from './PlatformOps';
import {
  AuditAndExportsPage,
  CallsAndChatsPage,
  LeaderboardAndFunnelPage,
} from './JodParityPages';
import {
  Avatar,
  Badge,
  ConfirmDialog,
  DataSection,
  PersonCell,
  SectionConfig,
  clean,
  fmtDate,
  fmtInr,
} from './ui';

/* -------------------------------------------------------------------------- */
/*  Access gate                                                               */
/*  NOTE: this is a front-end gate for the demo build. Real protection needs  */
/*  a server-side auth provider once the app has a backend.                   */
/* -------------------------------------------------------------------------- */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const ENV = ((import.meta as any).env ?? {}) as Record<string, string | undefined>;
const ADMIN_EMAIL = ENV.VITE_ADMIN_EMAIL ?? 'admin@mingle.app';
const ADMIN_PASSWORD = ENV.VITE_ADMIN_PASSWORD ?? 'Mingle@2026';
const SESSION_KEY = 'mingle_admin_session';

const LoginScreen: React.FC<{ onLogin: () => void }> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase() && password === ADMIN_PASSWORD) {
      sessionStorage.setItem(SESSION_KEY, '1');
      onLogin();
    } else {
      setError('Incorrect email or password.');
    }
  };

  const field =
    'w-full rounded-xl bg-[#0B0610] border border-white/10 px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-pink-400/70 focus:ring-2 focus:ring-pink-500/20';

  return (
    <div
      className="min-h-dvh flex items-center justify-center p-6 bg-[#0A0206]"
      style={{
        backgroundImage:
          'radial-gradient(circle at 20% 10%, rgba(255,20,105,0.22), transparent 50%), radial-gradient(circle at 85% 90%, rgba(255,201,40,0.12), transparent 45%)',
      }}
    >
      <form
        onSubmit={submit}
        className="w-full max-w-md rounded-3xl bg-[#14081C]/90 border border-white/10 p-8 shadow-2xl backdrop-blur"
      >
        <img src={MINGLE_ASSETS.wordmark} alt="Mingle" className="h-20 mx-auto object-contain" />
        <h1 className="text-center text-xl font-extrabold text-white mt-3">Admin Console</h1>
        <p className="text-center text-sm text-slate-400 mt-1 mb-7">
          Sign in to manage the Mingle platform
        </p>

        <label className="block text-xs font-semibold text-slate-400 mb-1.5">Email</label>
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

        <label className="block text-xs font-semibold text-slate-400 mb-1.5 mt-4">Password</label>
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
            className={`${field} pr-12`}
            required
          />
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer"
            aria-label="Toggle password visibility"
          >
            {show ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        {error ? <div className="mt-3 text-sm text-rose-300">{error}</div> : null}

        <button
          type="submit"
          className="mt-6 w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-pink-500 to-rose-600 hover:opacity-90 cursor-pointer shadow-lg shadow-pink-900/40"
        >
          <Lock size={16} /> Sign in
        </button>
        <a
          href="/"
          className="block text-center text-xs text-slate-400 hover:text-white mt-5 transition-colors"
        >
          ← Back to Mingle
        </a>
      </form>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Navigation                                                                */
/* -------------------------------------------------------------------------- */

type SectionId =
  | 'dashboard'
  | 'males'
  | 'creators'
  | 'female_approvals'
  | 'verifications'
  | 'leaderboard'
  | 'finances'
  | 'pricing'
  | 'payouts'
  | 'transactions'
  | 'plans'
  | 'gifts'
  | 'calls_chat'
  | 'live'
  | 'group_rooms'
  | 'bookings'
  | 'media'
  | 'announcements'
  | 'support'
  | 'reports'
  | 'blocks'
  | 'subadmins'
  | 'audit_exports'
  | 'settings';

const NAV: { group: string; items: { id: SectionId; label: string; icon: React.ReactNode }[] }[] = [
  {
    group: 'Overview',
    items: [{ id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> }],
  },
  {
    group: 'Customers & Creators',
    items: [
      { id: 'males', label: 'Male Customers', icon: <UsersIcon size={18} /> },
      { id: 'creators', label: 'Female Creators', icon: <Sparkles size={18} /> },
      { id: 'female_approvals', label: 'Female Profile Approvals', icon: <UserCheck size={18} /> },
      { id: 'verifications', label: '18+ Verification', icon: <ShieldCheck size={18} /> },
      { id: 'leaderboard', label: 'Leaderboard & Funnel', icon: <Award size={18} /> },
    ],
  },
  {
    group: 'Money & Commissions',
    items: [
      { id: 'finances', label: 'Finances & Commissions', icon: <Percent size={18} /> },
      { id: 'pricing', label: 'Pricing, Coins & Rewards', icon: <Coins size={18} /> },
      { id: 'payouts', label: 'Withdrawals', icon: <Wallet size={18} /> },
      { id: 'transactions', label: 'Transactions', icon: <Receipt size={18} /> },
      { id: 'plans', label: 'Plans', icon: <Crown size={18} /> },
      { id: 'gifts', label: 'Gifts', icon: <GiftIcon size={18} /> },
    ],
  },
  {
    group: 'Activity & Content',
    items: [
      { id: 'calls_chat', label: 'Calls & Chat Log', icon: <Phone size={18} /> },
      { id: 'live', label: 'Live Streams', icon: <Radio size={18} /> },
      { id: 'group_rooms', label: 'Group Rooms', icon: <MessageSquare size={18} /> },
      { id: 'bookings', label: 'Bookings', icon: <CalendarCheck size={18} /> },
      { id: 'media', label: 'Media & Posts', icon: <ImageIcon size={18} /> },
    ],
  },
  {
    group: 'Safety & Broadcast',
    items: [
      { id: 'announcements', label: 'Announcements', icon: <Bell size={18} /> },
      { id: 'support', label: 'Support & Banners', icon: <Headphones size={18} /> },
      { id: 'reports', label: 'Reports', icon: <Flag size={18} /> },
      { id: 'blocks', label: 'Blocked Users', icon: <Ban size={18} /> },
    ],
  },
  {
    group: 'System',
    items: [
      { id: 'subadmins', label: 'Sub-Admins & Roles', icon: <Shield size={18} /> },
      { id: 'audit_exports', label: 'Audit Log & Exports', icon: <Activity size={18} /> },
      { id: 'settings', label: 'Settings', icon: <RotateCcw size={18} /> },
    ],
  },
];

const ALL_IDS = NAV.flatMap((g) => g.items.map((i) => i.id));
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
    className="text-left mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-5 hover:border-[#FFC928]/80 hover:-translate-y-0.5 transition-all cursor-pointer"
  >
    <div
      className="h-11 w-11 rounded-xl flex items-center justify-center text-white mb-4 shadow-lg"
      style={{ background: accent }}
    >
      {icon}
    </div>
    <div className="text-2xl font-extrabold text-white tracking-tight">{value}</div>
    <div className="text-sm text-slate-200 font-semibold mt-0.5">{label}</div>
    {hint ? <div className="text-xs text-slate-400 mt-1">{hint}</div> : null}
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

  const data = useMemo(() => {
    const users = state.registeredUsers;
    const verifs = Object.values(state.verifications);
    const pendingKyc = verifs.filter((v) => v.status === 'pending').length;
    const openReports = state.reports.filter((r) => !r.status || r.status === 'open').length;
    const pendingPayouts = state.payouts.filter((p) => p.status === 'processing');
    const pendingBookings = state.bookings.filter((b) => b.status === 'requested').length;
    const liveNow = state.liveSessions.filter((s) => s.isLive).length;
    const revenue = state.memberTransactions
      .filter((t) => t.category === 'coin_recharge' || t.category === 'subscription')
      .reduce((sum, t) => sum + t.amountInr, 0);
    const creatorEarnings = state.creatorTransactions
      .filter((t) => t.direction === 'credit')
      .reduce((sum, t) => sum + t.amountInr, 0);

    const byCategory: Record<string, number> = {};
    let commissionEarned = 0;
    state.creatorTransactions
      .filter((t) => t.direction === 'credit' && CATEGORY_LABEL[t.category])
      .forEach((t) => {
        byCategory[t.category] = (byCategory[t.category] ?? 0) + t.amountInr;
        const pct = (state.commissionRates as unknown as Record<string, number>)[t.category] ?? 25;
        commissionEarned += Math.round((t.amountInr * pct) / 100);
      });

    const byPlan: Record<string, number> = {};
    users.forEach((u) => {
      byPlan[u.planTier] = (byPlan[u.planTier] ?? 0) + 1;
    });

    const recent = [...state.creatorTransactions, ...state.memberTransactions]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6);

    return {
      users,
      pendingKyc,
      openReports,
      pendingPayouts,
      pendingBookings,
      liveNow,
      revenue,
      creatorEarnings,
      commissionEarned,
      byCategory,
      byPlan,
      recent,
    };
  }, [state]);

  const maxCat = Math.max(1, ...Object.values(data.byCategory));
  const maxPlan = Math.max(1, ...Object.values(data.byPlan));

  const attention = [
    { n: data.pendingKyc, text: 'verifications waiting for review', to: 'verifications' as SectionId },
    { n: data.pendingPayouts.length, text: 'payout requests processing', to: 'payouts' as SectionId },
    { n: data.openReports, text: 'open safety reports', to: 'reports' as SectionId },
    { n: data.pendingBookings, text: 'booking requests to confirm', to: 'bookings' as SectionId },
  ];

  return (
    <div className="space-y-6">
      <div className="mingle-banner-silk light-streak-top light-streak-bottom rounded-3xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 border border-emerald-500/35 px-3 py-0.5 text-[11px] font-bold text-emerald-300 mb-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Mingle Platform Live
          </div>
          <h2 className="text-2xl font-extrabold text-white tracking-tight">Welcome back, Admin</h2>
          <p className="text-sm text-slate-300 mt-1">
            Monitor female approvals, commissions, withdrawals, and live activity in one place.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => go('female_approvals')}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-[#FF3D8B] to-[#C8004F] hover:opacity-90 cursor-pointer shadow-[0_0_20px_rgba(255,20,105,0.35)]"
          >
            Female Approvals
          </button>
          <button
            type="button"
            onClick={() => go('payouts')}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-[#1A050E] bg-gradient-to-r from-[#FFE36B] to-[#F5A300] hover:opacity-90 cursor-pointer"
          >
            Process Withdrawals
          </button>
          <button
            type="button"
            onClick={() => go('finances')}
            className="px-4 py-2.5 rounded-xl text-xs font-semibold text-white bg-white/10 hover:bg-white/15 border border-white/15 cursor-pointer"
          >
            Commission Rates
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          label="Total users"
          value={data.users.length}
          hint={`${state.creators.length} female creators`}
          accent="linear-gradient(135deg,#FF3D8B,#C8004F)"
          icon={<UsersIcon size={20} />}
          onClick={() => go('males')}
        />
        <StatCard
          label="Live right now"
          value={data.liveNow}
          hint="Active streaming rooms"
          accent="linear-gradient(135deg,#22C55E,#15803D)"
          icon={<Radio size={20} />}
          onClick={() => go('live')}
        />
        <StatCard
          label="Member spend"
          value={fmtInr(data.revenue)}
          hint="Coin packs + subscriptions"
          accent="linear-gradient(135deg,#FFE36B,#F5A300)"
          icon={<Wallet size={20} />}
          onClick={() => go('transactions')}
        />
        <StatCard
          label="Commission earned"
          value={fmtInr(data.commissionEarned)}
          hint={`From ${fmtInr(data.creatorEarnings)} female earnings`}
          accent="linear-gradient(135deg,#10B981,#047857)"
          icon={<Percent size={20} />}
          onClick={() => go('finances')}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-white/10 bg-[#120818] p-5">
          <div className="flex items-center gap-2 mb-4 text-white font-bold">
            <AlertTriangle size={18} className="text-amber-300" /> Needs your attention
          </div>
          <div className="space-y-2">
            {attention.map((a) => (
              <button
                key={a.to}
                type="button"
                onClick={() => go(a.to)}
                className="w-full flex items-center gap-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.07] px-3 py-3 text-left cursor-pointer transition-colors"
              >
                <span
                  className={`min-w-9 h-9 px-2 rounded-lg flex items-center justify-center text-sm font-extrabold ${
                    a.n > 0 ? 'bg-amber-400/20 text-amber-300' : 'bg-emerald-500/15 text-emerald-300'
                  }`}
                >
                  {a.n}
                </span>
                <span className="text-sm text-slate-200">{a.text}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#120818] p-5">
          <div className="text-white font-bold mb-4">Creator earnings by category</div>
          <div className="space-y-3">
            {Object.keys(CATEGORY_LABEL).map((k) => {
              const v = data.byCategory[k] ?? 0;
              return (
                <div key={k}>
                  <div className="flex justify-between text-xs text-slate-300 mb-1">
                    <span>{CATEGORY_LABEL[k]}</span>
                    <span className="font-semibold">{fmtInr(v)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${(v / maxCat) * 100}%`, background: CATEGORY_COLOR[k] }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#120818] p-5">
          <div className="text-white font-bold mb-4">Users by plan</div>
          <div className="space-y-3">
            {['free', 'basic', 'premium', 'diamond'].map((p) => {
              const v = data.byPlan[p] ?? 0;
              return (
                <div key={p}>
                  <div className="flex justify-between text-xs text-slate-300 mb-1">
                    <span className="capitalize">{p}</span>
                    <span className="font-semibold">{v}</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/5 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-pink-500 to-amber-400"
                      style={{ width: `${(v / maxPlan) * 100}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-white/10 bg-[#120818] p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="text-white font-bold">Recent transactions</div>
          <button
            type="button"
            onClick={() => go('transactions')}
            className="text-xs font-semibold text-pink-300 hover:text-pink-200 cursor-pointer"
          >
            View all →
          </button>
        </div>
        {data.recent.length === 0 ? (
          <div className="text-sm text-slate-400 py-6 text-center">No transactions yet.</div>
        ) : (
          <div className="divide-y divide-white/5">
            {data.recent.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">{t.title}</div>
                  <div className="text-xs text-slate-400 truncate">
                    {t.counterpartyName ? `${t.counterpartyName} · ` : ''}
                    {fmtDate(t.createdAt)}
                  </div>
                </div>
                <div
                  className={`text-sm font-bold whitespace-nowrap ${
                    t.direction === 'credit' ? 'text-emerald-300' : 'text-rose-300'
                  }`}
                >
                  {t.direction === 'credit' ? '+' : '−'}
                  {fmtInr(t.amountInr)}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  Settings                                                                  */
/* -------------------------------------------------------------------------- */

const SettingsPage: React.FC = () => {
  const { resetDemoData, showToast } = useApp();
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="max-w-2xl space-y-4">
      <div>
        <h2 className="text-2xl font-extrabold text-white">Settings</h2>
        <p className="text-sm text-slate-400 mt-1">Maintenance tools for this workspace.</p>
      </div>
      <div className="rounded-2xl border border-white/10 bg-[#120818] p-5 flex items-center justify-between gap-4">
        <div>
          <div className="font-bold text-white">Reload latest data</div>
          <div className="text-sm text-slate-400 mt-1">
            Pull in changes made in the Mingle app from another tab.
          </div>
        </div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-white/10 hover:bg-white/15 cursor-pointer whitespace-nowrap"
        >
          <RefreshCw size={16} /> Reload
        </button>
      </div>
      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-5 flex items-center justify-between gap-4">
        <div>
          <div className="font-bold text-white">Reset all demo data</div>
          <div className="text-sm text-slate-400 mt-1">
            Restores users, creators, sessions and transactions to their original sample values.
          </div>
        </div>
        <button
          type="button"
          onClick={() => setConfirm(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white bg-rose-600 hover:bg-rose-500 cursor-pointer whitespace-nowrap"
        >
          <RotateCcw size={16} /> Reset
        </button>
      </div>
      {confirm ? (
        <ConfirmDialog
          message="All changes you made will be replaced with the original sample data."
          onConfirm={() => {
            resetDemoData();
            showToast('Demo data restored.', 'gold');
          }}
          onClose={() => setConfirm(false)}
        />
      ) : null}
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
        { label: 'Customer', render: (r) => <PersonCell avatar={r.avatar} name={r.fullName} sub={`@${r.handle}`} /> },
        { label: 'Email', render: (r) => <span className="text-slate-300">{r.email}</span> },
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
        { label: 'Joined', render: (r) => fmtDate(r.createdAt) },
      ],
      selects: {
        role: ['male', 'female'],
        verificationStatus: ['pending', 'verified', 'rejected'],
        planTier: ['free', 'basic', 'premium', 'diamond'],
      },
      quick: [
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
      template: () => ({
        id: `u_${stamp()}`,
        role: 'male',
        fullName: '',
        handle: '',
        email: '',
        age: 25,
        dateOfBirth: '2000-01-01',
        avatar: MINGLE_ASSETS.portraits.rahul,
        city: '',
        shareLocationOptIn: false,
        verified: false,
        verificationStatus: 'pending',
        planTier: 'free',
        bio: '',
        followersCount: 0,
        followingCount: 0,
        likesCount: 0,
        createdAt: new Date().toISOString(),
      }),
      addLabel: 'Add male customer',
      onSave: (r, isNew) => app.adminUpsertUser(clean(r) as never, isNew),
      onDelete: (r) => app.adminDeleteUser(r.id),
    },

    creators: {
      title: 'Female Creators',
      subtitle: 'Creator profiles, call rates, gross earnings, and platform commission.',
      rows: state.creators,
      getId: (r) => r.id,
      search: (r) => `${r.name} ${r.handle} ${r.city}`,
      filterBy: (r) => r.status,
      summary: [
        { label: 'Total Creators', value: state.creators.length, tone: 'pink' },
        { label: 'Verified', value: state.creators.filter((c) => c.verified).length, tone: 'green' },
        {
          label: 'Live / Online',
          value: state.creators.filter((c) => c.status === 'live' || c.status === 'online').length,
          tone: 'gold',
        },
      ],
      cols: [
        { label: 'Creator', render: (r) => <PersonCell avatar={r.avatar} name={r.name} sub={`@${r.handle}`} /> },
        { label: 'Status', render: (r) => <Badge value={r.status} /> },
        { label: 'Video / Voice', render: (r) => `${r.videoCallCoinsPerMin} / ${r.voiceCallCoinsPerMin} coins` },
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
      template: () => ({
        id: `c_${stamp()}`,
        userId: `u_${stamp()}`,
        name: '',
        handle: '',
        age: 23,
        avatar: MINGLE_ASSETS.portraits.ananya,
        status: 'online',
        verified: true,
        isLiveHost: true,
        city: 'Mumbai',
        locationOptIn: false,
        rating: 4.8,
        ratingsCount: 1,
        followersCount: 0,
        followingCount: 0,
        likesCount: 0,
        aboutMe: '',
        languages: ['English', 'Hindi'],
        interests: ['Music', 'Chat'],
        photos: [],
        privateRoomCoinsPerMin: 80,
        videoCallCoinsPerMin: 60,
        voiceCallCoinsPerMin: 25,
        videoSessionPriceInr: 999,
        fanRoomActivated: true,
        topicTags: ['Chat', 'Live'],
      }),
      addLabel: 'Add female creator',
      onSave: (r, isNew) => app.adminUpsertCreator(clean(r) as never, isNew),
      onDelete: (r) => app.adminDeleteCreator(r.id),
    },

    verifications: {
      title: '18+ Verification',
      subtitle: 'Review age and ID checks. Approve genuine members, reject the rest.',
      rows: Object.values(state.verifications).map((v) => ({ ...v, _user: userById(v.userId) })),
      getId: (r) => r.userId,
      search: (r) => `${r._user?.fullName ?? ''} ${r.userId} ${r.idDocumentType}`,
      filterBy: (r) => r.status,
      cols: [
        {
          label: 'User',
          render: (r) => (
            <PersonCell
              avatar={r._user?.avatar}
              name={r._user?.fullName ?? r.userId}
              sub={r._user?.email}
            />
          ),
        },
        { label: 'Document', render: (r) => <span className="capitalize">{String(r.idDocumentType).replace(/_/g, ' ')}</span> },
        { label: 'ID uploaded', render: (r) => <Badge value={r.idDocumentUploaded ? 'yes' : 'no'} tone={r.idDocumentUploaded ? 'green' : 'red'} /> },
        { label: 'Selfie', render: (r) => <Badge value={r.selfieUploaded ? 'yes' : 'no'} tone={r.selfieUploaded ? 'green' : 'red'} /> },
        { label: 'Submitted', render: (r) => fmtDate(r.submittedAt) },
        { label: 'Status', render: (r) => <Badge value={r.status} /> },
      ],
      selects: {
        status: ['pending', 'verified', 'rejected'],
        idDocumentType: ['aadhaar', 'pan', 'passport', 'driving_license'],
      },
      quick: [
        {
          label: 'Approve',
          tone: 'green',
          show: (r) => r.status !== 'verified',
          run: (r) =>
            app.adminUpsertVerification({ ...clean(r), status: 'verified', reviewedAt: new Date().toISOString() } as never),
        },
        {
          label: 'Reject',
          tone: 'red',
          show: (r) => r.status !== 'rejected',
          run: (r) =>
            app.adminUpsertVerification({ ...clean(r), status: 'rejected', reviewedAt: new Date().toISOString() } as never),
        },
      ],
      onSave: (r) => app.adminUpsertVerification(clean(r) as never),
      onDelete: (r) => app.adminDeleteVerification(r.userId),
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
        { label: 'When', render: (r) => `${r.dateLabel}, ${r.timeLabel}` },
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
        { label: 'Date', render: (r) => fmtDate(r.createdAt) },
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
        { label: 'Date', render: (r) => r.dateLabel || fmtDate(r.createdAt) },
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
        { label: 'Destination', render: (r) => <span className="text-slate-300">{r.destination}</span> },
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
      title: 'Plans',
      subtitle: 'Private Space subscription tiers. Update pricing and perks (one perk per line).',
      rows: state.plans,
      getId: (r) => r.id,
      search: (r) => `${r.name} ${r.id}`,
      cols: [
        { label: 'Plan', render: (r) => <span className="font-bold text-white">{r.name}</span> },
        { label: 'Tier', render: (r) => <Badge value={r.id} tone="gold" /> },
        { label: 'Price', render: (r) => <span className="font-bold">{fmtInr(r.priceInr)}</span> },
        { label: 'Duration', render: (r) => r.durationLabel },
        { label: 'Perks', render: (r) => `${r.features.length} included` },
        { label: 'Popular', render: (r) => (r.popular ? <Badge value="popular" tone="pink" /> : '—') },
      ],
      selects: { icon: ['diamond', 'crown'] },
      onSave: (r, isNew) => app.adminUpsertPlan(clean(r) as never, isNew),
      onDelete: (r) => app.adminDeletePlan(r.id),
    },

    gifts: {
      title: 'Gifts',
      subtitle: 'The virtual gift catalog members send to creators.',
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
        { label: 'Date', render: (r) => fmtDate(r.createdAt) },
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
        { label: 'Blocked on', render: (r) => fmtDate(r.createdAt) },
      ],
      onSave: (r, isNew) => app.adminUpsertBlock(clean(r) as never, isNew),
      onDelete: (r) => app.adminDeleteBlock(r.id),
    },

    group_rooms: {
      title: 'Group Audio & Video Rooms',
      subtitle: 'Create, moderate, or close public and VIP coin-gated group rooms.',
      rows: state.groupRooms,
      getId: (r) => r.id,
      search: (r) => `${r.title} ${r.hostName} ${r.topic} ${r.mode}`,
      cols: [
        { label: 'Room', render: (r) => <span className="font-semibold text-white">{r.title}</span> },
        { label: 'Host', render: (r) => <PersonCell avatar={r.hostAvatar} name={r.hostName} /> },
        { label: 'Mode', render: (r) => <Badge value={r.mode} tone={r.mode === 'video' ? 'pink' : 'gold'} /> },
        { label: 'Participants', render: (r) => `${r.participants}/${r.maxParticipants}` },
        { label: 'Entry Coins', render: (r) => (r.entryCoins === 0 ? 'Free' : `${r.entryCoins} coins`) },
        { label: 'Status', render: (r) => <Badge value={r.status} tone={r.status === 'live' ? 'green' : 'gray'} /> },
      ],
      fields: [
        { key: 'title', label: 'Room title', required: true },
        { key: 'topic', label: 'Topic / Category', required: true },
        { key: 'hostName', label: 'Host name', required: true },
        { key: 'mode', label: 'Mode', type: 'select' },
        { key: 'entryCoins', label: 'Entry fee (coins)', type: 'number' },
        { key: 'maxParticipants', label: 'Max participants', type: 'number' },
        { key: 'status', label: 'Status', type: 'select' },
      ],
      options: {
        mode: ['audio', 'video'],
        status: ['live', 'ended'],
      },
      defaults: () => ({
        id: `room-${Date.now()}`,
        title: 'Late Night Lounge',
        topic: 'Chill & Music',
        hostName: 'Priya Sharma',
        hostAvatar: '/assets/avatars/priya.jpg',
        mode: 'audio',
        entryCoins: 0,
        participants: 1,
        maxParticipants: 25,
        isPrivate: false,
        status: 'live',
      }),
      onSave: (r, isNew) => app.adminUpsertGroupRoom(clean(r) as never, isNew),
      onDelete: (r) => app.adminDeleteGroupRoom(r.id),
    },
  };
};

/* -------------------------------------------------------------------------- */
/*  Console shell                                                             */
/* -------------------------------------------------------------------------- */

const Console: React.FC<{ onLogout: () => void }> = ({ onLogout }) => {
  const { state, toast } = useApp();
  const [section, setSection] = useState<SectionId>(readHash);
  const [menuOpen, setMenuOpen] = useState(false);
  const sections = useSections();

  const badges: Partial<Record<SectionId, number>> = {
    female_approvals: state.creators.filter(
      (c) => (state.verifications[c.userId]?.status ?? (c.verified ? 'verified' : 'pending')) === 'pending'
    ).length,
    verifications: Object.values(state.verifications).filter((v) => v.status === 'pending').length,
    payouts: state.payouts.filter((p) => p.status === 'processing').length,
    bookings: state.bookings.filter((b) => b.status === 'requested').length,
    support: state.supportTickets.filter((t) => t.status === 'open').length,
    reports: state.reports.filter((r) => !r.status || r.status === 'open').length,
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
      className="h-full flex flex-col bg-[#16040D] border-r border-[#FF2D7A]/40 shadow-[6px_0_32px_rgba(255,20,105,0.18)]"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 90% 28% at 30% 0%, rgba(255, 20, 105, 0.28) 0%, transparent 70%), radial-gradient(ellipse 80% 22% at 50% 100%, rgba(255, 201, 40, 0.12) 0%, transparent 70%)',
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
        {NAV.map((g) => (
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
      className="min-h-dvh bg-[#0A0206] text-white"
      style={{
        backgroundImage:
          'radial-gradient(circle at 20% 0%, rgba(255, 20, 105, 0.24), transparent 50%), radial-gradient(circle at 86% 12%, rgba(255, 201, 40, 0.14), transparent 45%), radial-gradient(circle at 50% 100%, rgba(255, 20, 105, 0.14), transparent 55%)',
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

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 px-4 sm:px-8 py-3.5 bg-[#16040D]/90 backdrop-blur-md border-b border-[#FF2D7A]/35 shadow-[0_4px_24px_rgba(255,20,105,0.14)]">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg bg-white/5 text-white cursor-pointer"
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <div className="text-sm text-slate-400">
              Admin <span className="mx-1">/</span>
              <span className="text-white font-semibold">
                {NAV.flatMap((g) => g.items).find((i) => i.id === section)?.label}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="hidden sm:inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-slate-300 bg-white/5 hover:bg-white/10 cursor-pointer"
            >
              <RefreshCw size={14} /> Refresh
            </button>
            <Avatar name="Admin" size={34} />
          </div>
        </header>

        <main className="px-4 sm:px-8 py-6 pb-16 max-w-[1400px]">
          {section === 'dashboard' ? <Dashboard go={go} /> : null}
          {section === 'female_approvals' ? <FemaleApprovalsPage /> : null}
          {section === 'leaderboard' ? <LeaderboardAndFunnelPage /> : null}
          {section === 'finances' ? <FinancesPage /> : null}
          {section === 'pricing' ? <PricingAndRewardsPage /> : null}
          {section === 'calls_chat' ? <CallsAndChatsPage /> : null}
          {section === 'media' ? <MediaModerationPage /> : null}
          {section === 'announcements' ? <AnnouncementsPage /> : null}
          {section === 'support' ? <SupportAndBannersPage /> : null}
          {section === 'subadmins' ? <SubAdminsPage /> : null}
          {section === 'audit_exports' ? <AuditAndExportsPage /> : null}
          {section === 'settings' ? <SettingsPage /> : null}
          {config ? <DataSection key={section} config={config} /> : null}
        </main>
      </div>

      {toast ? (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[90] px-5 py-3 rounded-2xl text-sm font-semibold shadow-2xl border bg-[#1B0B26] border-pink-400/50 text-white flex items-center gap-3">
          {toast.text}
        </div>
      ) : null}
    </div>
  );
};

const AdminGate: React.FC = () => {
  const [authed, setAuthed] = useState(() => sessionStorage.getItem(SESSION_KEY) === '1');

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

  if (!authed) return <LoginScreen onLogin={() => setAuthed(true)} />;
  return (
    <Console
      onLogout={() => {
        sessionStorage.removeItem(SESSION_KEY);
        setAuthed(false);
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
