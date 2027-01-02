import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Coins,
  Gift as GiftIcon,
  Lock,
  Mic,
  MicOff,
  Plus,
  Radio,
  Send,
  Shield,
  Unlock,
  UserMinus,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { apiRequest } from '../../services/apiClient';
import { getSocket } from '../../services/socketClient';
import { fetchIceServers, startLocalMedia, stopMediaStream } from '../../services/webrtcClient';
import { FilterChip, GlowButton, SafeImage } from '../shared/CommonUI';
import { GiftPickerSheet } from '../shared/GiftPickerSheet';

export const GroupRoomsScreen: React.FC = () => {
  const { state, currentWallet, createGroupRoom, joinGroupRoom, groupRoomAction, deductCoinsLive, showToast } = useApp();
  const isFemale = state.currentUser?.role === 'female';
  const myUserId = state.currentUser?.id ?? '';

  const [filter, setFilter] = useState<'all' | 'video' | 'audio' | 'public' | 'private'>('all');
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [giftOpen, setGiftOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [chatText, setChatText] = useState('');
  const [localMuted, setLocalMuted] = useState(false);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Music');
  const [language, setLanguage] = useState('Hindi / English');
  const [mode, setMode] = useState<'audio' | 'video'>('video');
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');
  const [maxParticipants, setMaxParticipants] = useState(25);

  const joinedAtRef = useRef<number>(0);
  const groupCoinsCarryRef = useRef<number>(0);
  const localStreamRef = useRef<MediaStream | null>(null);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const pcsRef = useRef<Map<string, RTCPeerConnection>>(new Map());

  const activeRoom = useMemo(
    () => (activeRoomId ? state.groupRooms.find((r) => r.id === activeRoomId) ?? null : null),
    [activeRoomId, state.groupRooms]
  );

  const isHost = Boolean(activeRoom && activeRoom.hostId === myUserId);
  const myParticipant = useMemo(
    () => activeRoom?.participants?.find((p) => p.userId === myUserId),
    [activeRoom, myUserId]
  );
  const canSpeak = isHost || myParticipant?.role === 'Speaker';
  const speakerRequested = Boolean(
    activeRoom?.speakerRequests?.some((r) => r.userId === myUserId) ||
      activeRoom?.speakerRequestIds?.includes(myUserId)
  );

  // Close room modal if host ended it remotely
  useEffect(() => {
    if (activeRoomId && activeRoom && !activeRoom.isLive) {
      setActiveRoomId(null);
      showToast('Group room has ended.', 'gold');
    }
  }, [activeRoomId, activeRoom?.isLive]);

  // WebRTC audio/video mesh inside the active Group Room
  useEffect(() => {
    if (!activeRoomId || !activeRoom || !activeRoom.isLive || !myUserId) return;
    let cancelled = false;
    const sock = getSocket();
    const isVideoRoom = activeRoom.mode === 'video';

    const cleanupPeer = (peerId: string) => {
      const pc = pcsRef.current.get(peerId);
      if (pc) {
        pc.close();
        pcsRef.current.delete(peerId);
      }
      setRemoteStreams((prev) => {
        if (!prev[peerId]) return prev;
        const next = { ...prev };
        delete next[peerId];
        return next;
      });
    };

    const getOrCreatePeer = async (peerId: string, createOfferNow: boolean) => {
      let pc = pcsRef.current.get(peerId);
      if (pc) return pc;
      const iceServers = await fetchIceServers();
      if (cancelled) return null;

      pc = new RTCPeerConnection({
        iceServers,
        bundlePolicy: 'max-bundle',
        rtcpMuxPolicy: 'require',
        iceCandidatePoolSize: 4,
      });

      const stream = localStreamRef.current;
      if (stream && canSpeak) {
        stream.getTracks().forEach((track) => {
          pc!.addTrack(track, stream);
        });
      } else {
        pc.addTransceiver('audio', { direction: 'recvonly' });
        if (isVideoRoom) {
          pc.addTransceiver('video', { direction: 'recvonly' });
        }
      }

      const remoteStream = new MediaStream();
      pc.ontrack = (event) => {
        const tracks = event.streams?.[0] ? event.streams[0].getTracks() : [event.track];
        tracks.forEach((t) => {
          if (t && !remoteStream.getTracks().some((x) => x.id === t.id)) {
            remoteStream.addTrack(t);
          }
        });
        if (!cancelled) {
          setRemoteStreams((prev) => ({ ...prev, [peerId]: remoteStream }));
        }
      };

      pc.onicecandidate = (event) => {
        if (!event.candidate) return;
        sock?.emit('group:signal', {
          roomId: activeRoomId,
          toUserId: peerId,
          signal: { type: 'ice', candidate: event.candidate },
        });
      };

      pc.onconnectionstatechange = () => {
        if (pc?.connectionState === 'failed' || pc?.connectionState === 'closed') {
          cleanupPeer(peerId);
        }
      };

      pcsRef.current.set(peerId, pc);

      if (createOfferNow) {
        const offer = await pc.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: isVideoRoom,
        });
        await pc.setLocalDescription(offer);
        sock?.emit('group:signal', {
          roomId: activeRoomId,
          toUserId: peerId,
          signal: { type: 'offer', sdp: offer },
        });
      }
      return pc;
    };

    const onPeerJoin = (payload: { roomId: string; userId: string }) => {
      if (payload.roomId !== activeRoomId || payload.userId === myUserId) return;
      if (canSpeak || myUserId < payload.userId) {
        void getOrCreatePeer(payload.userId, true);
      }
    };

    const onPeerLeave = (payload: { roomId: string; userId: string }) => {
      if (payload.roomId !== activeRoomId) return;
      cleanupPeer(payload.userId);
    };

    const onGroupSignal = async (payload: {
      roomId: string;
      fromUserId: string;
      signal: { type: string; sdp?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit };
    }) => {
      if (payload.roomId !== activeRoomId || payload.fromUserId === myUserId) return;
      if (payload.signal.type === 'offer' && payload.signal.sdp) {
        const pc = await getOrCreatePeer(payload.fromUserId, false);
        if (!pc) return;
        await pc.setRemoteDescription(new RTCSessionDescription(payload.signal.sdp));
        const ans = await pc.createAnswer();
        await pc.setLocalDescription(ans);
        sock?.emit('group:signal', {
          roomId: activeRoomId,
          toUserId: payload.fromUserId,
          signal: { type: 'answer', sdp: ans },
        });
      } else if (payload.signal.type === 'answer' && payload.signal.sdp) {
        const pc = pcsRef.current.get(payload.fromUserId);
        if (pc && !pc.currentRemoteDescription) {
          await pc.setRemoteDescription(new RTCSessionDescription(payload.signal.sdp)).catch(() => {});
        }
      } else if (payload.signal.type === 'ice' && payload.signal.candidate) {
        const pc = pcsRef.current.get(payload.fromUserId);
        if (pc) {
          await pc.addIceCandidate(new RTCIceCandidate(payload.signal.candidate)).catch(() => {});
        }
      }
    };

    sock?.on('group:peer-join', onPeerJoin);
    sock?.on('group:peer-leave', onPeerLeave);
    sock?.on('group:signal', onGroupSignal);

    (async () => {
      if (canSpeak) {
        const stream = await startLocalMedia({
          audio: true,
          video: isVideoRoom,
          facingMode: 'user',
        });
        if (cancelled) {
          stopMediaStream(stream);
          return;
        }
        localStreamRef.current = stream;
        if (localVideoRef.current && stream) {
          localVideoRef.current.srcObject = stream;
          void localVideoRef.current.play().catch(() => {});
        }
      }
      sock?.emit('group:join', activeRoomId);
    })();

    return () => {
      cancelled = true;
      sock?.emit('group:leave', activeRoomId);
      sock?.off('group:peer-join', onPeerJoin);
      sock?.off('group:peer-leave', onPeerLeave);
      sock?.off('group:signal', onGroupSignal);
      pcsRef.current.forEach((pc) => pc.close());
      pcsRef.current.clear();
      stopMediaStream(localStreamRef.current);
      localStreamRef.current = null;
      setRemoteStreams({});
    };
  }, [activeRoomId, activeRoom?.mode, canSpeak, myUserId]);

  // Sync mute state to local audio track
  useEffect(() => {
    const isMuted = localMuted || Boolean(myParticipant?.muted);
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = !isMuted;
    });
  }, [localMuted, myParticipant?.muted]);

  // Live per-second coin deduction while a male user is inside a paid Group Room
  useEffect(() => {
    if (!activeRoom || isHost || state.currentUser?.role !== 'male' || activeRoom.coinsPerMin <= 0) {
      groupCoinsCarryRef.current = 0;
      return;
    }
    const perSec = activeRoom.coinsPerMin / 60;
    const t = window.setInterval(() => {
      groupCoinsCarryRef.current += perSec;
      const whole = Math.floor(groupCoinsCarryRef.current);
      if (whole >= 1) {
        groupCoinsCarryRef.current -= whole;
        deductCoinsLive(whole);
      }
    }, 1000);
    return () => window.clearInterval(t);
  }, [activeRoom?.id, activeRoom?.coinsPerMin, isHost, state.currentUser?.role]);

  const rooms = state.groupRooms.filter((r) => {
    if (!r.isLive) return false;
    if (filter === 'video') return r.mode === 'video';
    if (filter === 'audio') return r.mode === 'audio';
    if (filter === 'public') return r.visibility === 'public';
    if (filter === 'private') return r.visibility === 'private';
    return true;
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await createGroupRoom({
      title: title || 'VIP Hangout Lounge',
      description: description || 'Friendly conversation',
      category,
      language,
      mode,
      visibility,
      coinsPerMin: state.servicePricing.groupRoomCoinsPerMin,
      maxParticipants,
    });
    setTitle('');
    setDescription('');
    setCreateOpen(false);
    if (created) {
      joinedAtRef.current = Date.now();
      setActiveRoomId(created.id);
    }
  };

  const handleJoinRoom = async (roomId: string) => {
    const joined = await joinGroupRoom(roomId);
    if (joined) {
      joinedAtRef.current = Date.now();
      setActiveRoomId(joined.id);
    }
  };

  const handleLeaveRoom = async () => {
    if (!activeRoom) return;
    const roomId = activeRoom.id;
    const elapsedSec = joinedAtRef.current > 0 ? Math.round((Date.now() - joinedAtRef.current) / 1000) : 0;
    joinedAtRef.current = 0;
    setActiveRoomId(null);
    if (!isHost && elapsedSec >= 5) {
      void apiRequest(`/group-rooms/${roomId}/bill`, {
        method: 'POST',
        body: JSON.stringify({ seconds: elapsedSec }),
      }).catch(() => {});
    }
    await groupRoomAction(roomId, { action: 'leave' });
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoom || !chatText.trim()) return;
    const text = chatText.trim();
    setChatText('');
    await groupRoomAction(activeRoom.id, { action: 'chat', text });
  };

  if (createOpen) {
    return (
      <div className="px-3 pt-2.5 pb-6 space-y-3">
        <div className="mingle-banner-silk light-streak-top light-streak-bottom rounded-2xl p-3.5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setCreateOpen(false)}
            aria-label="Back to Group Rooms"
            className="w-8 h-8 rounded-full bg-black/35 border border-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
          >
            <ArrowLeft size={16} />
          </button>
          <div>
            <h1 className="text-base font-bold text-white">Create Group Room</h1>
            <p className="text-[11px] text-white/85">Set up your live audio or video room details</p>
          </div>
        </div>

        <form onSubmit={handleCreate} className="mingle-panel-pink light-streak-top rounded-3xl p-4 space-y-3.5">
          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-[#FFE36B]">Room Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Late Night Music & Q&A"
              required
              className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#FF3D8B]"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-[#FFE36B]">Description (Optional)</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description about this room"
              className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#FF3D8B]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#FFE36B]">Category</label>
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g. Music, Chill"
                className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FF3D8B]"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#FFE36B]">Language</label>
              <input
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                placeholder="e.g. Hindi / English"
                className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FF3D8B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#FFE36B]">Room Type</label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as 'audio' | 'video')}
                className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] px-2.5 py-2 text-xs text-white"
              >
                <option value="video">Video Room</option>
                <option value="audio">Audio Room</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#FFE36B]">Visibility</label>
              <select
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as 'public' | 'private')}
                className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] px-2.5 py-2 text-xs text-white"
              >
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#FFE36B]">Max Members</label>
              <input
                type="number"
                min={2}
                max={100}
                value={maxParticipants}
                onChange={(e) => setMaxParticipants(Number(e.target.value) || 25)}
                placeholder="25"
                className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] px-2.5 py-2 text-xs text-white"
              />
            </div>
          </div>

          <div className="pt-1">
            <GlowButton type="submit" variant="gold" size="md" fullWidth>
              Launch Group Room
            </GlowButton>
          </div>
        </form>
      </div>
    );
  }

  if (activeRoom) {
    return (
      <div className="px-3 pt-2.5 pb-6 space-y-3">
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-3xl p-4 space-y-3.5">
            {/* Hidden remote audio elements for all active peers */}
            {Object.entries(remoteStreams).map(([peerId, stream]) => (
              <audio
                key={`aud-${peerId}`}
                autoPlay
                playsInline
                ref={(el) => {
                  if (el && el.srcObject !== stream) {
                    el.srcObject = stream;
                    void el.play().catch(() => {});
                  }
                }}
              />
            ))}

            {/* Room Header */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <SafeImage
                  src={activeRoom.hostAvatar}
                  alt={activeRoom.hostName}
                  className="w-11 h-11 rounded-full object-cover object-top border-2 border-[#FFC928] shrink-0"
                />
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-white truncate flex items-center gap-1.5">
                    {activeRoom.title}
                    {activeRoom.locked && <Lock size={12} className="text-[#FFC928] shrink-0" />}
                  </h3>
                  <p className="text-[11px] text-[#FFE36B] truncate">
                    Host: {activeRoom.hostName} • {activeRoom.participants?.length ?? activeRoom.participantsCount}/
                    {activeRoom.maxParticipants} in room
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {isHost && (
                  <button
                    type="button"
                    onClick={() => void groupRoomAction(activeRoom.id, { action: 'toggle-lock' })}
                    className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-[#FFC928] cursor-pointer"
                    title={activeRoom.locked ? 'Unlock room' : 'Lock room'}
                  >
                    {activeRoom.locked ? <Unlock size={14} /> : <Lock size={14} />}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void handleLeaveRoom()}
                  className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {/* Video Stage (for Video Rooms) */}
            {activeRoom.mode === 'video' && (
              <div className="grid grid-cols-2 gap-2">
                {canSpeak && (
                  <div className="relative h-28 rounded-2xl overflow-hidden bg-[#13030A] border border-[#FFC928]/60">
                    <video
                      ref={localVideoRef}
                      autoPlay
                      muted
                      playsInline
                      className="w-full h-full object-cover scale-x-[-1]"
                    />
                    <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full bg-black/65 text-[9.5px] font-bold text-white">
                      You ({isHost ? 'Host' : 'Speaker'})
                    </span>
                  </div>
                )}
                {Object.entries(remoteStreams)
                  .filter(([, s]) => s.getVideoTracks().length > 0)
                  .map(([peerId, stream]) => {
                    const p = activeRoom.participants?.find((x) => x.userId === peerId);
                    return (
                      <div
                        key={`vid-${peerId}`}
                        className="relative h-28 rounded-2xl overflow-hidden bg-[#13030A] border border-[#FF4D97]/60"
                      >
                        <video
                          autoPlay
                          playsInline
                          muted
                          ref={(el) => {
                            if (el && el.srcObject !== stream) {
                              el.srcObject = stream;
                              void el.play().catch(() => {});
                            }
                          }}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-full bg-black/65 text-[9.5px] font-bold text-white truncate max-w-[90%]">
                          {p?.name ?? 'Speaker'}
                        </span>
                      </div>
                    );
                  })}
              </div>
            )}

            {/* Participants List & Live Wallet Balance */}
            <div className="rounded-2xl bg-[#13030A] border border-[#8A1A4C]/60 p-3 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-semibold text-[#FFE36B] gap-2 flex-wrap">
                <span>Participants ({activeRoom.participants?.length ?? activeRoom.participantsCount})</span>
                <span className="inline-flex items-center gap-1 capitalize tabular-nums">
                  {state.currentUser?.role === 'male' && (
                    <>
                      <Coins size={11} />
                      {currentWallet.coinsBalance.toLocaleString()} •{' '}
                    </>
                  )}
                  {activeRoom.mode} • {activeRoom.coinsPerMin}/m (
                  {activeRoom.coinsPerMin % 60 === 0
                    ? activeRoom.coinsPerMin / 60
                    : (activeRoom.coinsPerMin / 60).toFixed(2)}
                  /s)
                </span>
              </div>
              <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto">
                {(activeRoom.participants ?? []).map((p) => (
                  <div
                    key={p.userId}
                    className="flex items-center gap-1.5 rounded-full bg-white/5 border border-white/10 px-2.5 py-1 text-[11px]"
                  >
                    <span className="w-5 h-5 rounded-full bg-[#FF1469] text-white font-bold text-[10px] flex items-center justify-center">
                      {p.initial}
                    </span>
                    <span className="text-white font-medium max-w-[85px] truncate">{p.name}</span>
                    <span className="text-[9px] uppercase font-bold text-[#FFC928]">{p.role}</span>
                    {p.muted ? (
                      <MicOff size={11} className="text-[#FF9CA0]" />
                    ) : (
                      <Mic size={11} className="text-[#4ADE80]" />
                    )}
                    {isHost && p.userId !== myUserId && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            void groupRoomAction(activeRoom.id, { action: 'mute', targetUserId: p.userId })
                          }
                          className="text-white/70 hover:text-white cursor-pointer"
                          title="Toggle mute"
                        >
                          <Shield size={11} />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void groupRoomAction(activeRoom.id, { action: 'remove', targetUserId: p.userId })
                          }
                          className="text-[#FF9CA0] hover:text-rose-400 cursor-pointer"
                          title="Remove participant"
                        >
                          <UserMinus size={11} />
                        </button>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Host Speaker Requests Queue */}
            {isHost && (activeRoom.speakerRequests?.length ?? 0) > 0 && (
              <div className="rounded-2xl bg-[#240615] border border-[#FFC928]/60 p-3 space-y-2">
                <p className="text-[11px] font-bold text-[#FFC928]">
                  Speaker Requests ({activeRoom.speakerRequests?.length})
                </p>
                <div className="space-y-1.5">
                  {activeRoom.speakerRequests?.map((req) => (
                    <div key={req.userId} className="flex items-center justify-between text-xs text-white">
                      <span>
                        {req.name} <span className="text-[10px] text-white/60">({req.requestedAt})</span>
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void groupRoomAction(activeRoom.id, {
                              action: 'approve-speaker',
                              targetUserId: req.userId,
                            })
                          }
                          className="px-2 py-1 rounded-full bg-[#22C55E] text-[#052E16] font-bold text-[10px] flex items-center gap-0.5 cursor-pointer"
                        >
                          <Check size={11} /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void groupRoomAction(activeRoom.id, {
                              action: 'decline-speaker',
                              targetUserId: req.userId,
                            })
                          }
                          className="px-2 py-1 rounded-full bg-[#3A0C12] text-[#FF9CA0] font-bold text-[10px] cursor-pointer"
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Live Group Chat */}
            <div className="rounded-2xl bg-[#13030A] border border-[#8A1A4C]/60 p-3 space-y-2">
              <p className="text-[11px] font-semibold text-[#D9C9D0]">Room Chat</p>
              <div className="space-y-1.5 max-h-28 overflow-y-auto text-xs">
                {(activeRoom.messages ?? []).length === 0 ? (
                  <p className="text-[11px] text-white/45">No messages yet. Say hello!</p>
                ) : (
                  activeRoom.messages?.map((m) => (
                    <div key={m.id} className="text-[11px] text-white">
                      <span className="font-bold text-[#FFC928]">{m.userName}: </span>
                      <span className="text-white/90">{m.text}</span>
                    </div>
                  ))
                )}
              </div>
              <form onSubmit={handleSendChat} className="space-y-1">
                <label className="block text-[10px] font-semibold text-[#D9C9D0]">Send Message</label>
                <div className="flex items-center gap-1.5">
                  <input
                    value={chatText}
                    onChange={(e) => setChatText(e.target.value)}
                    placeholder="Write a message..."
                    className="flex-1 rounded-full bg-[#240615] border border-[#8A1A4C] px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#FF3D8B]"
                  />
                  <button
                    type="submit"
                    aria-label="Send room message"
                    className="w-8 h-8 rounded-full mingle-btn-pink text-white flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <Send size={13} />
                  </button>
                </div>
              </form>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-2.5">
              {canSpeak ? (
                <GlowButton
                  variant="outline-gold"
                  size="sm"
                  onClick={() => {
                    setLocalMuted((v) => !v);
                    void groupRoomAction(activeRoom.id, { action: 'mute', targetUserId: myUserId });
                  }}
                >
                  {localMuted || myParticipant?.muted ? <MicOff size={14} /> : <Mic size={14} />}
                  {localMuted || myParticipant?.muted ? 'Unmute Mic' : 'Mute Mic'}
                </GlowButton>
              ) : (
                <GlowButton
                  variant="outline-gold"
                  size="sm"
                  onClick={() => {
                    void groupRoomAction(activeRoom.id, { action: 'request-speak' });
                    showToast(speakerRequested ? 'Mic request pending host approval.' : 'Requested speaker access!', 'gold');
                  }}
                >
                  <Mic size={14} />
                  {speakerRequested ? 'Mic Requested' : 'Request Mic'}
                </GlowButton>
              )}

              <GlowButton variant="pink" size="sm" onClick={() => setGiftOpen(true)}>
                <GiftIcon size={14} /> Send Gift
              </GlowButton>
            </div>

            {isHost ? (
              <button
                type="button"
                onClick={async () => {
                  await groupRoomAction(activeRoom.id, { action: 'end' });
                  setActiveRoomId(null);
                  showToast('Group room ended.', 'pink');
                }}
                className="w-full py-2.5 rounded-full bg-[#3A0C12] border border-[#E5383B] text-xs font-bold text-[#FF9CA0] cursor-pointer"
              >
                End Group Room
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleLeaveRoom()}
                className="w-full py-2.5 rounded-full bg-[#3A0C12] border border-[#E5383B] text-xs font-bold text-[#FF9CA0] cursor-pointer"
              >
                Leave Group Room
              </button>
            )}
          </div>

        <GiftPickerSheet
          open={giftOpen}
          onClose={() => setGiftOpen(false)}
          recipientName={activeRoom.hostName}
          onSelectGift={(gift) => {
            const hostCreator = state.creators.find(
              (c) => c.id === activeRoom.hostId || c.userId === activeRoom.hostId
            );
            if (hostCreator) {
              void apiRequest('/gifts/send', {
                method: 'POST',
                body: JSON.stringify({ creatorId: hostCreator.id, giftId: gift.id }),
              }).catch(() => {});
            }
            showToast(`Sent ${gift.name} ${gift.emoji} to ${activeRoom.hostName}!`, 'gold');
          }}
        />
      </div>
    );
  }

  return (
    <div className="px-3 pt-2.5 pb-6 space-y-3">
      {/* Header */}
      <div className="mingle-banner-silk light-streak-top light-streak-bottom rounded-2xl p-3.5 flex items-center justify-between gap-2">
        <div>
          <h1 className="text-base font-bold text-white flex items-center gap-1.5">
            <Users size={17} className="text-[#FFC928]" />
            Group Rooms
          </h1>
          <p className="text-[11px] text-white/90">
            Join live audio &amp; video rooms • {state.servicePricing.groupRoomCoinsPerMin} coins/min
          </p>
        </div>
        {isFemale && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-1 rounded-full mingle-btn-gold px-3 py-1.5 text-[11px] font-bold text-[#1A050E] cursor-pointer shrink-0"
          >
            <Plus size={13} /> Host Room
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        <FilterChip
          active={filter === 'all'}
          label={`All (${state.groupRooms.filter((r) => r.isLive).length})`}
          onClick={() => setFilter('all')}
        />
        <FilterChip
          active={filter === 'video'}
          label="Video Rooms"
          icon={<Video size={11} />}
          onClick={() => setFilter('video')}
        />
        <FilterChip
          active={filter === 'audio'}
          label="Audio Rooms"
          icon={<Mic size={11} />}
          onClick={() => setFilter('audio')}
        />
        <FilterChip active={filter === 'public'} label="Public" onClick={() => setFilter('public')} />
        <FilterChip
          active={filter === 'private'}
          label="Private"
          icon={<Lock size={11} />}
          onClick={() => setFilter('private')}
        />
      </div>

      {/* 2-Column Room Cards */}
      {rooms.length === 0 ? (
        <div className="mingle-panel-pink rounded-2xl p-6 text-center space-y-2">
          <p className="text-sm font-semibold text-white">No live group rooms right now</p>
          <p className="text-xs text-[#D9C9D0]">
            {isFemale
              ? 'Tap "Host Room" above to start an audio or video group room.'
              : 'Check back soon or explore creators online now.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {rooms.map((room) => (
            <div
              key={room.id}
              className="mingle-panel-pink light-streak-top light-streak-bottom rounded-[18px] overflow-hidden flex flex-col"
            >
              <div className="relative h-32">
                <SafeImage
                  src={room.hostAvatar}
                  alt={room.title}
                  className="w-full h-full object-cover object-top"
                />
                <div className="absolute top-2 left-2 right-2 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FF1469] px-2 py-0.5 text-[9px] font-bold text-white">
                    {room.mode === 'video' ? <Video size={9} /> : <Mic size={9} />}
                    {room.mode.toUpperCase()}
                  </span>
                  <span className="rounded-full bg-[#1B0410]/70 backdrop-blur-md px-2 py-0.5 text-[9px] font-semibold text-white flex items-center gap-1">
                    {room.locked && <Lock size={8} className="text-[#FFC928]" />}
                    {room.participants?.length ?? room.participantsCount}/{room.maxParticipants}
                  </span>
                </div>
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0A0206] to-transparent pt-6 pb-1.5 px-2">
                  <p className="text-xs font-bold text-white truncate">{room.title}</p>
                  <p className="text-[10px] text-[#FFE36B] truncate">Host: {room.hostName}</p>
                </div>
              </div>
              <div className="p-2.5 space-y-2">
                <div className="flex items-center justify-between text-[9.5px] text-[#D9C9D0]">
                  <span>{room.category}</span>
                  <span className="text-[#FFE36B] font-semibold">{room.coinsPerMin} coins/min</span>
                </div>
                <button
                  type="button"
                  onClick={() => void handleJoinRoom(room.id)}
                  className="w-full py-1.5 rounded-full mingle-btn-pink text-[10.5px] font-bold text-white flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Radio size={11} /> {room.hostId === myUserId ? 'Open Host Room' : 'Join Room'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
