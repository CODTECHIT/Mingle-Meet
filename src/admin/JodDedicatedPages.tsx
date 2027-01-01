import React, { useMemo, useState } from 'react';
import {
  Coins,
  Crown,
  Eye,
  MessageCircle,
  Phone,
  Search,
  Shuffle,
  TrendingUp,
  Users,
  Video,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { ChatThread } from '../models/types';
import { Avatar, Badge, DateTimeCell, fmtDate, fmtInr } from './ui';

/* -------------------------------------------------------------------------- */
/*  1. All Users Directory (User Management)                                  */
/* -------------------------------------------------------------------------- */

export const AllUsersPage: React.FC = () => {
  const { state } = useApp();
  const [roleFilter, setRoleFilter] = useState<'all' | 'male' | 'female'>('all');
  const [query, setQuery] = useState('');
  const [viewing, setViewing] = useState<{
    name: string;
    email: string;
    role: string;
    city: string;
    plan: string;
    status: string;
    joined: string;
  } | null>(null);

  const users = (state.registeredUsers ?? []).filter((u) => u.role === 'male' || u.verified);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== 'all' && u.role !== roleFilter) return false;
      if (!q) return true;
      return (
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q)
      );
    });
  }, [users, roleFilter, query]);

  const counts = {
    all: users.length,
    male: users.filter((u) => u.role === 'male').length,
    female: users.filter((u) => u.role === 'female').length,
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-[#F1DDE6]">All Accounts</p>
          <p className="text-2xl font-extrabold text-white mt-0.5">{counts.all}</p>
        </div>
        <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-[#FFE36B]">Male Members</p>
          <p className="text-2xl font-extrabold text-white mt-0.5">{counts.male}</p>
        </div>
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-[#F1DDE6]">Female Creators</p>
          <p className="text-2xl font-extrabold text-[#FF8BB3] mt-0.5">{counts.female}</p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#FF6B9D]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search all users by name, email, or city..."
            className="w-full rounded-xl bg-[#2E071D] border border-[#FF4D97]/50 pl-9 pr-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#FFC928]"
          />
        </div>
        <div className="flex items-center gap-2">
          {(['all', 'male', 'female'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`px-3.5 py-2 rounded-full text-xs font-bold capitalize cursor-pointer ${
                roleFilter === r ? 'mingle-chip-active text-white' : 'mingle-chip-idle text-[#F1DDE6]'
              }`}
            >
              {r} ({counts[r]})
            </button>
          ))}
        </div>
      </div>

      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-[22px] sm:rounded-3xl p-3 sm:p-4">
        <div className="overflow-x-auto rounded-2xl border border-[#FF4D97]/40 bg-[#2E071D]/90">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#4B0B2E]/90 text-[#FFE36B] text-[11px] sm:text-xs font-bold border-b border-[#FF4D97]/35">
                <th className="px-2.5 py-2.5 sm:px-4 sm:py-3 uppercase">User</th>
                <th className="px-2.5 py-2.5 sm:px-4 sm:py-3 uppercase">Role</th>
                <th className="px-2.5 py-2.5 sm:px-4 sm:py-3 uppercase">City</th>
                <th className="px-2.5 py-2.5 sm:px-4 sm:py-3 uppercase">Plan</th>
                <th className="px-2.5 py-2.5 sm:px-4 sm:py-3 uppercase">KYC</th>
                <th className="px-2.5 py-2.5 sm:px-4 sm:py-3 uppercase text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D7A]/20">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-[#FF1469]/10">
                  <td className="px-2.5 py-2.5 sm:px-4 sm:py-3 whitespace-nowrap">
                    <div className="flex items-center gap-2.5">
                      <Avatar src={u.avatar} name={u.fullName} size={32} />
                      <div>
                        <p className="text-xs sm:text-sm font-bold text-white">{u.fullName}</p>
                        <p className="text-[11px] text-[#D9C9D0]">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-2.5 py-2.5 sm:px-4 sm:py-3 whitespace-nowrap">
                    <Badge value={u.role} tone={u.role === 'female' ? 'pink' : 'blue'} />
                  </td>
                  <td className="px-2.5 py-2.5 sm:px-4 sm:py-3 text-xs text-[#F1DDE6] whitespace-nowrap">{u.city}</td>
                  <td className="px-2.5 py-2.5 sm:px-4 sm:py-3 whitespace-nowrap">
                    <Badge value={u.planTier} tone={u.planTier === 'free' ? 'gray' : 'gold'} />
                  </td>
                  <td className="px-2.5 py-2.5 sm:px-4 sm:py-3 whitespace-nowrap">
                    <Badge value={u.verificationStatus} />
                  </td>
                  <td className="px-2.5 py-2.5 sm:px-4 sm:py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() =>
                        setViewing({
                          name: u.fullName,
                          email: u.email,
                          role: u.role,
                          city: u.city,
                          plan: u.planTier,
                          status: u.verificationStatus,
                          joined: fmtDate(u.createdAt),
                        })
                      }
                      className="px-3 py-1 rounded-full mingle-btn-pink text-[11px] font-bold text-white cursor-pointer"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {viewing && (
        <div className="fixed inset-0 z-50 bg-[#1B0410]/65 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md mingle-panel-gold light-streak-top light-streak-bottom rounded-3xl overflow-hidden">
            <div className="mingle-banner-silk px-5 py-4 flex items-center justify-between border-b border-[#FF2D7A]/40">
              <h3 className="text-sm font-bold text-white">{viewing.name}</h3>
              <button
                type="button"
                onClick={() => setViewing(null)}
                className="p-1 rounded-lg bg-white/10 text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-5 space-y-2.5 text-xs">
              {[
                ['Email', viewing.email],
                ['Account Role', viewing.role],
                ['City', viewing.city],
                ['Subscription Plan', viewing.plan],
                ['KYC Status', viewing.status],
                ['Joined', viewing.joined],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between py-1.5 border-b border-[#FF2D7A]/20">
                  <span className="text-[#D9C9D0]">{k}</span>
                  <span className="font-bold text-white capitalize">{v}</span>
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
/*  2. Audio Calls & Video Calls (Separate Service Pages)                     */
/* -------------------------------------------------------------------------- */

const CallsListBase: React.FC<{ mode: 'voice' | 'video'; title: string }> = ({ mode, title }) => {
  const { state } = useApp();
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (state.callHistory ?? []).filter(
      (c) => c.type === mode && (!q || c.creatorName.toLowerCase().includes(q)),
    );
  }, [state.callHistory, mode, query]);

  const ratePerMin =
    mode === 'video'
      ? (state.servicePricing?.videoCallCoinsPerMin ?? 80)
      : (state.servicePricing?.audioCallCoinsPerMin ?? 40);
  const totalCoins = useMemo(
    () => rows.reduce((s, c) => s + (c.coinsSpent ?? c.coinsOrInr ?? 0), 0),
    [rows]
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#F1DDE6]">Total {title}</p>
          <p className="text-2xl font-extrabold text-white mt-0.5">{rows.length}</p>
        </div>
        <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#FFE36B]">Coin Rate ({ratePerMin}/min)</p>
          <p className="text-lg font-extrabold text-white mt-0.5">{totalCoins.toLocaleString('en-IN')} coins billed</p>
        </div>
      </div>

      <div className="relative">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#FF6B9D]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search ${title.toLowerCase()} by creator...`}
          className="w-full rounded-xl bg-[#2E071D] border border-[#FF4D97]/50 pl-9 pr-3 py-2.5 text-xs text-white focus:outline-none"
        />
      </div>

      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-[22px] sm:rounded-3xl p-3 sm:p-4">
        <div className="overflow-x-auto rounded-2xl border border-[#FF4D97]/40 bg-[#2E071D]/90">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#4B0B2E]/90 text-[#FFE36B] text-[11px] sm:text-xs font-bold border-b border-[#FF4D97]/35">
                <th className="px-3 py-2.5 uppercase">Creator</th>
                <th className="px-3 py-2.5 uppercase">Type</th>
                <th className="px-3 py-2.5 uppercase">Duration</th>
                <th className="px-3 py-2.5 uppercase">Coins</th>
                <th className="px-3 py-2.5 uppercase">Status</th>
                <th className="px-3 py-2.5 uppercase">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D7A]/20">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-[#D9C9D0]">
                    No {title.toLowerCase()} recorded yet.
                  </td>
                </tr>
              ) : (
                rows.map((call) => {
                  const coins = call.coinsSpent ?? call.coinsOrInr ?? 0;
                  return (
                  <tr key={call.id} className="hover:bg-[#FF1469]/10">
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <Avatar src={call.creatorAvatar} name={call.creatorName} size={32} />
                        <span className="text-xs sm:text-sm font-bold text-white">{call.creatorName}</span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-white capitalize whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        {mode === 'video' ? (
                          <Video size={13} className="text-[#FF4F93]" />
                        ) : (
                          <Phone size={13} className="text-[#FFC928]" />
                        )}
                        {call.type}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-[#F1DDE6] whitespace-nowrap">
                      {Math.floor(call.durationSec / 60)}m {call.durationSec % 60}s
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span className="text-xs font-bold text-[#FFE36B] tabular-nums">
                        {coins.toLocaleString('en-IN')} coins
                      </span>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <Badge value={call.status} />
                    </td>
                    <td className="px-3 py-2.5 text-xs text-[#D9C9D0]">
                      <DateTimeCell iso={call.timestamp} />
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const AudioCallsPage: React.FC = () => <CallsListBase mode="voice" title="Audio Calls" />;
export const VideoCallsPage: React.FC = () => <CallsListBase mode="video" title="Video Calls" />;

/* -------------------------------------------------------------------------- */
/*  3. Chats Directory (Separate Service Page)                                */
/* -------------------------------------------------------------------------- */

export const ChatsDirectoryPage: React.FC = () => {
  const { state } = useApp();
  const [query, setQuery] = useState('');
  const [openChat, setOpenChat] = useState<ChatThread | null>(null);

  const chats = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (state.chats ?? []).filter(
      (c) => !q || c.creatorName.toLowerCase().includes(q) || c.lastMessage.toLowerCase().includes(q),
    );
  }, [state.chats, query]);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#F1DDE6]">Active Chat Threads</p>
          <p className="text-2xl font-extrabold text-white mt-0.5">{chats.length}</p>
        </div>
        <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#FFE36B]">Total Messages</p>
          <p className="text-2xl font-extrabold text-white mt-0.5">
            {chats.reduce((s, c) => s + c.messages.length, 0)}
          </p>
        </div>
      </div>

      <div className="relative">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#FF6B9D]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search chat threads by creator or message..."
          className="w-full rounded-xl bg-[#2E071D] border border-[#FF4D97]/50 pl-9 pr-3 py-2.5 text-xs text-white focus:outline-none"
        />
      </div>

      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-[22px] sm:rounded-3xl p-3 sm:p-4">
        <div className="overflow-x-auto rounded-2xl border border-[#FF4D97]/40 bg-[#2E071D]/90">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#4B0B2E]/90 text-[#FFE36B] text-[11px] sm:text-xs font-bold border-b border-[#FF4D97]/35">
                <th className="px-3 py-2.5 uppercase">Creator</th>
                <th className="px-3 py-2.5 uppercase">Last Message</th>
                <th className="px-3 py-2.5 uppercase">Messages</th>
                <th className="px-3 py-2.5 uppercase text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D7A]/20">
              {chats.map((chat) => (
                <tr key={chat.id} className="hover:bg-[#FF1469]/10">
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <div className="flex items-center gap-2.5">
                      <Avatar src={chat.creatorAvatar} name={chat.creatorName} size={32} />
                      <span className="text-xs sm:text-sm font-bold text-white">{chat.creatorName}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-xs text-[#F1DDE6] max-w-[220px] truncate">
                    {chat.lastMessage}
                  </td>
                  <td className="px-3 py-2.5 text-xs font-bold text-[#FFC928] whitespace-nowrap">
                    {chat.messages.length}
                  </td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setOpenChat(chat)}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full mingle-btn-pink text-[11px] font-bold text-white cursor-pointer"
                    >
                      <Eye size={12} /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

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
                    m.sender !== inspectChat.creatorName
                      ? 'bg-[#380923] border border-[#FF2D7A]/40 text-white ml-8'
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
/*  4. Random Connect Page (Separate Service Page)                            */
/* -------------------------------------------------------------------------- */

export const RandomConnectAdminPage: React.FC = () => {
  const { state, adminUpdateRandomConnectConfig } = useApp();
  const rcCfg = state.randomConnectConfig ?? {
    enabled: true,
    allowText: true,
    allowAudio: true,
    allowVideo: true,
  };
  const onlineCreators = (state.creators ?? []).filter(
    (c) => c.status === 'online' || c.status === 'live',
  );

  return (
    <div className="space-y-5">
      <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Shuffle size={17} className="text-[#FFC928]" /> Random Connect Controls
          </h2>
          <p className="text-xs text-[#D9C9D0] mt-0.5">
            Toggle availability for Text, Audio, and Video random matching in the Male App.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(
            [
              { key: 'enabled', label: 'Master Switch' },
              { key: 'allowText', label: 'Text Mode' },
              { key: 'allowAudio', label: 'Audio Mode' },
              { key: 'allowVideo', label: 'Video Mode' },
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
                className={`px-3.5 py-2 rounded-full text-xs font-bold border cursor-pointer ${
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

      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-[22px] sm:rounded-3xl p-3 sm:p-4 space-y-3">
        <h3 className="text-sm font-bold text-white">
          Active Creator Match Pool ({onlineCreators.length})
        </h3>
        <div className="overflow-x-auto rounded-2xl border border-[#FF4D97]/40 bg-[#2E071D]/90">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#4B0B2E]/90 text-[#FFE36B] text-[11px] font-bold border-b border-[#FF4D97]/35">
                <th className="px-3 py-2.5 uppercase">Creator</th>
                <th className="px-3 py-2.5 uppercase">City</th>
                <th className="px-3 py-2.5 uppercase">Status</th>
                <th className="px-3 py-2.5 uppercase">Rating</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D7A]/20">
              {onlineCreators.map((c) => (
                <tr key={c.id} className="hover:bg-[#FF1469]/10">
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <div className="flex items-center gap-2.5">
                      <Avatar src={c.avatar} name={c.name} size={32} />
                      <span className="text-xs font-bold text-white">{c.name}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-xs text-[#F1DDE6] whitespace-nowrap">{c.city}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <Badge value={c.status} />
                  </td>
                  <td className="px-3 py-2.5 text-xs font-bold text-[#FFC928] whitespace-nowrap">
                    ★ {c.rating.toFixed(1)}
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
/*  5. Wallet Management (Finance Management)                                 */
/* -------------------------------------------------------------------------- */

export const WalletManagementPage: React.FC = () => {
  const { state, adminAdjustUserCoins } = useApp();
  const [roleTab, setRoleTab] = useState<'all' | 'male' | 'female'>('all');
  const [txType, setTxType] = useState<'all' | 'coin_recharge' | 'video_call' | 'voice_call' | 'paid_chat' | 'fan_gifts'>('all');
  const users = (state.registeredUsers ?? []).filter(
    (u) => roleTab === 'all' || u.role === roleTab,
  );
  const walletLogs = (state.memberTransactions ?? []).filter(
    (t) => txType === 'all' || t.category === txType,
  );

  const totalMaleCoins = (state.registeredUsers ?? [])
    .filter((u) => u.role === 'male')
    .reduce((s, u) => s + (state.wallets[u.id]?.coinsBalance ?? 0), 0);
  const totalFemaleInr = (state.creators ?? []).reduce(
    (s, c) => s + (state.wallets[c.userId]?.earningsInrBalance ?? 0),
    0,
  );

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#FFE36B]">Total Male Gift Coins</p>
          <p className="text-2xl font-extrabold text-white mt-0.5">
            {totalMaleCoins.toLocaleString('en-IN')}
          </p>
        </div>
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#F1DDE6]">Total Female Wallet INR</p>
          <p className="text-2xl font-extrabold text-[#FFC928] mt-0.5">{fmtInr(totalFemaleInr)}</p>
        </div>
      </div>

      <div className="flex gap-2">
        {(['all', 'male', 'female'] as const).map((r) => (
          <button
            key={r}
            type="button"
            onClick={() => setRoleTab(r)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold capitalize cursor-pointer ${
              roleTab === r ? 'mingle-chip-active text-white' : 'mingle-chip-idle text-[#F1DDE6]'
            }`}
          >
            {r} Wallets
          </button>
        ))}
      </div>

      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-[22px] sm:rounded-3xl p-3 sm:p-4">
        <div className="overflow-x-auto rounded-2xl border border-[#FF4D97]/40 bg-[#2E071D]/90">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#4B0B2E]/90 text-[#FFE36B] text-[11px] font-bold border-b border-[#FF4D97]/35">
                <th className="px-3 py-2.5 uppercase">Account</th>
                <th className="px-3 py-2.5 uppercase">Role</th>
                <th className="px-3 py-2.5 uppercase">Coins Balance</th>
                <th className="px-3 py-2.5 uppercase">Earnings INR</th>
                <th className="px-3 py-2.5 uppercase text-right">Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D7A]/20">
              {users.map((u) => {
                const w = state.wallets[u.id];
                return (
                  <tr key={u.id} className="hover:bg-[#FF1469]/10">
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="flex items-center gap-2.5">
                        <Avatar src={u.avatar} name={u.fullName} size={32} />
                        <div>
                          <p className="text-xs font-bold text-white">{u.fullName}</p>
                          <p className="text-[11px] text-[#D9C9D0]">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <Badge value={u.role} tone={u.role === 'female' ? 'pink' : 'blue'} />
                    </td>
                    <td className="px-3 py-2.5 text-xs font-bold text-[#FFC928] whitespace-nowrap">
                      {(w?.coinsBalance ?? 0).toLocaleString('en-IN')} coins
                    </td>
                    <td className="px-3 py-2.5 text-xs font-bold text-emerald-300 whitespace-nowrap">
                      {fmtInr(w?.earningsInrBalance ?? 0)}
                    </td>
                    <td className="px-3 py-2.5 text-center whitespace-nowrap">
                      <select
                        aria-label={`Adjust coins for ${u.fullName}`}
                        value=""
                        onChange={(e) => {
                          const delta = Number(e.target.value);
                          if (!Number.isNaN(delta) && delta !== 0) {
                            adminAdjustUserCoins(u.id, delta);
                          }
                        }}
                        className="w-[98px] rounded-full bg-[#240614] border border-[#FF4D97]/55 px-2.5 py-1.5 text-[11px] font-bold text-[#FFE36B] focus:outline-none focus:border-[#FFC928] cursor-pointer"
                      >
                        <option value="">Adjust ▾</option>
                        <option value="500">+500 Coins</option>
                        <option value="1000">+1,000 Coins</option>
                        <option value="-500">-500 Coins</option>
                        <option value="-1000">-1,000 Coins</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Coin Ledger Logs by Type (Jod A51 parity) */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-[22px] sm:rounded-3xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-white">Coin Ledger Logs ({walletLogs.length})</h3>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ['all', 'All'],
                ['coin_recharge', 'Recharge'],
                ['video_call', 'Video'],
                ['voice_call', 'Audio'],
                ['paid_chat', 'Chat'],
                ['fan_gifts', 'Gifts'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setTxType(val)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                  txType === val ? 'mingle-chip-active text-white' : 'mingle-chip-idle text-[#F1DDE6]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-[#FF4D97]/40 bg-[#2E071D]/90">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#4B0B2E]/90 text-[#FFE36B] text-[11px] font-bold border-b border-[#FF4D97]/35">
                <th className="px-3 py-2.5 uppercase">Date</th>
                <th className="px-3 py-2.5 uppercase">Title</th>
                <th className="px-3 py-2.5 uppercase">Category</th>
                <th className="px-3 py-2.5 uppercase text-right">Coins / Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D7A]/20">
              {walletLogs.slice(0, 25).map((t) => (
                <tr key={t.id} className="hover:bg-[#FF1469]/10">
                  <td className="px-3 py-2 text-xs text-[#D9C9D0] whitespace-nowrap">{t.dateLabel}</td>
                  <td className="px-3 py-2 text-xs font-bold text-white whitespace-nowrap">
                    {t.title} <span className="text-[#9E8892] font-normal">({t.details})</span>
                  </td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <Badge value={t.category.replace('_', ' ')} tone="pink" />
                  </td>
                  <td className="px-3 py-2 text-xs font-extrabold text-[#FFE36B] text-right whitespace-nowrap">
                    {t.coins ? `${t.direction === 'debit' ? '-' : '+'}${t.coins} coins` : fmtInr(t.amountInr)}
                  </td>
                </tr>
              ))}
              {walletLogs.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-3 py-6 text-center text-xs text-[#9E8892]">
                    No coin transactions recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  6. Revenue Management (Mingle Subscriptions + Coin Packs + Commissions)   */
/* -------------------------------------------------------------------------- */

export const RevenueManagementPage: React.FC = () => {
  const { state } = useApp();
  const memberTxs = state.memberTransactions ?? [];
  const creatorTxs = state.creatorTransactions ?? [];

  const subRevenue = memberTxs
    .filter((t) => t.category === 'subscription')
    .reduce((s, t) => s + t.amountInr, 0);
  const coinRevenue = memberTxs
    .filter((t) => t.category === 'coin_recharge')
    .reduce((s, t) => s + t.amountInr, 0);
  const commissionRevenue = creatorTxs
    .filter((t) => t.direction === 'credit')
    .reduce((s, t) => {
      const pct = (state.commissionRates as unknown as Record<string, number>)?.[t.category] ?? 25;
      return s + Math.round((t.amountInr * pct) / 100);
    }, 0);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#FFE36B]">Total Platform Revenue</p>
          <p className="text-2xl font-extrabold text-white mt-0.5">
            {fmtInr(subRevenue + coinRevenue + commissionRevenue)}
          </p>
        </div>
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#F1DDE6]">Subscription Plans</p>
          <p className="text-2xl font-extrabold text-[#FFE36B] mt-0.5">{fmtInr(subRevenue)}</p>
        </div>
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#F1DDE6]">Coin Pack Recharges</p>
          <p className="text-2xl font-extrabold text-white mt-0.5">{fmtInr(coinRevenue)}</p>
        </div>
        <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-xs font-semibold text-[#FFE36B]">Platform Commissions</p>
          <p className="text-2xl font-extrabold text-emerald-300 mt-0.5">
            {fmtInr(commissionRevenue)}
          </p>
        </div>
      </div>

      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-[22px] sm:rounded-3xl p-3 sm:p-5 space-y-3">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Crown size={16} className="text-[#FFC928]" /> Recent Subscription &amp; Coin Revenue
        </h3>
        <div className="overflow-x-auto rounded-2xl border border-[#FF4D97]/40 bg-[#2E071D]/90">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#4B0B2E]/90 text-[#FFE36B] text-[11px] font-bold border-b border-[#FF4D97]/35">
                <th className="px-3 py-2.5 uppercase">Date</th>
                <th className="px-3 py-2.5 uppercase">Title</th>
                <th className="px-3 py-2.5 uppercase">Source</th>
                <th className="px-3 py-2.5 uppercase text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D7A]/20">
              {memberTxs
                .filter((t) => t.category === 'subscription' || t.category === 'coin_recharge')
                .map((t) => (
                  <tr key={t.id} className="hover:bg-[#FF1469]/10">
                    <td className="px-3 py-2.5 text-xs text-[#D9C9D0]">
                      <DateTimeCell iso={t.createdAt} label={t.dateLabel} />
                    </td>
                    <td className="px-3 py-2.5 text-xs font-bold text-white whitespace-nowrap">
                      {t.title}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <Badge value={t.category} tone={t.category === 'subscription' ? 'gold' : 'pink'} />
                    </td>
                    <td className="px-3 py-2.5 text-xs font-extrabold text-emerald-300 text-right whitespace-nowrap">
                      +{fmtInr(t.amountInr)}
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
/*  7. Female Earnings (Separate Finance Page)                                */
/* -------------------------------------------------------------------------- */

export const FemaleEarningsPage: React.FC = () => {
  const { state } = useApp();
  const creditTxs = (state.creatorTransactions ?? []).filter((t) => t.direction === 'credit');

  const rows = (state.creators ?? []).map((c) => {
    const myTxs = creditTxs.filter((t) => t.userId === c.userId || t.userId === c.id);
    const gross = myTxs.reduce((s, t) => s + t.amountInr, 0);
    const comm = myTxs.reduce((s, t) => {
      const pct = (state.commissionRates as unknown as Record<string, number>)?.[t.category] ?? 25;
      return s + Math.round((t.amountInr * pct) / 100);
    }, 0);
    const net = Math.max(0, gross - comm);
    const withdrawn = (state.payouts ?? [])
      .filter((p) => p.status === 'completed' && (p.creatorId === c.userId || p.creatorId === c.id))
      .reduce((s, p) => s + p.amountInr, 0);
    const walletBal = state.wallets[c.userId]?.earningsInrBalance ?? 0;
    return { c, gross, comm, net, withdrawn, walletBal };
  });

  return (
    <div className="space-y-5">
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-[22px] sm:rounded-3xl p-3 sm:p-5 space-y-3">
        <div>
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <TrendingUp size={16} className="text-[#FFC928]" /> Female Creator Earnings Ledger
          </h2>
          <p className="text-xs text-[#D9C9D0]">
            Per-creator gross earnings, platform commission, net earnings, and withdrawable balance.
          </p>
        </div>
        <div className="overflow-x-auto rounded-2xl border border-[#FF4D97]/40 bg-[#2E071D]/90">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#4B0B2E]/90 text-[#FFE36B] text-[11px] font-bold border-b border-[#FF4D97]/35">
                <th className="px-3 py-2.5 uppercase">Creator</th>
                <th className="px-3 py-2.5 uppercase">Gross</th>
                <th className="px-3 py-2.5 uppercase">Commission</th>
                <th className="px-3 py-2.5 uppercase">Net</th>
                <th className="px-3 py-2.5 uppercase">Withdrawn</th>
                <th className="px-3 py-2.5 uppercase">Wallet</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D7A]/20">
              {rows.map((r) => (
                <tr key={r.c.id} className="hover:bg-[#FF1469]/10">
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <div className="flex items-center gap-2.5">
                      <Avatar src={r.c.avatar} name={r.c.name} size={32} />
                      <span className="text-xs font-bold text-white">{r.c.name}</span>
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-xs text-white font-semibold whitespace-nowrap">
                    {fmtInr(r.gross)}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-emerald-300 font-bold whitespace-nowrap">
                    -{fmtInr(r.comm)}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-white font-semibold whitespace-nowrap">
                    {fmtInr(r.net)}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-[#D9C9D0] whitespace-nowrap">
                    {fmtInr(r.withdrawn)}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-[#FFC928] font-bold whitespace-nowrap">
                    {fmtInr(r.walletBal)}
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
