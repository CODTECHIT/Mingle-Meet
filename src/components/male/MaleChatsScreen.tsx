import React, { useMemo, useState } from 'react';
import {
  Camera,
  CheckCheck,
  Crown,
  Gem,
  Image as ImageIcon,
  MessageSquare,
  Mic,
  MoreVertical,
  Phone,
  Play,
  Search,
  UserPlus,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { FilterChip, SafeImage, VerifiedTick } from '../shared/CommonUI';

export const MaleChatsScreen: React.FC = () => {
  const { activeConversations, openConversation, openReportBlock } = useApp();
  const [tab, setTab] = useState<'all' | 'online' | 'calls' | 'requests'>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');

  const requestsCount = activeConversations.filter((c) => c.isRequest).length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeConversations.filter((c) => {
      if (q && !c.participantName.toLowerCase().includes(q)) return false;
      if (tab === 'online') return c.online;
      if (tab === 'calls') return c.lastMessageKind === 'video_invite' || c.lastMessageKind === 'voice';
      if (tab === 'requests') return Boolean(c.isRequest);
      return true;
    });
  }, [activeConversations, tab, query]);

  return (
    <div className="px-2.5 pt-2 pb-4 space-y-2.5">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-[#290616] border border-[#FF3D8B]/70 flex items-center justify-center text-[#FF4D97] shadow-[0_0_12px_rgba(255,20,105,0.4)]">
            <MessageSquare size={20} />
          </div>
          <div>
            <h1 className="text-[22px] font-bold italic text-white leading-tight">Chats</h1>
            <p className="text-[11px] text-[#E6D6DD] leading-tight">Your Conversations</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setSearchOpen((v) => !v)}
          aria-label="Search chats"
          className="w-9 h-9 rounded-full bg-[#1A050E] border-[1.5px] border-[#FFC928]/80 flex items-center justify-center text-white cursor-pointer"
        >
          {searchOpen ? <X size={16} /> : <Search size={16} />}
        </button>
      </div>

      {searchOpen && (
        <div className="flex items-center rounded-full bg-[#1A050E] border border-[#FF3D8B]/70 px-3.5 h-10">
          <Search size={15} className="text-[#FF8DC0] mr-2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations..."
            className="w-full bg-transparent text-xs text-white placeholder-[#D9C9D0]/60 focus:outline-none"
          />
        </div>
      )}

      {/* Filter Chips with Count Badges */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        <FilterChip
          active={tab === 'all'}
          label="All Chats"
          badgeCount={activeConversations.length}
          onClick={() => setTab('all')}
        />
        <FilterChip
          active={tab === 'online'}
          label="Online"
          icon={<span className="w-2 h-2 rounded-full bg-[#22C55E]" />}
          onClick={() => setTab('online')}
        />
        <FilterChip
          active={tab === 'calls'}
          label="Calls"
          icon={<Phone size={12} className="text-[#FFC928]" />}
          onClick={() => setTab('calls')}
        />
        <FilterChip
          active={tab === 'requests'}
          label="Requests"
          icon={<UserPlus size={12} className="text-[#FFC928]" />}
          badgeCount={requestsCount}
          onClick={() => setTab('requests')}
        />
      </div>

      {/* Conversation Rows (Screenshot 7) */}
      <div className="space-y-2">
        {filtered.length === 0 ? (
          <div className="mingle-panel-pink rounded-2xl p-8 text-center text-xs text-[#D9C9D0]">
            No conversations found in this tab.
          </div>
        ) : (
          filtered.map((conv) => (
            <div
              key={conv.id}
              onClick={() => openConversation(conv.id)}
              className="mingle-panel-pink light-streak-top rounded-2xl px-2.5 py-2 flex items-center gap-2.5 cursor-pointer hover:border-[#FF4D97] active:scale-[0.99] transition-all"
            >
              {/* Avatar */}
              <div className="relative shrink-0">
                <SafeImage
                  src={conv.participantAvatar}
                  alt={conv.participantName}
                  className="w-13 h-13 rounded-2xl object-cover object-top border border-[#FFC928]/80"
                />
                {conv.online && (
                  <span className="absolute -bottom-0.5 -left-0.5 w-3.5 h-3.5 rounded-full bg-[#22C55E] border-2 border-[#16040C]" />
                )}
              </div>

              {/* Center Name, Tier Badge, Message Preview */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-white truncate">
                    {conv.participantName}
                  </span>
                  {conv.verified && <VerifiedTick size="xs" />}
                  {conv.badge && (
                    <span
                      className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[9.5px] font-semibold border ${
                        conv.badge === 'Diamond'
                          ? 'bg-[#2B0C20] border-[#FF4D97]/80 text-white'
                          : 'bg-[#2B1906] border-[#FFC928]/80 text-[#FFE36B]'
                      }`}
                    >
                      {conv.badge === 'Diamond' ? (
                        <Gem size={9} />
                      ) : (
                        <Crown size={9} fill="#FFC928" />
                      )}
                      {conv.badge}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1 text-xs text-[#E6D6DD] mt-0.5 truncate">
                  {conv.lastMessageKind === 'voice' && <Mic size={12} className="text-[#D9C9D0] shrink-0" />}
                  {conv.lastMessageKind === 'photo' && <Camera size={12} className="text-[#D9C9D0] shrink-0" />}
                  <span className="truncate">{conv.lastMessageText}</span>
                </div>
              </div>

              {/* Right Time + Unread / Action State */}
              <div className="flex items-center gap-1 shrink-0">
                <div className="flex flex-col items-end gap-1">
                  <span className="text-[10px] text-[#D9C9D0] tabular-nums">
                    {conv.lastMessageTime}
                  </span>
                  {conv.unreadCount > 0 ? (
                    <span className="w-5 h-5 rounded-full bg-[#FF1469] text-white text-[10px] font-bold flex items-center justify-center shadow-[0_0_8px_rgba(255,20,105,0.75)]">
                      {conv.unreadCount}
                    </span>
                  ) : conv.lastMessageKind === 'video_invite' ? (
                    <span className="w-7 h-7 rounded-full mingle-btn-pink flex items-center justify-center text-white">
                      <Video size={13} fill="currentColor" />
                    </span>
                  ) : conv.lastMessageKind === 'voice' ? (
                    <span className="w-7 h-7 rounded-full mingle-btn-pink flex items-center justify-center text-white">
                      <Play size={12} fill="currentColor" />
                    </span>
                  ) : conv.lastMessageKind === 'photo' ? (
                    <span className="inline-flex items-center gap-1">
                      <ImageIcon size={15} className="text-[#FF4D97]" />
                    </span>
                  ) : conv.lastMessageRead ? (
                    <CheckCheck size={15} className="text-[#FF4D97]" />
                  ) : null}
                </div>

                <button
                  type="button"
                  aria-label="Chat options"
                  onClick={(e) => {
                    e.stopPropagation();
                    openReportBlock({
                      userId: conv.participantId,
                      name: conv.participantName,
                      avatar: conv.participantAvatar,
                      context: 'chat',
                    });
                  }}
                  className="p-1 text-[#D9C9D0]/80 hover:text-white cursor-pointer"
                >
                  <MoreVertical size={15} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
