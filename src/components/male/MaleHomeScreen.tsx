import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Crown,
  Heart,
  LayoutGrid,
  Lock,
  MapPin,
  MessageCircle,
  Phone,
  Radio,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Video,
  Gift,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MingleRepository, resolvePortrait } from '../../repository/mingleRepository';
import {
  FilterChip,
  NeonHeartBackdrop,
  SafeImage,
  StatusBadge,
  VerifiedTick,
} from '../shared/CommonUI';

export const MaleHomeScreen: React.FC = () => {
  const {
    state,
    visibleCreators,
    navigate,
    openCreatorProfile,
    openChatWithCreator,
    toggleLikeCreator,
    startCall,
  } = useApp();

  const banners = state.banners;
  const filters = MingleRepository.getConfig().homeFilters;

  const [slideIdx, setSlideIdx] = useState(0);
  const [activeFilter, setActiveFilter] = useState('all');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [cityFilter, setCityFilter] = useState('All');

  useEffect(() => {
    if (banners.length <= 1) return;
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [banners.length]);

  const filteredCreators = useMemo(() => {
    return visibleCreators.filter((c) => {
      if (cityFilter !== 'All' && c.city !== cityFilter) return false;
      if (activeFilter === 'online') return c.status === 'online';
      if (activeFilter === 'live') {
        return c.status === 'live' || state.liveSessions.some((s) => s.hostId === c.id && s.isLive);
      }
      if (activeFilter === 'new') return Boolean(c.isNew);
      if (activeFilter === 'nearby') return (c.approxDistanceKm ?? 99) <= 5;
      return true;
    });
  }, [visibleCreators, activeFilter, cityFilter]);

  const activeBanner = (banners[slideIdx % Math.max(1, banners.length)] ?? {
    id: 'default',
    titleScript: 'Private',
    titleAccent: 'Space',
    features: ['Chat', 'Voice', 'Video', 'Live'],
    subtitle: 'Connect with verified 18+ creators on Mingle.',
    ctaLabel: 'Explore',
    portraitKey: 'ananya',
  }) as (typeof banners)[number] & {
    headline?: string;
    highlightText?: string;
    ctaText?: string;
    features?: string[];
    imageUrl?: string;
  };
  const bannerFeatures = activeBanner.features ?? [];
  const cities = ['All', ...Array.from(new Set(visibleCreators.map((c) => c.city)))];

  return (
    <div className="px-2.5 pt-2 pb-4 space-y-3">
      {/* 3-Slide Private Space Promo Banner */}
      <div className="relative rounded-[22px] overflow-hidden mingle-banner-silk light-streak-top">
        <div className="relative h-[176px] flex items-center justify-between pl-4 pr-0 py-3 overflow-hidden">
          {/* Silk wave highlight & neon heart behind portrait */}
          <svg
            viewBox="0 0 400 176"
            fill="none"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
          >
            <path
              d="M-20 140 C80 90, 170 160, 290 80 C340 48, 385 35, 420 50"
              stroke="rgba(255,140,200,0.45)"
              strokeWidth="2.5"
            />
            <path
              d="M-10 165 C100 120, 195 170, 320 105 C360 85, 390 78, 420 88"
              stroke="rgba(255,61,139,0.5)"
              strokeWidth="2"
            />
          </svg>
          <NeonHeartBackdrop className="absolute -right-3 top-1/2 -translate-y-1/2 w-[188px] h-[168px] opacity-95" />

          {/* Left Copy */}
          <div className="relative z-10 w-[61%] flex flex-col items-start">
            <div className="flex items-center gap-1 ml-9 -mb-1.5">
              <Crown size={19} className="text-[#FFE36B] drop-shadow-[0_0_6px_rgba(255,201,40,0.85)]" fill="#FFC928" />
            </div>
            <div className="flex items-baseline gap-1.5 leading-none">
              <span className="font-script text-[31px] font-bold gold-text-gradient drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
                {activeBanner.titleScript || activeBanner.headline || 'Private'}
              </span>
              <span className="font-script text-[31px] font-bold pink-text-gradient drop-shadow-[0_2px_10px_rgba(255,20,105,0.8)]">
                {activeBanner.titleAccent || activeBanner.highlightText || 'Space'}
              </span>
            </div>

            <div className="flex items-center flex-wrap gap-x-2.5 gap-y-0.5 text-[10px] font-semibold text-white mt-1.5 drop-shadow">
              {bannerFeatures.map((feat, idx) => (
                <span key={feat} className="inline-flex items-center gap-1">
                  {idx === 0 && <MessageCircle size={10} className="text-[#FF99C8]" fill="currentColor" />}
                  {idx === 1 && <Phone size={10} className="text-[#FFE36B]" fill="currentColor" />}
                  {idx === 2 && <Video size={10} className="text-[#FF99C8]" fill="currentColor" />}
                  {idx === 3 && <Radio size={10} className="text-[#FF4D97]" />}
                  {feat}
                </span>
              ))}
            </div>

            <p className="text-[10.5px] text-white/95 leading-snug mt-1.5 max-w-[198px] drop-shadow">
              {activeBanner.subtitle}
            </p>

            <button
              type="button"
              onClick={() =>
                navigate(
                  (activeBanner.actionScreen as import('../../models/types').AppScreen | undefined) ??
                    (slideIdx === 1 ? 'male_live_streams' : 'male_private_space')
                )
              }
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-full mingle-btn-gold px-4 py-1.5 text-xs font-extrabold text-[#1A050E] active:scale-95 transition-transform cursor-pointer"
            >
              <span>{activeBanner.ctaLabel || activeBanner.ctaText || 'Explore'}</span>
              <ArrowRight size={13} strokeWidth={2.8} />
            </button>
          </div>

          {/* Right Blended Portrait + Gold Lock */}
          <div className="relative z-10 w-[41%] h-full flex items-end justify-end">
            <span className="absolute left-1 top-[44%] -translate-y-1/2 w-8 h-8 rounded-xl bg-gradient-to-b from-[#FFF099] via-[#FFC928] to-[#D98200] text-[#1A050E] flex items-center justify-center shadow-[0_0_16px_rgba(255,201,40,0.85)] border border-[#FFF5C3]/70 z-20">
              <Lock size={15} strokeWidth={2.6} />
            </span>
            <SafeImage
              src={activeBanner.imageUrl || resolvePortrait(activeBanner.portraitKey)}
              alt="Private Space Creator"
              className="w-[138px] h-[174px] object-cover object-top"
            />
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  'linear-gradient(90deg, rgba(158,0,73,0.45) 0%, transparent 28%), linear-gradient(0deg, rgba(40,4,22,0.55) 0%, transparent 26%)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Carousel Dots */}
      <div className="flex items-center justify-center gap-1.5 -mt-1">
        {banners.map((b, i) => (
          <button
            key={b.id}
            type="button"
            aria-label={`Banner slide ${i + 1}`}
            onClick={() => setSlideIdx(i)}
            className={`h-1.5 rounded-full transition-all cursor-pointer ${
              slideIdx === i ? 'w-4 bg-[#FF1469]' : 'w-1.5 bg-white/30'
            }`}
          />
        ))}
      </div>

      {/* Quick Action Strip (Random, Group Rooms, Free Coins, Call History) */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { label: 'Random', icon: Shuffle, screen: 'random_connect' as const, accent: 'text-[#FF4F93]' },
          { label: 'Groups', icon: LayoutGrid, screen: 'group_rooms' as const, accent: 'text-[#FFC928]' },
          { label: 'Free Coins', icon: Gift, screen: 'rewards' as const, accent: 'text-[#34D399]' },
          { label: 'Calls', icon: Phone, screen: 'call_history' as const, accent: 'text-[#FF8BB3]' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.screen}
              type="button"
              onClick={() => navigate(item.screen)}
              className="mingle-panel-pink light-streak-top rounded-xl py-2 px-1 flex flex-col items-center justify-center gap-1 hover:border-[#FF4F93] transition cursor-pointer"
            >
              <Icon size={16} className={item.accent} />
              <span className="text-[10px] font-semibold text-white truncate max-w-full">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter Chips + Filter Button */}
      <div className="flex items-center gap-1.5">
        <div className="flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
          {filters.map((f) => (
            <FilterChip
              key={f.id}
              active={activeFilter === f.id}
              label={f.label}
              icon={
                f.id === 'all' ? (
                  <LayoutGrid size={12} />
                ) : f.id === 'online' ? (
                  <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                ) : f.id === 'live' ? (
                  <Radio size={12} className="text-[#FF3D8B]" />
                ) : f.id === 'nearby' ? (
                  <MapPin size={12} className="text-[#FF3D8B]" />
                ) : (
                  <Sparkles size={12} className="text-[#FFC928]" />
                )
              }
              onClick={() => setActiveFilter(f.id)}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => setFilterSheetOpen(true)}
          aria-label="Open filters"
          className="w-9 h-9 rounded-full bg-[#1A050E] border-[1.5px] border-[#FFC928]/80 flex items-center justify-center text-white shrink-0 active:scale-95 transition-transform cursor-pointer"
        >
          <SlidersHorizontal size={16} />
        </button>
      </div>

      {/* 3-Column Creator Card Grid (Screenshot 1) */}
      {filteredCreators.length === 0 ? (
        <div className="mingle-panel-pink rounded-2xl p-8 text-center">
          <p className="text-sm font-semibold text-white">No creators match this filter</p>
          <button
            type="button"
            onClick={() => {
              setActiveFilter('all');
              setCityFilter('All');
            }}
            className="mt-2 text-xs text-[#FF4D97] underline cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filteredCreators.slice(0, 6).map((creator) => {
            const liked = state.likedCreatorIds.includes(creator.id);
            return (
              <div
                key={creator.id}
                className="relative rounded-[18px] overflow-hidden mingle-card-gold bg-[#1A050E] flex flex-col"
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => openCreatorProfile(creator.id)}
                  onKeyDown={(e) => e.key === 'Enter' && openCreatorProfile(creator.id)}
                  className="relative h-[240px] cursor-pointer group"
                >
                  <SafeImage
                    src={creator.avatar}
                    alt={`${creator.name}, ${creator.age}`}
                    className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  {/* Top Badges */}
                  <div className="absolute top-2 left-2 right-2 flex items-center justify-between">
                    <StatusBadge status={creator.status} compact />
                    <button
                      type="button"
                      aria-label={`Like ${creator.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLikeCreator(creator.id);
                      }}
                      className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer active:scale-90 transition-transform drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
                    >
                      <Heart
                        size={17}
                        strokeWidth={2.2}
                        className={liked ? 'text-[#FF1469]' : 'text-white'}
                        fill={liked ? '#FF1469' : 'none'}
                      />
                    </button>
                  </div>

                  {/* Bottom Gradient Scrim + Name + Round Action Buttons */}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0A0206] via-[#0A0206]/85 to-transparent pt-10 pb-2.5 px-2.5">
                    <div className="flex items-center gap-1 mb-2">
                      <span className="text-[13px] font-bold text-white truncate">
                        {creator.name}, {creator.age}
                      </span>
                      {creator.verified && <VerifiedTick size="xs" />}
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 text-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openChatWithCreator(creator);
                        }}
                        className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition-transform"
                      >
                        <span className="w-8 h-8 rounded-full mingle-btn-pink flex items-center justify-center text-white">
                          <MessageCircle size={14} fill="currentColor" />
                        </span>
                        <span className="text-[9.5px] text-white/95 font-medium leading-none">
                          Message
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          startCall(
                            creator.id,
                            creator.name,
                            creator.avatar,
                            'voice',
                            creator.voiceCallCoinsPerMin
                          );
                        }}
                        className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition-transform"
                      >
                        <span className="w-8 h-8 rounded-full mingle-btn-gold flex items-center justify-center text-[#1A050E]">
                          <Phone size={14} fill="currentColor" />
                        </span>
                        <span className="text-[9.5px] text-white/95 font-medium leading-none">
                          Call
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          startCall(
                            creator.id,
                            creator.name,
                            creator.avatar,
                            'video',
                            creator.videoCallCoinsPerMin
                          );
                        }}
                        className="flex flex-col items-center gap-1 cursor-pointer active:scale-90 transition-transform"
                      >
                        <span className="w-8 h-8 rounded-full mingle-btn-pink flex items-center justify-center text-white">
                          <Video size={14} fill="currentColor" />
                        </span>
                        <span className="text-[9.5px] text-white/95 font-medium leading-none">
                          Video
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {filteredCreators.length > 6 && (
        <button
          type="button"
          onClick={() => navigate('male_discover')}
          className="w-full py-2.5 rounded-full bg-[#1C0611] border border-[#FF3D8B]/70 text-xs font-semibold text-[#FFE36B] flex items-center justify-center gap-1.5 hover:border-[#FFC928] active:scale-[0.99] transition-all cursor-pointer"
        >
          <span>View All {filteredCreators.length} Verified Creators in Discover</span>
          <ArrowRight size={13} />
        </button>
      )}

      {/* Filter Bottom Sheet */}
      {filterSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1B0410]/65 backdrop-blur-md">
          <div className="w-full max-w-[430px] mingle-panel-pink rounded-t-3xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-base font-bold text-white">Filter Creators</h3>
              <button
                type="button"
                onClick={() => setFilterSheetOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <p className="text-xs text-[#D9C9D0] mb-2">City (Opt-in approximate region)</p>
            <div className="flex flex-wrap gap-2 mb-4">
              {cities.map((city) => (
                <FilterChip
                  key={city}
                  active={cityFilter === city}
                  label={city}
                  onClick={() => setCityFilter(city)}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => setFilterSheetOpen(false)}
              className="w-full py-2.5 rounded-full mingle-btn-pink text-sm font-semibold text-white cursor-pointer"
            >
              Apply Filters
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
