import React, { useRef, useState } from 'react';
import {
  Check,
  Coins,
  ImagePlus,
  Lock,
  Phone,
  Radio,
  Sliders,
  Sparkles,
  Trash2,
  Unlock,
  Video,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PlanTier } from '../../models/types';
import { uploadMediaFile } from '../../services/mediaUpload';
import { GlowButton, SafeImage } from '../shared/CommonUI';

export const CreatorStudioScreen: React.FC = () => {
  const {
    state,
    updateCreatorStudio,
    updateAvailability,
    toggleCreatorOnline,
    addCreatorMedia,
    toggleCreatorMediaLock,
    deleteCreatorMedia,
  } = useApp();

  const uid = state.currentUser?.id;
  const profile =
    state.creators.find((c) => c.userId === uid) ?? state.creators[0];

  const [onlineStatus, setOnlineStatus] = useState<boolean>(state.creatorOnline);
  const [allowChat, setAllowChat] = useState<boolean>(state.availability.allowChat ?? true);
  const [allowAudio, setAllowAudio] = useState<boolean>(state.availability.allowAudio ?? true);
  const [allowVideo, setAllowVideo] = useState<boolean>(state.availability.allowVideo ?? true);
  const [allowRandom, setAllowRandom] = useState<boolean>(state.availability.allowRandom ?? true);
  const [allowGroup, setAllowGroup] = useState<boolean>(state.availability.allowGroup ?? true);

  const [videoRate, setVideoRate] = useState(String(profile?.videoCallCoinsPerMin ?? 60));
  const [voiceRate, setVoiceRate] = useState(String(profile?.voiceCallCoinsPerMin ?? 25));
  const [roomRate, setRoomRate] = useState(String(profile?.privateRoomCoinsPerMin ?? 80));
  const [sessionInr, setSessionInr] = useState(String(profile?.videoSessionPriceInr ?? 999));
  const [topics, setTopics] = useState((profile?.topicTags ?? []).join(', '));

  const [caption, setCaption] = useState('');
  const [locked, setLocked] = useState(true);
  const [tier, setTier] = useState<PlanTier>('premium');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const saveRates = (e: React.FormEvent) => {
    e.preventDefault();
    updateCreatorStudio({
      videoCallCoinsPerMin: Math.max(10, Number(videoRate) || 60),
      voiceCallCoinsPerMin: Math.max(5, Number(voiceRate) || 25),
      privateRoomCoinsPerMin: Math.max(20, Number(roomRate) || 80),
      videoSessionPriceInr: Math.max(199, Number(sessionInr) || 999),
      topicTags: topics
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean),
    });
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError('');
    setUploading(true);
    try {
      const res = await uploadMediaFile({
        file,
        purpose: 'creator-gallery',
        type: 'photo',
        locked,
        requiredTier: tier,
        caption: caption.trim() || undefined,
      });
      addCreatorMedia({
        url: res.url || res.objectKey,
        caption,
        locked,
        requiredTier: tier,
      });
      setCaption('');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const saveAvailability = (e: React.FormEvent) => {
    e.preventDefault();
    if (onlineStatus !== state.creatorOnline) {
      toggleCreatorOnline();
    }
    updateAvailability({
      isAvailable: onlineStatus,
      allowChat,
      allowAudio,
      allowVideo,
      allowRandom,
      allowGroup,
    });
  };

  const photos = profile?.photos ?? [];

  const availabilityRows: Array<{
    key: string;
    label: string;
    value: boolean;
    onToggle: () => void;
  }> = [
    { key: 'online', label: 'Online status', value: onlineStatus, onToggle: () => setOnlineStatus((v) => !v) },
    { key: 'chat', label: 'Accept chat', value: allowChat, onToggle: () => setAllowChat((v) => !v) },
    { key: 'audio', label: 'Audio calls', value: allowAudio, onToggle: () => setAllowAudio((v) => !v) },
    { key: 'video', label: 'Video calls', value: allowVideo, onToggle: () => setAllowVideo((v) => !v) },
    { key: 'random', label: 'Random matching', value: allowRandom, onToggle: () => setAllowRandom((v) => !v) },
    { key: 'group', label: 'Group requests', value: allowGroup, onToggle: () => setAllowGroup((v) => !v) },
  ];

  return (
    <div className="px-3 pt-3 pb-6 space-y-4">
      {/* Manage Availability */}
      <form
        onSubmit={saveAvailability}
        className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4 space-y-2.5"
      >
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
            <Sliders size={15} className="text-[#FFC928]" /> Manage Availability
          </h2>
          <span
            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
              onlineStatus
                ? 'bg-[#16A34A]/20 border-[#4ADE80]/60 text-[#86EFAC]'
                : 'bg-[#260D14] border-[#8A1A4C] text-[#D9C9D0]'
            }`}
          >
            {onlineStatus ? 'Online' : 'Offline'}
          </span>
        </div>

        <div className="space-y-2">
          {availabilityRows.map((row) => (
            <div
              key={row.key}
              className="flex items-center justify-between rounded-xl bg-[#13030A]/90 border border-[#8A1A4C]/75 px-3.5 py-2.5"
            >
              <div>
                <p className="text-xs font-bold text-white">{row.label}</p>
                <p className="text-[11px] text-[#D9C9D0]">{row.value ? 'On' : 'Off'}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={row.value}
                aria-label={row.label}
                onClick={row.onToggle}
                className={`relative w-12 h-6 rounded-full transition-colors cursor-pointer ${
                  row.value
                    ? 'bg-gradient-to-r from-[#FF3D8B] to-[#FF1469] shadow-[0_0_12px_rgba(255,20,105,0.5)]'
                    : 'bg-[#381024] border border-[#8A1A4C]'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                    row.value ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          ))}
        </div>

        <div className="pt-1">
          <GlowButton type="submit" variant="pink" size="md" fullWidth>
            <Check size={15} /> Save Availability
          </GlowButton>
        </div>
      </form>
      <div className="mingle-banner-silk light-streak-top light-streak-bottom rounded-2xl p-3.5">
        <h1 className="text-base font-bold text-white flex items-center gap-1.5">
          <Sparkles size={16} className="text-[#FFC928]" />
          Rates &amp; Gallery Studio
        </h1>
        <p className="text-[11px] text-[#E6D6DD] mt-0.5">
          Set your call/session pricing and manage your public &amp; Private Space photos.
        </p>
      </div>

      {/* Admin-Set Per-Minute Earning Share */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
            <Coins size={15} className="text-[#FFC928]" /> Your Earning Share (Admin Rates)
          </h2>
          <span className="text-[10px] font-semibold text-[#FFE36B] bg-[#2B1906] border border-[#FFC928]/60 px-2 py-0.5 rounded-full">
            Live Rates
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          {[
            ['Video Call', state.servicePricing?.videoCallFemaleInrPerMin ?? 36],
            ['Audio Call', state.servicePricing?.audioCallFemaleInrPerMin ?? 18],
            ['Private Chat', state.servicePricing?.privateChatFemaleInrPerMin ?? 5],
            ['Live Stream', state.servicePricing?.liveStreamFemaleInrPerMin ?? 8],
            ['Group Room', state.servicePricing?.groupRoomFemaleInrPerMin ?? 10],
            ['Random Video', state.servicePricing?.randomVideoFemaleInrPerMin ?? 40],
          ].map(([label, rate]) => (
            <div
              key={String(label)}
              className="rounded-xl bg-[#13030A] border border-[#8A1A4C]/60 px-3 py-2 flex items-center justify-between"
            >
              <span className="text-[#D9C9D0]">{label}</span>
              <span className="font-bold text-[#FFE36B]">₹{rate}/min</span>
            </div>
          ))}
        </div>
        <p className="text-[10.5px] text-[#E6D6DD] bg-[#13030A]/80 border border-[#FFC928]/35 rounded-xl px-3 py-2 leading-relaxed">
          <strong className="text-[#FFE36B]">Payout Rule:</strong> Calls under 30s pay ₹0 • 30s–1m20s pay half-minute • Above 1m20s pay full per-minute share.
        </p>
      </div>

      {/* Call & Session Rates */}
      <form onSubmit={saveRates} className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-4 space-y-3">
        <h2 className="text-sm font-bold text-[#FFE36B] flex items-center gap-1.5">
          <Coins size={15} /> Your Call &amp; Room Rates
        </h2>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="flex items-center gap-1 text-[10.5px] text-[#D9C9D0] mb-1">
              <Video size={11} className="text-[#FF4D97]" /> Video (coins/min)
            </label>
            <input
              type="number"
              min={10}
              value={videoRate}
              onChange={(e) => setVideoRate(e.target.value)}
              className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FFC928]"
            />
          </div>
          <div>
            <label className="flex items-center gap-1 text-[10.5px] text-[#D9C9D0] mb-1">
              <Phone size={11} className="text-[#FFC928]" /> Voice (coins/min)
            </label>
            <input
              type="number"
              min={5}
              value={voiceRate}
              onChange={(e) => setVoiceRate(e.target.value)}
              className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FFC928]"
            />
          </div>
          <div>
            <label className="flex items-center gap-1 text-[10.5px] text-[#D9C9D0] mb-1">
              <Radio size={11} className="text-[#FF4D97]" /> Private Room (/min)
            </label>
            <input
              type="number"
              min={20}
              value={roomRate}
              onChange={(e) => setRoomRate(e.target.value)}
              className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FFC928]"
            />
          </div>
          <div>
            <label className="text-[10.5px] text-[#D9C9D0] block mb-1">
              30-min Session (₹)
            </label>
            <input
              type="number"
              min={199}
              value={sessionInr}
              onChange={(e) => setSessionInr(e.target.value)}
              className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FFC928]"
            />
          </div>
        </div>

        <div>
          <label className="text-[10.5px] text-[#D9C9D0] block mb-1">
            Topic Tags (comma separated)
          </label>
          <input
            value={topics}
            onChange={(e) => setTopics(e.target.value)}
            placeholder="Music, Late Night Chat, Q&A"
            className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FFC928]"
          />
        </div>

        <GlowButton type="submit" variant="gold" size="md" fullWidth>
          <Check size={15} /> Save Rates
        </GlowButton>
      </form>

      {/* Add Photo to Gallery */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4 space-y-3">
        <h2 className="text-sm font-bold text-white flex items-center gap-1.5">
          <ImagePlus size={16} className="text-[#FF4D97]" /> Add Photo / Member Post
        </h2>

        <input
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Add a caption (optional)..."
          className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FF3D8B]"
        />

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setLocked((v) => !v)}
            className={`flex-1 py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer ${
              locked
                ? 'bg-[#2B1906] border-[#FFC928] text-[#FFE36B]'
                : 'bg-[#0F331C] border-[#22C55E] text-[#86EFAC]'
            }`}
          >
            {locked ? <Lock size={13} /> : <Unlock size={13} />}
            {locked ? 'Private Space (Locked)' : 'Public Photo'}
          </button>

          {locked && (
            <select
              value={tier}
              onChange={(e) => setTier(e.target.value as PlanTier)}
              className="rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2 text-xs text-white focus:outline-none"
            >
              <option value="basic">Basic+</option>
              <option value="premium">Premium+</option>
              <option value="diamond">Diamond</option>
            </select>
          )}
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={handleFile}
          className="hidden"
        />
        {uploadError && (
          <p className="text-[11px] text-[#FF8A8E] font-medium">{uploadError}</p>
        )}
        <GlowButton
          variant="pink"
          size="md"
          fullWidth
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
        >
          <ImagePlus size={15} /> {uploading ? 'Uploading photo...' : 'Upload Photo'}
        </GlowButton>
      </div>

      {/* 2-Column Gallery Grid */}
      <div>
        <h2 className="text-sm font-bold text-white mb-2 px-0.5">
          My Gallery ({photos.length})
        </h2>
        <div className="grid grid-cols-2 gap-3">
          {photos.map((photo) => (
            <div
              key={photo.id}
              className="relative rounded-[18px] overflow-hidden mingle-card-gold bg-[#1A050E] h-[210px]"
            >
              <SafeImage
                src={photo.url}
                alt={photo.caption || 'Gallery item'}
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1">
                <span
                  className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${
                    photo.locked ? 'bg-[#FF1469] text-white' : 'bg-[#0F331C] text-[#86EFAC]'
                  }`}
                >
                  {photo.locked ? `Locked (${photo.requiredTier ?? 'VIP'})` : 'Public'}
                </span>
                <button
                  type="button"
                  aria-label="Delete photo"
                  onClick={() => deleteCreatorMedia(photo.id)}
                  className="w-7 h-7 rounded-full bg-black/65 text-[#FF8A8E] flex items-center justify-center cursor-pointer"
                >
                  <Trash2 size={13} />
                </button>
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0A0206] via-[#0A0206]/85 to-transparent pt-7 pb-2 px-2">
                {photo.caption && (
                  <p className="text-[10px] text-white truncate mb-1.5">{photo.caption}</p>
                )}
                <button
                  type="button"
                  onClick={() => toggleCreatorMediaLock(photo.id)}
                  className="w-full py-1.5 rounded-full bg-white/10 border border-[#FFC928]/60 text-[10px] font-semibold text-[#FFE36B] flex items-center justify-center gap-1 cursor-pointer"
                >
                  {photo.locked ? <Unlock size={11} /> : <Lock size={11} />}
                  {photo.locked ? 'Make Public' : 'Lock for VIP'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
