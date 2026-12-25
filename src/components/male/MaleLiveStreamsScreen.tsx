import React, { useMemo, useState } from 'react';
import {
  Crown,
  Eye,
  Flame,
  Heart,
  MapPin,
  Play,
  Radio,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MingleRepository } from '../../repository/mingleRepository';
import { FilterChip, SafeImage, VerifiedTick } from '../shared/CommonUI';

export const MaleLiveStreamsScreen: React.FC = () => {
  const { state, openLiveViewer } = useApp();
  const filters = MingleRepository.getConfig().liveFilters;
  const [activeFilter, setActiveFilter] = useState('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<'viewers' | 'earnings' | 'default'>('default');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const blockedIds = useMemo(
    () => new Set(state.blocks.map((b) => b.blockedUserId)),
    [state.blocks]
  );

  const sessions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = state.liveSessions.filter((s) => {
      if (blockedIds.has(s.hostId)) return false;
      if (verifiedOnly && !s.verified) return false;
      if (q && !s.hostName.toLowerCase().includes(q) && !s.topicTags.join(' ').toLowerCase().includes(q)) {
        return false;
      }
      if (activeFilter === 'all') return true;
      if (activeFilter === 'Following') return state.followedCreatorIds.includes(s.hostId) || s.category === 'Following';
      return s.category === activeFilter;
    });
    if (sortBy === 'viewers') return [...list].sort((a, b) => b.viewersCount - a.viewersCount);
    if (sortBy === 'earnings') return [...list].sort((a, b) => b.earningsInr - a.earningsInr);
    return list;
  }, [state.liveSessions, state.followedCreatorIds, blockedIds, activeFilter, query, sortBy, verifiedOnly]);

  return (
    <div className="px-2.5 pt-2 pb-4 space-y-2.5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2.5">
          <Radio size={28} className="text-[#FF1469] drop-shadow-[0_0_10px_#FF1469]" />
          <div>
            <h1 className="text-[22px] font-bold italic text-white leading-tight">
              Live Streams
            </h1>
            <p className="text-[11px] text-[#E6D6DD] leading-tight">
              Watch • Chat • Interact Live
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            className="w-9 h-9 rounded-full bg-[#1A050E] border-[1.5px] border-[#FFC928]/80 flex items-center justify-center text-white cursor-pointer"
          >
            {searchOpen ? <X size={16} /> : <Search size={16} />}
          </button>
          <button
            type="button"
            aria-label="Open live stream filters"
            onClick={() => setFilterSheetOpen(true)}
            className="w-9 h-9 rounded-full bg-[#1A050E] border-[1.5px] border-[#FFC928]/80 flex items-center justify-center text-white cursor-pointer"
          >
            <SlidersHorizontal size={16} />
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="flex items-center rounded-full bg-[#1A050E] border border-[#FF3D8B]/70 px-3.5 h-10">
          <Search size={15} className="text-[#FF8DC0] mr-2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search live hosts or topics..."
            className="w-full bg-transparent text-xs text-white placeholder-[#D9C9D0]/60 focus:outline-none"
          />
        </div>
      )}

      {/* Filter Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        {filters.map((f) => (
          <FilterChip
            key={f.id}
            active={activeFilter === f.id}
            label={f.label}
            icon={
              f.id === 'Trending' ? (
                <Flame size={12} className="text-[#FF6B35]" />
              ) : f.id === 'Popular' ? (
                <Crown size={12} className="text-[#FFC928]" fill="#FFC928" />
              ) : f.id === 'Nearby' ? (
                <MapPin size={12} className="text-[#FF3D8B]" />
              ) : f.id === 'Following' ? (
                <Heart size={12} className="text-[#FF3D8B]" fill="#FF3D8B" />
              ) : undefined
            }
            onClick={() => setActiveFilter(f.id)}
          />
        ))}
      </div>

      {/* 2-Column Live Streams Grid */}
      <div className="grid grid-cols-2 gap-3">
        {sessions.map((session) => (
          <div
            key={session.id}
            onClick={() => openLiveViewer(session.id)}
            className="relative rounded-[18px] overflow-hidden mingle-card-gold bg-[#1A050E] h-[235px] cursor-pointer group"
          >
            <SafeImage
              src={session.hostAvatar}
              alt={session.hostName}
              className="w-full h-full object-cover object-top group-hover:scale-[1.03] transition-transform duration-300"
            />

            {/* LIVE & Viewer Count */}
            <div className="absolute top-1.5 left-1.5 right-1.5 flex items-center justify-between gap-1">
              <span className="inline-flex items-center gap-0.5 rounded-full bg-gradient-to-r from-[#FF3D8B] to-[#E00054] px-1.5 py-0.5 text-[8.5px] font-bold text-white animate-live-pulse">
                <Play size={7} fill="currentColor" /> LIVE
              </span>
              <span className="inline-flex items-center gap-0.5 rounded-full bg-black/65 px-1.5 py-0.5 text-[8.5px] font-semibold text-white tabular-nums">
                <Eye size={9} /> {session.viewersCount}
              </span>
            </div>

            {/* Bottom Info + Join Live */}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0A0206] via-[#0A0206]/85 to-transparent pt-9 pb-2.5 px-2.5">
              <div className="flex items-center gap-1">
                <span className="text-[13px] font-bold text-white truncate">
                  {session.hostName}
                </span>
                {session.verified && <VerifiedTick size="xs" />}
              </div>
              <div className="flex items-center gap-1 text-[10px] text-[#E6D6DD] mt-0.5 mb-2 truncate">
                <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] shrink-0" />
                <span className="truncate">{session.topicTags.join(' • ')}</span>
              </div>
              <button
                type="button"
                className="w-full py-1.5 rounded-full mingle-btn-pink text-[10.5px] font-bold text-white flex items-center justify-center gap-1 cursor-pointer"
              >
                <Radio size={11} /> Join Live
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Live Streams Filter & Sort Sheet */}
      {filterSheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1B0410]/65 backdrop-blur-md p-3">
          <div className="w-full max-w-[410px] mingle-panel-pink rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Live Stream Options</h3>
              <button
                type="button"
                onClick={() => setFilterSheetOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#FFE36B] mb-2">Sort Streams</p>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: 'default', label: 'Featured' },
                  { id: 'viewers', label: 'Most Viewers' },
                  { id: 'earnings', label: 'Top Gifting' },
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

            <label className="flex items-center justify-between rounded-2xl bg-[#13030A] border border-[#8A1A4C]/60 px-3.5 py-2.5 cursor-pointer">
              <span className="text-xs font-semibold text-white">Verified Hosts Only</span>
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
                  setActiveFilter('all');
                  setSortBy('default');
                  setVerifiedOnly(false);
                  setQuery('');
                }}
                className="py-2.5 rounded-full bg-white/10 text-xs font-semibold text-white cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setFilterSheetOpen(false)}
                className="py-2.5 rounded-full mingle-btn-pink text-xs font-bold text-white cursor-pointer"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
