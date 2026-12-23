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
  SlidersHorizontal,
  Sparkles,
  Video,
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

  const banners = MingleRepository.getBanners();
  const filters = MingleRepository.getConfig().homeFilters;

  const [slideIdx, setSlideIdx] = useState(0);
  const [activeFilter, setActiveFilter] = useState('all');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [cityFilter, setCityFilter] = useState('All');

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % banners.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [banners.length]);

  const filteredCreators = useMemo(() => {
    return visibleCreators.filter((c) => {
      if (cityFilter !== 'All' && c.city !== cityFilter) return false;
      if (activeFilter === 'online') return c.status === 'online';
      if (activeFilter === 'live') return c.status === 'live';
      if (activeFilter === 'new') return Boolean(c.isNew);
      if (activeFilter === 'nearby') return (c.approxDistanceKm ?? 99) <= 5;
      return true;
    });
  }, [visibleCreators, activeFilter, cityFilter]);

  const activeBanner = banners[slideIdx];
  const cities = ['All', ...Array.from(new Set(visibleCreators.map((c) => c.city)))];

  return (
    <div className="px-2.5 pt-2 pb-4 space-y-3">
      {/* 3-Slide Private Space Promo Banner */}
      <div className="relative rounded-[18px] overflow-hidden mingle-panel-pink light-streak-top">
        <div className="relative h-[168px] flex items-center justify-between px-3.5 py-3 overflow-hidden">
          {/* Ambient glow & neon heart behind portrait */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'radial-gradient(circle at 80% 50%, rgba(255,20,105,0.45) 0%, rgba(26,5,14,0.2) 65%)',
            }}
          />
          <NeonHeartBackdrop className="absolute -right-2 top-1/2 -translate-y-1/2 w-44 h-40 opacity-85" />

          {/* Left Copy */}
          <div className="relative z-10 w-[60%] flex flex-col items-start">
            <div className="flex items-center gap-1 ml-7 -mb-1">
              <Crown size={18} className="text-[#FFC928]" fill="#FFC928" />
            </div>
            <div className="flex items-baseline gap-1.5 leading-none">
              <span className="font-script text-[29px] font-bold gold-text-gradient drop-shadow">
                {activeBanner.titleScript}
              </span>
              <span className="font-script text-[29px] font-bold pink-text-gradient drop-shadow">
                {activeBanner.titleAccent}
              </span>
            </div>

            <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-[10px] font-semibold text-white/95 mt-1">
              {activeBanner.features.map((feat, idx) => (
                <span key={feat} className="inline-flex items-center gap-1">
                  {idx === 0 && <MessageCircle size={10} className="text-[#FF8DC0]" />}
                  {idx === 1 && <Phone size={10} className="text-[#FFC928]" />}
                  {idx === 2 && <Video size={10} className="text-[#FF8DC0]" />}
                  {idx === 3 && <Radio size={10} className="text-[#FF4D97]" />}
                  {feat}
                </span>
              ))}
            </div>

            <p className="text-[10.5px] text-[#F1DDE6] leading-snug mt-1 max-w-[190px]">
              {activeBanner.subtitle}
            </p>

            <button
              type="button"
              onClick={() =>
                navigate(slideIdx === 1 ? 'male_live_streams' : 'male_private_space')
              }
              className="mt-2 inline-flex items-center gap-1.5 rounded-full mingle-btn-gold px-4 py-1.5 text-xs font-bold text-[#1A050E] active:scale-95 transition-transform cursor-pointer"
            >
              <span>{activeBanner.ctaLabel}</span>
              <ArrowRight size={13} strokeWidth={2.6} />
            </button>
          </div>

          {/* Right Portrait + Gold Lock */}
          <div className="relative z-10 w-[40%] h-full flex items-end justify-end">
            <span className="absolute left-0 top-7 w-7 h-7 rounded-xl bg-gradient-to-b from-[#FFE36B] to-[#F5A300] text-[#1A050E] flex items-center justify-center shadow-[0_0_12px_rgba(255,201,40,0.75)] z-20">
              <Lock size={14} strokeWidth={2.6} />
            </span>
            <SafeImage
              src={resolvePortrait(activeBanner.portraitKey)}
              alt="Private Space Creator"
              className="w-[116px] h-[146px] object-cover object-top rounded-2xl border border-[#FF4D97]/70 shadow-[0_0_18px_rgba(255,20,105,0.5)]"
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
        <div className="grid grid-cols-3 gap-2">
          {filteredCreators.slice(0, 6).map((creator) => {
            const liked = state.likedCreatorIds.includes(creator.id);
            return (
              <div
                key={creator.id}
                className="relative rounded-[16px] overflow-hidden mingle-card-gold bg-[#1A050E] flex flex-col"
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => openCreatorProfile(creator.id)}
                  onKeyDown={(e) => e.key === 'Enter' && openCreatorProfile(creator.id)}
                  className="relative h-[196px] cursor-pointer group"
                >
                  <SafeImage
                    src={creator.avatar}
                    alt={`${creator.name}, ${creator.age}`}
                    className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300"
                  />
                  {/* Top Badges */}
                  <div className="absolute top-1.5 left-1.5 right-1.5 flex items-center justify-between">
                    <StatusBadge status={creator.status} compact />
                    <button
                      type="button"
                      aria-label={`Like ${creator.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLikeCreator(creator.id);
                      }}
                      className="w-6 h-6 rounded-full bg-black/45 flex items-center justify-center cursor-pointer active:scale-90 transition-transform"
                    >
                      <Heart
                        size={13}
                        className={liked ? 'text-[#FF1469]' : 'text-white'}
                        fill={liked ? '#FF1469' : 'none'}
                      />
                    </button>
                  </div>

                  {/* Bottom Gradient Scrim + Name + Round Action Buttons */}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0A0206] via-[#0A0206]/85 to-transparent pt-8 pb-1.5 px-1.5">
                    <div className="flex items-center gap-1 mb-1.5">
                      <span className="text-[11.5px] font-bold text-white truncate">
                        {creator.name}, {creator.age}
                      </span>
                      {creator.verified && <VerifiedTick size="xs" />}
                    </div>

                    <div className="grid grid-cols-3 gap-1 text-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openChatWithCreator(creator);
                        }}
                        className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-90 transition-transform"
                      >
                        <span className="w-7 h-7 rounded-full mingle-btn-pink flex items-center justify-center text-white">
                          <MessageCircle size={13} fill="currentColor" />
                        </span>
                        <span className="text-[8.5px] text-white/95 font-medium leading-none">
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
                        className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-90 transition-transform"
                      >
                        <span className="w-7 h-7 rounded-full mingle-btn-gold flex items-center justify-center text-[#1A050E]">
                          <Phone size={13} fill="currentColor" />
                        </span>
                        <span className="text-[8.5px] text-white/95 font-medium leading-none">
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
                        className="flex flex-col items-center gap-0.5 cursor-pointer active:scale-90 transition-transform"
                      >
                        <span className="w-7 h-7 rounded-full mingle-btn-pink flex items-center justify-center text-white">
                          <Video size={13} fill="currentColor" />
                        </span>
                        <span className="text-[8.5px] text-white/95 font-medium leading-none">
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
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/70">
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
