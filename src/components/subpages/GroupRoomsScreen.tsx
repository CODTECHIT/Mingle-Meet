import React, { useState } from 'react';
import {
  Gift as GiftIcon,
  Lock,
  Mic,
  MicOff,
  Plus,
  Radio,
  Users,
  Video,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { GroupRoom } from '../../models/types';
import { apiRequest } from '../../services/apiClient';
import { FilterChip, GlowButton, SafeImage } from '../shared/CommonUI';
import { GiftPickerSheet } from '../shared/GiftPickerSheet';

export const GroupRoomsScreen: React.FC = () => {
  const { state, createGroupRoom, joinGroupRoom, sendGiftInLive, showToast } = useApp();
  const isFemale = state.currentUser?.role === 'female';

  const [filter, setFilter] = useState<'all' | 'video' | 'audio' | 'public' | 'private'>('all');
  const [activeRoom, setActiveRoom] = useState<GroupRoom | null>(null);
  const [speakerRequested, setSpeakerRequested] = useState(false);
  const [giftOpen, setGiftOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Music');
  const [language, setLanguage] = useState('Hindi / English');
  const [mode, setMode] = useState<'audio' | 'video'>('video');
  const [visibility, setVisibility] = useState<'public' | 'private'>('public');

  const rooms = state.groupRooms.filter((r) => {
    if (!r.isLive) return false;
    if (filter === 'video') return r.mode === 'video';
    if (filter === 'audio') return r.mode === 'audio';
    if (filter === 'public') return r.visibility === 'public';
    if (filter === 'private') return r.visibility === 'private';
    return true;
  });

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createGroupRoom({
      title: title || 'VIP Hangout Lounge',
      category,
      language,
      mode,
      visibility,
      coinsPerMin: state.servicePricing.groupRoomCoinsPerMin,
      maxParticipants: 30,
    });
    setTitle('');
    setCreateOpen(false);
  };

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
        <FilterChip active={filter === 'all'} label={`All (${state.groupRooms.filter((r) => r.isLive).length})`} onClick={() => setFilter('all')} />
        <FilterChip active={filter === 'video'} label="Video Rooms" icon={<Video size={11} />} onClick={() => setFilter('video')} />
        <FilterChip active={filter === 'audio'} label="Audio Rooms" icon={<Mic size={11} />} onClick={() => setFilter('audio')} />
        <FilterChip active={filter === 'public'} label="Public" onClick={() => setFilter('public')} />
        <FilterChip active={filter === 'private'} label="Private" icon={<Lock size={11} />} onClick={() => setFilter('private')} />
      </div>

      {/* 2-Column Room Cards */}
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
                <span className="rounded-full bg-[#1B0410]/65 backdrop-blur-md px-2 py-0.5 text-[9px] font-semibold text-white">
                  {room.participantsCount}/{room.maxParticipants}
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
                onClick={() => {
                  joinGroupRoom(room.id);
                  setSpeakerRequested(
                    Boolean(room.speakerRequestIds?.includes(state.currentUser?.id ?? ''))
                  );
                  setActiveRoom(room);
                }}
                className="w-full py-1.5 rounded-full mingle-btn-pink text-[10.5px] font-bold text-white flex items-center justify-center gap-1 cursor-pointer"
              >
                <Radio size={11} /> Join Room
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Active Room Modal */}
      {activeRoom && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B0410]/65 backdrop-blur-md p-4">
          <div className="w-full max-w-[390px] mingle-panel-pink light-streak-top light-streak-bottom rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <SafeImage
                  src={activeRoom.hostAvatar}
                  alt={activeRoom.hostName}
                  className="w-11 h-11 rounded-full object-cover object-top border-2 border-[#FFC928]"
                />
                <div>
                  <h3 className="text-sm font-bold text-white">{activeRoom.title}</h3>
                  <p className="text-[11px] text-[#FFE36B]">
                    Host: {activeRoom.hostName} • {activeRoom.participantsCount} in room
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveRoom(null)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>

            <div className="rounded-2xl bg-[#13030A] border border-[#8A1A4C]/60 p-3.5 text-xs text-[#E6D6DD] space-y-1.5">
              <p>Mode: <span className="text-white font-semibold capitalize">{activeRoom.mode}</span> • {activeRoom.language}</p>
              <p>Rate: <span className="text-[#FFE36B] font-semibold">{activeRoom.coinsPerMin} coins/min</span></p>
              <p>Speaker status: <span className="text-[#4ADE80] font-semibold">{speakerRequested ? 'Mic Requested (Pending Host)' : 'Listener'}</span></p>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <GlowButton
                variant="outline-gold"
                size="sm"
                onClick={() => {
                  const next = !speakerRequested;
                  setSpeakerRequested(next);
                  void apiRequest(`/group-rooms/${activeRoom.id}/mic-request`, { method: 'POST' }).catch(() => {});
                  showToast(next ? 'Requested speaker access!' : 'Speaker request cancelled.', 'gold');
                }}
              >
                {speakerRequested ? <MicOff size={14} /> : <Mic size={14} />}
                {speakerRequested ? 'Cancel Mic' : 'Request Mic'}
              </GlowButton>
              <GlowButton variant="pink" size="sm" onClick={() => setGiftOpen(true)}>
                <GiftIcon size={14} /> Send Gift
              </GlowButton>
            </div>

            <button
              type="button"
              onClick={() => setActiveRoom(null)}
              className="w-full py-2.5 rounded-full bg-[#3A0C12] border border-[#E5383B] text-xs font-bold text-[#FF9CA0] cursor-pointer"
            >
              Leave Group Room
            </button>
          </div>
        </div>
      )}

      {/* Create Group Room Modal (Female) */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1B0410]/65 backdrop-blur-md p-3">
          <form onSubmit={handleCreate} className="w-full max-w-[400px] mingle-panel-pink light-streak-top rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Create Group Room</h3>
              <button type="button" onClick={() => setCreateOpen(false)} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer">
                <X size={15} />
              </button>
            </div>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Room title (e.g. Late Night Music & Q&A)"
              required
              className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#FF3D8B]"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Category"
                className="rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2 text-xs text-white focus:outline-none"
              />
              <input
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                placeholder="Language"
                className="rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2 text-xs text-white focus:outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={mode} onChange={(e) => setMode(e.target.value as 'audio' | 'video')} className="rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2 text-xs text-white">
                <option value="video">Video Room</option>
                <option value="audio">Audio Room</option>
              </select>
              <select value={visibility} onChange={(e) => setVisibility(e.target.value as 'public' | 'private')} className="rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2 text-xs text-white">
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
            </div>
            <GlowButton type="submit" variant="gold" size="md" fullWidth>
              Launch Group Room
            </GlowButton>
          </form>
        </div>
      )}

      {activeRoom && (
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
      )}
    </div>
  );
};
