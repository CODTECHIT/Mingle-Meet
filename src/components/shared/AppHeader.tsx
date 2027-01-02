import React from 'react';
import { Bell, ChevronLeft, Menu, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MINGLE_ASSETS } from '../../theme/theme';
import { formatInr } from '../../utils/earningsMath';

interface AppHeaderProps {
  showBack?: boolean;
  onBack?: () => void;
  hideWallet?: boolean;
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  showBack = false,
  onBack,
  hideWallet = false,
}) => {
  const {
    state,
    currentWallet,
    unreadNotificationsCount,
    setDrawerOpen,
    navigate,
    goBack,
  } = useApp();

  const isFemale = state.currentUser?.role === 'female';
  const walletDisplay = isFemale
    ? `₹ ${formatInr(currentWallet.earningsInrBalance)}`
    : formatInr(currentWallet.coinsBalance);

  return (
    <header className="sticky top-0 z-30 bg-[#0A0206]/95 backdrop-blur-md border-b border-[#8A1A4C]/35 px-3 pt-2 pb-1.5">
      <div className="flex items-center justify-between gap-2 min-h-[48px]">
        {/* Left: Fixed Hamburger Menu on every page */}
        <button
          type="button"
          aria-label="Open menu"
          onClick={() => setDrawerOpen(true)}
          className="w-10 h-10 -ml-1 flex items-center justify-center rounded-full text-[#FFC928] hover:bg-white/5 active:scale-95 transition-transform cursor-pointer shrink-0"
        >
          <Menu size={25} strokeWidth={2.3} />
        </button>

        {/* Center: Official Mingle wordmark PNG (unmodified) */}
        <button
          type="button"
          onClick={() => navigate(isFemale ? 'female_home' : 'male_home')}
          className="flex items-center justify-center cursor-pointer shrink-0"
          aria-label="Mingle Home"
        >
          <img
            src={MINGLE_ASSETS.wordmark}
            alt="Mingle — Meet • Talk • Connect"
            className="h-[36px] sm:h-[42px] w-auto object-contain select-none"
          />
        </button>

        {/* Right: Wallet pill + Notification bell */}
        <div className="flex items-center gap-1.5 shrink-0">
          {!hideWallet && (
            <button
              type="button"
              onClick={() => navigate(isFemale ? 'withdraw' : 'wallet')}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1C0B10] border border-[#FFC928]/80 pl-1.5 pr-1 py-1 shadow-[0_0_12px_rgba(255,201,40,0.28)] active:scale-95 transition-transform cursor-pointer"
              aria-label="Open wallet"
            >
              <span className="w-5 h-5 rounded-full bg-gradient-to-b from-[#FFE36B] to-[#E59200] text-[#1A050E] font-extrabold text-[11px] flex items-center justify-center shadow-inner">
                $
              </span>
              <span className="text-[12px] font-bold text-white tabular-nums tracking-tight">
                {walletDisplay}
              </span>
              <span className="w-5 h-5 rounded-full bg-gradient-to-b from-[#FF4D97] to-[#D10052] text-white flex items-center justify-center shadow-[0_0_8px_rgba(255,20,105,0.75)]">
                <Plus size={12} strokeWidth={3} />
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate('notifications')}
            aria-label="Notifications"
            className="relative w-9 h-9 flex items-center justify-center rounded-full text-[#FFC928] hover:bg-white/5 active:scale-95 transition-transform cursor-pointer"
          >
            <Bell size={22} strokeWidth={2.2} />
            {unreadNotificationsCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-[#FF1469] border border-[#0A0206] shadow-[0_0_6px_#FF1469]" />
            )}
          </button>
        </div>
      </div>

      {showBack && (
        <div className="pt-1 pb-0.5 flex items-center">
          <button
            type="button"
            onClick={onBack ?? goBack}
            aria-label="Go back"
            className="inline-flex items-center gap-1 rounded-full bg-white/5 hover:bg-white/10 border border-[#8A1A4C]/50 px-2.5 py-1 text-[11px] font-semibold text-[#FFC928] active:scale-95 transition-all cursor-pointer"
          >
            <ChevronLeft size={14} strokeWidth={2.5} />
            <span>Back</span>
          </button>
        </div>
      )}
    </header>
  );
};
