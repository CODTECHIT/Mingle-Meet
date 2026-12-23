import React from 'react';
import {
  Ban,
  Calendar,
  ChevronRight,
  Crown,
  Gift,
  Headphones,
  Heart,
  HeartHandshake,
  Image as ImageIcon,
  Info,
  LayoutDashboard,
  LogOut,
  MapPin,
  Plus,
  Receipt,
  RefreshCw,
  Settings,
  ShieldCheck,
  Sparkles,
  User,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MingleRepository } from '../../repository/mingleRepository';
import { MINGLE_ASSETS } from '../../theme/theme';
import { AppScreen } from '../../models/types';
import { formatInr } from '../../utils/earningsMath';
import { PinkWaveFooter, SafeImage, VerifiedTick } from './CommonUI';

function renderMenuIcon(name: string) {
  const cls = 'text-[#FFC928] shrink-0';
  switch (name) {
    case 'crown': return <Crown size={19} className={cls} fill="#FFC928" />;
    case 'user': return <User size={19} className={cls} />;
    case 'users': return <Users size={19} className={cls} />;
    case 'user-check': return <UserCheck size={19} className={cls} />;
    case 'wallet': return <Wallet size={19} className={cls} />;
    case 'calendar': return <Calendar size={19} className={cls} />;
    case 'map-pin': return <MapPin size={19} className="text-[#FF1469] shrink-0" />;
    case 'heart': return <Heart size={19} className={cls} />;
    case 'ban': return <Ban size={19} className={cls} />;
    case 'settings': return <Settings size={19} className={cls} />;
    case 'headphones': return <Headphones size={19} className={cls} />;
    case 'shield-check': return <ShieldCheck size={19} className={cls} />;
    case 'heart-handshake': return <HeartHandshake size={19} className={cls} />;
    case 'image': return <ImageIcon size={19} className={cls} />;
    case 'receipt': return <Receipt size={19} className={cls} />;
    case 'sparkles': return <Sparkles size={19} className={cls} />;
    default: return <Info size={19} className={cls} />;
  }
}

export const SideDrawer: React.FC = () => {
  const {
    state,
    drawerOpen,
    setDrawerOpen,
    navigate,
    currentWallet,
    logout,
    switchRole,
    openLegalDoc,
  } = useApp();

  if (!drawerOpen || !state.currentUser) return null;

  const user = state.currentUser;
  const isFemale = user.role === 'female';
  const menuItems = isFemale
    ? MingleRepository.getFemaleDrawerItems()
    : MingleRepository.getMaleDrawerItems();

  return (
    <div className="fixed inset-0 z-50 flex justify-center">
      <div className="w-full max-w-[430px] relative flex">
        {/* Backdrop */}
        <button
          type="button"
          aria-label="Close menu backdrop"
          onClick={() => setDrawerOpen(false)}
          className="absolute inset-0 bg-black/70 backdrop-blur-[2px]"
        />

        {/* Drawer Panel */}
        <aside
          className="relative z-10 w-[83%] max-w-[330px] h-full bg-[#0C0207] border-r-[1.5px] border-[#FF2D7A]/70 shadow-[10px_0_36px_rgba(255,20,105,0.42)] flex flex-col overflow-hidden"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 90% 28% at 30% 0%, rgba(255, 20, 105, 0.34) 0%, transparent 70%), radial-gradient(ellipse 80% 24% at 50% 100%, rgba(255, 20, 105, 0.26) 0%, transparent 70%)',
          }}
        >
          {/* Sweeping Top Silk Wave */}
          <svg
            viewBox="0 0 330 84"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="absolute top-0 inset-x-0 w-full h-20 pointer-events-none opacity-60"
          >
            <path
              d="M-10 56 C70 22, 165 82, 340 34"
              stroke="rgba(255, 95, 170, 0.55)"
              strokeWidth="2.5"
            />
            <path
              d="M-10 72 C95 44, 210 92, 340 54"
              stroke="rgba(255, 201, 40, 0.35)"
              strokeWidth="1.8"
            />
          </svg>

          {/* Header with Official Logo & Close */}
          <div className="relative z-10 flex items-center justify-between px-4 pt-4 pb-2">
            <img
              src={MINGLE_ASSETS.wordmark}
              alt="Mingle"
              className="h-10 w-auto object-contain drop-shadow-[0_2px_10px_rgba(255,20,105,0.45)]"
            />
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close drawer"
              className="w-9 h-9 rounded-full flex items-center justify-center text-white/90 hover:bg-white/10 cursor-pointer"
            >
              <X size={22} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-3.5 pb-4 no-scrollbar">
            {/* Profile Card */}
            <button
              type="button"
              onClick={() => navigate('edit_profile')}
              className="w-full mingle-panel-gold rounded-2xl p-3 flex items-center gap-3 text-left mt-1 cursor-pointer active:scale-[0.98] transition-transform"
            >
              <div className="relative shrink-0">
                <SafeImage
                  src={user.avatar}
                  alt={user.fullName}
                  className="w-14 h-14 rounded-full object-cover border-2 border-[#FFC928]"
                />
                <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-gradient-to-b from-[#FFE36B] to-[#F5A300] text-[#1A050E] flex items-center justify-center border border-[#0A0206]">
                  <Crown size={11} fill="currentColor" />
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-white text-sm truncate">
                    {user.fullName}
                  </span>
                  {user.verified && <VerifiedTick size="xs" />}
                </div>
                <p className="text-xs text-[#D9C9D0] truncate">{user.handle}</p>
                <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full bg-[#2A1606] border border-[#FFC928]/70 text-[10px] font-semibold text-[#FFE36B]">
                  <Crown size={10} fill="#FFC928" />
                  {isFemale
                    ? user.verified
                      ? 'Verified Creator'
                      : 'Verification Pending'
                    : user.planTier !== 'free'
                      ? `${user.planTier.charAt(0).toUpperCase() + user.planTier.slice(1)} Member`
                      : 'Verified Member'}
                </span>
              </div>
              <ChevronRight size={18} className="text-[#D9C9D0] shrink-0" />
            </button>

            {/* Wallet & Rewards Card */}
            <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-3 mt-3 grid grid-cols-2 divide-x divide-[#FF2D7A]/45">
              <button
                type="button"
                onClick={() => navigate(isFemale ? 'withdraw' : 'wallet')}
                className="flex items-center gap-2 pr-2 text-left cursor-pointer"
              >
                <Wallet size={22} className="text-[#FFC928] shrink-0 drop-shadow-[0_0_8px_rgba(255,201,40,0.6)]" />
                <div className="min-w-0">
                  <p className="text-[11px] text-[#E6D6DD]">My Wallet</p>
                  <div className="flex items-center gap-1 mt-0.5">
                    <span className="text-xs font-bold text-white tabular-nums">
                      {isFemale
                        ? `₹${formatInr(currentWallet.earningsInrBalance)}`
                        : formatInr(currentWallet.coinsBalance)}
                    </span>
                    <span className="w-4 h-4 rounded-full bg-[#FF1469] text-white inline-flex items-center justify-center shadow-[0_0_8px_rgba(255,20,105,0.8)]">
                      <Plus size={10} strokeWidth={3} />
                    </span>
                  </div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => navigate(isFemale ? 'female_earnings' : 'wallet')}
                className="flex flex-col items-center justify-center pl-2 cursor-pointer"
              >
                <div className="relative">
                  <Gift size={20} className="text-[#FFC928] drop-shadow-[0_0_8px_rgba(255,201,40,0.55)]" />
                  <span className="absolute -top-1 -right-1.5 w-2 h-2 rounded-full bg-[#FF1469] shadow-[0_0_6px_#FF1469]" />
                </div>
                <span className="text-[11px] font-medium text-white mt-0.5">
                  My Rewards ({currentWallet.rewardsPoints})
                </span>
              </button>
            </div>

            {/* Menu List with Specular Laser Dividers */}
            <div className="mt-3">
              {menuItems.map((item) => {
                const countVal =
                  item.id === 'followers'
                    ? formatInr(user.followersCount)
                    : item.id === 'following'
                      ? formatInr(state.followedCreatorIds.length + 353)
                      : undefined;

                return (
                  <React.Fragment key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (item.route === 'legal_doc') {
                          openLegalDoc('about');
                        } else {
                          navigate(item.route as AppScreen);
                        }
                      }}
                      className="w-full flex items-center gap-3 py-2.5 px-1 text-left hover:bg-[#FF1469]/10 rounded-lg transition-colors cursor-pointer"
                    >
                      {renderMenuIcon(item.icon)}
                      <span className="text-[13px] font-medium text-white flex-1 truncate">
                        {item.label}
                      </span>
                      {item.badgeType === 'pill-pink' && item.badgeText && (
                        <span className="px-2 py-0.5 rounded-full bg-[#FF1469] text-[10px] font-semibold text-white whitespace-nowrap shadow-[0_0_10px_rgba(255,20,105,0.75)]">
                          {item.badgeText}
                        </span>
                      )}
                      {item.badgeType === 'count' && countVal && (
                        <span className="px-2 py-0.5 rounded-full bg-[#3A0B20] border border-[#FF2D7A]/60 text-[11px] font-semibold text-white tabular-nums">
                          {countVal}
                        </span>
                      )}
                      {item.badgeType === 'crown' && (
                        <Crown size={15} className="text-[#FFC928]" fill="#FFC928" />
                      )}
                      <ChevronRight size={16} className="text-[#D9C9D0]/70 shrink-0" />
                    </button>
                    <div className="mingle-laser-divider" />
                  </React.Fragment>
                );
              })}

              {/* Quick Switch Side */}
              <button
                type="button"
                onClick={() => switchRole(isFemale ? 'male' : 'female')}
                className="w-full flex items-center gap-3 py-2.5 px-1 text-left hover:bg-[#FF1469]/10 rounded-lg transition-colors cursor-pointer"
              >
                <RefreshCw size={18} className="text-[#FF3D8B] shrink-0" />
                <span className="text-[13px] font-semibold text-[#FFE36B] flex-1">
                  Switch to {isFemale ? 'Male Member' : 'Female Creator'}
                </span>
                <ChevronRight size={16} className="text-[#FFE36B]/70 shrink-0" />
              </button>
              <div className="mingle-laser-divider" />

              {/* Admin Panel Entry Point */}
              <button
                type="button"
                onClick={() => navigate('admin_panel')}
                className="w-full flex items-center gap-3 py-2.5 px-1 text-left hover:bg-[#FF1469]/10 rounded-lg transition-colors cursor-pointer"
              >
                <LayoutDashboard size={18} className="text-[#FFC928] shrink-0" />
                <span className="text-[13px] font-semibold text-white flex-1">
                  Admin Panel
                </span>
                <ChevronRight size={16} className="text-[#D9C9D0]/70 shrink-0" />
              </button>
            </div>

            {/* Logout Button */}
            <div className="mt-4 px-2">
              <button
                type="button"
                onClick={logout}
                className="w-full py-2.5 rounded-full mingle-btn-pink text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer"
              >
                <LogOut size={17} />
                Logout
              </button>
            </div>
          </div>

          <PinkWaveFooter className="-mt-6 shrink-0" />
        </aside>
      </div>
    </div>
  );
};
