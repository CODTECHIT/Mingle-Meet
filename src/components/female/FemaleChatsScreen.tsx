import React, { useMemo, useState } from 'react';
import {
  Ban,
  Crown,
  Gem,
  Gift,
  MessageSquare,
  MoreVertical,
  Phone,
  Search,
  SlidersHorizontal,
  Star,
  UserPlus,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Conversation } from '../../models/types';
import { FilterChip, SafeImage } from '../shared/CommonUI';

export const FemaleChatsScreen: React.FC = () => {
  const { activeConversations, openConversation, openChatWithFan, openReportBlock, startCall, state } =
    useApp();
  const [tab, setTab] = useState<'all' | 'requests' | 'online'>('all');
  const [query, setQuery] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [giftsOnly, setGiftsOnly] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [rowMenuConv, setRowMenuConv] = useState<Conversation | null>(null);

  const requestsCount = activeConversations.filter((c) => c.isRequest).length;
  const onlineCount = activeConversations.filter((c) => c.online).length;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeConversations.filter((c) => {
      if (unreadOnly && c.unreadCount === 0) return false;
      if (giftsOnly && !c.hasGiftActivity) return false;
      if (q && !c.participantName.toLowerCase().includes(q)) return false;
      if (tab === 'requests') return Boolean(c.isRequest);
      if (tab === 'online') return c.online;
      return true;
    });
  }, [activeConversations, tab, query, unreadOnly, giftsOnly]);

  return (
    <div className="px-2.5 pt-2 pb-4 space-y-2.5">
      {/* Header + Chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        <h1 className="text-xl font-bold text-white shrink-0 mr-1">Chats</h1>
        <FilterChip
          active={tab === 'all'}
          label={`All (${activeConversations.length})`}
          onClick={() => setTab('all')}
        />
        <FilterChip
          active={tab === 'requests'}
          label={`Requests (${requestsCount})`}
          icon={<UserPlus size={12} />}
          onClick={() => setTab('requests')}
        />
        <FilterChip
          active={tab === 'online'}
          label={`Online (${onlineCount})`}
          icon={<span className="w-2 h-2 rounded-full bg-[#22C55E]" />}
          onClick={() => setTab('online')}
        />
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-2">
        <div className="flex-1 flex items-center rounded-full bg-[#1A050E] border border-[#FF2D7A]/60 light-streak-top px-3.5 h-10 shadow-[0_0_12px_rgba(255,20,105,0.18)]">
          <Search size={15} className="text-[#D9C9D0] mr-2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats, fans..."
            className="w-full bg-transparent text-xs text-white placeholder-[#D9C9D0]/60 focus:outline-none"
          />
        </div>
        <button
          type="button"
          onClick={() => setFilterOpen(true)}
          aria-label="Open chat filter options"
          className="w-10 h-10 rounded-full bg-[#1A050E] border-[1.5px] border-[#FF3D8B]/80 flex items-center justify-center text-white shrink-0 cursor-pointer shadow-[0_0_12px_rgba(255,20,105,0.28)]"
        >
          <SlidersHorizontal size={16} />
        </button>
      </div>

      {/* Online Now Avatar Strip */}
      <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar py-1">
        <div className="rounded-2xl mingle-panel-pink light-streak-top px-2.5 py-2 text-center shrink-0">
          <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E] inline-block shadow-[0_0_6px_#22C55E]" />
          <p className="text-[9.5px] font-semibold text-white leading-tight mt-0.5">
            Online
            <br />
            Now ({onlineCount})
          </p>
        </div>
        {state.topFans.slice(0, 6).map((fan) => (
          <button
            key={fan.id}
            type="button"
            onClick={() =>
              openChatWithFan(
                fan.id,
                fan.name,
                fan.avatar,
                fan.badge as Conversation['badge']
              )
            }
            className="flex flex-col items-center shrink-0 cursor-pointer active:scale-95 transition-transform"
          >
            <div className="relative">
              <SafeImage
                src={fan.avatar}
                alt={fan.name}
                className="w-12 h-12 rounded-full object-cover object-top border-2 border-[#FFC928]"
              />
              {fan.online && (
                <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#22C55E] border-2 border-[#0A0206]" />
              )}
            </div>
            <span className="text-[10px] text-white mt-1 truncate max-w-[54px]">
              {fan.name.split(' ')[0]}
            </span>
          </button>
        ))}
      </div>

      {/* Fan Chat Rows inside Luminous Container */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#D9C9D0]">
            No conversations match your filter.
          </div>
        ) : (
          filtered.map((conv, idx) => (
            <React.Fragment key={conv.id}>
              <div
                onClick={() => openConversation(conv.id)}
                className="px-3 py-2.5 flex items-center gap-2.5 cursor-pointer hover:bg-[#FF1469]/10 transition-colors"
              >
                <div className="relative shrink-0">
                  <SafeImage
                    src={conv.participantAvatar}
                    alt={conv.participantName}
                    className="w-12 h-12 rounded-full object-cover object-top border-2 border-[#FFC928] shadow-[0_0_10px_rgba(255,201,40,0.35)]"
                  />
                  {conv.online && (
                    <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#22C55E] border-2 border-[#16040C] shadow-[0_0_6px_#22C55E]" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-bold text-white truncate">{conv.participantName}</span>
                    {conv.badge === 'VIP' && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#3A2306] border border-[#FFC928] text-[9px] font-bold text-[#FFE36B]">
                        <Crown size={9} fill="#FFC928" /> VIP
                      </span>
                    )}
                    {conv.badge === 'Top Fan' && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#1C2A78] border border-[#60A5FA]/60 text-[9px] font-bold text-white">
                        <Star size={9} fill="currentColor" /> Top Fan
                      </span>
                    )}
                    {conv.badge === 'Premium' && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#C8004F] border border-[#FF8DC0]/60 text-[9px] font-bold text-white">
                        <Gem size={9} /> Premium
                      </span>
                    )}
                    {conv.badge === 'Regular' && (
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#2E1E08] border border-[#FFC928]/60 text-[9px] font-bold text-[#FFE36B]">
                        <Crown size={9} /> Regular
                      </span>
                    )}
                    {!conv.badge && conv.online && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#14532D] border border-[#4ADE80]/50 text-[9px] font-semibold text-[#86EFAC]">
                        Online
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#E6D6DD] truncate mt-0.5">{conv.lastMessageText}</p>
                </div>

                {/* Right Quick Call / Video / Gift / Options + Unread */}
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-[#D9C9D0] tabular-nums">{conv.lastMessageTime}</span>
                    <button
                      type="button"
                      aria-label={`Options for ${conv.participantName}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setRowMenuConv(conv);
                      }}
                      className="w-5 h-5 rounded-full flex items-center justify-center text-[#D9C9D0] hover:text-white cursor-pointer"
                    >
                      <MoreVertical size={13} />
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    {conv.hasGiftActivity && (
                      <span className="w-7 h-7 rounded-full bg-[#2B1705] border border-[#FFC928] flex items-center justify-center text-[#FFC928] shadow-[0_0_8px_rgba(255,201,40,0.35)]">
                        <Gift size={13} />
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label="Start video call"
                      onClick={(e) => {
                        e.stopPropagation();
                        startCall(conv.participantId, conv.participantName, conv.participantAvatar, 'video', 60);
                      }}
                      className="w-7 h-7 rounded-full bg-[#36091F] border border-[#FF4D97]/80 flex items-center justify-center text-[#FF8DC0] cursor-pointer shadow-[0_0_8px_rgba(255,20,105,0.35)]"
                    >
                      <Video size={13} />
                    </button>
                    <button
                      type="button"
                      aria-label="Start voice call"
                      onClick={(e) => {
                        e.stopPropagation();
                        startCall(conv.participantId, conv.participantName, conv.participantAvatar, 'voice', 25);
                      }}
                      className="w-7 h-7 rounded-full bg-[#260816] border border-[#8A1A4C] flex items-center justify-center text-white cursor-pointer"
                    >
                      <Phone size={12} />
                    </button>
                    {conv.unreadCount > 0 && (
                      <span className="w-5 h-5 rounded-full bg-[#FF1469] text-white text-[10px] font-bold flex items-center justify-center shadow-[0_0_8px_rgba(255,20,105,0.8)]">
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              {idx < filtered.length - 1 && <div className="mingle-laser-divider" />}
            </React.Fragment>
          ))
        )}
      </div>

      {/* Chat Filter Options Sheet */}
      {filterOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1B0410]/65 backdrop-blur-md p-3">
          <div className="w-full max-w-[400px] mingle-panel-pink rounded-3xl p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Filter Fan Chats</h3>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <label className="flex items-center justify-between rounded-2xl bg-[#13030A] border border-[#8A1A4C]/60 px-3.5 py-2.5 cursor-pointer">
              <span className="text-xs font-semibold text-white">Unread Messages Only</span>
              <input
                type="checkbox"
                checked={unreadOnly}
                onChange={(e) => setUnreadOnly(e.target.checked)}
                className="h-4 w-4 accent-[#FF1469]"
              />
            </label>
            <label className="flex items-center justify-between rounded-2xl bg-[#13030A] border border-[#8A1A4C]/60 px-3.5 py-2.5 cursor-pointer">
              <span className="text-xs font-semibold text-white">Fans Who Sent Gifts</span>
              <input
                type="checkbox"
                checked={giftsOnly}
                onChange={(e) => setGiftsOnly(e.target.checked)}
                className="h-4 w-4 accent-[#FF1469]"
              />
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setUnreadOnly(false);
                  setGiftsOnly(false);
                  setTab('all');
                  setQuery('');
                }}
                className="py-2.5 rounded-full bg-white/10 text-xs font-semibold text-white cursor-pointer"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setFilterOpen(false)}
                className="py-2.5 rounded-full mingle-btn-pink text-xs font-bold text-white cursor-pointer"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Per-Row Quick Actions Sheet */}
      {rowMenuConv && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1B0410]/65 backdrop-blur-md p-3">
          <div className="w-full max-w-[400px] mingle-panel-pink rounded-3xl p-4 space-y-2">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <span className="text-sm font-bold text-white">{rowMenuConv.participantName}</span>
              <button
                type="button"
                onClick={() => setRowMenuConv(null)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                const id = rowMenuConv.id;
                setRowMenuConv(null);
                openConversation(id);
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-white/5 text-left text-xs font-semibold text-white flex items-center gap-2.5 cursor-pointer"
            >
              <MessageSquare size={15} className="text-[#FF4D97]" /> Open Chat
            </button>
            <button
              type="button"
              onClick={() => {
                const c = rowMenuConv;
                setRowMenuConv(null);
                startCall(c.participantId, c.participantName, c.participantAvatar, 'video', 60);
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-white/5 text-left text-xs font-semibold text-white flex items-center gap-2.5 cursor-pointer"
            >
              <Video size={15} className="text-[#FF4D97]" /> Video Call
            </button>
            <button
              type="button"
              onClick={() => {
                const c = rowMenuConv;
                setRowMenuConv(null);
                openReportBlock({
                  userId: c.participantId,
                  name: c.participantName,
                  avatar: c.participantAvatar,
                  context: 'chat',
                });
              }}
              className="w-full py-2.5 px-3 rounded-xl bg-[#3A0C12] border border-[#E5383B]/60 text-left text-xs font-semibold text-[#FF9CA0] flex items-center gap-2.5 cursor-pointer"
            >
              <Ban size={15} /> Report or Block Fan
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
