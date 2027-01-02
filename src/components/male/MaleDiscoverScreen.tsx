import React, { useMemo, useState } from 'react';
import {
  Compass,
  Heart,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Phone,
  Radio,
  Search,
  SlidersHorizontal,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { FilterChip, SafeImage, StatusBadge, VerifiedTick } from '../shared/CommonUI';

const DISCOVER_CHIPS = [
  { id: 'all', label: 'All' },
  { id: 'online', label: 'Online' },
  { id: 'nearby', label: 'Near Me' },
  { id: 'live', label: 'Live' },
  { id: 'new', label: 'New' },
];

export const MaleDiscoverScreen: React.FC = () => {
  const {
    state,
    visibleCreators,
    openCreatorProfile,
    openChatWithCreator,
    toggleLikeCreator,
    startCall,
  } = useApp();

  const [activeFilter, setActiveFilter] = useState('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(true);
  const [cityFilter, setCityFilter] = useState('All');
  const [sortBy, setSortBy] = useState<'recommended' | 'rating' | 'rate_low' | 'popular'>('recommended');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const shareLocation = state.currentUser?.shareLocationOptIn ?? false;
  const cities = useMemo(
    () => ['All', ...Array.from(new Set(visibleCreators.map((c) => c.city)))],
    [visibleCreators]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = visibleCreators.filter((c) => {
      if (verifiedOnly && !c.verified) return false;
      if (cityFilter !== 'All' && c.city !== cityFilter) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.city.toLowerCase().includes(q)) {
        return false;
      }
      if (activeFilter === 'online') return c.status === 'online';
      if (activeFilter === 'live') {
        return c.status === 'live' || state.liveSessions.some((s) => s.hostId === c.id && s.isLive);
      }
      if (activeFilter === 'new') return Boolean(c.isNew);
      if (activeFilter === 'nearby') return (c.approxDistanceKm ?? 99) <= 5;
      return true;
    });
    if (sortBy === 'rating') return [...list].sort((a, b) => b.rating - a.rating);
    if (sortBy === 'rate_low') return [...list].sort((a, b) => a.videoCallCoinsPerMin - b.videoCallCoinsPerMin);
    if (sortBy === 'popular') return [...list].sort((a, b) => b.followersCount - a.followersCount);
    return list;
  }, [visibleCreators, activeFilter, query, verifiedOnly, cityFilter, sortBy]);

  return (
    <div className="px-2.5 pt-2 pb-4 space-y-2.5">
      {/* Title Row */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-full bg-[#240614] border-[1.5px] border-[#FFC928] flex items-center justify-center text-[#FF3D8B] shadow-[0_0_12px_rgba(255,201,40,0.35)] shrink-0">
            <Compass size={22} />
          </div>
          <div className="min-w-0">
            <h1 className="text-[22px] font-bold italic text-white leading-tight">
              Discover
            </h1>
            <p className="text-[11px] text-[#E6D6DD] leading-tight">
              Find &amp; Connect with <span className="text-[#FF3D8B] font-semibold">Real</span> People
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            aria-label="Search creators"
            onClick={() => setSearchOpen((v) => !v)}
            className="w-9 h-9 rounded-full bg-[#1A050E] border-[1.5px] border-[#FFC928]/80 flex items-center justify-center text-white cursor-pointer"
          >
            {searchOpen ? <X size={16} /> : <Search size={16} />}
          </button>
          <button
            type="button"
            aria-label="Open discover filters"
            onClick={() => setFilterSheetOpen(true)}
            className="w-9 h-9 rounded-full bg-[#1A050E] border-[1.5px] border-[#FFC928]/80 flex items-center justify-center text-white cursor-pointer"
          >
            <SlidersHorizontal size={16} />
          </button>
        </div>
      </div>

      {/* Expandable Search Input */}
      {searchOpen && (
        <div className="flex items-center rounded-full bg-[#1A050E] border border-[#FF3D8B]/70 px-3.5 h-10">
          <Search size={15} className="text-[#FF8DC0] mr-2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or city..."
            className="w-full bg-transparent text-xs text-white placeholder-[#D9C9D0]/60 focus:outline-none"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="text-[#D9C9D0] cursor-pointer">
              <X size={14} />
            </button>
          )}
        </div>
      )}

      {/* Filter Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        {DISCOVER_CHIPS.map((f) => (
          <FilterChip
            key={f.id}
            active={activeFilter === f.id}
            label={f.label}
            icon={
              f.id === 'all' ? (
                <LayoutGrid size={12} />
              ) : f.id === 'online' ? (
                <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
              ) : f.id === 'nearby' ? (
                <MapPin size={12} className="text-[#FF3D8B]" />
              ) : f.id === 'live' ? (
                <Radio size={12} className="text-[#FF3D8B]" />
              ) : (
                <Sparkles size={12} className="text-[#FFC928]" />
              )
            }
            onClick={() => setActiveFilter(f.id)}
          />
        ))}
      </div>

      {/* 2-Column Discover Grid */}
      <div className="grid grid-cols-2 gap-3">
        {filtered.map((creator) => {
          const liked = state.likedCreatorIds.includes(creator.id);
          return (
            <div
              key={creator.id}
              onClick={() => openCreatorProfile(creator.id)}
              className="relative rounded-[18px] overflow-hidden mingle-card-gold bg-[#1A050E] h-[235px] cursor-pointer group"
            >
              <SafeImage
                src={creator.avatar}
                alt={creator.name}
                className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300"
              />
              <div className="absolute top-2 left-2 right-2 flex items-center justify-between">
                <StatusBadge status={creator.status} compact />
                <button
                  type="button"
                  aria-label={`Like ${creator.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleLikeCreator(creator.id);
                  }}
                  className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
                >
                  <Heart
                    size={16}
                    strokeWidth={2.2}
                    className={liked ? 'text-[#FF1469]' : 'text-white'}
                    fill={liked ? '#FF1469' : 'none'}
                  />
                </button>
              </div>

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0A0206] via-[#0A0206]/88 to-transparent pt-9 pb-2.5 px-2.5">
                <div className="flex items-center gap-1">
                  <span className="text-[13px] font-bold text-white truncate">
                    {creator.name}, {creator.age}
                  </span>
                  {creator.verified && <VerifiedTick size="xs" />}
                </div>
                <div className="flex items-center gap-1 text-[10.5px] text-[#FFE36B] mt-0.5 mb-2">
                  <MapPin size={11} className="shrink-0" />
                  <span className="truncate">
                    {shareLocation && creator.locationOptIn && creator.approxDistanceKm
                      ? `~${creator.approxDistanceKm} km`
                      : creator.city}
                  </span>
                </div>

                {/* Chat, Call, Video Pills */}
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openChatWithCreator(creator);
                    }}
                    className="rounded-full bg-[#FF1469] py-1.5 text-[9.5px] font-semibold text-white flex items-center justify-center gap-0.5 cursor-pointer"
                  >
                    <MessageCircle size={9} /> Chat
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      startCall(creator.id, creator.name, creator.avatar, 'voice', creator.voiceCallCoinsPerMin);
                    }}
                    className="rounded-full bg-[#241205] border border-[#FFC928] py-1.5 text-[9.5px] font-semibold text-[#FFE36B] flex items-center justify-center gap-0.5 cursor-pointer"
                  >
                    <Phone size={9} /> Call
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      startCall(creator.id, creator.name, creator.avatar, 'video', creator.videoCallCoinsPerMin);
                    }}
                    className="rounded-full bg-[#FF1469] py-1.5 text-[9.5px] font-semibold text-white flex items-center justify-center gap-0.5 cursor-pointer"
                  >
                    <Video size={9} /> Video
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Discover Filter & Sort Sheet */}
      {filterSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1B0410]/65 backdrop-blur-md p-3">
          <div className="w-full max-w-[410px] mingle-panel-pink rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Filter &amp; Sort Creators</h3>
              <button
                type="button"
                onClick={() => setFilterSheetOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#FFE36B] mb-2">Sort By</p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'recommended', label: 'Recommended' },
                  { id: 'rating', label: 'Highest Rated' },
                  { id: 'popular', label: 'Most Popular' },
                  { id: 'rate_low', label: 'Lowest Coin Rate' },
                ].map((opt) => (
                  <FilterChip
                    key={opt.id}
                    active={sortBy === opt.id}
                    label={opt.label}
                    onClick={() => setSortBy(opt.id as typeof sortBy)}
                  />
                ))}
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#FFE36B] mb-2">City</p>
              <div className="flex flex-wrap gap-1.5">
                {cities.map((city) => (
                  <FilterChip
                    key={city}
                    active={cityFilter === city}
                    label={city}
                    onClick={() => setCityFilter(city)}
                  />
                ))}
              </div>
            </div>

            <label className="flex items-center justify-between rounded-2xl bg-[#13030A] border border-[#8A1A4C]/60 px-3.5 py-2.5 cursor-pointer">
              <span className="text-xs font-semibold text-white">Verified 18+ Profiles Only</span>
              <input
                type="checkbox"
                checked={verifiedOnly}
                onChange={(e) => setVerifiedOnly(e.target.checked)}
                className="h-4 w-4 accent-[#FF1469]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCityFilter('All');
                  setSortBy('recommended');
                  setVerifiedOnly(true);
                  setActiveFilter('all');
                }}
                className="py-2.5 rounded-full bg-white/10 text-xs font-semibold text-white cursor-pointer"
              >
                Reset All
              </button>
              <button
                type="button"
                onClick={() => setFilterSheetOpen(false)}
                className="py-2.5 rounded-full mingle-btn-pink text-xs font-bold text-white cursor-pointer"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
