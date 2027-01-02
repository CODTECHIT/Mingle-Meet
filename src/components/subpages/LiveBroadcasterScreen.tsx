import React, { useEffect, useRef, useState } from 'react';
import {
  CameraOff,
  CheckCircle2,
  Eye,
  Gift,
  Megaphone,
  Mic,
  MicOff,
  Play,
  Radio,
  RefreshCw,
  Send,
  ShieldCheck,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { LiveComment } from '../../models/types';
import { apiRequest } from '../../services/apiClient';
import { getSocket } from '../../services/socketClient';
import { fetchIceServers, startLocalMedia, stopMediaStream } from '../../services/webrtcClient';
import { formatInr } from '../../utils/earningsMath';
import { GlowButton, SafeImage } from '../shared/CommonUI';

export const LiveBroadcasterScreen: React.FC = () => {
  const { state, navigate, completeBroadcastSession, showToast } = useApp();
  const user = state.currentUser!;
  const [phase, setPhase] = useState<'setup' | 'live' | 'summary'>('setup');
  const [title, setTitle] = useState('Evening Q&A with My Fans 💕');
  const [micMuted, setMicMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [viewers, setViewers] = useState(0);
  const [giftsCount, setGiftsCount] = useState(0);
  const [earningsInr, setEarningsInr] = useState(0);
  const [pinnedNote, setPinnedNote] = useState<string>('');
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [showNoteComposer, setShowNoteComposer] = useState(false);
  const [safetySheetOpen, setSafetySheetOpen] = useState(false);
  const [liveComments, setLiveComments] = useState<LiveComment[]>([]);
  const [floatingGift, setFloatingGift] = useState<string | null>(null);
  const [floatingHearts, setFloatingHearts] = useState<number[]>([]);
  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const viewerPcsRef = useRef<Map<string, RTCPeerConnection>>(new Map());

  useEffect(() => {
    if (phase === 'summary') {
      stopMediaStream(streamRef.current);
      streamRef.current = null;
      return;
    }
    let cancelled = false;
    (async () => {
      const s = await startLocalMedia({ audio: true, video: true });
      if (cancelled) {
        stopMediaStream(s);
        return;
      }
      streamRef.current = s;
      if (previewVideoRef.current && s) {
        previewVideoRef.current.srcObject = s;
      }
    })();
    return () => {
      cancelled = true;
      stopMediaStream(streamRef.current);
      streamRef.current = null;
    };
  }, [phase]);

  useEffect(() => {
    streamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !micMuted;
    });
  }, [micMuted]);

  useEffect(() => {
    streamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = !camOff;
    });
  }, [camOff]);

  useEffect(() => {
    if (phase !== 'live') return;
    const t = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'live' || !activeSessionId) return;
    let cancelled = false;
    const socket = getSocket();
    socket?.emit('live:join', activeSessionId, { isHost: true });
    let iceServersCache: RTCIceServer[] | null = null;
    void fetchIceServers().then((servers) => {
      iceServersCache = servers;
    });
    const appliedAnswerByViewer = new Map<string, string>();
    const appliedIceCountByViewer = new Map<string, number>();

    const onStats = (payload: {
      sessionId?: string;
      viewersCount?: number;
      giftsCount?: number;
      earningsInr?: number;
    }) => {
      if (payload?.sessionId !== activeSessionId) return;
      if (typeof payload.viewersCount === 'number') setViewers(payload.viewersCount);
      if (typeof payload.giftsCount === 'number') setGiftsCount(payload.giftsCount);
      if (typeof payload.earningsInr === 'number') setEarningsInr(payload.earningsInr);
    };

    const onComment = (c: LiveComment & { sessionId?: string }) => {
      if (c?.sessionId === activeSessionId) {
        setLiveComments((prev) => [...prev.slice(-14), c]);
      }
    };

    const onGift = (g: { sessionId?: string; senderName: string; giftName: string; giftEmoji: string }) => {
      if (g?.sessionId !== activeSessionId) return;
      setFloatingGift(`${g.giftEmoji} ${g.senderName} sent ${g.giftName}`);
      setLiveComments((prev) => [
        ...prev.slice(-14),
        {
          id: `lg_${Date.now()}`,
          userId: 'gift',
          userName: g.senderName,
          badge: 'Gift',
          text: `sent ${g.giftName} ${g.giftEmoji}!`,
          createdAt: '',
        },
      ]);
      window.setTimeout(() => setFloatingGift(null), 2600);
    };

    const onHeart = (h: { sessionId?: string }) => {
      if (h?.sessionId !== activeSessionId) return;
      const id = Date.now() + Math.random();
      setFloatingHearts((prev) => [...prev.slice(-8), id]);
      window.setTimeout(() => {
        setFloatingHearts((prev) => prev.filter((x) => x !== id));
      }, 1600);
    };

    const createViewerPeer = async (viewerId: string) => {
      if (cancelled || !viewerId || viewerId === user.id || viewerPcsRef.current.has(viewerId)) return;
      const servers = iceServersCache ?? (await fetchIceServers());
      iceServersCache = servers;
      if (cancelled || viewerPcsRef.current.has(viewerId)) return;
      const pc = new RTCPeerConnection({
        iceServers: servers,
        bundlePolicy: 'max-bundle',
        rtcpMuxPolicy: 'require',
        iceCandidatePoolSize: 4,
      });
      viewerPcsRef.current.set(viewerId, pc);
      const local = streamRef.current;
      if (local) {
        local.getTracks().forEach((track) => pc.addTrack(track, local));
      }
      pc.onicecandidate = (ev) => {
        if (!ev.candidate) return;
        void apiRequest(`/live/${activeSessionId}/signal`, {
          method: 'POST',
          body: JSON.stringify({ targetUserId: viewerId, type: 'ice', candidate: ev.candidate }),
        }).catch(() => {});
        socket?.emit('live:signal', {
          sessionId: activeSessionId,
          toUserId: viewerId,
          signal: { type: 'ice', candidate: ev.candidate },
        });
      };
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      void apiRequest(`/live/${activeSessionId}/signal`, {
        method: 'POST',
        body: JSON.stringify({ targetUserId: viewerId, type: 'offer', sdp: offer }),
      }).catch(() => {});
      socket?.emit('live:signal', {
        sessionId: activeSessionId,
        toUserId: viewerId,
        signal: { type: 'offer', sdp: offer },
      });
    };

    const onViewerJoin = async (payload: { sessionId?: string; viewerUserId?: string }) => {
      if (payload?.sessionId !== activeSessionId || !payload.viewerUserId) return;
      viewerPcsRef.current.get(payload.viewerUserId)?.close();
      viewerPcsRef.current.delete(payload.viewerUserId);
      await createViewerPeer(payload.viewerUserId);
    };

    const onLiveSignal = async (payload: {
      sessionId?: string;
      fromUserId: string;
      signal: { type: string; sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit };
    }) => {
      if (payload?.sessionId !== activeSessionId) return;
      const pc = viewerPcsRef.current.get(payload.fromUserId);
      if (!pc) return;
      if (payload.signal.type === 'answer' && payload.signal.sdp) {
        const sdpStr = payload.signal.sdp.sdp ?? '';
        if (sdpStr && appliedAnswerByViewer.get(payload.fromUserId) !== sdpStr) {
          appliedAnswerByViewer.set(payload.fromUserId, sdpStr);
          await pc.setRemoteDescription(new RTCSessionDescription(payload.signal.sdp)).catch(() => {});
        }
      } else if (payload.signal.type === 'ice' && payload.signal.candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(payload.signal.candidate)).catch(() => {});
      }
    };

    const pollHostSignals = async () => {
      if (cancelled) return;
      try {
        const res = await apiRequest<{
          viewersCount?: number;
          viewerIds?: string[];
          viewers?: Record<string, { answer?: RTCSessionDescriptionInit | null; viewerIce?: RTCIceCandidateInit[] }>;
          comments?: LiveComment[];
        }>(`/live/${activeSessionId}/signals`);
        if (cancelled) return;
        if (typeof res.viewersCount === 'number') setViewers(res.viewersCount);
        if (Array.isArray(res.comments) && res.comments.length > 0) {
          setLiveComments(res.comments.slice(-15));
        }
        const activeIds = new Set(res.viewerIds ?? []);
        for (const [vid, pc] of viewerPcsRef.current.entries()) {
          if (!activeIds.has(vid)) {
            pc.close();
            viewerPcsRef.current.delete(vid);
            appliedAnswerByViewer.delete(vid);
            appliedIceCountByViewer.delete(vid);
          }
        }
        for (const vid of activeIds) {
          if (!viewerPcsRef.current.has(vid)) {
            await createViewerPeer(vid);
          }
          const pc = viewerPcsRef.current.get(vid);
          const vState = res.viewers?.[vid];
          if (pc && vState) {
            if (vState.answer?.sdp && appliedAnswerByViewer.get(vid) !== vState.answer.sdp) {
              appliedAnswerByViewer.set(vid, vState.answer.sdp);
              await pc.setRemoteDescription(new RTCSessionDescription(vState.answer)).catch(() => {});
            }
            const iceList = Array.isArray(vState.viewerIce) ? vState.viewerIce : [];
            const prevCount = appliedIceCountByViewer.get(vid) ?? 0;
            if (iceList.length > prevCount && pc.remoteDescription) {
              appliedIceCountByViewer.set(vid, iceList.length);
              for (const cand of iceList.slice(prevCount)) {
                await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
              }
            }
          }
        }
      } catch {
        // ignore transient polling errors
      }
    };

    const pollTimer = window.setInterval(() => void pollHostSignals(), 800);
    void pollHostSignals();

    socket?.on('live:stats', onStats);
    socket?.on('live:comment', onComment);
    socket?.on('live:gift', onGift);
    socket?.on('live:heart', onHeart);
    socket?.on('live:viewer-join', onViewerJoin);
    socket?.on('live:signal', onLiveSignal);
    return () => {
      cancelled = true;
      window.clearInterval(pollTimer);
      socket?.off('live:stats', onStats);
      socket?.off('live:comment', onComment);
      socket?.off('live:gift', onGift);
      socket?.off('live:heart', onHeart);
      socket?.off('live:viewer-join', onViewerJoin);
      socket?.off('live:signal', onLiveSignal);
      socket?.emit('live:leave', activeSessionId);
      viewerPcsRef.current.forEach((pc) => pc.close());
      viewerPcsRef.current.clear();
    };
  }, [phase, activeSessionId, user.id]);

  const handleStartStream = async () => {
    setViewers(0);
    setGiftsCount(0);
    setEarningsInr(0);
    try {
      const res = await apiRequest<{ session: { id: string } }>('/live/start', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim() || 'Live with My Fans 💕',
          category: 'Trending',
          pinnedNote: pinnedNote.trim() || undefined,
        }),
      });
      setActiveSessionId(res.session.id);
    } catch {
      // still enter live view locally if transient
    }
    setPhase('live');
  };

  const handleEndStream = () => {
    if (activeSessionId) {
      getSocket()?.emit('live:leave', activeSessionId);
      void apiRequest(`/live/${activeSessionId}/end`, { method: 'POST' }).catch(() => {});
    }
    completeBroadcastSession(title, Math.max(elapsedSec, 5), viewers, giftsCount, earningsInr);
    setPhase('summary');
  };

  const handlePinAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteInput.trim();
    if (!trimmed) return;
    setPinnedNote(trimmed);
    setNoteInput('');
    setShowNoteComposer(false);
    if (activeSessionId) {
      void apiRequest(`/live/${activeSessionId}/pinned-note`, {
        method: 'PATCH',
        body: JSON.stringify({ pinnedNote: trimmed }),
      }).catch(() => {});
    }
    showToast('Pinned host announcement to room', 'pink');
  };

  const handleClearPinnedNote = () => {
    setPinnedNote('');
    if (activeSessionId) {
      void apiRequest(`/live/${activeSessionId}/pinned-note`, {
        method: 'PATCH',
        body: JSON.stringify({ pinnedNote: null }),
      }).catch(() => {});
    }
  };

  const mm = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const ss = String(elapsedSec % 60).padStart(2, '0');

  if (phase === 'summary') {
    return (
      <div className="min-h-full bg-[#0A0206] px-5 py-8 flex flex-col items-center justify-center text-center">
        <CheckCircle2 size={60} className="text-[#22C55E] mb-3" />
        <h2 className="text-2xl font-bold italic gold-text-gradient">Live Stream Ended</h2>
        <p className="text-xs text-[#D9C9D0] mt-1 mb-5">{title}</p>
        <div className="w-full grid grid-cols-2 gap-2.5 mb-6">
          <div className="mingle-panel-pink rounded-2xl p-3">
            <p className="text-[10px] text-[#D9C9D0]">Duration</p>
            <p className="text-base font-bold text-white tabular-nums mt-0.5">{mm}:{ss}</p>
          </div>
          <div className="mingle-panel-pink rounded-2xl p-3">
            <p className="text-[10px] text-[#D9C9D0]">Viewers</p>
            <p className="text-base font-bold text-white tabular-nums mt-0.5">{viewers}</p>
          </div>
          <div className="mingle-panel-pink rounded-2xl p-3">
            <p className="text-[10px] text-[#D9C9D0]">Gifts Received</p>
            <p className="text-base font-bold text-white tabular-nums mt-0.5">{giftsCount}</p>
          </div>
          <div className="mingle-panel-gold rounded-2xl p-3">
            <p className="text-[10px] text-[#D9C9D0]">Earned</p>
            <p className="text-base font-bold text-[#FFE36B] tabular-nums mt-0.5">
              ₹ {formatInr(earningsInr)}
            </p>
          </div>
        </div>
        <GlowButton variant="pink" size="lg" fullWidth onClick={() => navigate('female_go_live')}>
          Back to Go Live Studio
        </GlowButton>
      </div>
    );
  }

  return (
    <div className="h-full relative bg-[#0A0206] flex flex-col overflow-hidden">
      {!camOff ? (
        <video
          ref={previewVideoRef}
          autoPlay
          muted
          playsInline
          className="absolute inset-0 w-full h-full object-cover scale-x-[-1]"
        />
      ) : (
        <div className="absolute inset-0 bg-[#14030B] flex items-center justify-center text-[#D9C9D0]">
          <CameraOff size={44} />
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-transparent to-[#0A0206]/95" />

      {/* Top Controls */}
      <div className="relative z-10 px-4 pt-4 flex items-center justify-between">
        {phase === 'live' ? (
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FF1469] px-3 py-1 text-xs font-bold text-white animate-live-pulse tabular-nums">
              <Play size={10} fill="currentColor" /> LIVE {mm}:{ss}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold text-white tabular-nums">
              <Eye size={13} /> {viewers}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-black/60 border border-[#FFC928]/70 px-2.5 py-1 text-xs font-bold text-[#FFE36B] tabular-nums">
              <Gift size={12} /> ₹{formatInr(earningsInr)}
            </span>
          </div>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/65 border border-[#FF3D8B]/70 px-3 py-1 text-xs font-semibold text-white">
            <Radio size={13} className="text-[#FF3D8B]" /> Broadcast Preview
          </span>
        )}

        <button
          type="button"
          onClick={() => (phase === 'live' ? handleEndStream() : navigate('female_go_live'))}
          aria-label="Close broadcast"
          className="w-9 h-9 rounded-full bg-black/60 border border-white/30 flex items-center justify-center text-white cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      {/* Pinned Host Announcement */}
      {phase === 'live' && pinnedNote && (
        <div className="relative z-10 mx-4 mt-3 rounded-2xl bg-black/65 border border-[#FFC928]/70 px-3 py-2 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Megaphone size={14} className="text-[#FFC928] shrink-0" />
            <p className="text-xs text-white truncate">{pinnedNote}</p>
          </div>
          <button
            type="button"
            onClick={handleClearPinnedNote}
            aria-label="Clear announcement"
            className="text-[#D9C9D0] hover:text-white cursor-pointer shrink-0"
          >
            <X size={13} />
          </button>
        </div>
      )}

      {/* Bottom Area */}
      <div className="relative z-10 mt-auto px-4 pb-6 space-y-3">
        {phase === 'live' && floatingGift && (
          <div className="mx-auto w-fit px-4 py-1.5 rounded-full mingle-panel-gold text-xs font-bold text-[#FFE36B] animate-float-gift">
            {floatingGift}
          </div>
        )}
        {phase === 'live' && floatingHearts.length > 0 && (
          <div className="absolute right-5 bottom-36 flex flex-col gap-1 pointer-events-none">
            {floatingHearts.map((id) => (
              <span key={id} className="text-xl animate-bounce">❤️</span>
            ))}
          </div>
        )}
        {phase === 'live' && liveComments.length > 0 && (
          <div className="max-h-36 overflow-y-auto flex flex-col items-start gap-1.5 no-scrollbar">
            {liveComments.map((c) => (
              <div
                key={c.id}
                className="inline-block max-w-[85%] rounded-2xl bg-black/55 backdrop-blur-xs border border-white/15 px-3 py-1 text-xs text-white"
              >
                {c.badge && (
                  <span className="mr-1.5 px-1.5 py-0.5 rounded bg-[#FFC928] text-[#1A050E] text-[9px] font-extrabold">
                    {c.badge}
                  </span>
                )}
                <span className="font-bold text-[#FFE36B] mr-1.5">{c.userName}:</span>
                <span>{c.text}</span>
              </div>
            ))}
          </div>
        )}
        {phase === 'setup' ? (
          <div className="mingle-panel-pink rounded-3xl p-4 space-y-3">
            <label className="block text-xs font-semibold text-[#FFE36B]">
              Live Room Title
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1.5 w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF3D8B]"
              />
            </label>
            <p className="text-[10.5px] text-[#D9C9D0]">
              All broadcasts follow Mingle&apos;s 18+ online-only moderation guidelines. Real viewer counts and gifts update live when fans join.
            </p>
            <GlowButton variant="pink" size="lg" fullWidth onClick={handleStartStream}>
              <Video size={20} /> Go Live Now
            </GlowButton>
          </div>
        ) : (
          <div className="space-y-3">
            {showNoteComposer && (
              <form onSubmit={handlePinAnnouncement} className="flex items-center gap-2">
                <input
                  value={noteInput}
                  onChange={(e) => setNoteInput(e.target.value)}
                  placeholder="Pin a welcome note for viewers..."
                  className="flex-1 h-10 rounded-full bg-[#1B0410]/65 backdrop-blur-md border border-[#FFC928]/70 px-3.5 text-xs text-white placeholder-[#D9C9D0]/60 focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Pin note"
                  className="w-10 h-10 rounded-full mingle-btn-gold text-[#1A050E] flex items-center justify-center cursor-pointer"
                >
                  <Send size={15} />
                </button>
              </form>
            )}

            <div className="flex items-center justify-around">
              <button
                type="button"
                onClick={() => setMicMuted((v) => !v)}
                className={`w-12 h-12 rounded-full flex items-center justify-center border cursor-pointer ${
                  micMuted ? 'bg-white text-[#1A050E]' : 'bg-black/65 text-white border-white/35'
                }`}
                aria-label="Mute mic"
              >
                {micMuted ? <MicOff size={20} /> : <Mic size={20} />}
              </button>
              <button
                type="button"
                onClick={() => setCamOff((v) => !v)}
                className={`w-12 h-12 rounded-full flex items-center justify-center border cursor-pointer ${
                  camOff ? 'bg-white text-[#1A050E]' : 'bg-black/65 text-white border-white/35'
                }`}
                aria-label="Toggle camera"
              >
                {camOff ? <CameraOff size={20} /> : <Video size={20} />}
              </button>
              <button
                type="button"
                onClick={async () => {
                  const nextFacing = facingMode === 'user' ? 'environment' : 'user';
                  setFacingMode(nextFacing);
                  const nextStream = await startLocalMedia({
                    audio: false,
                    video: true,
                    facingMode: nextFacing,
                  });
                  const nextTrack = nextStream?.getVideoTracks()[0];
                  if (nextTrack && streamRef.current) {
                    streamRef.current.getVideoTracks().forEach((t) => {
                      t.stop();
                      streamRef.current?.removeTrack(t);
                    });
                    streamRef.current.addTrack(nextTrack);
                    viewerPcsRef.current.forEach((pc) => {
                      const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
                      void sender?.replaceTrack(nextTrack).catch(() => {});
                    });
                    if (previewVideoRef.current) {
                      previewVideoRef.current.srcObject = streamRef.current;
                    }
                  }
                  showToast('Camera flipped', 'pink');
                }}
                className="w-12 h-12 rounded-full bg-black/65 border border-white/35 text-white flex items-center justify-center cursor-pointer"
                aria-label="Flip camera"
              >
                <RefreshCw size={19} />
              </button>
              <button
                type="button"
                onClick={() => setShowNoteComposer((v) => !v)}
                className={`w-12 h-12 rounded-full flex items-center justify-center border cursor-pointer ${
                  showNoteComposer
                    ? 'bg-[#2B1906] text-[#FFC928] border-[#FFC928]'
                    : 'bg-black/65 text-[#FFE36B] border-[#FFC928]/60'
                }`}
                aria-label="Pin host announcement"
              >
                <Megaphone size={19} />
              </button>
              <button
                type="button"
                onClick={() => setSafetySheetOpen(true)}
                className="w-12 h-12 rounded-full bg-black/65 border border-[#22C55E]/70 text-[#4ADE80] flex items-center justify-center cursor-pointer"
                aria-label="Moderation and safety guidelines"
              >
                <ShieldCheck size={19} />
              </button>
            </div>

            <button
              type="button"
              onClick={handleEndStream}
              className="w-full h-12 rounded-full bg-[#E5383B] text-white font-bold text-sm shadow-[0_0_20px_rgba(229,56,59,0.6)] cursor-pointer"
            >
              End Live Broadcast
            </button>
          </div>
        )}
      </div>

      {/* Live Safety & Moderation Sheet */}
      {safetySheetOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1B0410]/65 backdrop-blur-md p-3">
          <div className="w-full max-w-[400px] mingle-panel-pink rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <ShieldCheck size={16} className="text-[#4ADE80]" /> Live Moderation &amp; Safety
              </h3>
              <button
                type="button"
                onClick={() => setSafetySheetOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <ul className="text-xs text-[#E6D6DD] space-y-1.5 list-disc pl-4">
              <li>18+ verified members only — never share phone numbers or exact locations.</li>
              <li>Automated content moderation monitors video &amp; chat in real time.</li>
              <li>You can report or block disruptive viewers immediately from chat.</li>
            </ul>
            <button
              type="button"
              onClick={() => {
                getSocket()?.emit('live:moderate', {
                  sessionId: activeSessionId ?? state.liveSessions[0]?.id ?? 'live',
                  targetUserId: 'all',
                  action: 'mute',
                });
                setSafetySheetOpen(false);
                showToast('Chat moderation mode enabled for room.', 'pink');
              }}
              className="w-full py-2.5 rounded-full bg-[#FF1469]/20 border border-[#FF1469]/60 text-xs font-semibold text-[#FF8BB3] cursor-pointer"
            >
              Mute Disruptive Viewers
            </button>
            <GlowButton variant="pink" size="sm" fullWidth onClick={() => setSafetySheetOpen(false)}>
              Got It
            </GlowButton>
          </div>
        </div>
      )}
    </div>
  );
};
