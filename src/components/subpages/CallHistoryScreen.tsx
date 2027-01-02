import React, { useState } from 'react';
import { Phone, Shuffle, Video } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatInr } from '../../utils/earningsMath';
import { FilterChip, SafeImage } from '../shared/CommonUI';

export const CallHistoryScreen: React.FC = () => {
  const { state, startCall } = useApp();
  const [filter, setFilter] = useState<'all' | 'video' | 'voice' | 'random'>('all');

  const items = state.callHistory.filter((c) => (filter === 'all' ? true : c.type === filter));

  const fmtDuration = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}m ${String(s).padStart(2, '0')}s`;
  };

  return (
    <div className="px-3 pt-2.5 pb-6 space-y-3">
      <div className="mingle-banner-silk light-streak-top light-streak-bottom rounded-2xl p-3.5">
        <h1 className="text-base font-bold text-white flex items-center gap-1.5">
          <Phone size={17} className="text-[#FFC928]" />
          Call History
        </h1>
        <p className="text-[11px] text-white/90 mt-0.5">
          Audio, video &amp; random connection history with 1-tap call back
        </p>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        <FilterChip active={filter === 'all'} label={`All (${state.callHistory.length})`} onClick={() => setFilter('all')} />
        <FilterChip active={filter === 'video'} label="Video" icon={<Video size={11} />} onClick={() => setFilter('video')} />
        <FilterChip active={filter === 'voice'} label="Audio" icon={<Phone size={11} />} onClick={() => setFilter('voice')} />
        <FilterChip active={filter === 'random'} label="Random" icon={<Shuffle size={11} />} onClick={() => setFilter('random')} />
      </div>

      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl overflow-hidden">
        {items.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#D9C9D0]">No calls recorded yet.</p>
        ) : (
          items.map((item, idx) => (
            <React.Fragment key={item.id}>
              <div className="p-3 flex items-center gap-3">
                <SafeImage
                  src={item.partnerAvatar}
                  alt={item.partnerName}
                  className="w-11 h-11 rounded-full object-cover object-top border-2 border-[#FFC928] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-white truncate">{item.partnerName}</span>
                    <span className="px-2 py-0.5 rounded-full bg-[#240614] border border-[#FF3D8B]/60 text-[9px] font-semibold text-[#FF8DC0] capitalize">
                      {item.type}
                    </span>
                  </div>
                  <p className="text-[10.5px] text-[#D9C9D0] mt-0.5">
                    {fmtDuration(item.durationSec)} • {item.dateLabel}
                  </p>
                </div>
                <div className="text-right shrink-0 flex items-center gap-2">
                  <span className="text-xs font-bold text-[#FFE36B] tabular-nums">
                    {item.isFemaleEarning ? `+₹${formatInr(item.coinsOrInr)}` : `${item.coinsOrInr} coins`}
                  </span>
                  {state.currentUser?.role !== 'female' && (
                    <button
                      type="button"
                      aria-label={`Call ${item.partnerName}`}
                      onClick={() =>
                        startCall(
                          item.partnerId,
                          item.partnerName,
                          item.partnerAvatar,
                          item.type === 'voice' ? 'voice' : 'video',
                          item.type === 'voice' ? 25 : 60
                        )
                      }
                      className="w-8 h-8 rounded-full mingle-btn-pink flex items-center justify-center text-white cursor-pointer"
                    >
                      {item.type === 'voice' ? <Phone size={13} /> : <Video size={13} />}
                    </button>
                  )}
                </div>
              </div>
              {idx < items.length - 1 && <div className="mingle-laser-divider" />}
            </React.Fragment>
          ))
        )}
      </div>
    </div>
  );
};
