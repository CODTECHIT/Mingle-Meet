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

  const blockedIds = useMemo(
    () => new Set(state.blocks.map((b) => b.blockedUserId)),
    [state.blocks]
  );

  const sessions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return state.liveSessions.filter((s) => {
      if (blockedIds.has(s.hostId)) return false;
      if (q && !s.hostName.toLowerCase().includes(q) && !s.topicTags.join(' ').toLowerCase().includes(q)) {
        return false;
      }
      if (activeFilter === 'all') return true;
      if (activeFilter === 'Following') return state.followedCreatorIds.includes(s.hostId) || s.category === 'Following';
      return s.category === activeFilter;
    });
  }, [state.liveSessions, state.followedCreatorIds, blockedIds, activeFilter, query]);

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
            onClick={() => setActiveFilter('all')}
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

      {/* 3x3 Live Streams Grid (Screenshot 6) */}
      <div className="grid grid-cols-3 gap-2">
        {sessions.map((session) => (
          <div
            key={session.id}
            onClick={() => openLiveViewer(session.id)}
            className="relative rounded-[16px] overflow-hidden mingle-card-gold bg-[#1A050E] h-[176px] cursor-pointer group"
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
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0A0206] via-[#0A0206]/85 to-transparent pt-7 pb-1.5 px-1.5">
              <div className="flex items-center gap-1">
                <span className="text-[11px] font-bold text-white truncate">
                  {session.hostName}
                </span>
                {session.verified && <VerifiedTick size="xs" />}
              </div>
              <div className="flex items-center gap-1 text-[8.5px] text-[#E6D6DD] mt-0.5 mb-1.5 truncate">
                <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] shrink-0" />
                <span className="truncate">{session.topicTags.join(' • ')}</span>
              </div>
              <button
                type="button"
                className="w-full py-1 rounded-full mingle-btn-pink text-[9px] font-bold text-white flex items-center justify-center gap-1 cursor-pointer"
              >
                <Radio size={10} /> Join Live
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
