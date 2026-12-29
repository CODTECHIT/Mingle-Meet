import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  ChevronRight,
  Coins,
  CreditCard,
  Crown,
  Gift,
  History,
  List,
  MessageCircle,
  Phone,
  Radio,
  TrendingUp,
  Users,
  Video,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  computeEarningsSummary,
  EarningsPeriod,
  formatInr,
} from '../../utils/earningsMath';
import { DonutChart, FilterChip, SafeImage } from '../shared/CommonUI';

type EarningsTab = 'detailed' | 'payouts' | 'fans' | 'rewards';

export const FemaleEarningsScreen: React.FC = () => {
  const {
    state,
    userCreatorTransactions,
    userPayouts,
    selectedEarningsCategory,
    setSelectedEarningsCategory,
    navigate,
    currentWallet,
  } = useApp();
  const [period, setPeriod] = useState<EarningsPeriod>('month');
  const [tab, setTab] = useState<EarningsTab>('detailed');

  const summary = useMemo(
    () => computeEarningsSummary(userCreatorTransactions, period),
    [userCreatorTransactions, period]
  );

  const filteredTransactions = useMemo(() => {
    if (!selectedEarningsCategory) return userCreatorTransactions;
    return userCreatorTransactions.filter((t) => t.category === selectedEarningsCategory);
  }, [userCreatorTransactions, selectedEarningsCategory]);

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
      {/* Top Title + Period Selector */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('female_home')}
              className="text-white p-1 cursor-pointer"
              aria-label="Back to Home"
            >
              <ArrowLeft size={20} />
            </button>
            <h1 className="text-lg font-bold text-white">Earnings</h1>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-[#1C0611] border border-[#FFC928]/65 px-3 py-1 shadow-[0_0_10px_rgba(255,201,40,0.2)]">
            <Calendar size={12} className="text-[#FFC928]" />
            <select
              aria-label="Filter earnings period"
              value={period}
              onChange={(e) => setPeriod(e.target.value as EarningsPeriod)}
              className="bg-transparent text-xs font-semibold text-white focus:outline-none cursor-pointer"
            >
              <option value="today" className="bg-[#1A050E]">Today</option>
              <option value="week" className="bg-[#1A050E]">This Week</option>
              <option value="month" className="bg-[#1A050E]">This Month</option>
              <option value="all" className="bg-[#1A050E]">All Time</option>
            </select>
          </div>
        </div>
        <div className="mingle-laser-divider" />
      </div>

      {/* Total Earnings + Withdraw */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-[20px] p-3.5 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0">
          <Wallet size={30} className="text-[#FFC928] shrink-0 drop-shadow-[0_0_10px_rgba(255,201,40,0.6)]" />
          <div className="min-w-0">
            <p className="text-xs text-[#E6D6DD]">Available Withdrawable Balance</p>
            <p className="text-2xl font-extrabold text-[#FFE36B] tabular-nums leading-tight drop-shadow-[0_0_8px_rgba(255,201,40,0.35)]">
              ₹ {formatInr(currentWallet.earningsInrBalance)}
            </p>
            <p className="text-[11px] text-[#D9C9D0] mt-0.5 tabular-nums">
              Pending Settlement: ₹ {formatInr(currentWallet.pendingEarningsInr ?? 0)} • Lifetime: ₹ {formatInr(summary.allTimeInr)}
            </p>
          </div>
        </div>
        <div className="h-9 w-px bg-[#FFC928]/45 shrink-0" />
        <button
          type="button"
          onClick={() => navigate('withdraw')}
          className="inline-flex items-center gap-1.5 rounded-full mingle-btn-pink px-4 py-2 text-xs font-bold text-white shrink-0 active:scale-95 transition-transform cursor-pointer"
        >
          <CreditCard size={14} /> Withdraw
        </button>
      </div>

      {/* 4 Period Stat Tiles */}
      <div className="grid grid-cols-4 gap-1.5">
        {[
          { id: 'today' as EarningsPeriod, label: 'Today', val: summary.todayInr, icon: Calendar, iconCls: 'text-[#FF4D97]' },
          { id: 'week' as EarningsPeriod, label: 'This Week', val: summary.weekInr, icon: BarChart3, iconCls: 'text-[#FFC928]' },
          { id: 'month' as EarningsPeriod, label: 'This Month', val: summary.monthInr, icon: Crown, iconCls: 'text-[#FF4D97]' },
          { id: 'all' as EarningsPeriod, label: 'All Time', val: summary.allTimeInr, icon: Coins, iconCls: 'text-[#FFC928]' },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setPeriod(t.id)}
              className={`rounded-xl p-2 text-center border light-streak-top cursor-pointer transition-all ${
                period === t.id
                  ? 'mingle-panel-pink shadow-[0_0_16px_rgba(255,20,105,0.45)]'
                  : 'bg-[#17040D] border-[#FF2D7A]/45 hover:border-[#FF4D97]/75'
              }`}
            >
              <Icon size={15} className={`${t.iconCls} mx-auto mb-1`} />
              <p className="text-[9.5px] text-[#D9C9D0] leading-none">{t.label}</p>
              <p className="text-[11px] font-bold text-[#FFE36B] tabular-nums mt-1 truncate">
                ₹ {formatInr(t.val)}
              </p>
            </button>
          );
        })}
      </div>

      {/* Breakdown & Chart */}
      <div className="grid grid-cols-12 gap-2">
        <div className="col-span-7 mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-2.5">
          <h2 className="text-xs font-bold text-white mb-1.5 flex items-center gap-1">
            <BarChart3 size={13} className="text-[#FFC928]" /> Earnings Breakdown
          </h2>
          <div>
            {summary.breakdown.map((b, idx) => {
              const isSelected = selectedEarningsCategory === b.category;
              return (
                <React.Fragment key={b.category}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedEarningsCategory(isSelected ? null : b.category);
                      setTab('detailed');
                    }}
                    className={`w-full py-1.5 px-1 rounded flex items-center gap-1.5 text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#36091F] border border-[#FF4D97]/70' : 'hover:bg-white/5'
                    }`}
                  >
                    <span className="shrink-0">
                      {b.category === 'video_call' && <Video size={14} className="text-[#FF3D8B]" />}
                      {b.category === 'voice_call' && <Phone size={14} className="text-[#FFC928]" />}
                      {b.category === 'paid_chat' && <MessageCircle size={14} className="text-[#FF4D97]" />}
                      {b.category === 'live_stream' && <Radio size={14} className="text-[#FF3D8B]" />}
                      {b.category === 'fan_gifts' && <Users size={14} className="text-[#FFC928]" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10.5px] font-semibold text-white truncate">{b.label}</p>
                      <p className="text-[8.5px] text-[#D9C9D0] truncate">{b.subtitle}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-[10.5px] font-bold text-[#FFE36B] tabular-nums">
                        ₹ {formatInr(b.amountInr)}
                      </p>
                      <p className="text-[8.5px] text-[#D9C9D0] tabular-nums">({b.percentage}%)</p>
                    </div>
                    <ChevronRight size={11} className="text-[#D9C9D0]/70 shrink-0" />
                  </button>
                  {idx < summary.breakdown.length - 1 && <div className="mingle-laser-divider" />}
                </React.Fragment>
              );
            })}
          </div>
        </div>
        <div className="col-span-5 mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-2.5 flex flex-col justify-between">
          <h2 className="text-xs font-bold text-white mb-1 flex items-center gap-1">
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
          <div className="space-y-1 mt-1.5">
            {summary.breakdown.map((b) => (
              <div key={b.category} className="flex items-center justify-between text-[9px]">
                <span className="inline-flex items-center gap-1 text-[#F1DDE6] truncate">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: b.color }} />
                  {b.label.split(' ')[0]}
                </span>
                <span className="text-white font-semibold tabular-nums">{b.percentage}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4 Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        <FilterChip
          active={tab === 'detailed'}
          label="Detailed Earnings"
          icon={<List size={12} />}
          onClick={() => setTab('detailed')}
        />
        <FilterChip
          active={tab === 'payouts'}
          label="Payout History"
          icon={<History size={12} />}
          onClick={() => setTab('payouts')}
        />
        <FilterChip
          active={tab === 'fans'}
          label="My Fans"
          icon={<Users size={12} />}
          onClick={() => setTab('fans')}
        />
        <FilterChip
          active={tab === 'rewards'}
          label="Rewards"
          icon={<Gift size={12} />}
          onClick={() => setTab('rewards')}
        />
      </div>

      {/* Tab Content Panel */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-3">
        {tab === 'detailed' && (
          <div className="space-y-2">
            {selectedEarningsCategory && (
              <div className="flex items-center justify-between rounded-xl bg-[#2A0717] border border-[#FF4D97]/70 px-3 py-1.5 text-[11px]">
                <span className="text-[#FFE36B] font-semibold capitalize">
                  Filtered by: {selectedEarningsCategory.replace('_', ' ')}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedEarningsCategory(null)}
                  className="inline-flex items-center gap-1 text-white hover:text-[#FF8DC0] cursor-pointer"
                >
                  Clear <X size={12} />
                </button>
              </div>
            )}

            {filteredTransactions.length === 0 ? (
              <p className="text-xs text-center text-[#D9C9D0] py-6">
                No earnings transactions recorded for this view yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#8A1A4C]/55 text-[10px] text-[#D9C9D0]">
                      <th className="pb-2 font-medium">Date &amp; Time</th>
                      <th className="pb-2 font-medium">Type</th>
                      <th className="pb-2 font-medium">Details</th>
                      <th className="pb-2 font-medium text-right">Earnings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#8A1A4C]/35 text-[10.5px]">
                    {filteredTransactions.slice(0, 15).map((tx) => (
                      <tr key={tx.id}>
                        <td className="py-2 pr-1 text-[#E6D6DD] whitespace-nowrap">{tx.dateLabel}</td>
                        <td className="py-2 pr-1 font-semibold text-white">
                          <span className="inline-flex items-center gap-1">
                            {tx.category === 'video_call' && <Video size={11} className="text-[#FF3D8B]" />}
                            {tx.category === 'voice_call' && <Phone size={11} className="text-[#FFC928]" />}
                            {tx.category === 'paid_chat' && <MessageCircle size={11} className="text-[#B45CFF]" />}
                            {tx.category === 'live_stream' && <Radio size={11} className="text-[#22C55E]" />}
                            {tx.category === 'fan_gifts' && <Gift size={11} className="text-[#1EA7FF]" />}
                            <span className="truncate max-w-[95px]">{tx.title}</span>
                          </span>
                        </td>
                        <td className="py-2 pr-1 text-[#D9C9D0] truncate max-w-[90px]">{tx.details}</td>
                        <td className="py-2 text-right font-bold text-[#A3E635] tabular-nums whitespace-nowrap">
                          + ₹ {formatInr(tx.amountInr)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {tab === 'payouts' && (
          <div className="divide-y divide-[#8A1A4C]/40">
            {userPayouts.length === 0 ? (
              <p className="text-xs text-center text-[#D9C9D0] py-6">
                No payouts yet. Request a withdrawal once your balance reaches ₹500.
              </p>
            ) : (
              userPayouts.map((po) => (
                <div key={po.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-white">
                      {po.method} • {po.destination}
                    </p>
                    <p className="text-[10.5px] text-[#D9C9D0]">{po.dateLabel}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-[#FFE36B] tabular-nums">₹ {formatInr(po.amountInr)}</p>
                    <span
                      className={`text-[9.5px] font-semibold capitalize ${
                        po.status === 'completed' ? 'text-[#4ADE80]' : 'text-[#FFE36B]'
                      }`}
                    >
                      {po.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'fans' && (
          <div className="divide-y divide-[#8A1A4C]/40">
            {state.topFans.map((fan) => (
              <div key={fan.id} className="py-2 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-bold text-[#FFC928] w-4">#{fan.rank}</span>
                  <SafeImage
                    src={fan.avatar}
                    alt={fan.name}
                    className="w-9 h-9 rounded-full object-cover object-top border border-[#FFC928]"
                  />
                  <div>
                    <p className="text-xs font-semibold text-white">{fan.name}</p>
                    <p className="text-[10px] text-[#FF8DC0]">{fan.badge}</p>
                  </div>
                </div>
                <span className="text-xs font-bold text-[#FFE36B] tabular-nums">
                  ₹ {formatInr(fan.spentInr)}
                </span>
              </div>
            ))}
          </div>
        )}

        {tab === 'rewards' && (
          <div className="text-center py-4 space-y-2">
            <Crown size={34} className="text-[#FFC928] mx-auto" fill="#FFC928" />
            <p className="text-sm font-bold text-white">
              Creator Milestone Points: {formatInr(currentWallet.rewardsPoints)} pts
            </p>
            <p className="text-xs text-[#D9C9D0]">
              Earn bonus payout multipliers by hosting 3+ live streams per week.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
