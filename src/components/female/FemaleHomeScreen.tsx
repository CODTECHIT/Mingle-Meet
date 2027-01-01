import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  Calendar,
  ChevronRight,
  Clock,
  Coins,
  CreditCard,
  Crown,
  Edit2,
  Gift,
  MessageCircle,
  Phone,
  Radio,
  ShieldCheck,
  Star,
  TrendingUp,
  Video,
  Wallet,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  computeEarningsSummary,
  EarningsPeriod,
  formatCompact,
  formatInr,
} from '../../utils/earningsMath';
import { DonutChart, SafeImage, VerifiedTick } from '../shared/CommonUI';

function renderCategoryIcon(cat: string) {
  switch (cat) {
    case 'video_call': return <Video size={15} className="text-[#FF3D8B]" />;
    case 'voice_call': return <Phone size={15} className="text-[#FFC928]" />;
    case 'paid_chat': return <MessageCircle size={15} className="text-[#B45CFF]" />;
    case 'live_stream': return <Radio size={15} className="text-[#22C55E]" />;
    default: return <Gift size={15} className="text-[#1EA7FF]" />;
  }
}

export const FemaleHomeScreen: React.FC = () => {
  const { state, userCreatorTransactions, setSelectedEarningsCategory, navigate, toggleCreatorOnline, activeCall } = useApp();
  const [period, setPeriod] = useState<EarningsPeriod>('month');

  const user = state.currentUser!;
  const selfCreator = state.creators.find((c) => c.userId === user.id);
  const summary = useMemo(
    () => computeEarningsSummary(userCreatorTransactions, period),
    [userCreatorTransactions, period]
  );

  const periodLabel =
    period === 'today'
      ? 'Today'
      : period === 'week'
        ? 'This Week'
        : period === 'month'
          ? 'This Month'
          : 'All Time';

  return (
    <div className="px-2.5 pt-2 pb-4 space-y-2.5">
      {/* Creator Profile Header Card */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-[20px] p-3">
        <div className="flex items-start gap-3">
          <div className="relative shrink-0">
            <div className="w-[88px] h-[88px] rounded-full p-[2.5px] bg-gradient-to-tr from-[#FFC928] via-[#FF6B35] to-[#FF1469] shadow-[0_0_24px_rgba(255,20,105,0.65)]">
              <SafeImage
                src={user.avatar}
                alt={user.fullName}
                className="w-full h-full rounded-full object-cover object-top"
              />
            </div>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-1">
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <h1 className="text-[17px] font-bold text-white truncate">{user.fullName}</h1>
                  {user.verified && <VerifiedTick size="xs" />}
                </div>
                <p className="text-[11px] text-[#D9C9D0]">{user.handle}</p>
              </div>
              <button
                type="button"
                onClick={() => navigate('edit_profile')}
                className="inline-flex items-center gap-1 rounded-full bg-[#240614] border border-[#FF3D8B]/75 px-2.5 py-1 text-[10px] font-semibold text-white shrink-0 cursor-pointer shadow-[0_0_10px_rgba(255,20,105,0.25)]"
              >
                <Edit2 size={10} /> Edit Profile
              </button>
            </div>

            {/* Live Host, Verified, Online Toggle */}
            <div className="flex items-center flex-wrap gap-1.5 mt-1.5">
              {selfCreator?.isLiveHost && (
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#4A0828] to-[#290516] border border-[#FF3D8B]/80 px-2 py-0.5 text-[9.5px] font-semibold text-white shadow-[0_0_8px_rgba(255,20,105,0.35)]">
                  <Video size={10} className="text-[#FF4D97]" /> Live Host
                </span>
              )}
              <button
                type="button"
                onClick={() => navigate('verification_status')}
                className="inline-flex items-center gap-1 rounded-full bg-[#2B1906] border border-[#FFC928]/85 px-2 py-0.5 text-[9.5px] font-semibold text-[#FFE36B] cursor-pointer"
              >
                <ShieldCheck size={10} /> {user.verified ? 'Verified' : 'Pending KYC'}
              </button>
              <button
                type="button"
                onClick={toggleCreatorOnline}
                className={`ml-auto inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold border cursor-pointer transition-colors ${
                  activeCall
                    ? 'bg-[#7F1D1D]/95 border-[#F87171]/75 text-white'
                    : state.creatorOnline
                      ? 'bg-gradient-to-r from-[#16A34A] to-[#15803D] border-[#4ADE80]/80 text-white shadow-[0_0_10px_rgba(34,197,94,0.6)]'
                      : 'bg-[#260D14] border-[#8A1A4C] text-[#D9C9D0]'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    activeCall ? 'bg-[#FCA5A5]' : state.creatorOnline ? 'bg-[#86EFAC]' : 'bg-[#8A1A4C]'
                  }`}
                />
                {activeCall ? 'Busy' : state.creatorOnline ? 'Online' : 'Offline'}
              </button>
            </div>

            {/* Stars Rating + Rates & Gallery quick pill */}
            <div className="flex items-center justify-between gap-1 mt-1.5">
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} size={11} className="text-[#FFC928]" fill="#FFC928" />
                ))}
                <span className="text-[11px] font-semibold text-white ml-1 tabular-nums">
                  {(selfCreator?.rating ?? 5.0).toFixed(1)} ({selfCreator?.ratingsCount ?? 0})
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate('creator_studio')}
                  className="inline-flex items-center gap-1 rounded-full bg-[#380923] border border-[#FF4D97]/70 px-2 py-0.5 text-[9.5px] font-semibold text-white cursor-pointer"
                >
                  Availability
                </button>
                <button
                  type="button"
                  onClick={() => navigate('creator_studio')}
                  className="inline-flex items-center gap-1 rounded-full bg-[#2B1906] border border-[#FFC928]/80 px-2 py-0.5 text-[9.5px] font-semibold text-[#FFE36B] cursor-pointer"
                >
                  <Coins size={9} /> Rates &amp; Gallery
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Followers / Following / Likes Bar */}
        <div className="grid grid-cols-3 divide-x divide-[#FF2D7A]/40 rounded-xl bg-[#14030B]/90 border border-[#FF2D7A]/45 light-streak-top py-2 mt-2.5 text-center">
          <div>
            <p className="text-sm font-bold text-white tabular-nums">
              {formatCompact(selfCreator?.followersCount ?? user.followersCount)}
            </p>
            <p className="text-[10px] text-[#D9C9D0]">Followers</p>
          </div>
          <div>
            <p className="text-sm font-bold text-white tabular-nums">
              {formatCompact(state.followedCreatorIds.length || selfCreator?.followingCount || user.followingCount)}
            </p>
            <p className="text-[10px] text-[#D9C9D0]">Following</p>
          </div>
          <div>
            <p className="text-sm font-bold text-white tabular-nums">
              {formatCompact(selfCreator?.likesCount ?? user.likesCount)}
            </p>
            <p className="text-[10px] text-[#D9C9D0]">Likes</p>
          </div>
        </div>
      </div>

      {/* Total Earnings + Withdraw + 4 Period Tiles */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-[20px] p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Wallet size={26} className="text-[#FFC928] shrink-0 drop-shadow-[0_0_8px_rgba(255,201,40,0.55)]" />
            <div className="min-w-0 flex items-baseline gap-2 flex-wrap">
              <span className="text-xs font-semibold text-white">Total Earnings</span>
              <span className="text-xl font-extrabold text-[#FFE36B] tabular-nums leading-tight drop-shadow-[0_0_8px_rgba(255,201,40,0.35)]">
                ₹ {formatInr(summary.allTimeInr)}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('withdraw')}
            className="inline-flex items-center gap-1.5 rounded-full mingle-btn-pink px-4 py-2 text-xs font-bold text-white shrink-0 active:scale-95 transition-transform cursor-pointer"
          >
            <CreditCard size={14} /> Withdraw
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {[
            { id: 'today' as EarningsPeriod, label: 'Today', val: summary.todayInr, icon: Calendar, iconCls: 'text-[#FF4D97]' },
            { id: 'week' as EarningsPeriod, label: 'This Week', val: summary.weekInr, icon: BarChart3, iconCls: 'text-[#FFC928]' },
            { id: 'month' as EarningsPeriod, label: 'This Month', val: summary.monthInr, icon: Crown, iconCls: 'text-[#FF4D97]' },
            { id: 'all' as EarningsPeriod, label: 'All Time', val: summary.allTimeInr, icon: Coins, iconCls: 'text-[#FFC928]' },
          ].map((tile) => {
            const Icon = tile.icon;
            const active = period === tile.id;
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => setPeriod(tile.id)}
                className={`rounded-xl p-2 text-center border transition-all cursor-pointer light-streak-top ${
                  active
                    ? 'bg-[#36091F] border-[#FF4D97] shadow-[0_0_16px_rgba(255,20,105,0.5)]'
                    : 'bg-[#17040D] border-[#FF2D7A]/45 hover:border-[#FF4D97]/75'
                }`}
              >
                <Icon size={16} className={`${tile.iconCls} mx-auto mb-1`} />
                <p className="text-[9.5px] text-[#D9C9D0] leading-none">{tile.label}</p>
                <p className="text-[11px] font-bold text-[#FFE36B] tabular-nums mt-1 truncate">
                  ₹ {formatInr(tile.val)}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Earnings Breakdown + Donut Chart Split */}
      <div className="grid grid-cols-12 gap-2">
        {/* Breakdown */}
        <div className="col-span-7 mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-2.5">
          <div className="flex items-center justify-between gap-1 mb-2">
            <h2 className="text-xs font-bold text-white flex items-center gap-1">
              <BarChart3 size={14} className="text-[#FFC928]" /> Earnings Breakdown
            </h2>
            <select
              aria-label="Select earnings period"
              value={period}
              onChange={(e) => setPeriod(e.target.value as EarningsPeriod)}
              className="bg-[#240614] border border-[#FF2D7A]/60 rounded-full px-2 py-0.5 text-[9.5px] text-white focus:outline-none"
            >
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="all">All Time</option>
            </select>
          </div>

          <div>
            {summary.breakdown.map((item, idx) => (
              <React.Fragment key={item.category}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedEarningsCategory(item.category);
                    navigate('female_earnings');
                  }}
                  className="w-full py-1.5 flex items-center gap-1.5 text-left hover:bg-white/5 rounded cursor-pointer"
                >
                  {renderCategoryIcon(item.category)}
                  <div className="min-w-0 flex-1">
                    <p className="text-[10.5px] font-semibold text-white truncate leading-tight">
                      {item.label}
                    </p>
                    <p className="text-[8.5px] text-[#D9C9D0] truncate">{item.subtitle}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-[10.5px] font-bold text-[#FFE36B] tabular-nums leading-tight">
                      ₹ {formatInr(item.amountInr)}
                    </p>
                    <p className="text-[8.5px] text-[#D9C9D0] tabular-nums">({item.percentage}%)</p>
                  </div>
                  <ChevronRight size={12} className="text-[#D9C9D0]/70 shrink-0" />
                </button>
                {idx < summary.breakdown.length - 1 && <div className="mingle-laser-divider" />}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Donut Chart */}
        <div className="col-span-5 mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-2.5 flex flex-col justify-between">
          <h2 className="text-xs font-bold text-white flex items-center gap-1 mb-1">
            <TrendingUp size={13} className="text-[#FFC928]" /> Earnings Chart
          </h2>

          <DonutChart
            slices={summary.breakdown.map((b) => ({
              label: b.label,
              percentage: b.percentage,
              color: b.color,
            }))}
            centerAmount={formatInr(summary.selectedTotalInr)}
            centerLabel={periodLabel}
          />

          <div className="space-y-1 mt-2">
            {summary.breakdown.map((b) => (
              <div key={b.category} className="flex items-center justify-between text-[9px]">
                <span className="inline-flex items-center gap-1 text-[#F1DDE6] truncate">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: b.color }}
                  />
                  <span className="truncate">{b.label.split(' ')[0]}</span>
                </span>
                <span className="text-white font-semibold tabular-nums">{b.percentage}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Top Fans + Recent Earnings Split */}
      <div className="grid grid-cols-2 gap-2">
        {/* Top Fans */}
        <div className="mingle-panel-pink light-streak-top rounded-2xl p-2.5">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xs font-bold text-white flex items-center gap-1">
              <Crown size={13} className="text-[#FFC928]" fill="#FFC928" /> Top Fans
            </h2>
            <button
              type="button"
              onClick={() => navigate('female_earnings')}
              className="text-[10px] text-[#FFE36B] cursor-pointer"
            >
              View All &gt;
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-center">
            {state.topFans.slice(0, 3).map((fan, idx) => (
              <div key={fan.id} className="flex flex-col items-center">
                <div className="relative">
                  <SafeImage
                    src={fan.avatar}
                    alt={fan.name}
                    className={`w-11 h-11 rounded-full object-cover object-top border-2 ${
                      idx === 0
                        ? 'border-[#FFC928] shadow-[0_0_10px_rgba(255,201,40,0.6)]'
                        : idx === 1
                          ? 'border-[#CBD5E1]'
                          : 'border-[#F59E0B]'
                    }`}
                  />
                  <span
                    className={`absolute -top-2 left-1/2 -translate-x-1/2 px-1.5 rounded-full text-[8px] font-extrabold text-[#1A050E] shadow ${
                      idx === 0 ? 'bg-[#FFC928]' : idx === 1 ? 'bg-[#E2E8F0]' : 'bg-[#F59E0B]'
                    }`}
                  >
                    {fan.rank}
                  </span>
                </div>
                <span className="text-[9.5px] font-semibold text-white mt-1 truncate w-full">
                  {fan.name}
                </span>
                <span className="text-[9px] font-bold text-[#FFE36B] tabular-nums">
                  ₹ {formatInr(fan.spentInr)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Earnings */}
        <div className="mingle-panel-pink light-streak-top rounded-2xl p-2.5">
          <div className="flex items-center justify-between mb-1.5">
            <h2 className="text-xs font-bold text-white flex items-center gap-1">
              <Clock size={13} className="text-[#FFC928]" /> Recent Earnings
            </h2>
            <button
              type="button"
              onClick={() => navigate('female_earnings')}
              className="text-[10px] text-[#FFE36B] cursor-pointer"
            >
              View All &gt;
            </button>
          </div>
          <div>
            {userCreatorTransactions.length === 0 ? (
              <p className="text-[10.5px] text-[#D9C9D0] py-4 text-center">
                No earnings yet. Go live or accept video calls to start earning!
              </p>
            ) : (
              userCreatorTransactions.slice(0, 4).map((tx, idx) => (
                <React.Fragment key={tx.id}>
                  <div className="flex items-center justify-between gap-1 py-1 text-[9.5px]">
                    <div className="flex items-center gap-1 min-w-0">
                      {renderCategoryIcon(tx.category)}
                      <span className="text-[#F1DDE6] truncate">{tx.title}</span>
                    </div>
                    <span className="text-[#FFE36B] font-bold tabular-nums shrink-0">
                      + ₹{formatInr(tx.amountInr)}
                    </span>
                  </div>
                  {idx < 3 && <div className="mingle-laser-divider" />}
                </React.Fragment>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Grow Your Fans Silk Banner */}
      <button
        type="button"
        onClick={() => navigate('female_go_live')}
        className="w-full mingle-banner-silk light-streak-top light-streak-bottom rounded-2xl px-3.5 py-3 flex items-center justify-between gap-2 text-left active:scale-[0.99] transition-transform cursor-pointer"
      >
        <div className="w-10 h-10 rounded-xl bg-[#FF1469]/35 border border-[#FFC928]/70 flex items-center justify-center text-[#FFC928] shrink-0 shadow-[0_0_14px_rgba(255,20,105,0.5)]">
          <Gift size={22} />
        </div>
        <div className="flex-1 min-w-0 text-center">
          <p className="text-sm font-bold italic gold-text-gradient drop-shadow">
            Grow Your Fans &amp; Earn More!
          </p>
          <p className="text-[10.5px] text-white/95">
            Go Live, Take Calls, Chat &amp; Get Gifts
          </p>
        </div>
        <TrendingUp size={24} className="text-[#FF8DC0] shrink-0 drop-shadow-[0_0_8px_rgba(255,20,105,0.8)]" />
      </button>
    </div>
  );
};
