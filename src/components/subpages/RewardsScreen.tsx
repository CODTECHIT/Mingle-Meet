import React from 'react';
import { CalendarCheck, Clock, Coins, Crown, Gift, Sparkles } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatInr } from '../../utils/earningsMath';
import { GlowButton } from '../shared/CommonUI';

export const RewardsScreen: React.FC = () => {
  const { state, currentWallet, claimDailyReward, navigate } = useApp();
  const today = new Date().toISOString().slice(0, 10);
  const claimedToday = state.lastDailyCheckIn === today;
  const cfg = state.freeCoinsConfig;

  return (
    <div className="px-3 pt-2.5 pb-6 space-y-3.5">
      {/* Banner */}
      <div className="mingle-banner-silk light-streak-top light-streak-bottom rounded-2xl p-4 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-base font-bold text-white flex items-center gap-1.5">
            <Gift size={18} className="text-[#FFC928]" />
            Free Coins &amp; Talk Time
          </h1>
          <p className="text-[11px] text-white/90 mt-0.5">
            Claim daily rewards, bonus coins &amp; complimentary talk minutes
          </p>
        </div>
        <Crown size={28} className="text-[#FFC928] shrink-0" fill="#FFC928" />
      </div>

      {/* Balances */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="mingle-panel-gold light-streak-top rounded-2xl p-3">
          <Coins size={18} className="text-[#FFC928] mx-auto mb-1" />
          <p className="text-[10px] text-[#D9C9D0]">Coins</p>
          <p className="text-base font-extrabold text-[#FFE36B] tabular-nums">
            {formatInr(currentWallet.coinsBalance)}
          </p>
        </div>
        <div className="mingle-panel-pink light-streak-top rounded-2xl p-3">
          <Clock size={18} className="text-[#FF4D97] mx-auto mb-1" />
          <p className="text-[10px] text-[#D9C9D0]">Free Talk Time</p>
          <p className="text-base font-extrabold text-white tabular-nums">
            {state.freeTalkMinutes} mins
          </p>
        </div>
        <div className="mingle-panel-pink light-streak-top rounded-2xl p-3">
          <Sparkles size={18} className="text-[#FFC928] mx-auto mb-1" />
          <p className="text-[10px] text-[#D9C9D0]">Reward Pts</p>
          <p className="text-base font-extrabold text-[#FFE36B] tabular-nums">
            {formatInr(currentWallet.rewardsPoints)}
          </p>
        </div>
      </div>

      {/* Daily Check-in */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
              <CalendarCheck size={16} className="text-[#4ADE80]" /> Daily Check-In Bonus
            </h2>
            <p className="text-[11px] text-[#D9C9D0] mt-0.5">
              Claim +{cfg.dailyCheckInCoins} Free Coins &amp; +2 Free Talk Mins every day
            </p>
          </div>
        </div>
        <GlowButton
          variant={claimedToday ? 'outline-gold' : 'gold'}
          size="md"
          fullWidth
          disabled={claimedToday || !cfg.promoEnabled}
          onClick={claimDailyReward}
        >
          {claimedToday
            ? 'Claimed Today ✓'
            : `Claim +${cfg.dailyCheckInCoins} Free Coins`}
        </GlowButton>
      </div>

      {/* Welcome Bonus & Quick Recharge */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-white">Welcome Bonus Included</p>
          <p className="text-[11px] text-[#D9C9D0] mt-0.5">
            New members receive {cfg.welcomeBonusCoins} bonus coins + {cfg.freeTalkMinutes} free talk mins.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('wallet')}
          className="rounded-full mingle-btn-pink px-3.5 py-2 text-xs font-bold text-white shrink-0 cursor-pointer"
        >
          Wallet
        </button>
      </div>
    </div>
  );
};
