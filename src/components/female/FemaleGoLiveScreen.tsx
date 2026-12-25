import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  ChevronRight,
  Clock,
  Coins,
  Crown,
  Eye,
  Gift,
  Mic,
  Play,
  Radio,
  TrendingUp,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { LiveSession } from '../../models/types';
import { formatInr } from '../../utils/earningsMath';
import { SafeImage } from '../shared/CommonUI';

export const FemaleGoLiveScreen: React.FC = () => {
  const { state, userPastStreams, navigate, showToast } = useApp();
  const [selectedStream, setSelectedStream] = useState<LiveSession | null>(null);

  const monthlyStats = useMemo(() => {
    const sessions = userPastStreams;
    return {
      count: sessions.length,
      viewers: sessions.reduce((a, s) => a + s.viewersCount, 0),
      gifts: sessions.reduce((a, s) => a + s.giftsCount, 0),
      earnings: sessions.reduce((a, s) => a + s.earningsInr, 0),
    };
  }, [userPastStreams]);

  const handleStartLive = () => {
    if (state.currentUser?.verificationStatus !== 'verified') {
      showToast('Complete 18+ identity verification before going live.', 'gold');
      navigate('verification_status');
      return;
    }
    navigate('live_broadcaster');
  };

  return (
    <div className="px-2.5 pt-2 pb-4 space-y-3">
      {/* Go Live Hero Silk Banner */}
      <div className="relative rounded-[22px] overflow-hidden mingle-banner-silk light-streak-top light-streak-bottom px-4 py-5 text-center">
        <svg
          viewBox="0 0 400 180"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none opacity-45"
        >
          <path
            d="M-20 130 C95 75, 190 155, 310 70 C355 40, 390 35, 420 45"
            stroke="rgba(255,150,205,0.55)"
            strokeWidth="2.5"
          />
          <path
            d="M-10 155 C115 110, 215 165, 335 95 C375 75, 395 70, 420 82"
            stroke="rgba(255,61,139,0.55)"
            strokeWidth="2"
          />
        </svg>
        <Crown
          size={38}
          className="absolute left-3.5 top-7 text-[#FFC928] -rotate-12 drop-shadow-[0_0_12px_rgba(255,201,40,0.8)]"
          fill="#FFC928"
        />
        <Mic
          size={44}
          className="absolute right-3.5 top-6 text-[#FF8DC0] rotate-12 drop-shadow-[0_0_14px_rgba(255,20,105,0.85)]"
        />

        <div className="relative z-10 flex flex-col items-center">
          <div className="inline-flex items-center gap-2">
            <Radio size={28} className="text-[#FF3D8B] drop-shadow-[0_0_10px_#FF1469]" />
            <h1 className="text-[28px] font-bold text-white leading-none drop-shadow">Go Live</h1>
          </div>
          <p className="text-xs text-white/95 mt-2 max-w-[260px] leading-relaxed drop-shadow">
            Start your Live Stream, Interact with Fans &amp;{' '}
            <span className="text-[#FFE36B] font-bold">Earn in Real Time!</span>
          </p>

          <button
            type="button"
            onClick={handleStartLive}
            className="mt-4 w-full max-w-[270px] h-13 rounded-full mingle-btn-pink text-white text-lg font-bold flex items-center justify-center gap-2.5 active:scale-95 transition-transform cursor-pointer shadow-[0_0_26px_rgba(255,20,105,0.75)]"
          >
            <Video size={22} fill="currentColor" />
            Start Live
          </button>
        </div>
      </div>

      {/* 4 Benefit Tiles */}
      <div className="grid grid-cols-4 gap-1.5 text-center">
        {[
          { icon: Video, title: 'Get Gifts', sub: 'From Your Fans', color: 'text-[#FF4D97]' },
          { icon: Coins, title: 'Earn Coins', sub: 'In Live', color: 'text-[#FFC928]' },
          { icon: Users, title: 'Grow Fans', sub: 'More Followers', color: 'text-[#FF8DC0]' },
          { icon: TrendingUp, title: 'Higher Earnings', sub: 'Go Live Regularly', color: 'text-[#FFC928]' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="mingle-panel-pink light-streak-top rounded-2xl p-2 flex flex-col items-center">
              <Icon size={20} className={`${item.color} mb-1`} />
              <p className="text-[10.5px] font-bold text-white leading-tight">{item.title}</p>
              <p className="text-[8.5px] text-[#D9C9D0] leading-tight mt-0.5">{item.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Your Live Performance (This Month) */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-3">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-xs font-bold text-white flex items-center gap-1.5">
            <BarChart3 size={14} className="text-[#FFC928]" />
            Your Live Performance <span className="text-[#D9C9D0] font-normal">(This Month)</span>
          </h2>
          <button
            type="button"
            onClick={() => navigate('female_earnings')}
            className="text-[#D9C9D0] cursor-pointer"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="grid grid-cols-4 gap-1 text-center divide-x divide-[#FF2D7A]/35">
          <div>
            <span className="w-6 h-6 rounded-full bg-[#FF1469] text-white inline-flex items-center justify-center mb-1 shadow-[0_0_8px_rgba(255,20,105,0.65)]">
              <Play size={11} fill="currentColor" />
            </span>
            <p className="text-sm font-bold text-white tabular-nums">{monthlyStats.count}</p>
            <p className="text-[9px] text-[#D9C9D0]">Live Sessions</p>
          </div>
          <div>
            <Eye size={18} className="text-[#FFC928] mx-auto mb-1.5 mt-0.5" />
            <p className="text-sm font-bold text-white tabular-nums">
              {formatInr(monthlyStats.viewers)}
            </p>
            <p className="text-[9px] text-[#D9C9D0]">Total Viewers</p>
          </div>
          <div>
            <Gift size={18} className="text-[#FFC928] mx-auto mb-1.5 mt-0.5" />
            <p className="text-sm font-bold text-white tabular-nums">{monthlyStats.gifts}</p>
            <p className="text-[9px] text-[#D9C9D0]">Gifts Received</p>
          </div>
          <div>
            <Coins size={18} className="text-[#FFC928] mx-auto mb-1.5 mt-0.5" />
            <p className="text-sm font-bold text-[#FFE36B] tabular-nums">
              ₹ {formatInr(monthlyStats.earnings)}
            </p>
            <p className="text-[9px] text-[#D9C9D0]">Live Earnings</p>
          </div>
        </div>
      </div>

      {/* Recent Live Streams */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-3">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-xs font-bold text-white flex items-center gap-1.5">
            <Clock size={14} className="text-[#FFC928]" /> Recent Live Streams
          </h2>
          <button
            type="button"
            onClick={() => navigate('female_earnings')}
            className="text-[11px] font-semibold text-[#FFE36B] cursor-pointer"
          >
            View All →
          </button>
        </div>

        <div>
          {userPastStreams.length === 0 ? (
            <p className="text-xs text-center text-[#D9C9D0] py-5">
              You haven&apos;t hosted a live stream yet. Tap Start Live above to begin!
            </p>
          ) : (
            userPastStreams.map((stream, idx) => (
              <React.Fragment key={stream.id}>
                <div className="py-2.5 flex items-center gap-2.5">
                  <div className="relative w-20 h-14 rounded-xl overflow-hidden border border-[#FF3D8B]/70 shrink-0 shadow-[0_0_10px_rgba(255,20,105,0.25)]">
                    <SafeImage
                      src={stream.hostAvatar}
                      alt={stream.title}
                      className="w-full h-full object-cover object-top"
                    />
                    <span className="absolute inset-0 bg-black/25 flex items-center justify-center">
                      <span className="w-6 h-6 rounded-full bg-black/60 border border-white/80 flex items-center justify-center text-white">
                        <Play size={10} fill="currentColor" />
                      </span>
                    </span>
                    <span className="absolute bottom-0.5 right-0.5 rounded bg-[#1B0410]/65 backdrop-blur-md px-1 text-[8px] font-semibold text-white tabular-nums">
                      {stream.durationLabel}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-white truncate">{stream.title}</p>
                    <p className="text-[10px] text-[#D9C9D0]">{stream.startedAtLabel}</p>
                    <div className="flex items-center gap-2 text-[10px] text-[#F1DDE6] mt-0.5">
                      <span className="inline-flex items-center gap-0.5">
                        <Eye size={10} className="text-[#FF4D97]" /> {stream.viewersCount} Views
                      </span>
                      <span>|</span>
                      <span className="inline-flex items-center gap-0.5">
                        <Gift size={10} className="text-[#FF4D97]" /> {stream.giftsCount} Gifts
                      </span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold text-[#A3E635] tabular-nums">
                      ₹ {formatInr(stream.earningsInr)}
                    </p>
                    <button
                      type="button"
                      onClick={() => setSelectedStream(stream)}
                      className="mt-1 px-3 py-0.5 rounded-full bg-[#2A0817] border border-[#FF4D97]/75 text-[10px] font-semibold text-white cursor-pointer hover:border-[#FFC928]"
                    >
                      Details
                    </button>
                  </div>
                </div>
                {idx < userPastStreams.length - 1 && <div className="mingle-laser-divider" />}
              </React.Fragment>
            ))
          )}
        </div>
      </div>

      {/* Stream Details Modal */}
      {selectedStream && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B0410]/65 backdrop-blur-md p-4">
          <div className="w-full max-w-[360px] mingle-panel-pink rounded-3xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-white">Stream Summary</h3>
              <button
                type="button"
                onClick={() => setSelectedStream(null)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <p className="text-base font-bold text-[#FFE36B]">{selectedStream.title}</p>
            <p className="text-xs text-[#D9C9D0] mb-4">{selectedStream.startedAtLabel}</p>
            <div className="grid grid-cols-2 gap-2.5 text-center">
              <div className="rounded-xl bg-[#13030A] border border-[#8A1A4C]/60 p-3">
                <p className="text-[10px] text-[#D9C9D0]">Duration</p>
                <p className="text-sm font-bold text-white mt-0.5">{selectedStream.durationLabel}</p>
              </div>
              <div className="rounded-xl bg-[#13030A] border border-[#8A1A4C]/60 p-3">
                <p className="text-[10px] text-[#D9C9D0]">Peak Viewers</p>
                <p className="text-sm font-bold text-white mt-0.5">{selectedStream.viewersCount}</p>
              </div>
              <div className="rounded-xl bg-[#13030A] border border-[#8A1A4C]/60 p-3">
                <p className="text-[10px] text-[#D9C9D0]">Gifts Received</p>
                <p className="text-sm font-bold text-white mt-0.5">{selectedStream.giftsCount}</p>
              </div>
              <div className="rounded-xl bg-[#13030A] border border-[#8A1A4C]/60 p-3">
                <p className="text-[10px] text-[#D9C9D0]">Total Earned</p>
                <p className="text-sm font-bold text-[#A3E635] mt-0.5">
                  ₹ {formatInr(selectedStream.earningsInr)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
