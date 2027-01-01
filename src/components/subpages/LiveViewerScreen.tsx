import React, { useEffect, useRef, useState } from 'react';
import {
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
import { SafeImage, VerifiedTick } from '../shared/CommonUI';
import { GiftPickerSheet } from '../shared/GiftPickerSheet';

export const LiveViewerScreen: React.FC = () => {
  const {
    state,
    selectedLiveSessionId,
    goBack,
    toggleFollowCreator,
    sendGiftInLive,
    openReportBlock,
    showToast,
  } = useApp();

  const session =
    state.liveSessions.find((s) => s.id === selectedLiveSessionId) ?? state.liveSessions[0];
  const following = state.followedCreatorIds.includes(session.hostId);

  const [commentInput, setCommentInput] = useState('');
  const [giftOpen, setGiftOpen] = useState(false);
  const [floatingGift, setFloatingGift] = useState<string | null>(null);
  const [liveViewers, setLiveViewers] = useState(session.viewersCount);
  const [livePinnedNote, setLivePinnedNote] = useState(session.pinnedNote ?? '');
  const commentsListRef = useRef<HTMLDivElement | null>(null);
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
    const socket = getSocket();
    if (!socket || !session?.id) return;
    socket.emit('live:join', session.id);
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
    socket.on('live:stats', onStats);
    socket.on('live:pinned_note', onPinnedNote);
    socket.on('live:comment', onComment);
    return () => {
      socket.off('live:stats', onStats);
      socket.off('live:pinned_note', onPinnedNote);
      socket.off('live:comment', onComment);
      socket.emit('live:leave', session.id);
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
      <SafeImage
        src={session.hostAvatar}
        alt={session.hostName}
        className="absolute inset-0 w-full h-full object-cover object-top"
      />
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

      {/* Topic Pills */}
      <div className="relative z-10 px-3 mt-2 flex items-center gap-1.5">
        <span className="rounded-full bg-black/50 border border-white/20 px-2.5 py-0.5 text-[10px] text-white font-medium">
          {session.title}
        </span>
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
            placeholder="Say something nice..."
            className="flex-1 h-10 rounded-full bg-black/65 border border-[#FF3D8B]/65 px-3.5 text-xs text-white placeholder-white/60 focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Send comment"
            className="w-10 h-10 rounded-full mingle-btn-pink flex items-center justify-center text-white cursor-pointer shrink-0"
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
            onClick={() => showToast('Sent ❤️ to host!', 'pink')}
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
