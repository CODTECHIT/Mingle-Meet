import React, { useState } from 'react';
import {
  Flag,
  MessageCircle,
  Phone,
  RefreshCw,
  Shuffle,
  Sparkles,
  Video,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { GlowButton, SafeImage, StatusBadge, VerifiedTick } from '../shared/CommonUI';

export const RandomConnectScreen: React.FC = () => {
  const {
    state,
    visibleCreators,
    openChatWithCreator,
    startCall,
    openReportBlock,
    showToast,
  } = useApp();

  const [mode, setMode] = useState<'text' | 'audio' | 'video'>('video');
  const [matchIdx, setMatchIdx] = useState(0);
  const [searching, setSearching] = useState(false);

  const pool = visibleCreators.length > 0 ? visibleCreators : state.creators;
  const matched = pool[matchIdx % pool.length];

  const pricing = state.servicePricing;
  const rate =
    mode === 'text'
      ? pricing.randomChatCoinsPerMin
      : mode === 'audio'
        ? pricing.audioCallCoinsPerMin
        : pricing.randomVideoCoinsPerMin;

  const findNext = () => {
    setSearching(true);
    window.setTimeout(() => {
      setMatchIdx((i) => (i + 1) % pool.length);
      setSearching(false);
      showToast('Matched with a verified online user!', 'pink');
    }, 450);
  };

  const connectNow = () => {
    if (!matched) return;
    if (mode === 'text') {
      openChatWithCreator(matched);
    } else {
      startCall(
        matched.id,
        matched.name,
        matched.avatar,
        mode === 'audio' ? 'voice' : 'video',
        rate
      );
    }
  };

  return (
    <div className="px-3 pt-2.5 pb-6 space-y-3">
      {/* Silk Header */}
      <div className="mingle-banner-silk light-streak-top light-streak-bottom rounded-2xl p-3.5 flex items-center justify-between gap-2">
        <div>
          <h1 className="text-base font-bold text-white flex items-center gap-1.5">
            <Shuffle size={17} className="text-[#FFC928]" />
            Random Connections
          </h1>
          <p className="text-[11px] text-white/90">
            Instant 18+ text, audio &amp; video matching with verified online users
          </p>
        </div>
        <span className="rounded-full bg-[#241207] border border-[#FFC928] px-2.5 py-1 text-[10px] font-bold text-[#FFE36B] shrink-0">
          {rate} coins/min
        </span>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { id: 'text' as const, label: 'Random Chat', icon: MessageCircle },
          { id: 'audio' as const, label: 'Random Audio', icon: Phone },
          { id: 'video' as const, label: 'Random Video', icon: Video },
        ].map((item) => {
          const Icon = item.icon;
          const active = mode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setMode(item.id)}
              className={`rounded-2xl py-2.5 px-2 flex flex-col items-center gap-1 border text-xs font-semibold cursor-pointer transition-all ${
                active
                  ? 'mingle-chip-active text-white'
                  : 'mingle-panel-pink text-[#E6D6DD]'
              }`}
            >
              <Icon size={17} />
              <span className="text-[11px]">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Matched Profile Card */}
      {matched && (
        <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-3xl overflow-hidden">
          <div className="relative h-[300px]">
            <SafeImage
              src={matched.avatar}
              alt={matched.name}
              className={`w-full h-full object-cover object-top transition-opacity duration-300 ${
                searching ? 'opacity-40' : 'opacity-100'
              }`}
            />
            <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
              <StatusBadge status={matched.status} />
              <button
                type="button"
                aria-label="Report user"
                onClick={() =>
                  openReportBlock({
                    userId: matched.id,
                    name: matched.name,
                    avatar: matched.avatar,
                    context: 'call',
                  })
                }
                className="w-8 h-8 rounded-full bg-black/60 border border-white/20 flex items-center justify-center text-[#FF8A8E] cursor-pointer"
              >
                <Flag size={14} />
              </button>
            </div>
            {searching && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/50">
                <Sparkles size={28} className="text-[#FFC928] animate-spin mb-2" />
                <span className="text-xs font-bold text-white">Finding next match…</span>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0A0206] via-[#0A0206]/85 to-transparent pt-12 pb-3 px-4">
              <div className="flex items-center gap-1.5">
                <h2 className="text-xl font-bold text-white">
                  {matched.name}, {matched.age}
                </h2>
                {matched.verified && <VerifiedTick size="sm" />}
              </div>
              <p className="text-xs text-[#FFE36B]">
                {matched.city} • {matched.languages.join(', ')}
              </p>
              <p className="text-[11px] text-[#E6D6DD] mt-1 line-clamp-2">{matched.aboutMe}</p>
            </div>
          </div>

          <div className="p-3.5 grid grid-cols-2 gap-2.5 bg-[#13030A]">
            <GlowButton variant="outline-gold" size="md" onClick={findNext}>
              <RefreshCw size={15} /> Skip / Next
            </GlowButton>
            <GlowButton variant="pink" size="md" onClick={connectNow}>
              {mode === 'text' ? <MessageCircle size={15} /> : mode === 'audio' ? <Phone size={15} /> : <Video size={15} />}
              Connect Now
            </GlowButton>
          </div>
        </div>
      )}
    </div>
  );
};
