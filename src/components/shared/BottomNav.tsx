import React from 'react';
import {
  Coins,
  Compass,
  Crown,
  HeartHandshake,
  Home,
  Lock,
  MessageSquare,
  Radio,
  Video,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AppScreen } from '../../models/types';

export const BottomNav: React.FC = () => {
  const { state, screen, navigate, activeConversations } = useApp();
  const isFemale = state.currentUser?.role === 'female';
  const totalUnreadChats = activeConversations.reduce((acc, c) => acc + c.unreadCount, 0);

  if (isFemale) {
    const go = (target: AppScreen) => navigate(target);
    return (
      <nav
        aria-label="Creator navigation"
        className="relative shrink-0 z-30 mt-auto bg-gradient-to-t from-[#060103] via-[#12030A] to-[#260516]/95 shadow-[0_-12px_36px_rgba(255,20,105,0.45)] px-2 pb-2 pt-2"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 65% 55% at 50% 0%, rgba(255, 20, 105, 0.38) 0%, transparent 72%)',
        }}
      >
        <svg
          viewBox="0 0 430 16"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute -top-[1px] inset-x-0 w-full h-4 pointer-events-none"
        >
          <path
            d="M0 12 Q215 -4 430 12"
            stroke="url(#footerArcPinkF)"
            strokeWidth="2"
          />
          <defs>
            <linearGradient id="footerArcPinkF" x1="0" y1="0" x2="430" y2="0" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FF1469" stopOpacity="0.35" />
              <stop offset="32%" stopColor="#FF4D97" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#FFFFFF" stopOpacity="1" />
              <stop offset="68%" stopColor="#FF4D97" stopOpacity="0.9" />
              <stop offset="100%" stopColor="#FF1469" stopOpacity="0.35" />
            </linearGradient>
          </defs>
        </svg>
        <div className="grid grid-cols-5 items-end relative">
          <NavTab
            active={screen === 'female_home'}
            label="Home"
            icon={<Home size={22} />}
            onClick={() => go('female_home')}
          />
          <NavTab
            active={screen === 'female_earnings'}
            label="Earnings"
            icon={<Coins size={22} />}
            onClick={() => go('female_earnings')}
          />
          {/* Raised center Go Live orb */}
          <div className="flex flex-col items-center -mt-8">
            <button
              type="button"
              onClick={() => go('female_go_live')}
              className="w-[74px] h-[74px] rounded-full mingle-center-orb animate-orb-glow flex flex-col items-center justify-center text-[#FFE36B] active:scale-95 transition-transform cursor-pointer"
            >
              <Video size={26} fill="currentColor" strokeWidth={1.8} />
              <span className="text-[10px] font-bold text-[#FFE36B] leading-tight mt-0.5">
                Go Live
              </span>
            </button>
          </div>
          <NavTab
            active={screen === 'female_chats'}
            label="Chats"
            icon={<MessageSquare size={22} />}
            dot={totalUnreadChats > 0}
            onClick={() => go('female_chats')}
          />
          <NavTab
            active={screen === 'female_my_fans'}
            label="Meet Ups"
            icon={<HeartHandshake size={22} />}
            onClick={() => go('female_my_fans')}
          />
        </div>
      </nav>
    );
  }

  return (
    <nav
      aria-label="Member navigation"
      className="relative shrink-0 z-30 mt-auto bg-gradient-to-t from-[#060103] via-[#12030A] to-[#260516]/95 shadow-[0_-12px_36px_rgba(255,20,105,0.45)] px-2 pb-2 pt-2"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 65% 55% at 50% 0%, rgba(255, 20, 105, 0.38) 0%, transparent 72%)',
      }}
    >
      <svg
        viewBox="0 0 430 16"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute -top-[1px] inset-x-0 w-full h-4 pointer-events-none"
      >
        <path
          d="M0 12 Q215 -4 430 12"
          stroke="url(#footerArcPinkM)"
          strokeWidth="2"
        />
        <defs>
          <linearGradient id="footerArcPinkM" x1="0" y1="0" x2="430" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF1469" stopOpacity="0.35" />
            <stop offset="32%" stopColor="#FF4D97" stopOpacity="0.9" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="1" />
            <stop offset="68%" stopColor="#FF4D97" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#FF1469" stopOpacity="0.35" />
          </linearGradient>
        </defs>
      </svg>
      <div className="grid grid-cols-5 items-end relative">
        <NavTab
          active={screen === 'male_home'}
          label="Home"
          icon={<Home size={22} />}
          onClick={() => navigate('male_home')}
        />
        <NavTab
          active={screen === 'male_discover'}
          label="Discover"
          icon={<Compass size={22} />}
          onClick={() => navigate('male_discover')}
        />
        {/* Raised center Private Space orb */}
        <div className="flex flex-col items-center -mt-8">
          <button
            type="button"
            onClick={() => navigate('male_private_space')}
            className="w-[74px] h-[74px] rounded-full mingle-center-orb animate-orb-glow flex flex-col items-center justify-center active:scale-95 transition-transform cursor-pointer px-1"
          >
            <Crown size={14} className="text-[#FFE36B]" fill="#FFC928" />
            <Lock size={19} className="text-white -mt-0.5" fill="#FFE36B" strokeWidth={2.2} />
            <span className="text-[9px] font-bold text-[#FFE36B] leading-none mt-1 whitespace-nowrap">
              Private Space
            </span>
          </button>
        </div>
        <NavTab
          active={screen === 'male_live_streams'}
          label="Live Stream"
          icon={<Radio size={22} />}
          accentPink
          onClick={() => navigate('male_live_streams')}
        />
        <NavTab
          active={screen === 'male_chats'}
          label="Chats"
          icon={<MessageSquare size={22} />}
          dot={totalUnreadChats > 0}
          onClick={() => navigate('male_chats')}
        />
      </div>
    </nav>
  );
};

const NavTab: React.FC<{
  active: boolean;
  label: string;
  icon: React.ReactNode;
  dot?: boolean;
  accentPink?: boolean;
  onClick: () => void;
}> = ({ active, label, icon, dot, accentPink, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="relative flex flex-col items-center justify-center py-0.5 rounded-2xl transition-all active:scale-95 cursor-pointer text-white"
  >
    <div
      className={`relative w-10 h-8 rounded-full flex items-center justify-center transition-all ${
        active
          ? 'bg-gradient-to-b from-[#FF3D8B]/35 to-[#C8004F]/20 border border-[#FF4D97]/75 text-[#FFE36B] shadow-[0_0_16px_rgba(255,20,105,0.65)]'
          : accentPink
            ? 'text-[#FF2D7A]'
            : 'text-[#FFC928]'
      }`}
    >
      {icon}
      {dot && (
        <span className="absolute top-0.5 right-1 w-2.5 h-2.5 rounded-full bg-[#FF1469] border border-[#13030B] shadow-[0_0_6px_#FF1469]" />
      )}
    </div>
    <span
      className={`relative text-[10px] mt-0.5 leading-tight whitespace-nowrap ${
        active ? 'font-bold text-white drop-shadow-[0_0_6px_rgba(255,20,105,0.8)]' : 'font-medium text-white/90'
      }`}
    >
      {label}
    </span>
  </button>
);
