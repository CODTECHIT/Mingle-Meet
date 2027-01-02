import React, { useEffect, useRef, useState } from 'react';
import {
  Coins,
  Eye,
  Gift as GiftIcon,
  Heart,
  Play,
  Send,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Gift, LiveComment } from '../../models/types';
import { apiRequest } from '../../services/apiClient';
import { getSocket } from '../../services/socketClient';
import { fetchIceServers } from '../../services/webrtcClient';
import { SafeImage, VerifiedTick } from '../shared/CommonUI';
import { GiftPickerSheet } from '../shared/GiftPickerSheet';

export const LiveViewerScreen: React.FC = () => {
  const {
    state,
    currentWallet,
    selectedLiveSessionId,
    goBack,
    toggleFollowCreator,
    sendGiftInLive,
    deductCoinsLive,
    openReportBlock,
    showToast,
  } = useApp();

  const session =
    state.liveSessions.find((s) => s.id === selectedLiveSessionId) ?? state.liveSessions[0];
  const following = state.followedCreatorIds.includes(session.hostId);

  const [commentInput, setCommentInput] = useState('');
  const [giftOpen, setGiftOpen] = useState(false);
  const [floatingGift, setFloatingGift] = useState<string | null>(null);
  const [floatingHearts, setFloatingHearts] = useState<number[]>([]);
  const [hasLiveVideo, setHasLiveVideo] = useState(false);
  const [isMutedByHost, setIsMutedByHost] = useState(false);
  const [liveViewers, setLiveViewers] = useState(session.viewersCount);
  const [livePinnedNote, setLivePinnedNote] = useState(session.pinnedNote ?? '');
  const commentsListRef = useRef<HTMLDivElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const liveCoinsCarryRef = useRef(0);
  const liveCoinsPerMin = Number(
    (state.servicePricing as { liveStreamCoinsPerMin?: number } | undefined)?.liveStreamCoinsPerMin ?? 0
  );

  useEffect(() => {
    if (!session?.id || state.currentUser?.role !== 'male' || liveCoinsPerMin <= 0) return;
    const perSec = liveCoinsPerMin / 60;
    const t = window.setInterval(() => {
      liveCoinsCarryRef.current += perSec;
      const whole = Math.floor(liveCoinsCarryRef.current);
      if (whole >= 1) {
        liveCoinsCarryRef.current -= whole;
        deductCoinsLive(whole);
      }
    }, 1000);
    return () => window.clearInterval(t);
  }, [session?.id, state.currentUser?.role, liveCoinsPerMin]);
  const [comments, setComments] = useState<LiveComment[]>(() =>
    session.comments && session.comments.length > 0
      ? session.comments
      : [
          {
            id: 'lc_welcome',
            userId: 'u_sys',
            userName: 'Mingle Safety',
            text: 'Welcome! All live rooms are moderated for 18+ respectful online interaction.',
            createdAt: '',
          },
        ]
  );

  useEffect(() => {
    if (session.comments && session.comments.length > 0) {
      setComments(session.comments);
    }
  }, [session.id]);

  useEffect(() => {
    setLiveViewers(session.viewersCount);
    setLivePinnedNote(session.pinnedNote ?? '');
  }, [session.id, session.viewersCount, session.pinnedNote]);

  useEffect(() => {
    if (!session?.id) return;
    const socket = getSocket();
    let cancelled = false;
    let pc: RTCPeerConnection | null = null;
    let appliedOfferSdp = '';
    let appliedHostIceCount = 0;
    const pendingHostIce: RTCIceCandidateInit[] = [];
    const remoteStream = new MediaStream();

    socket?.emit('live:join', session.id);
    socket?.emit('live:viewer-join', { sessionId: session.id });
    void apiRequest(`/live/${session.id}/viewer-join`, { method: 'POST' }).catch(() => {});

    const applyHostOffer = async (offer: RTCSessionDescriptionInit, hostUserId?: string) => {
      const sdpStr = offer.sdp ?? '';
      if (!sdpStr || sdpStr === appliedOfferSdp) return;
      appliedOfferSdp = sdpStr;
      pc?.close();
      const iceServers = await fetchIceServers();
      if (cancelled) return;
      pc = new RTCPeerConnection({
        iceServers,
        bundlePolicy: 'max-bundle',
        rtcpMuxPolicy: 'require',
        iceCandidatePoolSize: 4,
      });
      pc.addTransceiver('audio', { direction: 'recvonly' });
      pc.addTransceiver('video', { direction: 'recvonly' });
      pc.ontrack = (ev) => {
        if (ev.streams?.[0]) {
          ev.streams[0].getTracks().forEach((t) => {
            if (!remoteStream.getTracks().some((x) => x.id === t.id)) remoteStream.addTrack(t);
          });
        } else if (ev.track && !remoteStream.getTracks().some((x) => x.id === ev.track.id)) {
          remoteStream.addTrack(ev.track);
        }
        if (remoteStream.getVideoTracks().length > 0) setHasLiveVideo(true);
        if (remoteVideoRef.current) {
          remoteVideoRef.current.srcObject = remoteStream;
          remoteVideoRef.current.muted = true;
          void remoteVideoRef.current.play().catch(() => {});
        }
        if (remoteAudioRef.current) {
          remoteAudioRef.current.srcObject = remoteStream;
          void remoteAudioRef.current.play().catch(() => {});
        }
      };
      pc.onicecandidate = (ev) => {
        if (!ev.candidate) return;
        void apiRequest(`/live/${session.id}/signal`, {
          method: 'POST',
          body: JSON.stringify({ type: 'ice', candidate: ev.candidate }),
        }).catch(() => {});
        if (hostUserId && socket) {
          socket.emit('live:signal', {
            sessionId: session.id,
            toUserId: hostUserId,
            signal: { type: 'ice', candidate: ev.candidate },
          });
        }
      };
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      for (const cand of pendingHostIce.splice(0)) {
        await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
      }
      const ans = await pc.createAnswer();
      await pc.setLocalDescription(ans);
      void apiRequest(`/live/${session.id}/signal`, {
        method: 'POST',
        body: JSON.stringify({ type: 'answer', sdp: ans }),
      }).catch(() => {});
      if (hostUserId && socket) {
        socket.emit('live:signal', {
          sessionId: session.id,
          toUserId: hostUserId,
          signal: { type: 'answer', sdp: ans },
        });
      }
    };

    const onStats = (payload: { sessionId?: string; viewersCount?: number }) => {
      if (payload?.sessionId === session.id && typeof payload.viewersCount === 'number') {
        setLiveViewers(payload.viewersCount);
      }
    };
    const onPinnedNote = (payload: { sessionId?: string; pinnedNote?: string | null }) => {
      if (payload?.sessionId === session.id) {
        setLivePinnedNote(payload.pinnedNote ?? '');
      }
    };
    const onComment = (c: LiveComment & { sessionId?: string }) => {
      if (c?.sessionId === session.id && c.userId !== state.currentUser?.id) {
        setComments((prev) => [...prev.slice(-18), c]);
      }
    };
    const onGift = (g: { sessionId?: string; senderName: string; giftName: string; giftEmoji: string }) => {
      if (g?.sessionId !== session.id) return;
      setFloatingGift(`${g.giftEmoji} ${g.senderName} sent ${g.giftName}`);
      window.setTimeout(() => setFloatingGift(null), 2400);
    };
    const onHeart = (h: { sessionId?: string }) => {
      if (h?.sessionId !== session.id) return;
      const id = Date.now() + Math.random();
      setFloatingHearts((prev) => [...prev.slice(-8), id]);
      window.setTimeout(() => {
        setFloatingHearts((prev) => prev.filter((x) => x !== id));
      }, 1600);
    };
    const onModerated = (m: { sessionId?: string; targetUserId: string; action: 'mute' | 'kick' | 'block' }) => {
      if (m?.sessionId !== session.id) return;
      if (m.targetUserId === 'all' || m.targetUserId === state.currentUser?.id) {
        if (m.action === 'mute') {
          setIsMutedByHost(true);
          showToast('Host enabled chat moderation.', 'pink');
        } else {
          showToast('You were removed from this live room.', 'red');
          goBack();
        }
      }
    };
    const onLiveSignal = async (payload: {
      sessionId?: string;
      fromUserId: string;
      signal: { type: string; sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit };
    }) => {
      if (cancelled || payload?.sessionId !== session.id) return;
      if (payload.signal.type === 'offer' && payload.signal.sdp) {
        await applyHostOffer(payload.signal.sdp, payload.fromUserId);
      } else if (payload.signal.type === 'ice' && payload.signal.candidate) {
        if (pc?.remoteDescription) {
          await pc.addIceCandidate(new RTCIceCandidate(payload.signal.candidate)).catch(() => {});
        } else {
          pendingHostIce.push(payload.signal.candidate);
        }
      }
    };

    const pollViewerSignals = async () => {
      if (cancelled) return;
      try {
        const res = await apiRequest<{
          isLive?: boolean;
          viewersCount?: number;
          pinnedNote?: string | null;
          offer?: RTCSessionDescriptionInit | null;
          hostIce?: RTCIceCandidateInit[];
          comments?: LiveComment[];
        }>(`/live/${session.id}/signals`);
        if (cancelled) return;
        if (res.isLive === false) {
          showToast('Live stream has ended.', 'gold');
          goBack();
          return;
        }
        if (typeof res.viewersCount === 'number') setLiveViewers(res.viewersCount);
        if (res.pinnedNote !== undefined) setLivePinnedNote(res.pinnedNote ?? '');
        if (Array.isArray(res.comments) && res.comments.length > 0) {
          setComments(res.comments);
        }
        if (res.offer) {
          await applyHostOffer(res.offer);
        }
        const hostIce = Array.isArray(res.hostIce) ? res.hostIce : [];
        if (hostIce.length > appliedHostIceCount) {
          const slice = hostIce.slice(appliedHostIceCount);
          appliedHostIceCount = hostIce.length;
          for (const cand of slice) {
            if (pc?.remoteDescription) {
              await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
            } else {
              pendingHostIce.push(cand);
            }
          }
        }
      } catch {
        // ignore transient polling errors
      }
    };

    const pollTimer = window.setInterval(() => void pollViewerSignals(), 650);
    void pollViewerSignals();

    socket?.on('live:stats', onStats);
    socket?.on('live:pinned_note', onPinnedNote);
    socket?.on('live:comment', onComment);
    socket?.on('live:gift', onGift);
    socket?.on('live:heart', onHeart);
    socket?.on('live:moderated', onModerated);
    socket?.on('live:signal', onLiveSignal);
    return () => {
      cancelled = true;
      window.clearInterval(pollTimer);
      socket?.off('live:stats', onStats);
      socket?.off('live:pinned_note', onPinnedNote);
      socket?.off('live:comment', onComment);
      socket?.off('live:gift', onGift);
      socket?.off('live:heart', onHeart);
      socket?.off('live:moderated', onModerated);
      socket?.off('live:signal', onLiveSignal);
      socket?.emit('live:leave', session.id);
      void apiRequest(`/live/${session.id}/viewer-leave`, { method: 'POST' }).catch(() => {});
      pc?.close();
      setHasLiveVideo(false);
    };
  }, [session?.id, state.currentUser?.id]);

  useEffect(() => {
    const el = commentsListRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [comments.length]);

  const handleComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentInput.trim()) return;
    const text = commentInput.trim();
    void apiRequest(`/live/${session.id}/comment`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    }).catch(() => {});
    setComments((prev) => [
      ...prev.slice(-18),
      {
        id: `lc_${Date.now()}`,
        userId: state.currentUser?.id ?? 'me',
        userName: state.currentUser?.fullName ?? 'You',
        text,
        createdAt: '',
      },
    ]);
    setCommentInput('');
  };

  const handleGift = (gift: Gift) => {
    const ok = sendGiftInLive(session.id, gift);
    if (!ok) return;
    setFloatingGift(`${gift.emoji} ${gift.name}`);
    setComments((prev) => [
      ...prev.slice(-18),
      {
        id: `lc_${Date.now()}`,
        userId: state.currentUser?.id ?? 'me',
        userName: state.currentUser?.fullName ?? 'You',
        badge: 'Gift',
        text: `sent ${gift.name} ${gift.emoji}!`,
        createdAt: '',
      },
    ]);
    window.setTimeout(() => setFloatingGift(null), 2200);
  };

  return (
    <div className="h-full relative bg-[#0A0206] flex flex-col overflow-hidden">
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />
      <video
        ref={remoteVideoRef}
        autoPlay
        playsInline
        className={`absolute inset-0 w-full h-full object-cover ${hasLiveVideo ? 'opacity-100' : 'opacity-0'}`}
      />
      {!hasLiveVideo && (
        <SafeImage
          src={session.hostAvatar}
          alt={session.hostName}
          className="absolute inset-0 w-full h-full object-cover object-top"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-b from-black/65 via-transparent to-[#0A0206]/95" />

      {/* Top Live Host Bar */}
      <div className="relative z-10 px-3 pt-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 bg-black/55 backdrop-blur-sm border border-[#FF3D8B]/60 rounded-full pl-1 pr-2.5 py-1">
          <SafeImage
            src={session.hostAvatar}
            alt={session.hostName}
            className="w-8 h-8 rounded-full object-cover object-top"
          />
          <div className="leading-tight">
            <div className="flex items-center gap-1">
              <span className="text-xs font-bold text-white">{session.hostName}</span>
              {session.verified && <VerifiedTick size="xs" />}
            </div>
            <span className="text-[9.5px] text-[#FFE36B] flex items-center gap-1">
              <Eye size={10} /> {liveViewers} watching
            </span>
          </div>
          <button
            type="button"
            onClick={() => toggleFollowCreator(session.hostId)}
            className="ml-1 px-2.5 py-0.5 rounded-full mingle-btn-pink text-[10px] font-bold text-white cursor-pointer"
          >
            {following ? 'Following' : '+ Follow'}
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FF1469] px-2.5 py-1 text-[10px] font-bold text-white animate-live-pulse">
            <Play size={9} fill="currentColor" /> LIVE
          </span>
          <button
            type="button"
            aria-label="Report or Block host"
            onClick={() =>
              openReportBlock({
                userId: session.hostId,
                name: session.hostName,
                avatar: session.hostAvatar,
                context: 'live',
              })
            }
            className="w-8 h-8 rounded-full bg-black/60 border border-[#E5383B]/70 flex items-center justify-center text-[#FF8A8E] cursor-pointer"
          >
            <ShieldAlert size={15} />
          </button>
          <button
            type="button"
            aria-label="Leave live room"
            onClick={goBack}
            className="w-8 h-8 rounded-full bg-black/60 border border-white/30 flex items-center justify-center text-white cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Topic & Live Balance Pills */}
      <div className="relative z-10 px-3 mt-2 flex items-center justify-between gap-1.5 flex-wrap">
        <span className="rounded-full bg-black/50 border border-white/20 px-2.5 py-0.5 text-[10px] text-white font-medium">
          {session.title}
        </span>
        {state.currentUser?.role === 'male' && (
          <span className="inline-flex items-center gap-1 rounded-full bg-black/65 border border-[#FFC928]/70 px-2.5 py-0.5 text-[10px] font-semibold text-[#FFE36B] tabular-nums">
            <Coins size={11} />
            {currentWallet.coinsBalance.toLocaleString()}
            {liveCoinsPerMin > 0
              ? ` • ${liveCoinsPerMin}/m (${liveCoinsPerMin % 60 === 0 ? liveCoinsPerMin / 60 : (liveCoinsPerMin / 60).toFixed(2)}/s)`
              : ' • Free Live'}
          </span>
        )}
      </div>

      {livePinnedNote && (
        <div className="relative z-10 mx-3 mt-2 rounded-xl bg-black/65 border border-[#FFC928]/70 px-3 py-1.5 text-[11px] text-[#FFE36B] font-medium">
          📌 {livePinnedNote}
        </div>
      )}

      {/* Floating Gift Celebration */}
      {floatingGift && (
        <div className="relative z-20 mx-auto my-auto px-5 py-2.5 rounded-full mingle-panel-gold text-lg font-bold text-[#FFE36B] animate-float-gift">
          {floatingGift}
        </div>
      )}

      {floatingHearts.length > 0 && (
        <div className="relative z-20 self-end pr-5 mt-auto flex flex-col gap-1 pointer-events-none">
          {floatingHearts.map((id) => (
            <span key={id} className="text-xl animate-bounce">❤️</span>
          ))}
        </div>
      )}

      {/* Comments Feed + Composer */}
      <div className="relative z-10 mt-auto px-3 pb-4 space-y-2.5">
        <div
          ref={commentsListRef}
          className="max-h-44 overflow-y-auto flex flex-col items-start gap-1.5 no-scrollbar scroll-smooth"
        >
          {comments.map((c) => (
            <div
              key={c.id}
              className="inline-block max-w-[85%] rounded-2xl bg-black/55 backdrop-blur-xs border border-white/15 px-3 py-1.5 text-xs text-white"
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

        <form onSubmit={handleComment} className="flex items-center gap-2">
          <input
            value={commentInput}
            onChange={(e) => setCommentInput(e.target.value)}
            disabled={isMutedByHost}
            placeholder={isMutedByHost ? 'Chat muted by host' : 'Say something nice...'}
            className="flex-1 h-10 rounded-full bg-black/65 border border-[#FF3D8B]/65 px-3.5 text-xs text-white placeholder-white/60 focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={isMutedByHost}
            aria-label="Send comment"
            className="w-10 h-10 rounded-full mingle-btn-pink flex items-center justify-center text-white cursor-pointer shrink-0 disabled:opacity-50"
          >
            <Send size={15} />
          </button>
          <button
            type="button"
            aria-label="Send live gift"
            onClick={() => setGiftOpen(true)}
            className="w-10 h-10 rounded-full mingle-btn-gold text-[#1A050E] flex items-center justify-center cursor-pointer shrink-0"
          >
            <GiftIcon size={18} />
          </button>
          <button
            type="button"
            aria-label="Send heart"
            onClick={() => {
              getSocket()?.emit('live:heart', { sessionId: session.id });
              const id = Date.now() + Math.random();
              setFloatingHearts((prev) => [...prev.slice(-8), id]);
              window.setTimeout(() => {
                setFloatingHearts((prev) => prev.filter((x) => x !== id));
              }, 1600);
            }}
            className="w-10 h-10 rounded-full bg-black/65 border border-[#FF3D8B] text-[#FF3D8B] flex items-center justify-center cursor-pointer shrink-0"
          >
            <Heart size={17} fill="#FF1469" />
          </button>
        </form>
      </div>

      <GiftPickerSheet
        open={giftOpen}
        onClose={() => setGiftOpen(false)}
        onSelectGift={handleGift}
        recipientName={session.hostName}
      />
    </div>
  );
};
