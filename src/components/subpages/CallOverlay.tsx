import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  CameraOff,
  Coins,
  Gift as GiftIcon,
  Mic,
  MicOff,
  Minimize2,
  Phone,
  PhoneIncoming,
  PhoneOff,
  RefreshCw,
  ShieldAlert,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Gift } from '../../models/types';
import { apiRequest } from '../../services/apiClient';
import { getSocket } from '../../services/socketClient';
import { startRingtone, stopRingtone } from '../../services/soundEffects';
import { createCallPeerConnection, fetchIceServers, startLocalMedia, stopMediaStream } from '../../services/webrtcClient';
import { SafeImage } from '../shared/CommonUI';
import { GiftPickerSheet } from '../shared/GiftPickerSheet';

export const CallOverlay: React.FC = () => {
  const { activeCall, endCall, startCall, deductCoinsLive, sendGiftInCall, openReportBlock, showToast, state, currentWallet } = useApp();
  const [connected, setConnected] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [ringElapsedSec, setRingElapsedSec] = useState(0);
  const coinsCarryRef = useRef(0);
  const endCallRef = useRef(endCall);
  endCallRef.current = endCall;
  const [missedCallPrompt, setMissedCallPrompt] = useState<{
    partnerId: string;
    partnerName: string;
    partnerAvatar: string;
    type: 'voice' | 'video';
    coinsPerMin: number;
  } | null>(null);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(true);
  const [camOff, setCamOff] = useState(false);
  const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
  const [hasRemoteVideo, setHasRemoteVideo] = useState(false);
  const [rtcState, setRtcState] = useState<'connecting' | 'connected' | 'reconnecting'>('connecting');
  const [giftOpen, setGiftOpen] = useState(false);
  const [floatingGift, setFloatingGift] = useState<string | null>(null);
  const [isMinimized, setIsMinimized] = useState(false);
  const [swapPip, setSwapPip] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const dragStartRef = useRef<{ startX: number; startY: number; origX: number; origY: number; moved: boolean } | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);

  const bindLocalVideo = useCallback((el: HTMLVideoElement | null) => {
    localVideoRef.current = el;
    if (el && localStreamRef.current && el.srcObject !== localStreamRef.current) {
      el.srcObject = localStreamRef.current;
      void el.play().catch(() => {});
    }
  }, []);

  const bindRemoteVideo = useCallback((el: HTMLVideoElement | null) => {
    remoteVideoRef.current = el;
    if (el && remoteStreamRef.current && el.srcObject !== remoteStreamRef.current) {
      el.srcObject = remoteStreamRef.current;
      el.muted = true;
      void el.play().catch(() => {});
    }
  }, []);

  const bindRemoteAudio = useCallback(
    (el: HTMLAudioElement | null) => {
      remoteAudioRef.current = el;
      if (el && remoteStreamRef.current && el.srcObject !== remoteStreamRef.current) {
        el.srcObject = remoteStreamRef.current;
        el.muted = !speaker;
        void el.play().catch(() => {});
      }
    },
    [speaker]
  );

  useEffect(() => {
    if (!activeCall) {
      setConnected(false);
      setElapsedSec(0);
      setRingElapsedSec(0);
      coinsCarryRef.current = 0;
      setMuted(false);
      setCamOff(false);
      setIsMinimized(false);
      setSwapPip(false);
      setDragOffset({ x: 0, y: 0 });
      return;
    }
    let cancelled = false;
    void fetchIceServers();
    const sock = getSocket();
    const onAnswered = (payload: { callId?: string }) => {
      if (!cancelled && payload?.callId === activeCall.id && !activeCall.incoming) {
        setConnected(true);
      }
    };
    sock?.on('call:answered', onAnswered);

    const pollStatus = async () => {
      try {
        const res = await apiRequest<{ status: 'ringing' | 'connected' | 'declined' | 'ended' | 'completed' | 'missed' }>(
          `/calls/${activeCall.id}/status`
        );
        if (cancelled) return;
        if (res.status === 'connected' && !activeCall.incoming) {
          setConnected(true);
        } else if (res.status === 'declined' || res.status === 'ended' || res.status === 'completed' || res.status === 'missed') {
          endCall(elapsedSec);
          showToast(res.status === 'declined' ? 'Call was declined.' : 'Call ended.', 'gold');
        }
      } catch {
        // ignore transient errors
      }
    };
    const timer = window.setInterval(() => void pollStatus(), connected ? 2000 : 500);
    return () => {
      cancelled = true;
      sock?.off('call:answered', onAnswered);
      window.clearInterval(timer);
    };
  }, [activeCall?.id, activeCall?.incoming, connected]);

  // 30-second ringing timeout: auto-end unanswered call & prompt caller to Call Again
  useEffect(() => {
    if (!activeCall || connected) {
      setRingElapsedSec(0);
      return;
    }
    const timer = window.setInterval(() => {
      setRingElapsedSec((prev) => {
        const next = prev + 1;
        if (next >= 30) {
          window.clearInterval(timer);
          void apiRequest(`/calls/${activeCall.id}/decline`, { method: 'POST' }).catch(() => {});
          if (!activeCall.incoming) {
            setMissedCallPrompt({
              partnerId: activeCall.receiverId,
              partnerName: activeCall.partnerName,
              partnerAvatar: activeCall.partnerAvatar,
              type: activeCall.type === 'video' ? 'video' : 'voice',
              coinsPerMin: activeCall.coinsPerMin,
            });
          } else {
            showToast(`Missed call from ${activeCall.partnerName}`, 'gold');
          }
          endCall(0);
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeCall?.id, connected]);

  useEffect(() => {
    if (!activeCall || !connected) return;
    const isMale = state.currentUser?.role === 'male';
    const perSecRate = activeCall.coinsPerMin / 60;
    const interval = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
      if (isMale && perSecRate > 0) {
        coinsCarryRef.current += perSecRate;
        const whole = Math.floor(coinsCarryRef.current);
        if (whole >= 1) {
          coinsCarryRef.current -= whole;
          deductCoinsLive(whole);
        }
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [activeCall?.id, activeCall?.coinsPerMin, connected, state.currentUser?.role]);

  // Auto-end call if male user's live balance reaches 0
  useEffect(() => {
    if (
      activeCall &&
      connected &&
      state.currentUser?.role === 'male' &&
      activeCall.coinsPerMin > 0 &&
      currentWallet.coinsBalance <= 0
    ) {
      showToast('Coin balance exhausted — please recharge.', 'gold');
      endCallRef.current(elapsedSec);
    }
  }, [activeCall?.id, connected, state.currentUser?.role, activeCall?.coinsPerMin, currentWallet.coinsBalance]);

  useEffect(() => {
    if (activeCall && !connected) {
      startRingtone();
    } else {
      stopRingtone();
    }
    return () => {
      stopRingtone();
    };
  }, [activeCall?.id, connected]);

  useEffect(() => {
    if (!activeCall || !connected) {
      setHasRemoteVideo(false);
      setRtcState('connecting');
      return;
    }
    setRtcState('connecting');
    let cancelled = false;
    const partnerId = activeCall.incoming ? activeCall.callerId : activeCall.receiverId;
    const sock = getSocket();
    let lastOfferSdp = '';
    let lastAnswerSdp = '';
    let appliedIceCount = 0;
    const pendingRemoteIce: RTCIceCandidateInit[] = [];
    let pendingOffer: RTCSessionDescriptionInit | null = null;
    let pendingAnswer: RTCSessionDescriptionInit | null = null;

    const syncRemoteVideoFlag = (remoteStream: MediaStream) => {
      const tracks = remoteStream.getVideoTracks();
      const active = tracks.some((t) => t.readyState === 'live');
      setHasRemoteVideo(active);
    };

    const attachRemoteStream = (remoteStream: MediaStream) => {
      remoteStreamRef.current = remoteStream;
      syncRemoteVideoFlag(remoteStream);
      remoteStream.getVideoTracks().forEach((track) => {
        track.onunmute = () => {
          if (!cancelled) syncRemoteVideoFlag(remoteStream);
        };
        track.onended = () => {
          if (!cancelled) syncRemoteVideoFlag(remoteStream);
        };
      });
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = remoteStream;
        remoteVideoRef.current.muted = true;
        void remoteVideoRef.current.play().catch(() => {});
      }
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = remoteStream;
        remoteAudioRef.current.muted = !speaker;
        void remoteAudioRef.current.play().catch(() => {});
      }
    };

    const applyOffer = async (pc: RTCPeerConnection, sdp: RTCSessionDescriptionInit) => {
      const sdpStr = sdp.sdp ?? '';
      if (!sdpStr || sdpStr === lastOfferSdp) return;
      lastOfferSdp = sdpStr;
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      for (const cand of pendingRemoteIce.splice(0)) {
        await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
      }
      const ans = await pc.createAnswer();
      await pc.setLocalDescription(ans);
      void apiRequest(`/calls/${activeCall.id}/signal`, {
        method: 'POST',
        body: JSON.stringify({ type: 'answer', sdp: ans }),
      }).catch(() => {});
      sock?.emit('call:signal', { toUserId: partnerId, signal: { type: 'answer', sdp: ans } });
    };

    const applyAnswer = async (pc: RTCPeerConnection, sdp: RTCSessionDescriptionInit) => {
      const sdpStr = sdp.sdp ?? '';
      if (!sdpStr || sdpStr === lastAnswerSdp) return;
      lastAnswerSdp = sdpStr;
      await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      for (const cand of pendingRemoteIce.splice(0)) {
        await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
      }
    };

    const pollSignals = async () => {
      const pc = pcRef.current;
      if (!pc || cancelled) return;
      try {
        const sig = await apiRequest<{
          offer: RTCSessionDescriptionInit | null;
          answer: RTCSessionDescriptionInit | null;
          remoteIce: RTCIceCandidateInit[];
        }>(`/calls/${activeCall.id}/signals`);
        if (cancelled) return;

        if (activeCall.incoming && sig.offer) {
          await applyOffer(pc, sig.offer);
        }

        if (!activeCall.incoming && sig.answer) {
          await applyAnswer(pc, sig.answer);
        }

        if (Array.isArray(sig.remoteIce) && sig.remoteIce.length > appliedIceCount) {
          const slice = sig.remoteIce.slice(appliedIceCount);
          appliedIceCount = sig.remoteIce.length;
          for (const cand of slice) {
            if (pc.remoteDescription) {
              await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
            } else {
              pendingRemoteIce.push(cand);
            }
          }
        }
      } catch {
        // ignore transient polling errors
      }
    };

    const onSignal = async (payload: { fromUserId: string; signal: { type: string; sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit } }) => {
      if (payload.fromUserId !== partnerId) return;
      const pc = pcRef.current;
      if (!pc) {
        if (payload.signal.type === 'offer' && payload.signal.sdp) pendingOffer = payload.signal.sdp;
        if (payload.signal.type === 'answer' && payload.signal.sdp) pendingAnswer = payload.signal.sdp;
        if (payload.signal.type === 'ice' && payload.signal.candidate) pendingRemoteIce.push(payload.signal.candidate);
        return;
      }
      if (payload.signal.type === 'offer' && payload.signal.sdp) {
        await applyOffer(pc, payload.signal.sdp);
      } else if (payload.signal.type === 'answer' && payload.signal.sdp) {
        await applyAnswer(pc, payload.signal.sdp);
      } else if (payload.signal.type === 'ice' && payload.signal.candidate) {
        if (pc.remoteDescription) {
          await pc.addIceCandidate(new RTCIceCandidate(payload.signal.candidate)).catch(() => {});
        } else {
          pendingRemoteIce.push(payload.signal.candidate);
        }
      }
    };

    sock?.on('call:signal', onSignal);

    (async () => {
      const [stream, iceServers] = await Promise.all([
        startLocalMedia({
          audio: true,
          video: activeCall.type === 'video' || activeCall.type === 'random',
          facingMode,
        }),
        fetchIceServers(),
      ]);
      if (cancelled) {
        stopMediaStream(stream);
        return;
      }
      localStreamRef.current = stream;
      if (localVideoRef.current && stream) {
        localVideoRef.current.srcObject = stream;
        void localVideoRef.current.play().catch(() => {});
      }
      const pc = createCallPeerConnection(
        partnerId,
        stream,
        attachRemoteStream,
        (candidate) => {
          void apiRequest(`/calls/${activeCall.id}/signal`, {
            method: 'POST',
            body: JSON.stringify({ type: 'ice', candidate }),
          }).catch(() => {});
        },
        activeCall.type === 'video' || activeCall.type === 'random',
        iceServers
      );
      pcRef.current = pc;

      if (activeCall.incoming && pendingOffer) {
        await applyOffer(pc, pendingOffer);
        pendingOffer = null;
      }
      if (!activeCall.incoming && pendingAnswer) {
        await applyAnswer(pc, pendingAnswer);
        pendingAnswer = null;
      }
      for (const cand of pendingRemoteIce.splice(0)) {
        await pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
      }

      if (!activeCall.incoming) {
        const wantVid = activeCall.type === 'video' || activeCall.type === 'random';
        let restartAttempted = false;
        const sendOffer = async (iceRestart = false) => {
          const offer = await pc.createOffer({
            offerToReceiveAudio: true,
            offerToReceiveVideo: wantVid,
            iceRestart,
          });
          await pc.setLocalDescription(offer);
          void apiRequest(`/calls/${activeCall.id}/signal`, {
            method: 'POST',
            body: JSON.stringify({ type: 'offer', sdp: offer }),
          }).catch(() => {});
          if (sock && sock.connected) {
            sock.emit('call:signal', { toUserId: partnerId, signal: { type: 'offer', sdp: offer } });
          }
        };
        pc.onconnectionstatechange = () => {
          if (cancelled) return;
          if (pc.connectionState === 'connected') {
            restartAttempted = false;
            setRtcState('connected');
          } else if ((pc.connectionState === 'disconnected' || pc.connectionState === 'failed') && !restartAttempted) {
            restartAttempted = true;
            setRtcState('reconnecting');
            try {
              pc.restartIce();
              void sendOffer(true);
            } catch {
              // ignore
            }
          }
        };
        await sendOffer(false);
      } else {
        pc.onconnectionstatechange = () => {
          if (cancelled) return;
          if (pc.connectionState === 'connected') {
            setRtcState('connected');
          } else if (pc.connectionState === 'disconnected' || pc.connectionState === 'failed') {
            setRtcState('reconnecting');
          }
        };
        void pollSignals();
      }
    })();

    const sigTimer = window.setInterval(() => void pollSignals(), rtcState === 'connected' ? 1200 : 300);

    return () => {
      cancelled = true;
      window.clearInterval(sigTimer);
      sock?.off('call:signal', onSignal);
      pcRef.current?.close();
      pcRef.current = null;
      stopMediaStream(localStreamRef.current);
      localStreamRef.current = null;
      remoteStreamRef.current = null;
      setHasRemoteVideo(false);
    };
  }, [activeCall?.id, connected]);

  useEffect(() => {
    if (remoteAudioRef.current) {
      remoteAudioRef.current.muted = !speaker;
      if (speaker) {
        void remoteAudioRef.current.play().catch(() => {});
      }
    }
  }, [speaker]);

  useEffect(() => {
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !muted;
    });
  }, [muted]);

  useEffect(() => {
    localStreamRef.current?.getVideoTracks().forEach((t) => {
      t.enabled = !camOff;
    });
  }, [camOff]);

  if (!activeCall) {
    if (!missedCallPrompt) return null;
    return (
      <div className="fixed inset-0 z-[75] flex items-center justify-center bg-black/75 backdrop-blur-sm px-4">
        <div className="w-full max-w-[360px] rounded-3xl bg-[#1D0511] border border-[#FF4D97]/70 p-5 text-center space-y-4 shadow-[0_18px_48px_rgba(255,20,105,0.4)]">
          <div className="w-16 h-16 mx-auto rounded-full p-0.5 bg-gradient-to-tr from-[#FFC928] to-[#FF1469]">
            <SafeImage
              src={missedCallPrompt.partnerAvatar}
              alt={missedCallPrompt.partnerName}
              className="w-full h-full rounded-full object-cover object-top"
            />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-white">{missedCallPrompt.partnerName} didn&apos;t answer</h3>
            <p className="text-xs text-[#D9C9D0]">
              The {missedCallPrompt.type} call rang for 30 seconds without an answer.
            </p>
          </div>
          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setMissedCallPrompt(null)}
              className="flex-1 py-2.5 rounded-full bg-white/10 text-xs font-semibold text-white cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                const target = missedCallPrompt;
                setMissedCallPrompt(null);
                startCall(
                  target.partnerId,
                  target.partnerName,
                  target.partnerAvatar,
                  target.type,
                  target.coinsPerMin
                );
              }}
              className="flex-1 py-2.5 rounded-full mingle-btn-pink text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Phone size={14} /> Call Again
            </button>
          </div>
        </div>
      </div>
    );
  }

  const mins = String(Math.floor(elapsedSec / 60)).padStart(2, '0');
  const secs = String(elapsedSec % 60).padStart(2, '0');
  const isIncomingRinging = Boolean(activeCall.incoming && !connected);
  const partnerUserId = activeCall.incoming ? activeCall.callerId : activeCall.receiverId;

  const handleGift = (gift: Gift) => {
    const ok = sendGiftInCall(gift);
    if (!ok) return;
    setFloatingGift(`${gift.emoji} ${gift.name}`);
    window.setTimeout(() => setFloatingGift(null), 2200);
  };

  const handleFlipCamera = async () => {
    const nextFacing = facingMode === 'user' ? 'environment' : 'user';
    setFacingMode(nextFacing);
    const nextStream = await startLocalMedia({
      audio: false,
      video: true,
      facingMode: nextFacing,
    });
    const nextTrack = nextStream?.getVideoTracks()[0];
    if (nextTrack && localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach((t) => {
        t.stop();
        localStreamRef.current?.removeTrack(t);
      });
      localStreamRef.current.addTrack(nextTrack);
      const sender = pcRef.current?.getSenders().find((s) => s.track?.kind === 'video');
      await sender?.replaceTrack(nextTrack).catch(() => {});
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = null;
        localVideoRef.current.srcObject = localStreamRef.current;
      }
    }
    showToast('Camera flipped', 'pink');
  };

  // WhatsApp-style floating heads-up notification for incoming calls (fits inside mobile frame, larger & clearer)
  if (isIncomingRinging) {
    return (
      <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[75] w-[calc(100%-24px)] max-w-[396px] pointer-events-none">
        <div className="pointer-events-auto w-full rounded-2xl bg-[#240615]/95 backdrop-blur-xl border-2 border-[#FF4D97]/85 shadow-[0_14px_40px_rgba(255,20,105,0.5)] p-3.5 flex items-center gap-3.5">
          <div className="w-14 h-14 rounded-full p-0.5 bg-gradient-to-tr from-[#FFC928] to-[#FF1469] shrink-0">
            <SafeImage
              src={activeCall.partnerAvatar}
              alt={activeCall.partnerName}
              className="w-full h-full rounded-full object-cover object-top"
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFC928]">
              Incoming {activeCall.type === 'video' ? 'Video' : 'Voice'} Call
            </p>
            <p className="text-base font-extrabold text-white truncate">{activeCall.partnerName}</p>
            <p className="text-[10.5px] text-white/75">Ringing • {Math.max(0, 30 - ringElapsedSec)}s left</p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                void apiRequest(`/calls/${activeCall.id}/decline`, { method: 'POST' }).catch(() => {});
                endCall(0);
                showToast('Call declined', 'red');
              }}
              className="w-11 h-11 rounded-full bg-[#E5383B] text-white flex items-center justify-center shadow-[0_0_16px_rgba(229,56,59,0.65)] active:scale-95 transition-transform cursor-pointer"
              aria-label="Decline call"
            >
              <PhoneOff size={20} />
            </button>
            <button
              type="button"
              onClick={() => {
                if (remoteAudioRef.current) {
                  remoteAudioRef.current.muted = false;
                  void remoteAudioRef.current.play().catch(() => {});
                }
                void apiRequest(`/calls/${activeCall.id}/answer`, { method: 'POST' }).catch(() => {});
                setConnected(true);
              }}
              className="w-11 h-11 rounded-full bg-[#22C55E] text-white flex items-center justify-center shadow-[0_0_16px_rgba(34,197,94,0.65)] active:scale-95 transition-transform animate-pulse cursor-pointer"
              aria-label="Accept call"
            >
              <PhoneIncoming size={20} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isVideoMode = activeCall.type === 'video' || activeCall.type === 'random';

  // Minimized Draggable Floating Mini Call Window (lets user explore any page while call stays live)
  if (isMinimized) {
    return (
      <>
        <audio ref={bindRemoteAudio} autoPlay playsInline className="hidden" />
        <div
          className="fixed bottom-20 right-3 z-[85] w-[158px] rounded-2xl overflow-hidden bg-gradient-to-b from-[#2B0618] to-[#14030B] text-white shadow-[0_18px_42px_rgba(0,0,0,0.65)] border-2 border-[#FF4D97]/70 select-none touch-none"
          style={{ transform: `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0)` }}
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest('button')) return;
            dragStartRef.current = {
              startX: e.clientX,
              startY: e.clientY,
              origX: dragOffset.x,
              origY: dragOffset.y,
              moved: false,
            };
            (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!dragStartRef.current) return;
            const dx = e.clientX - dragStartRef.current.startX;
            const dy = e.clientY - dragStartRef.current.startY;
            if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragStartRef.current.moved = true;
            setDragOffset({ x: dragStartRef.current.origX + dx, y: dragStartRef.current.origY + dy });
          }}
          onPointerUp={() => {
            const wasMoved = dragStartRef.current?.moved;
            dragStartRef.current = null;
            if (!wasMoved) setIsMinimized(false);
          }}
        >
          <div className="relative h-[164px] w-full bg-[#100208] flex flex-col items-center justify-center cursor-pointer">
            {isVideoMode && connected ? (
              <>
                <video
                  ref={bindRemoteVideo}
                  autoPlay
                  playsInline
                  muted
                  className={`absolute inset-0 w-full h-full object-cover ${hasRemoteVideo ? 'block' : 'hidden'}`}
                />
                {!hasRemoteVideo && (
                  <SafeImage
                    src={activeCall.partnerAvatar}
                    alt={activeCall.partnerName}
                    className="absolute inset-0 w-full h-full object-cover object-top opacity-80"
                  />
                )}
                {!camOff && (
                  <video
                    ref={bindLocalVideo}
                    autoPlay
                    playsInline
                    muted
                    className="absolute top-2 right-2 w-10 h-14 rounded-lg object-cover border border-[#FFC928] shadow-md z-20 scale-x-[-1]"
                  />
                )}
              </>
            ) : (
              <div className="flex flex-col items-center gap-2 z-10 px-2">
                <div className="w-12 h-12 rounded-full p-0.5 bg-gradient-to-tr from-[#FFC928] to-[#FF1469] animate-pulse">
                  <SafeImage
                    src={activeCall.partnerAvatar}
                    alt={activeCall.partnerName}
                    className="w-full h-full rounded-full object-cover object-top"
                  />
                </div>
                <span className="text-[11px] font-bold text-white truncate max-w-[130px]">
                  {activeCall.partnerName}
                </span>
              </div>
            )}

            <div className="absolute top-2 left-2 z-20 px-2 py-0.5 rounded-full bg-black/65 backdrop-blur-sm text-[10px] font-bold tabular-nums flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
              <span>{connected ? `${mins}:${secs}` : 'Ringing'}</span>
            </div>
            <div className="absolute bottom-1.5 inset-x-2 z-20 text-center text-[9.5px] font-semibold text-white/85 bg-black/50 rounded-full py-0.5">
              Tap to expand
            </div>
          </div>

          <div className="px-2 py-1.5 bg-black/55 flex items-center justify-between gap-1">
            <button
              type="button"
              onClick={() => setMuted((v) => !v)}
              className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
              title={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
            </button>
            {isVideoMode && (
              <button
                type="button"
                onClick={() => void handleFlipCamera()}
                className="w-7 h-7 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
                title="Switch camera"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                endCall(elapsedSec);
                showToast(`Call ended (${mins}:${secs})`, 'pink');
              }}
              className="w-7 h-7 rounded-full bg-[#E5383B] hover:bg-rose-500 text-white flex items-center justify-center cursor-pointer shadow"
              title="End call"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <div className="fixed inset-0 z-[60] flex justify-center bg-black/90">
      <div className="w-full max-w-[430px] h-full relative bg-[#0A0206] flex flex-col overflow-hidden">
        {/* Hidden audio element ensures voice & video audio always plays */}
        <audio ref={bindRemoteAudio} autoPlay playsInline className="hidden" />

        {/* Background Video / Voice Portrait */}
        {(!hasRemoteVideo || activeCall.type === 'voice') && (
          <SafeImage
            src={activeCall.partnerAvatar}
            alt={activeCall.partnerName}
            className={`absolute inset-0 w-full h-full object-cover object-top ${
              activeCall.type === 'voice' ? 'blur-xl opacity-35 scale-110' : 'opacity-85'
            }`}
          />
        )}
        {isVideoMode && connected && (
          <>
            {/* Full-screen background video: Remote by default, or Local when swapped */}
            {swapPip ? (
              camOff ? (
                <div className="absolute inset-0 bg-[#1A050E] flex flex-col items-center justify-center gap-2 text-[#D9C9D0]">
                  <CameraOff size={36} />
                  <span className="text-sm font-semibold">Your camera is off</span>
                </div>
              ) : (
                <video
                  key="local-full"
                  ref={bindLocalVideo}
                  autoPlay
                  muted
                  playsInline
                  onLoadedMetadata={(e) => {
                    void e.currentTarget.play().catch(() => {});
                  }}
                  className={`absolute inset-0 w-full h-full object-cover ${
                    facingMode === 'user' ? 'scale-x-[-1]' : ''
                  }`}
                />
              )
            ) : (
              <video
                key="remote-full"
                ref={bindRemoteVideo}
                autoPlay
                playsInline
                muted
                onLoadedMetadata={(e) => {
                  void e.currentTarget.play().catch(() => {});
                }}
                className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-300 ${
                  hasRemoteVideo ? 'opacity-100' : 'opacity-0'
                }`}
              />
            )}

            {/* Small PiP Window (tap to swap full-screen & PiP) */}
            <button
              type="button"
              onClick={() => setSwapPip((v) => !v)}
              aria-label="Swap full-screen and small camera view"
              title="Tap to swap full-screen view"
              className="absolute top-20 right-4 z-20 w-28 h-36 rounded-2xl overflow-hidden border-2 border-[#FFC928] shadow-2xl bg-[#1A050E] cursor-pointer active:scale-95 transition-transform"
            >
              {swapPip ? (
                <>
                  {hasRemoteVideo ? (
                    <video
                      key="remote-pip"
                      ref={bindRemoteVideo}
                      autoPlay
                      playsInline
                      muted
                      onLoadedMetadata={(e) => {
                        void e.currentTarget.play().catch(() => {});
                      }}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <SafeImage
                      src={activeCall.partnerAvatar}
                      alt={activeCall.partnerName}
                      className="w-full h-full object-cover object-top"
                    />
                  )}
                  <span className="absolute bottom-1 left-1.5 px-1.5 py-0.5 rounded bg-black/65 text-[9px] font-bold text-white max-w-[78px] truncate">
                    {activeCall.partnerName}
                  </span>
                </>
              ) : camOff && state.currentUser ? (
                <div className="w-full h-full flex flex-col items-center justify-center gap-1 text-[#D9C9D0]">
                  <CameraOff size={22} />
                  <span className="text-[10px] font-semibold">Camera Off</span>
                </div>
              ) : (
                <>
                  <video
                    key="local-pip"
                    ref={bindLocalVideo}
                    autoPlay
                    muted
                    playsInline
                    onLoadedMetadata={(e) => {
                      void e.currentTarget.play().catch(() => {});
                    }}
                    className={`w-full h-full object-cover ${
                      facingMode === 'user' ? 'scale-x-[-1]' : ''
                    }`}
                  />
                  <span className="absolute bottom-1 left-1.5 px-1.5 py-0.5 rounded bg-black/65 text-[9px] font-bold text-white">
                    You
                  </span>
                </>
              )}
              <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-black/60 text-[#FFC928] flex items-center justify-center">
                <ArrowLeftRight size={10} />
              </span>
            </button>
          </>
        )}
        <div
          className={`absolute inset-0 pointer-events-none ${
            isVideoMode && hasRemoteVideo
              ? 'bg-gradient-to-b from-black/65 via-transparent to-black/80'
              : 'bg-gradient-to-b from-black/70 via-black/25 to-[#0A0206]/95'
          }`}
        />

        {/* Top Bar */}
        <div className="relative z-10 flex items-center justify-between gap-2 px-4 pt-5">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setIsMinimized(true)}
              aria-label="Minimize call"
              title="Minimize & browse"
              className="w-8 h-8 rounded-full bg-black/60 border border-white/25 text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <Minimize2 size={14} />
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/60 border border-[#FFC928]/70 px-3 py-1 text-[11px] font-semibold text-[#FFE36B] tabular-nums shrink-0">
              <Coins size={13} />{' '}
              {state.currentUser?.role === 'male'
                ? activeCall.coinsPerMin > 0
                  ? `${currentWallet.coinsBalance.toLocaleString()} • ${activeCall.coinsPerMin}/m (${
                      activeCall.coinsPerMin % 60 === 0
                        ? activeCall.coinsPerMin / 60
                        : (activeCall.coinsPerMin / 60).toFixed(2)
                    }/s)`
                  : `${currentWallet.coinsBalance.toLocaleString()} • Included ✓`
                : activeCall.coinsPerMin > 0
                  ? `${activeCall.coinsPerMin} coins/min`
                  : 'Subscription Included ✓'}
            </span>
          </div>

          <button
            type="button"
            onClick={() =>
              openReportBlock({
                userId: partnerUserId,
                name: activeCall.partnerName,
                avatar: activeCall.partnerAvatar,
                context: 'call',
              })
            }
            className="inline-flex items-center gap-1 rounded-full bg-[#3A0C12]/90 border border-[#E5383B]/75 px-3 py-1 text-xs font-semibold text-[#FF9CA0] cursor-pointer shrink-0"
          >
            <ShieldAlert size={13} /> Report / Block
          </button>
        </div>

        {/* Video Call Header (top-aligned so the center video stays unobstructed like WhatsApp) */}
        {isVideoMode && connected ? (
          <div className="relative z-10 flex-1 flex flex-col justify-between px-4 pt-3 pb-2 pointer-events-none">
            <div className="flex flex-col items-start">
              <h2 className="text-lg font-bold text-white drop-shadow">{activeCall.partnerName}</h2>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#FFE36B] tabular-nums drop-shadow">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      rtcState === 'connected'
                        ? 'bg-[#22C55E]'
                        : rtcState === 'reconnecting'
                          ? 'bg-[#F59E0B] animate-pulse'
                          : 'bg-[#FFC928] animate-pulse'
                    }`}
                  />
                  {rtcState === 'reconnecting'
                    ? `Reconnecting… • ${mins}:${secs}`
                    : `HD Video • ${mins}:${secs}`}
                </span>
              </div>
            </div>

            {floatingGift && (
              <div className="self-center mb-4 px-4 py-2 rounded-full mingle-panel-gold text-base font-bold text-[#FFE36B] animate-float-gift">
                {floatingGift}
              </div>
            )}
          </div>
        ) : (
          /* Center Identity / Status for Voice Call or Ringing */
          <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-6">
            {(activeCall.type === 'voice' || isIncomingRinging || !connected) && (
              <div className="w-32 h-32 rounded-full p-1 bg-gradient-to-tr from-[#FFC928] via-[#FF3D8B] to-[#FF1469] shadow-[0_0_32px_rgba(255,20,105,0.6)] mb-4">
                <SafeImage
                  src={activeCall.partnerAvatar}
                  alt={activeCall.partnerName}
                  className="w-full h-full rounded-full object-cover object-top"
                />
              </div>
            )}

            <h2 className="text-2xl font-bold text-white drop-shadow">{activeCall.partnerName}</h2>
            <p className="text-sm text-[#FFE36B] font-semibold mt-1 tabular-nums">
              {connected
                ? `Voice Call • ${mins}:${secs}`
                : isIncomingRinging
                  ? `Incoming ${activeCall.type === 'video' ? 'Video' : 'Voice'} Call...`
                  : `Calling (${activeCall.type}) • ${Math.max(0, 30 - ringElapsedSec)}s`}
            </p>

            {floatingGift && (
              <div className="mt-6 px-4 py-2 rounded-full mingle-panel-gold text-base font-bold text-[#FFE36B] animate-float-gift">
                {floatingGift}
              </div>
            )}
          </div>
        )}

        {/* Bottom Controls */}
        <div className="relative z-10 px-6 pb-8 pt-4">
          {isIncomingRinging ? (
            <div className="flex items-center justify-around py-4">
              <div className="flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void apiRequest(`/calls/${activeCall.id}/decline`, { method: 'POST' }).catch(() => {});
                    endCall(0);
                    showToast('Call declined', 'red');
                  }}
                  className="w-16 h-16 rounded-full bg-[#E5383B] text-white flex items-center justify-center shadow-[0_0_24px_rgba(229,56,59,0.75)] active:scale-95 transition-transform cursor-pointer"
                  aria-label="Decline call"
                >
                  <PhoneOff size={26} />
                </button>
                <span className="text-xs font-semibold text-white">Decline</span>
              </div>

              <div className="flex flex-col items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    void apiRequest(`/calls/${activeCall.id}/answer`, { method: 'POST' }).catch(() => {});
                    setConnected(true);
                  }}
                  className="w-16 h-16 rounded-full bg-[#22C55E] text-white flex items-center justify-center shadow-[0_0_24px_rgba(34,197,94,0.75)] active:scale-95 transition-transform animate-pulse cursor-pointer"
                  aria-label="Accept call"
                >
                  <PhoneIncoming size={26} />
                </button>
                <span className="text-xs font-semibold text-white">Accept</span>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-around mb-5">
                <button
                  type="button"
                  onClick={() => setMuted((v) => !v)}
                  className={`w-12 h-12 rounded-full flex items-center justify-center border cursor-pointer ${
                    muted
                      ? 'bg-white text-[#1A050E] border-white'
                      : 'bg-black/60 text-white border-white/30'
                  }`}
                  aria-label="Toggle microphone"
                >
                  {muted ? <MicOff size={20} /> : <Mic size={20} />}
                </button>

                <button
                  type="button"
                  onClick={() => setSpeaker((v) => !v)}
                  className={`w-12 h-12 rounded-full flex items-center justify-center border cursor-pointer ${
                    speaker
                      ? 'bg-[#2B1906] text-[#FFC928] border-[#FFC928]'
                      : 'bg-black/60 text-white border-white/30'
                  }`}
                  aria-label="Toggle speaker"
                >
                  <Volume2 size={20} />
                </button>

                {activeCall.type === 'video' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setCamOff((v) => !v)}
                      className={`w-12 h-12 rounded-full flex items-center justify-center border cursor-pointer ${
                        camOff
                          ? 'bg-white text-[#1A050E] border-white'
                          : 'bg-black/60 text-white border-white/30'
                      }`}
                      aria-label="Toggle camera"
                    >
                      {camOff ? <CameraOff size={20} /> : <Video size={20} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleFlipCamera()}
                      className="w-12 h-12 rounded-full bg-black/60 border border-white/30 text-white flex items-center justify-center cursor-pointer"
                      aria-label="Flip camera"
                    >
                      <RefreshCw size={18} />
                    </button>
                  </>
                )}

                {state.currentUser?.role === 'male' && (
                  <button
                    type="button"
                    onClick={() => setGiftOpen(true)}
                    className="w-12 h-12 rounded-full mingle-btn-gold text-[#1A050E] flex items-center justify-center cursor-pointer"
                    aria-label="Send gift"
                  >
                    <GiftIcon size={20} />
                  </button>
                )}
              </div>

              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    endCall(elapsedSec);
                    showToast(`Call ended (${mins}:${secs})`, 'pink');
                  }}
                  className="w-16 h-16 rounded-full bg-[#E5383B] text-white flex items-center justify-center shadow-[0_0_24px_rgba(229,56,59,0.75)] active:scale-95 transition-transform cursor-pointer"
                  aria-label="End call"
                >
                  {activeCall.type === 'video' ? (
                    <PhoneOff size={26} />
                  ) : (
                    <Phone size={26} className="rotate-[135deg]" />
                  )}
                </button>
              </div>
            </>
          )}
        </div>

        {state.currentUser?.role === 'male' && (
          <GiftPickerSheet
            open={giftOpen}
            onClose={() => setGiftOpen(false)}
            onSelectGift={handleGift}
            recipientName={activeCall.partnerName}
          />
        )}
      </div>
    </div>
  );
};
