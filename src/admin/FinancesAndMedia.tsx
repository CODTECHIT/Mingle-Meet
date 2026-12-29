import React, { useMemo, useState } from 'react';
import {
  Bell,
  Check,
  Coins,
  Eye,
  Image as ImageIcon,
  Lock,
  Percent,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Unlock,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CommissionRates } from '../models/types';
import { Avatar, Badge, ConfirmDialog, fmtInr } from './ui';

const RATE_LABELS: { key: keyof CommissionRates; label: string; color: string }[] = [
  { key: 'video_call', label: 'Video Calls', color: '#FF1469' },
  { key: 'voice_call', label: 'Voice Calls', color: '#FFC928' },
  { key: 'paid_chat', label: 'Paid Chats', color: '#B45CFF' },
  { key: 'live_stream', label: 'Live Streams', color: '#22C55E' },
  { key: 'fan_gifts', label: 'Fan Gifts', color: '#1EA7FF' },
];

export const FinancesPage: React.FC = () => {
  const { state, adminUpdateCommissionRates, adminRunSettlements } = useApp();
  const [draft, setDraft] = useState<CommissionRates>(() => ({ ...state.commissionRates }));

  const summary = useMemo(() => {
    const memberSpend = state.memberTransactions
      .filter((t) => t.category === 'coin_recharge' || t.category === 'subscription')
      .reduce((s, t) => s + t.amountInr, 0);

    const creditTxs = state.creatorTransactions.filter((t) => t.direction === 'credit');
    let grossCreatorEarnings = 0;
    let totalCommission = 0;

    const byCategory: Record<keyof CommissionRates, { gross: number; commission: number }> = {
      video_call: { gross: 0, commission: 0 },
      voice_call: { gross: 0, commission: 0 },
      paid_chat: { gross: 0, commission: 0 },
      live_stream: { gross: 0, commission: 0 },
      fan_gifts: { gross: 0, commission: 0 },
    };

    creditTxs.forEach((t) => {
      grossCreatorEarnings += t.amountInr;
      const key = t.category as keyof CommissionRates;
      if (key in byCategory) {
        const pct = draft[key] ?? 25;
        const comm = Math.round((t.amountInr * pct) / 100);
        byCategory[key].gross += t.amountInr;
        byCategory[key].commission += comm;
        totalCommission += comm;
      }
    });

    const completedPayouts = state.payouts
      .filter((p) => p.status === 'completed')
      .reduce((s, p) => s + p.amountInr, 0);
    const pendingPayouts = state.payouts
      .filter((p) => p.status === 'processing')
      .reduce((s, p) => s + p.amountInr, 0);

    const netCreatorEarnings = Math.max(0, grossCreatorEarnings - totalCommission);
    const netPayable = Math.max(0, netCreatorEarnings - completedPayouts);

    const creatorRows = state.creators.map((c) => {
      const myTxs = creditTxs.filter(
        (t) => t.userId === c.userId || t.userId === c.id
      );
      const gross = myTxs.reduce((s, t) => s + t.amountInr, 0);
      const comm = myTxs.reduce((s, t) => {
        const key = t.category as keyof CommissionRates;
        const pct = key in draft ? draft[key] : 25;
        return s + Math.round((t.amountInr * pct) / 100);
      }, 0);
      const net = Math.max(0, gross - comm);
      const withdrawn = state.payouts
        .filter(
          (p) =>
            p.status === 'completed' &&
            (p.creatorId === c.userId || p.creatorId === c.id)
        )
        .reduce((s, p) => s + p.amountInr, 0);
      const walletBal = state.wallets[c.userId]?.earningsInrBalance ?? Math.max(0, net - withdrawn);
      return {
        creator: c,
        gross,
        comm,
        net,
        withdrawn,
        walletBal,
      };
    });

    return {
      memberSpend,
      grossCreatorEarnings,
      totalCommission,
      netPayable,
      completedPayouts,
      pendingPayouts,
      byCategory,
      creatorRows,
    };
  }, [state.memberTransactions, state.creatorTransactions, state.payouts, state.creators, state.wallets, draft]);

  const saveRates = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned: CommissionRates = {
      video_call: Math.min(80, Math.max(0, Number(draft.video_call) || 0)),
      voice_call: Math.min(80, Math.max(0, Number(draft.voice_call) || 0)),
      paid_chat: Math.min(80, Math.max(0, Number(draft.paid_chat) || 0)),
      live_stream: Math.min(80, Math.max(0, Number(draft.live_stream) || 0)),
      fan_gifts: Math.min(80, Math.max(0, Number(draft.fan_gifts) || 0)),
    };
    setDraft(cleaned);
    adminUpdateCommissionRates(cleaned);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-white">Finances &amp; Female Commissions</h2>
          <p className="text-sm text-slate-400 mt-1">
            Set the commission % charged to female creators and track platform profit vs. creator payouts.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void adminRunSettlements()}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer"
        >
          Settle Pending Earnings
        </button>
      </div>

      {/* Top 4 Financial KPIs */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#FFC928]/35 bg-[#190B16]/90 p-5 shadow-[0_8px_30px_rgba(255,201,40,0.08)]">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white mb-3 shadow-lg">
            <Wallet size={20} />
          </div>
          <div className="text-2xl font-extrabold text-white">{fmtInr(summary.memberSpend)}</div>
          <div className="text-sm text-slate-300 font-medium">Gross Member Spend</div>
          <div className="text-xs text-slate-500 mt-0.5">Coin packs &amp; subscriptions</div>
        </div>

        <div className="rounded-2xl border border-[#FF3D8B]/35 bg-[#19071A]/90 p-5 shadow-[0_8px_30px_rgba(255,20,105,0.1)]">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center text-white mb-3 shadow-lg">
            <Coins size={20} />
          </div>
          <div className="text-2xl font-extrabold text-white">{fmtInr(summary.grossCreatorEarnings)}</div>
          <div className="text-sm text-slate-300 font-medium">Gross Female Earnings</div>
          <div className="text-xs text-slate-500 mt-0.5">Before platform commission</div>
        </div>

        <div className="rounded-2xl border border-emerald-500/40 bg-[#0B1E17]/90 p-5 shadow-[0_8px_30px_rgba(16,185,129,0.12)]">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white mb-3 shadow-lg">
            <TrendingUp size={20} />
          </div>
          <div className="text-2xl font-extrabold text-emerald-300">{fmtInr(summary.totalCommission)}</div>
          <div className="text-sm text-white font-medium">Platform Commission Earned</div>
          <div className="text-xs text-emerald-400/80 mt-0.5">Charged to female creators</div>
        </div>

        <div className="rounded-2xl border border-purple-500/35 bg-[#150821]/90 p-5 shadow-[0_8px_30px_rgba(168,85,247,0.1)]">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white mb-3 shadow-lg">
            <Percent size={20} />
          </div>
          <div className="text-2xl font-extrabold text-white">{fmtInr(summary.netPayable)}</div>
          <div className="text-sm text-slate-300 font-medium">Net Payable to Females</div>
          <div className="text-xs text-slate-500 mt-0.5">
            {fmtInr(summary.pendingPayouts)} pending withdrawal
          </div>
        </div>
      </div>

      {/* Commission Settings + Category Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <form onSubmit={saveRates} className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">Commission Rates (% Charged to Females)</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Adjust the percentage deducted from each earning category.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {RATE_LABELS.map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-3 rounded-xl bg-[#0B0610] border border-white/10 px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: item.color }} />
                  <span className="text-sm text-slate-200 font-medium">{item.label}</span>
                </div>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    max={80}
                    value={draft[item.key]}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        [item.key]: Math.min(80, Math.max(0, Number(e.target.value) || 0)),
                      }))
                    }
                    className="w-16 rounded-lg bg-[#1A0D24] border border-white/15 px-2 py-1 text-right text-sm font-bold text-amber-300 focus:outline-none focus:border-pink-400"
                  />
                  <span className="text-xs text-slate-400 font-semibold">%</span>
                </div>
              </div>
            ))}
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-pink-500 to-rose-600 hover:opacity-90 cursor-pointer"
          >
            <Check size={16} /> Save Commission Rates
          </button>
        </form>

        <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-5">
          <h3 className="text-base font-bold text-white mb-4">Commission Earned by Category</h3>
          <div className="space-y-3">
            {RATE_LABELS.map((item) => {
              const row = summary.byCategory[item.key];
              const pct = draft[item.key];
              return (
                <div key={item.key} className="rounded-xl bg-white/[0.03] px-3.5 py-2.5 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-semibold text-white">{item.label}</div>
                    <div className="text-xs text-slate-400">
                      Gross: {fmtInr(row.gross)} · Rate: {pct}%
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-extrabold text-emerald-300">
                      +{fmtInr(row.commission)}
                    </div>
                    <div className="text-[11px] text-slate-500">Platform fee</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Per-Creator Commission Breakdown */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-[22px] sm:rounded-3xl p-3 sm:p-5 space-y-3">
        <h3 className="text-base font-bold text-white">Female Creator Commission &amp; Payout Breakdown</h3>
        <div className="overflow-x-auto rounded-2xl border border-[#FF4D97]/40 bg-[#2E071D]/90">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#4B0B2E]/90 text-[#FFE36B] text-[11px] sm:text-xs font-bold border-b border-[#FF4D97]/35">
                <th className="px-2.5 py-2.5 sm:px-4 sm:py-3 uppercase tracking-wider whitespace-nowrap">Creator</th>
                <th className="px-2.5 py-2.5 sm:px-4 sm:py-3 uppercase tracking-wider whitespace-nowrap">Gross Earned</th>
                <th className="px-2.5 py-2.5 sm:px-4 sm:py-3 uppercase tracking-wider whitespace-nowrap">Commission</th>
                <th className="px-2.5 py-2.5 sm:px-4 sm:py-3 uppercase tracking-wider whitespace-nowrap">Net Earned</th>
                <th className="px-2.5 py-2.5 sm:px-4 sm:py-3 uppercase tracking-wider whitespace-nowrap">Withdrawn</th>
                <th className="px-2.5 py-2.5 sm:px-4 sm:py-3 uppercase tracking-wider whitespace-nowrap">Wallet Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D7A]/20">
              {summary.creatorRows.map((r) => (
                <tr key={r.creator.id} className="hover:bg-[#FF1469]/10 transition-colors">
                  <td className="px-2.5 py-2.5 sm:px-4 sm:py-3 whitespace-nowrap">
                    <div className="flex items-center gap-2.5">
                      <Avatar src={r.creator.avatar} name={r.creator.name} size={32} />
                      <div>
                        <div className="text-xs sm:text-sm font-bold text-white">{r.creator.name}</div>
                        <div className="text-[11px] text-[#D9C9D0]">@{r.creator.handle}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-2.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm text-[#F1DDE6] font-semibold whitespace-nowrap">{fmtInr(r.gross)}</td>
                  <td className="px-2.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm text-emerald-300 font-bold whitespace-nowrap">-{fmtInr(r.comm)}</td>
                  <td className="px-2.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm text-white font-semibold whitespace-nowrap">{fmtInr(r.net)}</td>
                  <td className="px-2.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm text-[#D9C9D0] whitespace-nowrap">{fmtInr(r.withdrawn)}</td>
                  <td className="px-2.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm text-[#FFC928] font-bold whitespace-nowrap">{fmtInr(r.walletBal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const MediaModerationPage: React.FC = () => {
  const { state, adminToggleMediaLock, adminDeleteMedia } = useApp();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'locked' | 'public'>('all');
  const [deleting, setDeleting] = useState<{ creatorId: string; mediaId: string } | null>(null);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.creators
      .flatMap((c) => c.photos.map((m) => ({ creator: c, media: m })))
      .filter(({ creator, media }) => {
        if (filter === 'locked' && !media.locked) return false;
        if (filter === 'public' && media.locked) return false;
        if (!q) return true;
        return (
          creator.name.toLowerCase().includes(q) ||
          (media.caption ?? '').toLowerCase().includes(q)
        );
      });
  }, [state.creators, query, filter]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-extrabold text-white flex items-center gap-2">
          <ImageIcon size={22} className="text-pink-400" /> Media &amp; Member Posts
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Review uploaded creator photos, manage VIP locks, or remove inappropriate posts.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by creator name or caption…"
            className="w-full rounded-xl bg-[#0B0610] border border-white/10 pl-10 pr-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-pink-400/70"
          />
        </div>
        <div className="flex items-center gap-2">
          {(['all', 'locked', 'public'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold capitalize border cursor-pointer ${
                filter === f
                  ? 'bg-pink-500 text-white border-pink-400'
                  : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
              }`}
            >
              {f === 'locked' ? 'VIP Locked' : f}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mingle-panel-pink light-streak-top rounded-2xl py-14 text-center text-sm text-[#D9C9D0]">
          No media items match this filter.
        </div>
      ) : (
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-[22px] sm:rounded-3xl overflow-hidden">
          <div className="overflow-x-auto bg-[#2E071D]/65">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#4B0B2E]/90 text-[#FFE36B] text-[11px] sm:text-xs font-bold border-b border-[#FF4D97]/35">
                  <th className="px-3 py-2.5 uppercase">Media</th>
                  <th className="px-3 py-2.5 uppercase">Creator</th>
                  <th className="px-3 py-2.5 uppercase">Caption</th>
                  <th className="px-3 py-2.5 uppercase">Visibility</th>
                  <th className="px-3 py-2.5 uppercase text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#FF2D7A]/20">
                {items.map(({ creator, media }) => (
                  <tr key={media.id} className="hover:bg-[#FF1469]/10">
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <img
                        src={media.url}
                        alt={media.caption || creator.name}
                        className="w-12 h-14 rounded-lg object-cover object-top border border-[#FF4D97]/40"
                      />
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Avatar src={creator.avatar} name={creator.name} size={28} />
                        <span className="text-xs font-bold text-white">{creator.name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-[#F1DDE6] max-w-[200px] truncate">
                      {media.caption || '—'}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <Badge
                        value={media.locked ? `VIP (${media.requiredTier ?? 'premium'})` : 'Public'}
                        tone={media.locked ? 'pink' : 'green'}
                      />
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => adminToggleMediaLock(creator.id, media.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-400/15 text-amber-200 border border-amber-400/35 cursor-pointer"
                        >
                          {media.locked ? <Unlock size={12} /> : <Lock size={12} />}
                          {media.locked ? 'Public' : 'Lock'}
                        </button>
                        <button
                          type="button"
                          aria-label="Delete photo"
                          onClick={() => setDeleting({ creatorId: creator.id, mediaId: media.id })}
                          className="p-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {deleting ? (
        <ConfirmDialog
          message="This removes the photo from the creator's gallery and Member Posts."
          onConfirm={() => adminDeleteMedia(deleting.creatorId, deleting.mediaId)}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </div>
  );
};

export const FemaleApprovalsPage: React.FC = () => {
  const { state, adminReviewFemaleProfile } = useApp();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'pending' | 'verified' | 'reverification' | 'rejected'>('all');
  const [viewingId, setViewingId] = useState<string | null>(null);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [reasonPrompt, setReasonPrompt] = useState<{
    creatorId: string;
    creatorName: string;
    action: 'rejected' | 'reverification';
  } | null>(null);
  const [reasonText, setReasonText] = useState('');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.creators
      .map((creator) => {
        const user = state.registeredUsers.find((u) => u.id === creator.userId);
        const ver = state.verifications[creator.userId];
        const status: 'pending' | 'verified' | 'rejected' | 'reverification' =
          ver?.status ?? (creator.verified ? 'verified' : 'pending');
        return { creator, user, ver, status };
      })
      .filter(({ creator, status }) => {
        if (filter !== 'all' && status !== filter) return false;
        if (!q) return true;
        return (
          creator.name.toLowerCase().includes(q) ||
          creator.handle.toLowerCase().includes(q) ||
          creator.city.toLowerCase().includes(q)
        );
      });
  }, [state.creators, state.registeredUsers, state.verifications, query, filter]);

  const counts = useMemo(() => {
    let pending = 0;
    let verified = 0;
    let reverification = 0;
    let rejected = 0;
    state.creators.forEach((c) => {
      const s = state.verifications[c.userId]?.status ?? (c.verified ? 'verified' : 'pending');
      if (s === 'verified') verified++;
      else if (s === 'rejected') rejected++;
      else if (s === 'reverification') reverification++;
      else pending++;
    });
    return { all: state.creators.length, pending, verified, reverification, rejected };
  }, [state.creators, state.verifications]);

  const openReasonPrompt = (creatorId: string, creatorName: string, action: 'rejected' | 'reverification') => {
    setReasonText('');
    setReasonPrompt({ creatorId, creatorName, action });
  };

  const submitReasonPrompt = () => {
    if (!reasonPrompt) return;
    adminReviewFemaleProfile(
      reasonPrompt.creatorId,
      reasonPrompt.action,
      reasonText.trim() ||
        (reasonPrompt.action === 'reverification'
          ? 'Please upload clearer ID proof and live selfie.'
          : 'Profile verification did not meet 18+ KYC requirements.')
    );
    setReasonPrompt(null);
    setReasonText('');
    setViewingId(null);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-2xl font-extrabold text-white flex items-center gap-2">
          <UserCheck size={22} className="text-pink-400" /> Female Profile Approvals
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Review female creator profiles, ID/selfie proofs, and rates. Approve or reject in one click.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search female creator by name, handle, or city…"
            className="w-full rounded-xl bg-[#0B0610] border border-white/10 pl-10 pr-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-pink-400/70"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'pending', 'verified', 'reverification', 'rejected'] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`px-3.5 py-2 rounded-full text-xs font-semibold capitalize border cursor-pointer ${
                filter === f
                  ? 'bg-pink-500 text-white border-pink-400'
                  : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
              }`}
            >
              {f === 'verified' ? 'Approved' : f === 'reverification' ? 'Re-verification' : f} ({counts[f]})
            </button>
          ))}
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="mingle-panel-pink light-streak-top rounded-2xl py-14 text-center text-sm text-[#D9C9D0]">
          No female creator profiles match this filter.
        </div>
      ) : (
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-[22px] sm:rounded-3xl overflow-hidden">
          <div className="overflow-x-auto bg-[#2E071D]/65">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#4B0B2E]/95 text-[#FFE36B] text-xs font-bold border-b border-[#FF4D97]/40">
                  <th className="px-3 py-3.5 uppercase tracking-wider text-center whitespace-nowrap">Creator</th>
                  <th className="px-3 py-3.5 uppercase tracking-wider text-center whitespace-nowrap">City</th>
                  <th className="px-3 py-3.5 uppercase tracking-wider text-center whitespace-nowrap">ID &amp; Selfie</th>
                  <th className="px-3 py-3.5 uppercase tracking-wider text-center whitespace-nowrap">Meet Rate</th>
                  <th className="px-3 py-3.5 uppercase tracking-wider text-center whitespace-nowrap">Status</th>
                  <th className="px-3 py-3.5 uppercase tracking-wider text-center whitespace-nowrap">Action</th>
                </tr>
              </thead>
                <tbody className="divide-y divide-[#FF2D7A]/25">
                {rows.map(({ creator, ver, status }, idx) => {
                  const openUp = idx >= rows.length - 2 && rows.length > 2;
                  const menuOpen = openMenuId === creator.id;
                  return (
                  <tr key={creator.id} className="hover:bg-[#FF1469]/10">
                    <td className="px-3 py-3 whitespace-nowrap">
                      <div className="inline-flex items-center gap-2.5 text-left">
                        <Avatar src={creator.avatar} name={creator.name} size={34} />
                        <div>
                          <div className="text-xs sm:text-sm font-bold text-white">
                            {creator.name}, {creator.age}
                          </div>
                          <div className="text-[11px] text-[#D9C9D0]">
                            @{creator.handle.replace(/^@/, '')}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-xs text-[#F1DDE6] text-center whitespace-nowrap">
                      {creator.city || 'India'}
                    </td>
                    <td className="px-3 py-3 text-xs text-[#F1DDE6] max-w-[140px] whitespace-normal text-center">
                      <div className="inline-flex items-center justify-center gap-1 capitalize font-semibold">
                        <ShieldCheck
                          size={13}
                          className={ver?.idDocumentUploaded ? 'text-emerald-400 shrink-0' : 'text-amber-400 shrink-0'}
                        />
                        <span>{ver?.idDocumentType?.replace(/_/g, ' ') ?? 'aadhaar'}</span>
                      </div>
                      <div className="text-[11px] text-[#D9C9D0] mt-0.5">
                        {ver?.selfieUploaded ? 'Selfie ✓' : 'Selfie Pending'}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-xs font-bold text-[#FFC928] text-center whitespace-nowrap">
                      {fmtInr(creator.videoSessionPriceInr)}
                    </td>
                    <td className="px-3 py-3 text-center whitespace-nowrap">
                      <Badge value={status} />
                    </td>
                    <td className="px-3 py-3 text-center whitespace-nowrap">
                      <div className="inline-flex items-center justify-center gap-1.5 relative">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            setViewingId(creator.id);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-bold text-white mingle-btn-pink cursor-pointer"
                        >
                          <Eye size={12} /> View
                        </button>
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => setOpenMenuId(menuOpen ? null : creator.id)}
                            className={`inline-flex items-center justify-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer leading-tight ${
                              status === 'verified'
                                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                                : status === 'rejected'
                                  ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                                  : status === 'reverification'
                                    ? 'bg-amber-500/20 border-amber-400/50 text-[#FFE36B]'
                                    : 'bg-[#240614] border-[#FF4D97]/55 text-[#FFE36B]'
                            }`}
                          >
                            {status === 'verified' ? (
                              <span>Approved ▾</span>
                            ) : status === 'rejected' ? (
                              <span>Rejected ▾</span>
                            ) : status === 'reverification' ? (
                              <span className="flex flex-col items-center leading-[1.1] text-[10px]">
                                <span>Send for</span>
                                <span>Re-verification ▾</span>
                              </span>
                            ) : (
                              <span>Review ▾</span>
                            )}
                          </button>
                          {menuOpen && (
                            <div
                              className={`absolute right-0 ${
                                openUp ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
                              } z-50 w-44 rounded-2xl bg-[#2E071D] border border-[#FF4D97]/65 shadow-[0_10px_28px_rgba(0,0,0,0.65)] p-1.5 flex flex-col gap-1 text-left`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  adminReviewFemaleProfile(creator.id, 'verified');
                                }}
                                className="w-full text-left px-3 py-1.5 rounded-xl text-[11px] font-bold text-emerald-200 hover:bg-emerald-500/20 cursor-pointer"
                              >
                                ✓ Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  openReasonPrompt(creator.id, creator.name, 'rejected');
                                }}
                                className="w-full text-left px-3 py-1.5 rounded-xl text-[11px] font-bold text-rose-200 hover:bg-rose-500/20 cursor-pointer"
                              >
                                ✕ Reject
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  openReasonPrompt(creator.id, creator.name, 'reverification');
                                }}
                                className="w-full text-left px-3 py-1.5 rounded-xl text-[11px] font-bold text-[#FFE36B] hover:bg-amber-500/20 cursor-pointer leading-tight"
                              >
                                ↻ Send for<br />Re-verification
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Full Creator Verification & Bank Details Modal */}
      {(() => {
        const selected = viewingId ? rows.find((r) => r.creator.id === viewingId) : null;
        if (!selected) return null;
        const { creator, user, ver, status } = selected;
        const wallet = state.wallets[creator.userId];
        return (
          <div className="fixed inset-0 z-50 bg-[#1B0410]/65 backdrop-blur-md flex items-center justify-center p-4">
            <div className="w-full max-w-lg max-h-[88vh] flex flex-col mingle-panel-pink light-streak-top light-streak-bottom rounded-3xl overflow-hidden">
              <div className="mingle-banner-silk px-5 py-4 flex items-center justify-between border-b border-[#FF2D7A]/40">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar src={creator.avatar} name={creator.name} size={40} />
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-white truncate">
                      {creator.name}, {creator.age}
                    </h3>
                    <p className="text-[11px] text-[#FFE36B] truncate">
                      @{creator.handle.replace(/^@/, '')} • {creator.city || 'India'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingId(null)}
                  className="p-1.5 rounded-lg bg-white/10 text-white cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="overflow-y-auto p-5 space-y-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-[#D9C9D0] font-semibold">Verification Status</span>
                  <Badge value={status} />
                </div>

                {/* Profile Info */}
                <div className="rounded-2xl bg-[#2E071D] border border-[#FF4D97]/35 p-3.5 space-y-1.5">
                  <p className="text-[11px] font-bold text-[#FFE36B] uppercase">Profile Details</p>
                  <p className="text-[#F1DDE6]">{creator.aboutMe || 'No bio provided.'}</p>
                  <div className="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                    <div><span className="text-[#D9C9D0]">Email:</span> <span className="text-white font-semibold">{user?.email ?? '—'}</span></div>
                    <div><span className="text-[#D9C9D0]">DOB:</span> <span className="text-white font-semibold">{ver?.dateOfBirth ?? user?.dateOfBirth ?? '—'}</span></div>
                    <div><span className="text-[#D9C9D0]">Languages:</span> <span className="text-white font-semibold">{creator.languages.join(', ')}</span></div>
                    <div><span className="text-[#D9C9D0]">Meet Rate:</span> <span className="text-[#FFC928] font-bold">{fmtInr(creator.videoSessionPriceInr)}</span></div>
                  </div>
                </div>

                {/* KYC & Identity Proofs with Actual Images */}
                <div className="rounded-2xl bg-[#2E071D] border border-[#FF4D97]/35 p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-bold text-[#FFE36B] uppercase">18+ KYC &amp; Identity Proof</p>
                    <span className="text-[11px] text-[#D9C9D0]">
                      Age 18+: <strong className="text-white">{ver?.ageVerified || creator.age >= 18 ? 'Confirmed' : 'Unverified'}</strong>
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {/* ID Document Image / Status */}
                    <div className="rounded-xl bg-[#380923] border border-[#FF4D97]/40 p-2.5 space-y-2">
                      <div className="flex items-center justify-between text-[10.5px]">
                        <span className="font-bold text-white uppercase">
                          {ver?.idDocumentType?.replace(/_/g, ' ') ?? 'ID Document'}
                        </span>
                        <span className={ver?.idDocumentUploaded ? 'text-emerald-300 font-semibold' : 'text-amber-300'}>
                          {ver?.idDocumentUploaded ? 'Uploaded' : 'Missing'}
                        </span>
                      </div>
                      {ver?.idDocumentUrl ? (
                        <img
                          src={ver.idDocumentUrl}
                          alt="Uploaded ID proof"
                          className="w-full h-24 rounded-lg object-cover border border-[#FF4D97]/40"
                        />
                      ) : (
                        <div className="w-full h-24 rounded-lg bg-[#2E071D] border border-dashed border-[#FF4D97]/40 flex flex-col items-center justify-center text-center px-2">
                          <ShieldCheck
                            size={18}
                            className={ver?.idDocumentUploaded ? 'text-emerald-300 mb-1' : 'text-amber-300 mb-1'}
                          />
                          <span className="text-[10px] text-[#D9C9D0]">
                            {ver?.idDocumentUploaded
                              ? 'Verified metadata (no image file attached)'
                              : 'No ID image uploaded'}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Selfie Image / Status */}
                    <div className="rounded-xl bg-[#380923] border border-[#FF4D97]/40 p-2.5 space-y-2">
                      <div className="flex items-center justify-between text-[10.5px]">
                        <span className="font-bold text-white uppercase">Live Selfie</span>
                        <span className={ver?.selfieUploaded ? 'text-emerald-300 font-semibold' : 'text-amber-300'}>
                          {ver?.selfieUploaded ? 'Uploaded' : 'Missing'}
                        </span>
                      </div>
                      {ver?.selfieUrl || ver?.selfieUploaded ? (
                        <img
                          src={ver?.selfieUrl ?? creator.avatar}
                          alt="Creator selfie proof"
                          className="w-full h-24 rounded-lg object-cover object-top border border-[#FF4D97]/40"
                        />
                      ) : (
                        <div className="w-full h-24 rounded-lg bg-[#2E071D] border border-dashed border-[#FF4D97]/40 flex flex-col items-center justify-center text-center px-2">
                          <span className="text-[10px] text-[#D9C9D0]">No selfie captured yet</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Bank & Payout Details (Strictly from real payout records) */}
                {(() => {
                  const latestPayout = (state.payouts ?? []).find(
                    (p) => p.creatorId === creator.userId || p.creatorId === creator.id,
                  );
                  return (
                    <div className="rounded-2xl bg-[#2E071D] border border-[#FFC928]/40 p-3.5 space-y-1.5">
                      <p className="text-[11px] font-bold text-[#FFE36B] uppercase">Bank &amp; Payout Details</p>
                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div>
                          <span className="text-[#D9C9D0]">Account Holder:</span>{' '}
                          <span className="text-white font-semibold">{creator.name}</span>
                        </div>
                        <div>
                          <span className="text-[#D9C9D0]">Payout Method:</span>{' '}
                          <span className="text-white font-semibold">
                            {latestPayout?.method ?? 'Not submitted yet'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#D9C9D0]">UPI / Bank Dest:</span>{' '}
                          <span className="text-[#FFE36B] font-semibold">
                            {latestPayout?.destinationLabel ?? 'Not submitted yet'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[#D9C9D0]">Wallet Balance:</span>{' '}
                          <span className="text-[#FFC928] font-bold">{fmtInr(wallet?.earningsInrBalance ?? 0)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Uploaded Photos */}
                {creator.photos.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold text-[#FFE36B] uppercase">
                      Submitted Photos ({creator.photos.length})
                    </p>
                    <div className="grid grid-cols-4 gap-2">
                      {creator.photos.map((p) => (
                        <img
                          key={p.id}
                          src={p.url}
                          alt={p.caption ?? creator.name}
                          className="w-full h-16 rounded-xl object-cover object-top border border-[#FF4D97]/40"
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="px-5 py-3.5 border-t border-[#FF2D7A]/35 flex flex-wrap items-center gap-2 bg-[#2E071D]">
                <button
                  type="button"
                  disabled={status === 'verified'}
                  onClick={() => {
                    adminReviewFemaleProfile(creator.id, 'verified');
                    setViewingId(null);
                  }}
                  className="flex-1 min-w-[110px] py-2.5 rounded-full bg-emerald-500/25 border border-emerald-400/50 text-xs font-bold text-emerald-200 disabled:opacity-45 cursor-pointer"
                >
                  ✓ Approve
                </button>
                <button
                  type="button"
                  onClick={() => openReasonPrompt(creator.id, creator.name, 'reverification')}
                  className="flex-1 min-w-[125px] py-2.5 rounded-full bg-amber-500/25 border border-amber-400/50 text-xs font-bold text-[#FFE36B] cursor-pointer"
                >
                  ↻ Re-verification
                </button>
                <button
                  type="button"
                  disabled={status === 'rejected'}
                  onClick={() => openReasonPrompt(creator.id, creator.name, 'rejected')}
                  className="flex-1 min-w-[110px] py-2.5 rounded-full bg-rose-500/25 border border-rose-400/50 text-xs font-bold text-rose-200 disabled:opacity-45 cursor-pointer"
                >
                  ✕ Reject
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {reasonPrompt && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#1B0410]/75 backdrop-blur-md p-4">
          <div className="w-full max-w-md rounded-3xl mingle-panel-pink light-streak-top light-streak-bottom overflow-hidden">
            <div className="mingle-banner-silk flex items-center justify-between px-5 py-4 border-b border-[#FF2D7A]/40">
              <div>
                <h3 className="text-base font-bold text-white">
                  {reasonPrompt.action === 'reverification'
                    ? 'Send for Re-verification'
                    : 'Reject Profile'}
                </h3>
                <p className="text-xs text-[#F1DDE6]">{reasonPrompt.creatorName}</p>
              </div>
              <button
                type="button"
                onClick={() => setReasonPrompt(null)}
                className="p-1.5 rounded-full bg-white/10 text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <p className="text-xs text-[#D9C9D0]">
                Provide a clear reason — this will be shown to {reasonPrompt.creatorName} on her verification status screen.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Blurry ID document photo',
                  'Live selfie does not match ID',
                  'Incomplete bank / UPI details',
                  'ID expired or under 18',
                ].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setReasonText(preset)}
                    className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#2E071D] border border-[#FF4D97]/40 text-[#FFE36B] hover:border-[#FFC928] cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={reasonText}
                onChange={(e) => setReasonText(e.target.value)}
                placeholder="Enter reason for rejection or re-verification..."
                className="w-full rounded-xl bg-[#2E071D] border border-[#8A1A4C]/65 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-[#FFC928]"
              />
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setReasonPrompt(null)}
                  className="flex-1 py-2.5 rounded-full bg-white/10 text-xs font-semibold text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={submitReasonPrompt}
                  className="flex-1 py-2.5 rounded-full mingle-btn-pink text-xs font-bold text-white cursor-pointer"
                >
                  {reasonPrompt.action === 'reverification' ? 'Send for Re-verification' : 'Confirm Reject'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const AnnouncementsPage: React.FC = () => {
  const { state, adminSendAnnouncement, adminDeleteNotification } = useApp();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [targetRole, setTargetRole] = useState<'all' | 'male' | 'female'>('all');
  const [type, setType] = useState<'system' | 'live' | 'booking'>('system');
  const [roleFilter, setRoleFilter] = useState<'all' | 'male' | 'female'>('all');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return;
    adminSendAnnouncement({ title, body, targetRole, type });
    setTitle('');
    setBody('');
  };

  const visible = state.notifications.filter((n) =>
    roleFilter === 'all' ? true : n.role === roleFilter
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-white flex items-center gap-2">
          <Bell size={22} className="text-amber-300" /> Announcements &amp; Notifications
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Broadcast live notifications to male customers, female creators, or everyone on Mingle.
        </p>
      </div>

      <form
        onSubmit={submit}
        className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-5 space-y-4"
      >
        <div className="text-base font-bold text-white">Send New Announcement</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Announcement title (e.g. Weekend Bonus!)"
            required
            className="sm:col-span-2 rounded-xl bg-[#2E071D] border border-[#8A1A4C]/55 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#FF3D8B]"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value as 'all' | 'male' | 'female')}
              className="rounded-xl bg-[#2E071D] border border-[#8A1A4C]/55 px-3 py-2.5 text-xs text-white focus:outline-none"
            >
              <option value="all">Everyone</option>
              <option value="male">Male Only</option>
              <option value="female">Female Only</option>
            </select>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as 'system' | 'live' | 'booking')}
              className="rounded-xl bg-[#2E071D] border border-[#8A1A4C]/55 px-3 py-2.5 text-xs text-white focus:outline-none"
            >
              <option value="system">System</option>
              <option value="live">Live Event</option>
              <option value="booking">Booking</option>
            </select>
          </div>
        </div>
        <textarea
          rows={2}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Message body shown in users' Notifications bell…"
          required
          className="w-full rounded-xl bg-[#2E071D] border border-[#8A1A4C]/55 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#FF3D8B]"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-[#FF3D8B] to-[#C8004F] hover:opacity-90 cursor-pointer shadow-[0_0_20px_rgba(255,20,105,0.35)]"
        >
          <Send size={15} /> Send Announcement
        </button>
      </form>

      <div className="space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="text-sm font-bold text-white">Sent Notifications ({visible.length})</div>
          <div className="flex items-center gap-2">
            {(['all', 'male', 'female'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold capitalize border cursor-pointer ${
                  roleFilter === r
                    ? 'bg-gradient-to-r from-[#FF3D8B] to-[#C8004F] text-white border-pink-400'
                    : 'bg-white/5 text-slate-300 border-white/10'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-[22px] sm:rounded-3xl overflow-hidden">
          <div className="overflow-x-auto bg-[#2E071D]/65">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#4B0B2E]/90 text-[#FFE36B] text-[11px] sm:text-xs font-bold border-b border-[#FF4D97]/35">
                  <th className="px-3 py-2.5 uppercase">Title</th>
                  <th className="px-3 py-2.5 uppercase">Message</th>
                  <th className="px-3 py-2.5 uppercase">Target</th>
                  <th className="px-3 py-2.5 uppercase">Type</th>
                  <th className="px-3 py-2.5 uppercase">Time</th>
                  <th className="px-3 py-2.5 uppercase text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#FF2D7A]/20">
                {visible.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-xs text-[#D9C9D0]">
                      No notifications sent yet.
                    </td>
                  </tr>
                ) : (
                  visible.map((n) => (
                    <tr key={n.id} className="hover:bg-[#FF1469]/10">
                      <td className="px-3 py-2.5 text-xs font-bold text-white whitespace-nowrap">{n.title}</td>
                      <td className="px-3 py-2.5 text-xs text-[#F1DDE6] max-w-[220px] truncate">{n.body}</td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <Badge value={n.role} tone={n.role === 'female' ? 'pink' : 'blue'} />
                      </td>
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <Badge value={n.type} tone="gold" />
                      </td>
                      <td className="px-3 py-2.5 text-[11px] text-[#D9C9D0] whitespace-nowrap">{n.timeLabel}</td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          aria-label="Delete notification"
                          onClick={() => adminDeleteNotification(n.id)}
                          className="p-1.5 rounded-full text-rose-300 bg-rose-500/15 hover:bg-rose-500/25 cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
