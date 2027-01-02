import React, { useState } from 'react';
import {
  BedDouble,
  Cake,
  Calendar,
  CheckCircle2,
  Globe,
  Heart,
  Lock,
  MapPin,
  MessageCircle,
  MoreVertical,
  Phone,
  Play,
  Plus,
  Ruler,
  Share2,
  Star,
  User,
  Users,
  Utensils,
  Video,
  Wallet,
  Wine,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCompact, formatInr } from '../../utils/earningsMath';
import { SafeImage, StatusBadge, VerifiedTick } from '../shared/CommonUI';

export const CreatorProfileScreen: React.FC = () => {
  const {
    state,
    selectedCreatorId,
    isSubscribed,
    toggleLikeCreator,
    toggleFollowCreator,
    openChatWithCreator,
    startCall,
    openReportBlock,
    submitCreatorRating,
    bookSession,
    navigate,
    showToast,
  } = useApp();

  const [galleryOpen, setGalleryOpen] = useState(false);
  const [ratingOpen, setRatingOpen] = useState(false);
  const [selectedStars, setSelectedStars] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [selectedMeet, setSelectedMeet] = useState<'1 Night' | 'Dinner Date' | 'Evening Meetup' | 'Custom Date'>('1 Night');
  const [bookSlot, setBookSlot] = useState('Tonight, 8:30 PM');

  const creator =
    state.creators.find((c) => c.id === selectedCreatorId) ?? state.creators[0];
  const liked = state.likedCreatorIds.includes(creator.id);
  const following = state.followedCreatorIds.includes(creator.id);
  const shareLocation = state.currentUser?.shareLocationOptIn ?? false;

  return (
    <div className="pb-6">
      {/* Hero Portrait */}
      <div className="relative h-[320px] w-full overflow-hidden">
        <SafeImage
          src={creator.avatar}
          alt={creator.name}
          className="w-full h-full object-cover object-top"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0A0206] via-[#0A0206]/25 to-black/30" />

        {/* Top Left Status & Top Right Share Menu */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
          <StatusBadge status={creator.status} />
          <button
            type="button"
            aria-label="Share creator profile"
            onClick={() => showToast(`Shared ${creator.name}'s profile link!`, 'pink')}
            className="w-9 h-9 rounded-full bg-black/55 border border-white/30 flex items-center justify-center text-white cursor-pointer"
          >
            <Share2 size={16} />
          </button>
        </div>

        {/* Right Floating Like & Share */}
        <div className="absolute right-3 bottom-16 flex flex-col gap-2.5">
          <button
            type="button"
            aria-label="Like profile"
            onClick={() => toggleLikeCreator(creator.id)}
            className="w-10 h-10 rounded-full bg-black/55 border border-white/35 flex items-center justify-center active:scale-90 transition-transform cursor-pointer"
          >
            <Heart
              size={20}
              className={liked ? 'text-[#FF1469]' : 'text-white'}
              fill={liked ? '#FF1469' : 'none'}
            />
          </button>
          <button
            type="button"
            aria-label="Share profile"
            onClick={() => showToast(`Copied link to ${creator.name}'s profile!`, 'gold')}
            className="w-10 h-10 rounded-full bg-black/55 border border-white/35 flex items-center justify-center text-white active:scale-90 transition-transform cursor-pointer"
          >
            <Share2 size={18} />
          </button>
        </div>

        {/* Name, Age, Verified, Opt-in City/Approx Distance */}
        <div className="absolute left-3.5 bottom-3 right-16">
          <div className="flex items-center gap-2">
            <h1 className="text-[26px] font-bold text-white leading-tight">
              {creator.name}, {creator.age}
            </h1>
            {creator.verified && <VerifiedTick size="md" />}
          </div>
          <div className="flex items-center gap-1 text-xs text-[#FFE36B] mt-0.5">
            <MapPin size={13} />
            <span>
              {shareLocation && creator.locationOptIn && creator.approxDistanceKm
                ? `${creator.city} (~${creator.approxDistanceKm} km away)`
                : creator.city}
            </span>
          </div>
        </div>
      </div>

      <div className="px-3 space-y-3 -mt-1">
        {/* Rating, Followers, Following, Follow CTA */}
        <div className="flex items-center justify-between gap-2 bg-[#16040D] border border-[#8A1A4C]/55 rounded-2xl px-3 py-2">
          <button
            type="button"
            onClick={() => setRatingOpen(true)}
            className="flex items-center gap-1.5 text-left hover:opacity-85 transition cursor-pointer"
            title="Rate this creator"
          >
            <Star size={18} className="text-[#FFC928]" fill="#FFC928" />
            <div>
              <p className="text-sm font-bold text-white leading-none tabular-nums">
                {creator.rating.toFixed(1)}
              </p>
              <p className="text-[9px] text-[#D9C9D0] tabular-nums">
                ({creator.ratingsCount.toLocaleString()} Ratings)
              </p>
            </div>
          </button>

          <div className="h-7 w-px bg-[#8A1A4C]/50" />

          <div className="flex items-center gap-1.5">
            <Users size={15} className="text-[#FF3D8B]" />
            <div>
              <p className="text-xs font-bold text-white leading-none tabular-nums">
                {formatCompact(creator.followersCount)}
              </p>
              <p className="text-[9px] text-[#D9C9D0]">Followers</p>
            </div>
          </div>

          <div className="h-7 w-px bg-[#8A1A4C]/50" />

          <div>
            <p className="text-xs font-bold text-white leading-none tabular-nums">
              {creator.followingCount}
            </p>
            <p className="text-[9px] text-[#D9C9D0]">Following</p>
          </div>

          <button
            type="button"
            onClick={() => toggleFollowCreator(creator.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold flex items-center gap-1 active:scale-95 transition-transform cursor-pointer ${
              following
                ? 'bg-[#2A0918] border border-[#FF3D8B] text-[#FF8DC0]'
                : 'mingle-btn-pink text-white'
            }`}
          >
            {!following && <Plus size={13} strokeWidth={2.8} />}
            {following ? 'Following' : 'Follow'}
          </button>
        </div>

        {/* Chat / Call / Video Call Pills */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => openChatWithCreator(creator)}
            className="h-11 rounded-full mingle-btn-pink text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-transform cursor-pointer"
          >
            <MessageCircle size={16} fill="currentColor" />
            Chat
          </button>
          <button
            type="button"
            onClick={() =>
              startCall(creator.id, creator.name, creator.avatar, 'voice', creator.voiceCallCoinsPerMin)
            }
            className="h-11 rounded-full bg-[#1C0B05] border-[1.5px] border-[#FFC928] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-[0_0_12px_rgba(255,201,40,0.28)] active:scale-95 transition-transform cursor-pointer"
          >
            <Phone size={15} className="text-[#FFC928]" fill="#FFC928" />
            Call
          </button>
          <button
            type="button"
            onClick={() =>
              startCall(creator.id, creator.name, creator.avatar, 'video', creator.videoCallCoinsPerMin)
            }
            className="h-11 rounded-full mingle-btn-pink text-white text-xs font-bold flex items-center justify-center gap-1.5 active:scale-95 transition-transform cursor-pointer"
          >
            <Video size={16} fill="currentColor" />
            Video Call
          </button>
        </div>

        {/* Per-Minute Coin Rates (Admin Configured) */}
        <div className="rounded-2xl bg-[#16040D] border border-[#8A1A4C]/55 px-3 py-2 flex items-center justify-around text-[10.5px] font-semibold text-[#E6D6DD]">
          <span>
            Chat: <strong className="text-[#FFE36B]">{state.servicePricing?.privateChatCoinsPerMin ?? 10}</strong>/min
          </span>
          <span className="text-[#8A1A4C]">•</span>
          <span>
            Audio: <strong className="text-[#FFE36B]">{state.servicePricing?.audioCallCoinsPerMin ?? 40}</strong>/min
          </span>
          <span className="text-[#8A1A4C]">•</span>
          <span>
            Video: <strong className="text-[#FFE36B]">{state.servicePricing?.videoCallCoinsPerMin ?? 80}</strong>/min
          </span>
        </div>

        {/* Paid Private Space Meet & Payment Rates (shown for subscribed members) */}
        {isSubscribed && (
          <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-[#FFE36B] flex items-center gap-1.5">
                <Wallet size={15} className="text-[#FFC928]" /> Private Meet &amp; Payment
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#14532D]/80 border border-[#22C55E]/60 px-2.5 py-0.5 text-[10px] font-bold text-[#86EFAC]">
                <CheckCircle2 size={11} /> Pay After Meet
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                { id: '1 Night' as const, sub: 'Stay & Meet', price: creator.videoSessionPriceInr, icon: BedDouble },
                { id: 'Dinner Date' as const, sub: '2–4 Hours', price: Math.round((creator.videoSessionPriceInr * 0.45) / 100) * 100, icon: Utensils },
                { id: 'Evening Meetup' as const, sub: '3–6 Hours', price: Math.round((creator.videoSessionPriceInr * 0.6) / 100) * 100, icon: Wine },
                { id: 'Custom Date' as const, sub: 'Your Choice', price: Math.round((creator.videoSessionPriceInr * 0.8) / 100) * 100, icon: Calendar },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = selectedMeet === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSelectedMeet(opt.id)}
                    className={`rounded-xl p-2.5 text-left border transition cursor-pointer ${
                      active
                        ? 'bg-[#2B1706] border-[#FFC928] shadow-[0_0_12px_rgba(255,201,40,0.3)]'
                        : 'bg-[#16040D] border-[#8A1A4C]/60 hover:border-[#FF3D8B]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-white flex items-center gap-1">
                        <Icon size={13} className="text-[#FFC928]" /> {opt.id}
                      </span>
                      <span className="text-xs font-extrabold text-[#FFC928] tabular-nums">
                        ₹{formatInr(opt.price)}
                      </span>
                    </div>
                    <p className="text-[10px] text-[#D9C9D0] mt-0.5">{opt.sub}</p>
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl bg-[#13030A] border border-[#8A1A4C]/55 p-2.5 space-y-1 text-[11px] text-[#E6D6DD]">
              <div className="flex items-center justify-between">
                <span>Voice / Video Call Rate</span>
                <span className="font-semibold text-white tabular-nums">
                  {creator.voiceCallCoinsPerMin} / {creator.videoCallCoinsPerMin} coins/min
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span>Payment Mode</span>
                <span className="font-semibold text-[#86EFAC]">Zero Advance • Pay After Meet</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <select
                value={bookSlot}
                onChange={(e) => setBookSlot(e.target.value)}
                className="flex-1 rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2 text-xs text-white focus:outline-none"
              >
                <option value="Tonight, 8:30 PM">Tonight, 8:30 PM</option>
                <option value="Tomorrow, 7:30 PM">Tomorrow, 7:30 PM</option>
                <option value="This Weekend, 8:00 PM">This Weekend, 8:00 PM</option>
              </select>
              <button
                type="button"
                onClick={() =>
                  bookSession(creator, selectedMeet, bookSlot, 'Pay After Meet')
                }
                className="px-4 py-2 rounded-xl mingle-btn-gold text-xs font-extrabold text-[#1A050E] cursor-pointer active:scale-95 transition-transform shrink-0"
              >
                Book {selectedMeet}
              </button>
            </div>
          </div>
        )}

        {/* About Me */}
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-3.5">
          <h2 className="text-sm font-bold text-[#FFE36B] flex items-center gap-1.5 mb-1">
            <span className="text-lg leading-none">“</span> About Me
          </h2>
          <p className="text-xs text-[#F3E5EC] leading-relaxed">{creator.aboutMe}</p>
        </div>

        {/* 5-Column Info Row (Age, City, Height, Body Type, Language) */}
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-3 grid grid-cols-5 gap-1 text-center divide-x divide-[#FF2D7A]/35">
          <div className="px-0.5 flex flex-col items-center">
            <Cake size={15} className="text-[#FF3D8B] mb-1" />
            <span className="text-[9px] text-[#D9C9D0]">Age</span>
            <span className="text-[10.5px] font-semibold text-white mt-0.5">
              {creator.age} Yrs
            </span>
          </div>
          <div className="px-0.5 flex flex-col items-center">
            <MapPin size={15} className="text-[#FF3D8B] mb-1" />
            <span className="text-[9px] text-[#D9C9D0]">City</span>
            <span className="text-[10.5px] font-semibold text-white mt-0.5 truncate max-w-full">
              {creator.city}
            </span>
          </div>
          <div className="px-0.5 flex flex-col items-center">
            <Ruler size={15} className="text-[#FF3D8B] mb-1" />
            <span className="text-[9px] text-[#D9C9D0]">Height</span>
            <span className="text-[10.5px] font-semibold text-white mt-0.5">
              {creator.height ?? '—'}
            </span>
          </div>
          <div className="px-0.5 flex flex-col items-center">
            <User size={15} className="text-[#FF3D8B] mb-1" />
            <span className="text-[9px] text-[#D9C9D0]">Style</span>
            <span className="text-[10.5px] font-semibold text-white mt-0.5 truncate max-w-full">
              {creator.bodyType ?? '—'}
            </span>
          </div>
          <div className="px-0.5 flex flex-col items-center">
            <Globe size={15} className="text-[#FF3D8B] mb-1" />
            <span className="text-[9px] text-[#D9C9D0]">Language</span>
            <span className="text-[10px] font-semibold text-white mt-0.5 truncate max-w-full">
              {creator.languages.slice(0, 2).join(', ')}
            </span>
          </div>
        </div>

        {/* Interests */}
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-3.5">
          <h2 className="text-sm font-bold text-[#FFE36B] flex items-center gap-1.5 mb-2">
            <Heart size={15} className="text-[#FFC928]" fill="#FFC928" /> Interests
          </h2>
          <div className="flex flex-wrap gap-1.5">
            {creator.interests.map((interest) => (
              <span
                key={interest}
                className="px-3 py-1 rounded-full bg-[#240614] border border-[#FF2D7A]/65 text-[11px] font-medium text-white"
              >
                {interest}
              </span>
            ))}
          </div>
        </div>

        {/* Photos & Videos */}
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-3.5">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-sm font-bold text-[#FFE36B]">
              Photos &amp; Videos ({creator.photos.length})
            </h2>
            <button
              type="button"
              onClick={() => setGalleryOpen(true)}
              className="text-xs font-semibold text-[#FFE36B] hover:underline cursor-pointer"
            >
              View All →
            </button>
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {creator.photos.map((item) => {
              const isLocked = item.locked && !isSubscribed;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (isLocked) {
                      showToast('Subscribe to Private Space to unlock exclusive replays.', 'gold');
                      navigate('male_private_space');
                    } else {
                      setGalleryOpen(true);
                    }
                  }}
                  className="relative aspect-[3/4] rounded-xl overflow-hidden border border-[#FFC928]/70 cursor-pointer"
                >
                  <SafeImage
                    src={item.url}
                    alt={item.caption ?? 'Media'}
                    className={`w-full h-full object-cover object-top ${isLocked ? 'blur-sm scale-110' : ''}`}
                  />
                  {isLocked && (
                    <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center">
                      <Lock size={14} className="text-[#FFC928] mb-1" />
                      <span className="w-6 h-6 rounded-full bg-white/25 flex items-center justify-center text-white">
                        <Play size={11} fill="currentColor" />
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* View All Gallery Modal */}
      {galleryOpen && (
        <div className="fixed inset-0 z-50 bg-[#1B0410]/65 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-[400px] mingle-panel-pink light-streak-top light-streak-bottom rounded-3xl p-4 max-h-[82vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-white">{creator.name}&apos;s Gallery</h3>
              <button
                type="button"
                onClick={() => setGalleryOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {creator.photos.map((m) => {
                const locked = m.locked && !isSubscribed;
                return (
                  <div
                    key={m.id}
                    className="relative aspect-[3/4] rounded-2xl overflow-hidden border border-[#FFC928]/60"
                  >
                    <SafeImage
                      src={m.url}
                      alt={m.caption ?? 'Gallery'}
                      className={`w-full h-full object-cover object-top ${locked ? 'blur-md' : ''}`}
                    />
                    {locked && (
                      <div className="absolute inset-0 bg-black/55 flex flex-col items-center justify-center p-2 text-center">
                        <Lock size={20} className="text-[#FFC928] mb-1" />
                        <span className="text-[11px] font-semibold text-white">
                          Private Space Exclusive
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Rating Modal */}
      {ratingOpen && (
        <div className="fixed inset-0 z-50 bg-[#1B0410]/65 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-[360px] mingle-panel-pink light-streak-top light-streak-bottom rounded-3xl p-5 space-y-4 text-center">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Rate {creator.name}</h3>
              <button
                type="button"
                onClick={() => setRatingOpen(false)}
                className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <p className="text-xs text-[#E6D6DD]">
              Share your experience from chats, calls, or live rooms.
            </p>
            <div className="flex items-center justify-center gap-2 py-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setSelectedStars(star)}
                  className="p-1.5 transition-transform active:scale-90 cursor-pointer"
                >
                  <Star
                    size={28}
                    className={star <= selectedStars ? 'text-[#FFC928]' : 'text-white/25'}
                    fill={star <= selectedStars ? '#FFC928' : 'none'}
                  />
                </button>
              ))}
            </div>
            <div className="space-y-1 text-left">
              <label className="block text-[11px] font-semibold text-[#FFE36B]">Review Comment (Optional)</label>
              <textarea
                rows={2}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Write a short review (optional)..."
                className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C]/70 p-2.5 text-xs text-white placeholder-[#D9C9D0]/60 focus:outline-none focus:border-[#FFC928]"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                submitCreatorRating(creator.id, selectedStars, reviewComment.trim() || undefined);
                setReviewComment('');
                setRatingOpen(false);
              }}
              className="w-full py-2.5 rounded-full text-sm font-bold text-white bg-gradient-to-r from-[#FF1469] to-[#E10B57] shadow-[0_0_16px_rgba(255,20,105,0.5)] cursor-pointer"
            >
              Submit {selectedStars}-Star Rating
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
