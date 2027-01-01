import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Download,
  Eye,
  FileSpreadsheet,
  MessageCircle,
  Phone,
  Search,
  Shuffle,
  Star,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ChatThread } from '../models/types';
import { Avatar, Badge, DateTimeCell, fmtDate, fmtInr } from './ui';

function downloadCsv(filename: string, headers: string[], rows: (string | number | boolean | undefined)[][]) {
  const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/* -------------------------------------------------------------------------- */
/*  1. Calls, Chat Sessions & Random Match Settings (Jod A19–A25)             */
/* -------------------------------------------------------------------------- */

export const CallsAndChatsPage: React.FC = () => {
  const { state, adminUpdateRandomConnectConfig } = useApp();
  const [callFilter, setCallFilter] = useState<'all' | 'voice' | 'video'>('all');
  const [query, setQuery] = useState('');
  const [openChat, setOpenChat] = useState<ChatThread | null>(null);
  const rcCfg = state.randomConnectConfig ?? { enabled: true, allowText: true, allowAudio: true, allowVideo: true };

  const filteredCalls = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (state.callHistory ?? []).filter((c) => {
      if (callFilter !== 'all' && c.type !== callFilter) return false;
      if (!q) return true;
      return c.creatorName.toLowerCase().includes(q) || c.type.toLowerCase().includes(q);
    });
  }, [state.callHistory, callFilter, query]);

  const filteredChats = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (state.chats ?? []).filter(
      (c) =>
        !q ||
        c.creatorName.toLowerCase().includes(q) ||
        c.lastMessage.toLowerCase().includes(q),
    );
  }, [state.chats, query]);

  return (
    <div className="space-y-6">
      {/* Top KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#F1DDE6]">Total Logged Calls</p>
          <p className="text-2xl font-extrabold text-white mt-1">{(state.callHistory ?? []).length}</p>
          <p className="text-[11px] text-[#FF8BB3] mt-1">Included in Subscription</p>
        </div>
        <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#FFE36B]">Active Chat Threads</p>
          <p className="text-2xl font-extrabold text-white mt-1">{(state.chats ?? []).length}</p>
          <p className="text-[11px] text-[#FFC928] mt-1">
            {(state.chats ?? []).reduce((s, c) => s + c.messages.length, 0)} messages stored
          </p>
        </div>
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#F1DDE6] flex items-center gap-1.5">
            <Shuffle size={13} className="text-[#FF4F93]" /> Billing Model
          </p>
          <p className="text-lg font-extrabold text-[#FFE36B] mt-1">Subscription Plans</p>
          <p className="text-[11px] text-[#D9C9D0] mt-0.5">0 coins/min for calls, chats &amp; live</p>
        </div>
      </div>

      {/* Random Connect Controls */}
      <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-[#FFE36B] flex items-center gap-1.5">
            <Shuffle size={14} className="text-[#FF4F93]" /> Random Connect Controls
          </p>
          <p className="text-[11px] text-[#D9C9D0]">
            Enable or restrict Text, Audio, and Video random matching in the Male App.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: 'enabled', label: 'Random Connect' },
              { key: 'allowText', label: 'Text' },
              { key: 'allowAudio', label: 'Audio' },
              { key: 'allowVideo', label: 'Video' },
            ] as const
          ).map((item) => {
            const on = rcCfg[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() =>
                  adminUpdateRandomConnectConfig({ ...rcCfg, [item.key]: !on })
                }
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold border cursor-pointer transition ${
                  on
                    ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/45'
                    : 'bg-[#2E071D] text-[#D9C9D0] border-[#FF2D7A]/40'
                }`}
              >
                {item.label}: {on ? 'ON' : 'OFF'}
              </button>
            );
          })}
        </div>
      </div>

      {/* Search & Filter */}
      <div className="mingle-panel-pink light-streak-top rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#FF6B9D]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search creator, call type, or chat message..."
            className="w-full rounded-xl bg-[#2E071D] border border-[#FF2D7A]/50 pl-9 pr-3 py-2 text-xs text-white placeholder:text-[#9E8892] focus:outline-none focus:border-[#FFC928]"
          />
        </div>
        <div className="flex items-center gap-2">
          {(['all', 'voice', 'video'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setCallFilter(t)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold capitalize cursor-pointer transition ${
                callFilter === t
                  ? 'mingle-chip-active text-white'
                  : 'mingle-chip-idle text-[#D9C9D0]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* Audio & Video Call Records */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-[22px] sm:rounded-3xl p-3 sm:p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Phone size={16} className="text-[#FFC928]" /> Audio &amp; Video Call Records ({filteredCalls.length})
          </h2>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-[#FF4D97]/40 bg-[#2E071D]/90">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#4B0B2E]/90 text-[#FFE36B] text-[11px] font-bold uppercase tracking-wider border-b border-[#FF4D97]/35">
                <th className="px-2.5 py-2.5 sm:px-4 sm:py-3 whitespace-nowrap">Creator</th>
                <th className="px-2.5 py-2.5 sm:px-4 sm:py-3 whitespace-nowrap">Mode</th>
                <th className="px-2.5 py-2.5 sm:px-4 sm:py-3 whitespace-nowrap">Duration</th>
                <th className="px-2.5 py-2.5 sm:px-4 sm:py-3 whitespace-nowrap">Coins Spent</th>
                <th className="px-2.5 py-2.5 sm:px-4 sm:py-3 whitespace-nowrap">Status</th>
                <th className="px-2.5 py-2.5 sm:px-4 sm:py-3 whitespace-nowrap">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D7A]/20">
              {filteredCalls.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#9E8892]">
                    No call records found.
                  </td>
                </tr>
              ) : (
                filteredCalls.map((call) => (
                  <tr key={call.id} className="hover:bg-[#FF1469]/5">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-2.5">
                        <Avatar src={call.creatorAvatar} name={call.creatorName} size={32} />
                        <span className="font-semibold text-white">{call.creatorName}</span>
                      </div>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="inline-flex items-center gap-1 text-white capitalize">
                        {call.type === 'video' ? (
                          <Video size={13} className="text-[#FF4F93]" />
                        ) : (
                          <Phone size={13} className="text-[#FFC928]" />
                        )}
                        {call.type}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-[#E6D6DD]">
                      {Math.floor(call.durationSec / 60)}m {call.durationSec % 60}s
                    </td>
                    <td className="py-3 pr-4 font-bold text-[#FFC928]">{call.coinsSpent} coins</td>
                    <td className="py-3 pr-4">
                      <Badge value={call.status} />
                    </td>
                    <td className="py-3 text-[#D9C9D0]">{fmtDate(call.timestamp)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Chat Sessions */}
      <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-5 space-y-4">
        <h2 className="text-sm font-bold text-[#FFE36B] flex items-center gap-2">
          <MessageCircle size={16} className="text-[#FF4F93]" /> Chat Sessions ({filteredChats.length})
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredChats.map((chat) => (
            <div
              key={chat.id}
              className="rounded-xl bg-[#2E071D]/90 border border-[#FF2D7A]/40 p-3.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Avatar src={chat.creatorAvatar} name={chat.creatorName} size={38} />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{chat.creatorName}</p>
                  <p className="text-[11px] text-[#D9C9D0] truncate">{chat.lastMessage}</p>
                  <p className="text-[10px] text-[#FFC928] mt-0.5">
                    {chat.messages.length} messages • {chat.lastTimestamp}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpenChat(chat)}
                className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FF1469]/20 border border-[#FF2D7A]/60 text-[11px] font-bold text-white hover:bg-[#FF1469]/35 cursor-pointer"
              >
                <Eye size={12} /> Inspect
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Chat Transcript Modal */}
      {openChat && (
        <div className="fixed inset-0 z-50 bg-[#1B0410]/65 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-lg mingle-panel-pink light-streak-top light-streak-bottom rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#FF2D7A]/30 pb-3">
              <div className="flex items-center gap-2.5">
                <Avatar src={openChat.creatorAvatar} name={openChat.creatorName} size={34} />
                <div>
                  <h3 className="text-sm font-bold text-white">{openChat.creatorName}</h3>
                  <p className="text-[11px] text-[#FFC928]">{openChat.messages.length} messages</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpenChat(null)}
                className="p-1.5 rounded-lg bg-white/10 text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
              {openChat.messages.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl px-3 py-2 text-xs ${
                    m.sender === 'male'
                      ? 'bg-[#2B0819] border border-[#FF2D7A]/40 text-white ml-8'
                      : 'bg-[#2E071D] border border-[#FFC928]/35 text-[#F1DDE6] mr-8'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] text-[#FFC928] mb-0.5">
                    <span className="font-bold uppercase">{m.sender}</span>
                    <span>{m.timestamp}</span>
                  </div>
                  <p>{m.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  2. Creator Leaderboard & Onboarding/KYC Funnel (Jod A73, A74)             */
/* -------------------------------------------------------------------------- */

export const LeaderboardAndFunnelPage: React.FC = () => {
  const { state } = useApp();
  const [sortBy, setSortBy] = useState<'earnings' | 'rating' | 'followers'>('earnings');

  const creatorEarningsMap = useMemo(() => {
    const map: Record<string, number> = {};
    state.creatorTransactions
      .filter((t) => t.direction === 'credit')
      .forEach((t) => {
        map[t.userId] = (map[t.userId] ?? 0) + t.amountInr;
      });
    return map;
  }, [state.creatorTransactions]);

  const funnel = useMemo(() => {
    const males = state.registeredUsers.filter((u) => u.role === 'male');
    const totalMales = males.length;
    const paidSubs = males.filter((u) => u.planTier !== 'free').length;
    const totalCreators = state.creators.length;
    const verifiedCreators = state.creators.filter(
      (c) => (state.verifications[c.userId]?.status ?? (c.verified ? 'verified' : 'pending')) === 'verified',
    ).length;
    const pendingCreators = state.creators.filter(
      (c) => (state.verifications[c.userId]?.status ?? (c.verified ? 'verified' : 'pending')) === 'pending',
    ).length;
    return { totalMales, paidSubs, totalCreators, verifiedCreators, pendingCreators };
  }, [state.registeredUsers, state.creators, state.verifications]);

  const rankedCreators = useMemo(() => {
    return [...state.creators]
      .map((c) => ({
        ...c,
        earnedInr:
          (creatorEarningsMap[c.userId] ?? 0) +
          (creatorEarningsMap[c.id] ?? 0) +
          (state.wallets[c.userId]?.earningsInrBalance ?? 0),
      }))
      .sort((a, b) => {
        if (sortBy === 'rating') return b.rating - a.rating;
        if (sortBy === 'followers') return b.followersCount - a.followersCount;
        return b.earnedInr - a.earnedInr;
      });
  }, [state.creators, state.wallets, creatorEarningsMap, sortBy]);

  return (
    <div className="space-y-6">
      {/* Onboarding & KYC Funnel */}
      <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <Users size={18} className="text-[#FFC928]" />
          <div>
            <h2 className="text-sm font-bold text-white">Onboarding &amp; KYC Funnel</h2>
            <p className="text-xs text-[#D9C9D0]">
              Real-time conversion across Male Subscriptions and Female Creator Verifications.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[
            { label: 'Male Members', val: funnel.totalMales, tone: 'text-white' },
            { label: 'Paid VIP Subs', val: funnel.paidSubs, tone: 'text-[#FFC928]' },
            { label: 'Female Creators', val: funnel.totalCreators, tone: 'text-[#FF8BB3]' },
            { label: 'Verified KYC', val: funnel.verifiedCreators, tone: 'text-emerald-300' },
            { label: 'Pending KYC', val: funnel.pendingCreators, tone: 'text-amber-300' },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl bg-[#2E071D]/90 border border-[#FF2D7A]/40 p-3 text-center"
            >
              <p className={`text-xl font-extrabold ${item.tone}`}>{item.val}</p>
              <p className="text-[11px] text-[#D9C9D0] mt-0.5">{item.label}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Creator Leaderboard */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Award size={18} className="text-[#FFC928]" />
            <div>
              <h2 className="text-sm font-bold text-white">Creator Leaderboard</h2>
              <p className="text-xs text-[#D9C9D0]">
                Top-performing verified creators ranked by earnings, rating, or followers.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {(['earnings', 'rating', 'followers'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSortBy(s)}
                className={`px-3 py-1 rounded-full text-xs font-bold capitalize cursor-pointer ${
                  sortBy === s ? 'mingle-chip-active text-white' : 'mingle-chip-idle text-[#D9C9D0]'
                }`}
              >
                Top {s}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          {rankedCreators.map((c, idx) => (
            <div
              key={c.id}
              className="rounded-xl bg-[#2E071D]/90 border border-[#FF2D7A]/40 p-3.5 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-7 h-7 rounded-full bg-gradient-to-b from-[#FFE36B] to-[#E89600] text-[#380923] font-extrabold text-xs flex items-center justify-center shrink-0">
                  #{idx + 1}
                </span>
                <Avatar src={c.avatar} name={c.name} size={40} />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white truncate">{c.name}</span>
                    <Badge value={c.status} />
                  </div>
                  <p className="text-[11px] text-[#D9C9D0] flex items-center gap-2 mt-0.5">
                    <span className="inline-flex items-center gap-0.5 text-[#FFE36B]">
                      <Star size={11} fill="#FFC928" className="text-[#FFC928]" /> {c.rating}
                    </span>
                    <span>• {c.followersCount.toLocaleString()} followers</span>
                    <span>• {c.city}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="text-sm font-extrabold text-[#FFC928] tabular-nums">
                  {fmtInr(c.earnedInr)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  3. Reports & CSV Exports + Audit Activity Log (Jod A65 & A69)             */
/* -------------------------------------------------------------------------- */

export const AuditAndExportsPage: React.FC = () => {
  const { state } = useApp();
  const [filter, setFilter] = useState<'all' | 'finance' | 'safety' | 'users'>('all');

  const auditEvents = useMemo(() => {
    const events: { id: string; group: 'finance' | 'safety' | 'users'; title: string; detail: string; status: string; date: string }[] = [];

    if (state.auditLogs && state.auditLogs.length > 0) {
      state.auditLogs.forEach((a) => {
        const group: 'finance' | 'safety' | 'users' =
          a.entity === 'Payout' || a.entity === 'Plan' || a.entity === 'CoinPack'
            ? 'finance'
            : a.entity === 'Report' || a.entity === 'SupportTicket' || a.entity === 'Block'
              ? 'safety'
              : 'users';
        events.push({
          id: a.id,
          group,
          title: `${a.action.replace(/_/g, ' ')} — ${a.entity}`,
          detail: `${a.actorName}${a.entityId ? ` (${a.entityId})` : ''}`,
          status: 'logged',
          date: a.createdAt,
        });
      });
      return events.filter((e) => filter === 'all' || e.group === filter);
    }

    state.payouts.forEach((p) => {
      events.push({
        id: `aud-p-${p.id}`,
        group: 'finance',
        title: `Withdrawal ${p.status} — ${p.creatorName ?? p.creatorId}`,
        detail: `${fmtInr(p.amountInr)} via ${p.destination ?? p.destinationLabel ?? p.method}`,
        status: p.status,
        date: p.dateLabel ?? p.requestedAt ?? p.createdAt,
      });
    });

    state.reports.forEach((r) => {
      events.push({
        id: `aud-r-${r.id}`,
        group: 'safety',
        title: `Safety Report (${r.context}) — ${r.targetName}`,
        detail: r.reason,
        status: r.status ?? 'open',
        date: r.createdAt,
      });
    });

    state.supportTickets.forEach((t) => {
      events.push({
        id: `aud-t-${t.id}`,
        group: 'safety',
        title: `Support Ticket — ${t.subject}`,
        detail: `${t.userName} (${t.category})`,
        status: t.status,
        date: t.createdAt,
      });
    });

    Object.values(state.verifications).forEach((v) => {
      events.push({
        id: `aud-v-${v.userId}`,
        group: 'users',
        title: `18+ KYC Verification — ${v.userId}`,
        detail: v.idDocumentType,
        status: v.status,
        date: v.submittedAt,
      });
    });

    return events.filter((e) => filter === 'all' || e.group === filter);
  }, [state.payouts, state.reports, state.supportTickets, state.verifications, filter]);

  const maleUsers = state.registeredUsers.filter((u) => u.role === 'male');

  const exportItems = [
    {
      title: 'Female Creators Directory',
      count: state.creators.length,
      action: () =>
        downloadCsv(
          'mingle-creators.csv',
          ['ID', 'Name', 'Age', 'City', 'Verified', 'Status', 'Rating', 'Wallet INR'],
          state.creators.map((c) => [
            c.id,
            c.name,
            c.age,
            c.city,
            c.verified,
            c.status,
            c.rating,
            state.wallets[c.userId]?.earningsInrBalance ?? 0,
          ]),
        ),
    },
    {
      title: 'Male Customers Directory',
      count: maleUsers.length,
      action: () =>
        downloadCsv(
          'mingle-males.csv',
          ['ID', 'Name', 'Email', 'City', 'Plan', 'Coins', 'Verified'],
          maleUsers.map((u) => [
            u.id,
            u.fullName,
            u.email,
            u.city,
            u.planTier,
            state.wallets[u.id]?.coinsBalance ?? 0,
            u.verified,
          ]),
        ),
    },
    {
      title: 'Withdrawals & Payouts',
      count: state.payouts.length,
      action: () =>
        downloadCsv(
          'mingle-payouts.csv',
          ['ID', 'Creator', 'Amount INR', 'Destination', 'Status', 'Requested At'],
          state.payouts.map((p) => [
            p.id,
            p.creatorName ?? p.creatorId,
            p.amountInr,
            p.destination ?? p.destinationLabel ?? p.method,
            p.status,
            p.dateLabel ?? p.requestedAt ?? p.createdAt,
          ]),
        ),
    },
    {
      title: 'Transactions Ledger',
      count: state.memberTransactions.length + state.creatorTransactions.length,
      action: () =>
        downloadCsv(
          'mingle-transactions.csv',
          ['ID', 'Title', 'Category', 'Direction', 'Amount INR', 'Coins', 'Status', 'Date'],
          [...state.memberTransactions, ...state.creatorTransactions].map((t) => [
            t.id,
            t.title,
            t.category,
            t.direction,
            t.amountInr,
            t.coins,
            t.status,
            t.createdAt,
          ]),
        ),
    },
    {
      title: 'Bookings & Private Meets',
      count: state.bookings.length,
      action: () =>
        downloadCsv(
          'mingle-bookings.csv',
          ['ID', 'Member', 'Creator', 'Session Type', 'Date', 'Price INR', 'Status'],
          state.bookings.map((b) => [b.id, b.memberName, b.creatorName, b.sessionType, b.dateLabel, b.priceInr, b.status]),
        ),
    },
    {
      title: 'Support Tickets',
      count: state.supportTickets.length,
      action: () =>
        downloadCsv(
          'mingle-support-tickets.csv',
          ['ID', 'User', 'Role', 'Category', 'Subject', 'Status', 'Created At'],
          state.supportTickets.map((t) => [t.id, t.userName, t.userRole, t.category, t.subject, t.status, t.createdAt]),
        ),
    },
    {
      title: 'Live Streams',
      count: state.liveSessions.length,
      action: () =>
        downloadCsv(
          'mingle-live-streams.csv',
          ['ID', 'Host', 'Title', 'Category', 'Viewers', 'Gifts', 'Earnings INR', 'Live'],
          state.liveSessions.map((l) => [l.id, l.hostName, l.title, l.category, l.viewersCount, l.giftsCount, l.earningsInr, l.isLive]),
        ),
    },
    {
      title: 'Group Rooms',
      count: state.groupRooms.length,
      action: () =>
        downloadCsv(
          'mingle-group-rooms.csv',
          ['ID', 'Title', 'Host', 'Mode', 'Topic', 'Entry Coins', 'Participants', 'Status'],
          state.groupRooms.map((g) => [
            g.id,
            g.title,
            g.hostName,
            g.mode,
            g.category ?? g.topic ?? 'General',
            g.coinsPerMin ?? g.entryCoins ?? 0,
            g.participantsCount ?? g.participants ?? 0,
            g.isLive ? 'live' : (g.status ?? 'ended'),
          ]),
        ),
    },
    {
      title: 'Safety Reports & Blocks',
      count: state.reports.length + state.blocks.length,
      action: () =>
        downloadCsv(
          'mingle-safety-reports.csv',
          ['ID', 'Target', 'Context', 'Reason', 'Status', 'Created At'],
          state.reports.map((r) => [r.id, r.targetName, r.context, r.reason, r.status ?? 'open', r.createdAt]),
        ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* CSV Exports */}
      <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2.5">
          <FileSpreadsheet size={18} className="text-[#FFC928]" />
          <div>
            <h2 className="text-sm font-bold text-white">Reports &amp; CSV Exports</h2>
            <p className="text-xs text-[#D9C9D0]">
              Download live platform datasets for accounting, KYC audits, and operations.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-[#FF4D97]/40 bg-[#2E071D]/90">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#4B0B2E]/90 text-[#FFE36B] text-[11px] font-bold border-b border-[#FF4D97]/35">
                <th className="px-3 py-2.5 uppercase">Dataset</th>
                <th className="px-3 py-2.5 uppercase">Records</th>
                <th className="px-3 py-2.5 uppercase text-right">Export</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D7A]/20">
              {exportItems.map((item) => (
                <tr key={item.title} className="hover:bg-[#FF1469]/10">
                  <td className="px-3 py-2.5 text-xs font-bold text-white whitespace-nowrap">{item.title}</td>
                  <td className="px-3 py-2.5 text-xs font-semibold text-[#FFC928] whitespace-nowrap">{item.count}</td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={item.action}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full mingle-btn-pink text-[11px] font-bold text-white cursor-pointer"
                    >
                      <Download size={12} /> CSV
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Audit Activity Log */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Activity size={18} className="text-[#FF4F93]" />
            <div>
              <h2 className="text-sm font-bold text-white">Audit Activity Log ({auditEvents.length})</h2>
              <p className="text-xs text-[#D9C9D0]">
                Chronological trail of payouts, KYC approvals, safety reports, and tickets.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {(['all', 'finance', 'safety', 'users'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-full text-xs font-bold capitalize cursor-pointer ${
                  filter === f ? 'mingle-chip-active text-white' : 'mingle-chip-idle text-[#D9C9D0]'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#FF4D97]/40 bg-[#2E071D]/90">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#4B0B2E]/90 text-[#FFE36B] text-[11px] font-bold border-b border-[#FF4D97]/35">
                <th className="px-3 py-2.5 uppercase">Event</th>
                <th className="px-3 py-2.5 uppercase">Details</th>
                <th className="px-3 py-2.5 uppercase">Status</th>
                <th className="px-3 py-2.5 uppercase">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D7A]/20">
              {auditEvents.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-10 text-center text-xs text-[#D9C9D0]">
                    No audit events recorded yet.
                  </td>
                </tr>
              ) : (
                auditEvents.map((ev) => (
                  <tr key={ev.id} className="hover:bg-[#FF1469]/10">
                    <td className="px-3 py-2.5 text-xs font-bold text-white whitespace-nowrap">{ev.title}</td>
                    <td className="px-3 py-2.5 text-xs text-[#D9C9D0] max-w-[240px] truncate">{ev.detail}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <Badge value={ev.status} />
                    </td>
                    <td className="px-3 py-2.5 text-[11px] text-[#D9C9D0]">
                      <DateTimeCell iso={ev.date} />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  4A. Gift Transactions Log (Shown inside Virtual Gifts page)               */
/* -------------------------------------------------------------------------- */

export const GiftTransactionsLog: React.FC = () => {
  const { state } = useApp();

  const giftTxs = useMemo(() => {
    return [...(state.creatorTransactions ?? []), ...(state.memberTransactions ?? [])]
      .filter((t) => t.category === 'fan_gifts')
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [state.creatorTransactions, state.memberTransactions]);

  const totalGiftValue = giftTxs.reduce((s, t) => s + t.amountInr, 0);

  return (
    <div className="space-y-4 mt-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#F1DDE6]">Gift Catalog Items</p>
          <p className="text-2xl font-extrabold text-white mt-1">{(state.gifts ?? []).length}</p>
          <p className="text-[11px] text-[#FF8BB3] mt-1">Active virtual gifts</p>
        </div>
        <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#FFE36B]">Total Gift Transfers</p>
          <p className="text-2xl font-extrabold text-white mt-1">{giftTxs.length}</p>
          <p className="text-[11px] text-[#FFC928] mt-1">Completed gift logs</p>
        </div>
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#F1DDE6]">Total Gift Volume</p>
          <p className="text-2xl font-extrabold text-[#FFE36B] mt-1">{fmtInr(totalGiftValue)}</p>
          <p className="text-[11px] text-[#D9C9D0] mt-1">Across member & creator logs</p>
        </div>
      </div>

      <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-5 space-y-3">
        <div>
          <h2 className="text-sm font-bold text-[#FFE36B]">Gift Transactions Log ({giftTxs.length})</h2>
          <p className="text-xs text-[#D9C9D0]">
            Real-time log of virtual gifts sent by members to female creators.
          </p>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-[#FF4D97]/40 bg-[#2E071D]/90">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#4B0B2E]/90 text-[#FFE36B] text-[11px] font-bold border-b border-[#FF4D97]/35">
                <th className="px-3 py-2.5 uppercase">Title</th>
                <th className="px-3 py-2.5 uppercase">Details</th>
                <th className="px-3 py-2.5 uppercase">Date</th>
                <th className="px-3 py-2.5 uppercase text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D7A]/20">
              {giftTxs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-xs text-[#D9C9D0]">
                    No gift transactions recorded yet.
                  </td>
                </tr>
              ) : (
                giftTxs.map((t) => (
                  <tr key={`${t.userId}-${t.id}`} className="hover:bg-[#FF1469]/10">
                    <td className="px-3 py-2.5 text-xs font-bold text-white whitespace-nowrap">{t.title}</td>
                    <td className="px-3 py-2.5 text-xs text-[#D9C9D0] whitespace-nowrap">{t.counterpartyName ?? t.details}</td>
                    <td className="px-3 py-2.5 text-[11px] text-[#D9C9D0]"><DateTimeCell iso={t.createdAt} label={t.dateLabel} /></td>
                    <td className="px-3 py-2.5 text-xs font-extrabold text-[#FFC928] text-right whitespace-nowrap">{fmtInr(t.amountInr)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  4B. Creator Ratings Moderation (Dedicated Page)                           */
/* -------------------------------------------------------------------------- */

export const RatingsAndGiftsLogPage: React.FC = () => {
  const { state, adminUpsertCreator } = useApp();
  const creators = state.creators ?? [];
  const totalReviews = creators.reduce((s, c) => s + c.ratingsCount, 0);
  const topCreator = [...creators].sort((a, b) => b.rating - a.rating)[0];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold text-white flex items-center gap-2">
          <Star size={22} className="text-[#FFC928]" fill="#FFC928" /> Creator Ratings
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Review and moderate female creator star ratings submitted by members.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#F1DDE6]">Avg Creator Rating</p>
          <p className="text-2xl font-extrabold text-[#FFE36B] mt-1">
            {(
              creators.reduce((s, c) => s + c.rating, 0) /
              Math.max(1, creators.length)
            ).toFixed(2)}{' '}
            ★
          </p>
          <p className="text-[11px] text-[#D9C9D0] mt-1">
            Across {creators.length} creators
          </p>
        </div>
        <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#FFE36B]">Total Member Reviews</p>
          <p className="text-2xl font-extrabold text-white mt-1">{totalReviews.toLocaleString()}</p>
          <p className="text-[11px] text-[#FFC928] mt-1">Verified session ratings</p>
        </div>
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#F1DDE6]">Top Rated Creator</p>
          <p className="text-2xl font-extrabold text-white mt-1">
            {topCreator ? topCreator.name : '—'}
          </p>
          <p className="text-[11px] text-[#FF8BB3] mt-1">
            {topCreator ? `★ ${topCreator.rating.toFixed(1)} (${topCreator.ratingsCount} reviews)` : 'No ratings yet'}
          </p>
        </div>
      </div>

      {/* Creator Ratings Moderation */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-5 space-y-4">
        <div>
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Star size={16} className="text-[#FFC928]" fill="#FFC928" /> Creator Ratings Moderation
          </h3>
          <p className="text-xs text-[#D9C9D0]">
            Adjust creator star scores if spam or suspicious reviews are detected.
          </p>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-[#FF4D97]/40 bg-[#2E071D]/90">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#4B0B2E]/90 text-[#FFE36B] text-[11px] font-bold border-b border-[#FF4D97]/35">
                <th className="px-3 py-2.5 uppercase">Creator</th>
                <th className="px-3 py-2.5 uppercase">City</th>
                <th className="px-3 py-2.5 uppercase">Rating</th>
                <th className="px-3 py-2.5 uppercase">Reviews</th>
                <th className="px-3 py-2.5 uppercase text-right">Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D7A]/20">
              {creators.map((c) => (
                <tr key={c.id} className="hover:bg-[#FF1469]/10">
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <div className="flex items-center gap-2.5">
                      <Avatar src={c.avatar} name={c.name} size={32} />
                      <span className="text-xs font-bold text-white">{c.name}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-xs text-[#D9C9D0] whitespace-nowrap">{c.city}</td>
                  <td className="px-3 py-2.5 text-xs font-bold text-[#FFE36B] whitespace-nowrap">
                    ★ {c.rating.toFixed(1)}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-[#D9C9D0] whitespace-nowrap">
                    {c.ratingsCount.toLocaleString()}
                  </td>
                  <td className="px-3 py-2.5 text-center whitespace-nowrap">
                    <select
                      aria-label={`Adjust rating for ${c.name}`}
                      value=""
                      onChange={(e) => {
                        const delta = Number(e.target.value);
                        if (!Number.isNaN(delta) && delta !== 0) {
                          adminUpsertCreator({
                            ...c,
                            rating: Math.max(1, Math.min(5, Number((c.rating + delta).toFixed(1)))),
                          });
                        }
                      }}
                      className="w-[98px] rounded-full bg-[#240614] border border-[#FF4D97]/55 px-2.5 py-1.5 text-[11px] font-bold text-[#FFE36B] focus:outline-none focus:border-[#FFC928] cursor-pointer"
                    >
                      <option value="">Adjust ▾</option>
                      <option value="0.1">+0.1 ★</option>
                      <option value="0.5">+0.5 ★</option>
                      <option value="-0.1">-0.1 ★</option>
                      <option value="-0.5">-0.5 ★</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  5. Suspended & Restricted Accounts (Jod A11)                              */
/* -------------------------------------------------------------------------- */

export const SuspendedAccountsPage: React.FC = () => {
  const { state, adminUpsertUser, adminUpsertCreator } = useApp();
  const [query, setQuery] = useState('');

  const creators = (state.creators ?? []).filter(
    (c) => !query.trim() || c.name.toLowerCase().includes(query.toLowerCase()) || c.city.toLowerCase().includes(query.toLowerCase()),
  );
  const males = (state.registeredUsers ?? []).filter(
    (u) =>
      u.role === 'male' &&
      (!query.trim() ||
        u.fullName.toLowerCase().includes(query.toLowerCase()) ||
        u.email.toLowerCase().includes(query.toLowerCase())),
  );

  return (
    <div className="space-y-6">
      <div className="mingle-panel-pink light-streak-top rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-white">Account Restrictions &amp; Suspensions</h2>
          <p className="text-xs text-[#D9C9D0]">
            Temporarily restrict or restore Male Customer and Female Creator accounts.
          </p>
        </div>
        <div className="relative min-w-[220px] flex-1 sm:flex-initial">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#FF6B9D]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search member or creator..."
            className="w-full rounded-xl bg-[#2E071D] border border-[#FF4D97]/50 pl-8 pr-3 py-2 text-xs text-white focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Female Creators */}
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-white">Female Creators ({creators.length})</h3>
          <div className="space-y-2.5">
            {creators.map((c) => {
              const suspended = c.status === 'offline';
              return (
                <div
                  key={c.id}
                  className="rounded-xl bg-[#2E071D]/90 border border-[#FF2D7A]/35 p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar src={c.avatar} name={c.name} size={34} />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{c.name}</p>
                      <p className="text-[10.5px] text-[#D9C9D0]">{c.city}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge value={c.status} />
                    <button
                      type="button"
                      onClick={() =>
                        adminUpsertCreator({
                          ...c,
                          status: suspended ? 'online' : 'offline',
                        })
                      }
                      className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                        suspended
                          ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40'
                          : 'bg-rose-500/20 text-rose-200 border border-rose-500/40'
                      }`}
                    >
                      {suspended ? 'Restore' : 'Restrict'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Male Customers */}
        <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-[#FFE36B]">Male Customers ({males.length})</h3>
          <div className="space-y-2.5">
            {males.map((u) => {
              const restricted = u.verificationStatus === 'rejected';
              return (
                <div
                  key={u.id}
                  className="rounded-xl bg-[#2E071D]/90 border border-[#FF2D7A]/35 p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar src={u.avatar} name={u.fullName} size={34} />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-white truncate">{u.fullName}</p>
                      <p className="text-[10.5px] text-[#D9C9D0] truncate">{u.email}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge value={u.verificationStatus} />
                    <button
                      type="button"
                      onClick={() =>
                        adminUpsertUser({
                          ...u,
                          verificationStatus: restricted ? 'verified' : 'rejected',
                          verified: restricted,
                        })
                      }
                      className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                        restricted
                          ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/40'
                          : 'bg-rose-500/20 text-rose-200 border border-rose-500/40'
                      }`}
                    >
                      {restricted ? 'Restore' : 'Suspend'}
                    </button>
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
/*  6. Meet-Up Profiles & Availability Oversight                              */
/* -------------------------------------------------------------------------- */

export const MeetupsOpsPage: React.FC = () => {
  const { state, adminUpsertCreator } = useApp();
  const [priceDrafts, setPriceDrafts] = useState<Record<string, number>>({});
  const creators = state.creators ?? [];

  const activeCount = creators.filter((c) => c.fanRoomActivated).length;
  const totalMeetBookings = (state.bookings ?? []).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#F1DDE6]">Activated Meet-Up Profiles</p>
          <p className="text-2xl font-extrabold text-white mt-1">
            {activeCount} / {creators.length}
          </p>
        </div>
        <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#FFE36B]">Total Meet-Up Bookings</p>
          <p className="text-2xl font-extrabold text-white mt-1">{totalMeetBookings}</p>
        </div>
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4 col-span-2 sm:col-span-1">
          <p className="text-xs font-semibold text-[#F1DDE6]">Avg Meet-Up Rate</p>
          <p className="text-2xl font-extrabold text-[#FFC928] mt-1">
            {fmtInr(
              creators.reduce((s, c) => s + c.videoSessionPriceInr, 0) /
                Math.max(1, creators.length),
            )}
          </p>
        </div>
      </div>

      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-[22px] sm:rounded-3xl p-3.5 sm:p-5 space-y-3">
        <div>
          <h2 className="text-sm font-bold text-white">Creator Meet-Up Profiles &amp; Rates</h2>
          <p className="text-xs text-[#D9C9D0]">
            Toggle Meet-Up activation and manage per-meet pricing shown in Private Space.
          </p>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#FF4D97]/40 bg-[#2E071D]/90">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#4B0B2E]/90 text-[#FFE36B] text-[11px] font-bold border-b border-[#FF4D97]/35">
                <th className="px-3 py-2.5 uppercase">Creator</th>
                <th className="px-3 py-2.5 uppercase">City</th>
                <th className="px-3 py-2.5 uppercase">Meet Rate (INR)</th>
                <th className="px-3 py-2.5 uppercase">Status</th>
                <th className="px-3 py-2.5 uppercase text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D7A]/20">
              {creators.map((c) => {
                const draftPrice = priceDrafts[c.id] ?? c.videoSessionPriceInr;
                return (
                  <tr key={c.id} className="hover:bg-[#FF1469]/10">
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <Avatar src={c.avatar} name={c.name} size={32} />
                        <span className="text-xs font-bold text-white">{c.name}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-[#F1DDE6] whitespace-nowrap">{c.city}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <input
                          type="number"
                          min={500}
                          step={500}
                          value={draftPrice}
                          onChange={(e) =>
                            setPriceDrafts({
                              ...priceDrafts,
                              [c.id]: Math.max(500, Number(e.target.value) || 0),
                            })
                          }
                          className="w-24 rounded-lg bg-[#380923] border border-[#FF4D97]/50 px-2.5 py-1 text-xs font-bold text-white"
                        />
                        <button
                          type="button"
                          onClick={() => adminUpsertCreator({ ...c, videoSessionPriceInr: draftPrice })}
                          className="px-2.5 py-1 rounded-full mingle-btn-gold text-[11px] font-extrabold text-[#380923] cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <Badge
                        value={c.fanRoomActivated ? 'Active' : 'Paused'}
                        tone={c.fanRoomActivated ? 'green' : 'red'}
                      />
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          adminUpsertCreator({ ...c, fanRoomActivated: !c.fanRoomActivated })
                        }
                        className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                          c.fanRoomActivated
                            ? 'bg-rose-500/20 text-rose-200 border border-rose-500/45'
                            : 'bg-emerald-500/20 text-emerald-200 border border-emerald-500/45'
                        }`}
                      >
                        {c.fanRoomActivated ? 'Pause' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  7. Legal & Policy Pages CMS                                               */
/* -------------------------------------------------------------------------- */

export const LegalCmsPage: React.FC = () => {
  const { state, adminUpdateLegalDocs } = useApp();
  const [activeDoc, setActiveDoc] = useState<'about' | 'terms' | 'privacy' | 'guidelines'>('about');

  const defaults = state.legalDocs ?? {
    about: { title: 'About Mingle', points: ['Mingle (Meet • Talk • Connect) 18+ community.'] },
    terms: { title: 'Terms & Conditions', points: ['Users must be 18 years or older.'] },
    privacy: { title: 'Privacy Policy', points: ['Identity verification documents are encrypted.'] },
    guidelines: { title: '18+ Community Guidelines', points: ['Zero tolerance for harassment.'] },
  };

  const [draft, setDraft] = useState(defaults);
  const current = draft[activeDoc];

  return (
    <div className="space-y-5">
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-white">Legal &amp; Safety Policy Pages</h2>
            <p className="text-xs text-[#D9C9D0]">
              Edit About Mingle, Terms, Privacy Policy, and Community Guidelines shown in the app.
            </p>
          </div>
          <button
            type="button"
            onClick={() => adminUpdateLegalDocs(draft)}
            className="px-4 py-2 rounded-full mingle-btn-pink text-xs font-bold text-white cursor-pointer"
          >
            Save All Policies
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'about', label: 'About Mingle' },
              { id: 'terms', label: 'Terms & Conditions' },
              { id: 'privacy', label: 'Privacy Policy' },
              { id: 'guidelines', label: '18+ Guidelines' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveDoc(t.id)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                activeDoc === t.id ? 'mingle-chip-active text-white' : 'mingle-chip-idle text-[#D9C9D0]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#FFE36B] mb-1">
              Document Title
            </label>
            <input
              type="text"
              value={current.title}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  [activeDoc]: { ...current, title: e.target.value },
                })
              }
              className="w-full rounded-xl bg-[#2E071D] border border-[#FF4D97]/50 px-3 py-2 text-xs text-white focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#FFE36B] mb-1">
              Policy Bullet Points (one paragraph per line)
            </label>
            <textarea
              rows={6}
              value={current.points.join('\n')}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  [activeDoc]: {
                    ...current,
                    points: e.target.value.split('\n'),
                  },
                })
              }
              className="w-full rounded-xl bg-[#2E071D] border border-[#FF4D97]/50 p-3 text-xs text-white focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
