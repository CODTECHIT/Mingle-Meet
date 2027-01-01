import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCheck,
  Gift as GiftIcon,
  Mic,
  MoreVertical,
  Pause,
  Phone,
  Play,
  Send,
  Smile,
  Video,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Gift } from '../../models/types';
import { uploadMediaFile } from '../../services/mediaUpload';
import { getSocket } from '../../services/socketClient';
import { SafeImage, VerifiedTick } from '../shared/CommonUI';
import { GiftPickerSheet } from '../shared/GiftPickerSheet';

const QUICK_EMOJIS = ['😊', '😍', '💕', '🔥', '🎉', '🌹', '✨', '👍'];

export const ChatDetailScreen: React.FC = () => {
  const {
    state,
    activeConversations,
    selectedConversationId,
    goBack,
    sendMessage,
    startCall,
    openReportBlock,
  } = useApp();

  const [text, setText] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);
  const [recordingVoice, setRecordingVoice] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [playingMsgId, setPlayingMsgId] = useState<string | null>(null);
  const [playProgress, setPlayProgress] = useState<number>(0);
  const [partnerTyping, setPartnerTyping] = useState(false);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const conv =
    activeConversations.find((c) => c.id === selectedConversationId) ?? activeConversations[0];
  const myId = state.currentUser?.id ?? 'u_rahul';

  useEffect(() => {
    const cid = conv?.id;
    const sock = getSocket();
    if (!cid || !sock) return;
    sock.emit('chat:join', cid);
    let clearTimer: number | undefined;
    const onTyping = (payload: { conversationId: string; userId: string; isTyping: boolean }) => {
      if (payload.conversationId !== cid || payload.userId === state.currentUser?.id) return;
      setPartnerTyping(payload.isTyping);
      if (clearTimer) window.clearTimeout(clearTimer);
      if (payload.isTyping) {
        clearTimer = window.setTimeout(() => setPartnerTyping(false), 3000);
      }
    };
    sock.on('chat:typing', onTyping);
    return () => {
      sock.off('chat:typing', onTyping);
      if (clearTimer) window.clearTimeout(clearTimer);
    };
  }, [conv?.id, state.currentUser?.id]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [conv?.messages.length]);

  // Voice recording timer
  useEffect(() => {
    if (!recordingVoice) {
      setRecordSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setRecordSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [recordingVoice]);

  // Interactive voice note playback timer
  useEffect(() => {
    if (!playingMsgId) {
      setPlayProgress(0);
      return;
    }
    const msg = conv?.messages.find((m) => m.id === playingMsgId);
    const totalSec = Math.max(3, msg?.voiceDurationSec ?? 12);
    const stepMs = 150;
    const increment = (stepMs / (totalSec * 1000)) * 100;

    const timer = window.setInterval(() => {
      setPlayProgress((prev) => {
        if (prev + increment >= 100) {
          setPlayingMsgId(null);
          return 0;
        }
        return prev + increment;
      });
    }, stepMs);

    return () => window.clearInterval(timer);
  }, [playingMsgId, conv?.messages]);

  if (!conv) {
    return (
      <div className="p-6 text-center text-sm text-[#D9C9D0]">
        Conversation unavailable.
      </div>
    );
  }

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    sendMessage(conv.id, { kind: 'text', text: text.trim() });
    setText('');
    setEmojiOpen(false);
  };

  const handleSendGift = (gift: Gift) => {
    sendMessage(conv.id, {
      kind: 'gift',
      text: `Sent ${gift.name} ${gift.emoji} (${gift.coins} coins)`,
      gift,
    });
  };

  const handleVoiceToggle = () => {
    if (!recordingVoice) {
      setRecordingVoice(true);
    } else {
      const dur = Math.max(2, recordSeconds);
      const mm = Math.floor(dur / 60);
      const ss = String(dur % 60).padStart(2, '0');
      setRecordingVoice(false);
      sendMessage(conv.id, {
        kind: 'voice',
        text: `Voice Message (${mm}:${ss})`,
        voiceDurationSec: dur,
      });
    }
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const res = await uploadMediaFile({
        file,
        purpose: 'chat-media',
        type: 'photo',
      });
      sendMessage(conv.id, {
        kind: 'photo',
        text: 'Shared a photo 📸',
        mediaUrl: res.url || res.objectKey,
        mediaKey: res.objectKey,
      });
    } catch {
      // Ignore failed upload cleanly without breaking chat
    }
  };

  const togglePlayVoice = (msgId: string) => {
    if (playingMsgId === msgId) {
      setPlayingMsgId(null);
    } else {
      setPlayProgress(0);
      setPlayingMsgId(msgId);
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#0A0206]">
      {/* Chat Partner Sub-Header */}
      <div className="sticky top-0 z-20 bg-[#14030B]/95 backdrop-blur-md border-b border-[#8A1A4C]/55 px-3 py-2 flex items-center gap-2.5">

        <div className="relative shrink-0">
          <SafeImage
            src={conv.participantAvatar}
            alt={conv.participantName}
            className="w-10 h-10 rounded-full object-cover object-top border border-[#FFC928]"
          />
          {conv.online && (
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#22C55E] border border-[#14030B]" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1">
            <h2 className="text-sm font-bold text-white truncate">{conv.participantName}</h2>
            {conv.verified && <VerifiedTick size="xs" />}
          </div>
          <p className="text-[10.5px] text-[#4ADE80]">
            {partnerTyping
              ? 'Typing...'
              : state.currentUser?.role === 'male'
                ? `${conv.online ? 'Online • ' : ''}Rate: ${state.servicePricing?.privateChatCoinsPerMin ?? 10} coins/min`
                : conv.online
                  ? 'Online • Encrypted Chat'
                  : 'Recently active'}
          </p>
        </div>

        <button
          type="button"
          aria-label="Voice call"
          onClick={() =>
            startCall(conv.participantId, conv.participantName, conv.participantAvatar, 'voice', 25)
          }
          className="w-9 h-9 rounded-full bg-[#221107] border border-[#FFC928]/80 flex items-center justify-center text-[#FFC928] cursor-pointer"
        >
          <Phone size={16} />
        </button>
        <button
          type="button"
          aria-label="Video call"
          onClick={() =>
            startCall(conv.participantId, conv.participantName, conv.participantAvatar, 'video', 60)
          }
          className="w-9 h-9 rounded-full mingle-btn-pink flex items-center justify-center text-white cursor-pointer"
        >
          <Video size={16} />
        </button>
        {state.currentUser?.role === 'female' && (
          <button
            type="button"
            aria-label="Safety Actions"
            onClick={() =>
              openReportBlock({
                userId: conv.participantId,
                name: conv.participantName,
                avatar: conv.participantAvatar,
                context: 'chat',
              })
            }
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#D9C9D0] hover:text-white cursor-pointer"
          >
            <MoreVertical size={17} />
          </button>
        )}
      </div>

      {/* Messages Thread */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-3 py-3 space-y-2.5">
        <div className="text-center">
          <span className="inline-block rounded-full bg-[#1C0611] border border-[#8A1A4C]/55 px-3 py-1 text-[10px] text-[#D9C9D0]">
            18+ Online-Only Safety: Keep all interactions on Mingle.
          </span>
        </div>

        {conv.messages.length === 0 && (
          <div className="text-center py-8 text-xs text-[#D9C9D0]/80">
            Start the conversation with {conv.participantName}! Send a message, voice note, or gift.
          </div>
        )}

        {conv.messages.map((msg) => {
          const isMe = msg.senderId === myId;
          const isPlaying = playingMsgId === msg.id;
          return (
            <div
              key={msg.id}
              className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-xs ${
                  msg.kind === 'gift'
                    ? 'mingle-panel-gold text-[#FFE36B] font-semibold'
                    : isMe
                      ? 'bg-gradient-to-br from-[#FF3D8B] to-[#C8004F] text-white rounded-br-sm shadow-[0_0_12px_rgba(255,20,105,0.35)]'
                      : 'bg-[#1D0611] border border-[#8A1A4C]/70 text-white rounded-bl-sm'
                }`}
              >
                {msg.kind === 'voice' && (
                  <button
                    type="button"
                    onClick={() => togglePlayVoice(msg.id)}
                    className="flex items-center gap-2 py-0.5 text-left cursor-pointer w-full"
                    aria-label={isPlaying ? 'Pause voice note' : 'Play voice note'}
                  >
                    <span className="w-7 h-7 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                      {isPlaying ? <Pause size={12} fill="currentColor" /> : <Play size={12} fill="currentColor" />}
                    </span>
                    <div className="flex-1 min-w-[110px]">
                      <div className="h-1.5 w-full rounded-full bg-white/30 overflow-hidden">
                        <div
                          className="h-full bg-[#FFE36B] transition-all duration-150"
                          style={{ width: `${isPlaying ? Math.max(8, playProgress) : 0}%` }}
                        />
                      </div>
                      <span className="text-[10px] opacity-85 block mt-0.5">
                        {isPlaying ? 'Playing...' : msg.text}
                      </span>
                    </div>
                  </button>
                )}

                {msg.kind === 'photo' && msg.mediaUrl && (
                  <div className="space-y-1.5">
                    <SafeImage
                      src={msg.mediaUrl}
                      alt="Shared photo"
                      className="w-44 h-44 rounded-xl object-cover object-top"
                    />
                    <p>{msg.text}</p>
                  </div>
                )}

                {msg.kind !== 'voice' && msg.kind !== 'photo' && (
                  <p className="leading-relaxed">{msg.text}</p>
                )}

                <div className="flex items-center justify-end gap-1 mt-1 text-[9.5px] opacity-75">
                  <span>{msg.timeLabel}</span>
                  {isMe && <CheckCheck size={12} />}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Emoji Row */}
      {emojiOpen && (
        <div className="px-3 py-2 bg-[#16040D] border-t border-[#8A1A4C]/50 flex items-center justify-between">
          {QUICK_EMOJIS.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => setText((prev) => prev + em)}
              className="text-xl hover:scale-125 transition-transform cursor-pointer"
            >
              {em}
            </button>
          ))}
        </div>
      )}

      {/* Hidden File Input for Photo Sharing */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoSelect}
        className="hidden"
      />

      {/* Composer */}
      <form
        onSubmit={handleSendText}
        className="sticky bottom-0 bg-[#14030B] border-t border-[#8A1A4C]/60 px-2.5 py-2.5 flex items-center gap-1.5"
      >
        <button
          type="button"
          aria-label="Emoji picker"
          onClick={() => setEmojiOpen((v) => !v)}
          className="w-9 h-9 rounded-full bg-[#240614] text-[#FFE36B] flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Smile size={18} />
        </button>
        <button
          type="button"
          aria-label="Send photo"
          onClick={() => fileInputRef.current?.click()}
          className="w-9 h-9 rounded-full bg-[#240614] text-[#FF8DC0] flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Camera size={17} />
        </button>
        <button
          type="button"
          aria-label="Send virtual gift"
          onClick={() => setGiftOpen(true)}
          className="w-9 h-9 rounded-full bg-[#2B1906] border border-[#FFC928]/70 text-[#FFC928] flex items-center justify-center shrink-0 cursor-pointer"
        >
          <GiftIcon size={17} />
        </button>

        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            getSocket()?.emit('chat:typing', {
              conversationId: conv.id,
              isTyping: e.target.value.trim().length > 0,
            });
          }}
          placeholder={
            recordingVoice
              ? `Recording 0:${String(recordSeconds).padStart(2, '0')} • tap mic to send`
              : 'Type a message...'
          }
          className="flex-1 min-w-0 h-10 rounded-full bg-[#1E0612] border border-[#8A1A4C]/80 px-3.5 text-xs text-white placeholder-[#D9C9D0]/55 focus:outline-none focus:border-[#FF3D8B]"
        />

        {text.trim() ? (
          <button
            type="submit"
            aria-label="Send message"
            className="w-10 h-10 rounded-full mingle-btn-pink flex items-center justify-center text-white shrink-0 cursor-pointer"
          >
            <Send size={16} />
          </button>
        ) : (
          <button
            type="button"
            aria-label="Record voice note"
            onClick={handleVoiceToggle}
            className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
              recordingVoice
                ? 'bg-[#E5383B] text-white animate-pulse'
                : 'mingle-btn-pink text-white'
            }`}
          >
            <Mic size={17} />
          </button>
        )}
      </form>

      <GiftPickerSheet
        open={giftOpen}
        onClose={() => setGiftOpen(false)}
        onSelectGift={handleSendGift}
        recipientName={conv.participantName}
      />
    </div>
  );
};
