import React, { useState } from 'react';
import {
  ArrowRight,
  BedDouble,
  Calendar,
  CalendarCheck,
  Check,
  ChevronDown,
  Crosshair,
  Crown,
  Gem,
  Handshake,
  Heart,
  Image as ImageIcon,
  Lock,
  MapPin,
  MessageCircle,
  Radio,
  ShieldCheck,
  Star,
  Utensils,
  Video,
  Wine,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MingleRepository } from '../../repository/mingleRepository';
import { MINGLE_ASSETS } from '../../theme/theme';
import { Booking, FemaleProfile } from '../../models/types';
import { formatCompact, formatInr } from '../../utils/earningsMath';
import {
  FilterChip,
  GlowButton,
  NeonHeartBackdrop,
  SafeImage,
  StatusBadge,
  VerifiedTick,
} from '../shared/CommonUI';

function renderPerkIcon(icon: string) {
  const cls = 'text-[#FFC928]';
  switch (icon) {
    case 'radio': return <Radio size={18} className={cls} />;
    case 'message': return <MessageCircle size={18} className={cls} />;
    case 'image': return <ImageIcon size={18} className={cls} />;
    case 'shield': return <ShieldCheck size={18} className={cls} />;
    case 'video': return <Video size={18} className={cls} />;
    default: return <Lock size={18} className={cls} />;
  }
}

export const PrivateSpaceScreen: React.FC = () => {
  const {
    state,
    visibleCreators,
    isSubscribed,
    activeSubscriptionPlan,
    openSubscriptionCheckout,
    cancelSubscription,
    openCreatorProfile,
    toggleLikeCreator,
    bookSession,
    navigate,
  } = useApp();

  const plans = state.plans;
  const [subTab, setSubTab] = useState<'all' | 'near' | 'book' | 'bookings'>('all');
  const [selectedMeetOption, setSelectedMeetOption] =
    useState<'1 Night' | 'Dinner Date' | 'Evening Meetup' | 'Custom Date'>('1 Night');
  const [bookingCreator, setBookingCreator] = useState<FemaleProfile | null>(null);
  const [bookDate, setBookDate] = useState('23 Dec, 8:00 PM');
  const [managePlanOpen, setManagePlanOpen] = useState(false);
  const [radiusKm, setRadiusKm] = useState<5 | 10 | 25 | 50>(10);
  const [radiusOpen, setRadiusOpen] = useState(false);

  const meetOptions = [
    {
      id: '1 Night' as const,
      title: '1 Night',
      subtitle: 'Stay & Meet',
      icon: BedDouble,
      priceFactor: 1,
    },
    {
      id: 'Dinner Date' as const,
      title: 'Dinner Date',
      subtitle: '(2–4 Hours)',
      icon: Utensils,
      priceFactor: 0.45,
    },
    {
      id: 'Evening Meetup' as const,
      title: 'Evening Meetup',
      subtitle: '(3–6 Hours)',
      icon: Wine,
      priceFactor: 0.6,
    },
    {
      id: 'Custom Date' as const,
      title: 'Custom Date',
      subtitle: '(Your Choice)',
      icon: Calendar,
      priceFactor: 0.8,
    },
  ];

  const formatCreatorDistance = (creator: typeof visibleCreators[number]) => {
    if (typeof creator.approxDistanceKm === 'number' && creator.approxDistanceKm > 0) {
      return `~${creator.approxDistanceKm} km away`;
    }
    return creator.city || 'Nearby';
  };
  const activeOptionObj = meetOptions.find((m) => m.id === selectedMeetOption) ?? meetOptions[0];

  const withinRadius = visibleCreators.filter(
    (c) => typeof c.approxDistanceKm !== 'number' || c.approxDistanceKm <= radiusKm
  );

  // --- SUBSCRIBED PRIVATE SPACE VIEW (Exact Luxury Silk Layout) ---
  if (isSubscribed) {
    const displayedCreators =
      subTab === 'near' ? withinRadius.slice(0, 6) : visibleCreators.slice(0, 6);

    return (
      <div className="px-2.5 pt-2 pb-5 space-y-3">
        {/* Header Title + Unlocked Pill */}
        <div className="text-center relative">
          <div className="inline-flex items-center justify-center gap-1.5">
            <Crown size={19} className="text-[#FFC928]" fill="#FFC928" />
            <span className="w-6 h-6 rounded-lg bg-gradient-to-b from-[#FFF099] via-[#FFC928] to-[#D98200] text-[#1A050E] flex items-center justify-center shadow-[0_0_10px_rgba(255,201,40,0.75)]">
              <Lock size={13} strokeWidth={2.6} />
            </span>
            <span className="font-script text-[31px] font-bold gold-text-gradient leading-none">
              Private
            </span>
            <span className="font-script text-[31px] font-bold pink-text-gradient leading-none">
              Space
            </span>
          </div>
          <div className="mt-1 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => setManagePlanOpen(true)}
              title="Manage subscription plan"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#241207] border border-[#FFC928] px-4 py-0.5 text-xs font-bold text-[#FFE36B] shadow-[0_0_12px_rgba(255,201,40,0.35)] capitalize cursor-pointer hover:brightness-110"
            >
              {activeSubscriptionPlan} Unlocked <Check size={13} strokeWidth={3} />
            </button>
          </div>
        </div>

        {/* Meet First, Pay After Meet Silk Banner */}
        <div className="relative rounded-2xl px-3 py-3 text-center mingle-banner-silk light-streak-top light-streak-bottom overflow-hidden">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#1C0A0C]/90 border border-[#FFC928] px-4 py-1 shadow-[0_0_16px_rgba(255,201,40,0.4)]">
            <Handshake size={16} className="text-[#FFC928]" />
            <span className="text-[13px] font-extrabold italic text-white">
              Meet First, <span className="text-[#FFE36B]">Pay After Meet</span>
            </span>
          </div>
          <p className="text-[10px] text-white/95 mt-1.5 font-medium drop-shadow">
            Book your favorite girl • Meet in person • Pay directly after your meet
          </p>
        </div>

        {/* 4 Filter Chips Row */}
        <div className="grid grid-cols-4 gap-1.5">
          <FilterChip
            active={subTab === 'all'}
            label="All Girls"
            onClick={() => setSubTab('all')}
          />
          <FilterChip
            active={subTab === 'near'}
            label="Near Me"
            icon={<MapPin size={11} className="text-[#FF3D8B]" />}
            onClick={() => setSubTab('near')}
          />
          <FilterChip
            active={subTab === 'book'}
            label="Book a Date"
            icon={<Calendar size={11} className="text-[#FFC928]" />}
            onClick={() => {
              setSubTab('book');
              setBookingCreator(visibleCreators[0]);
            }}
          />
          <FilterChip
            active={subTab === 'bookings'}
            label="My Bookings"
            icon={<CalendarCheck size={11} className="text-[#FFE36B]" />}
            onClick={() => navigate('bookings')}
          />
        </div>

        {/* Girls Near You + Within 10 km Bar */}
        <div className="flex items-center justify-between gap-2 px-1 py-1 rounded-full bg-[#18040D] border border-[#8A1A4C]/55 relative">
          <div className="flex items-center gap-1.5 pl-1.5">
            <MapPin size={14} className="text-[#FF1469]" fill="#FF1469" />
            <span className="text-xs font-bold text-white">Girls Near You</span>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setRadiusOpen((o) => !o)}
              className="inline-flex items-center gap-1 rounded-full bg-[#240814] border border-[#FFC928]/60 px-2.5 py-0.5 text-[10.5px] font-semibold text-white cursor-pointer"
            >
              <span>Within {radiusKm} km</span>
              <ChevronDown size={11} className="text-[#D9C9D0]" />
            </button>

            {radiusOpen && (
              <div className="absolute right-0 mt-1 w-32 rounded-xl bg-[#1A050E] border border-[#FF2D7A]/60 shadow-xl z-30 py-1">
                {([5, 10, 25, 50] as const).map((km) => (
                  <button
                    key={km}
                    type="button"
                    onClick={() => {
                      setRadiusKm(km);
                      setRadiusOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-[11px] font-semibold cursor-pointer ${
                      radiusKm === km
                        ? 'text-[#FFC928] bg-[#2D0819]'
                        : 'text-white hover:bg-white/5'
                    }`}
                  >
                    Within {km} km
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 3-Column Girls Grid */}
        <div className="grid grid-cols-3 gap-2">
          {displayedCreators.map((creator) => {
            const liked = state.likedCreatorIds.includes(creator.id);
            const rawPrice = creator.videoSessionPriceInr;
            const displayPrice =
              selectedMeetOption === '1 Night'
                ? rawPrice
                : Math.round((rawPrice * activeOptionObj.priceFactor) / 100) * 100;
            const distance = formatCreatorDistance(creator);

            return (
              <div
                key={creator.id}
                className="rounded-2xl overflow-hidden mingle-card-gold bg-[#18040D] flex flex-col"
              >
                <div
                  onClick={() => openCreatorProfile(creator.id)}
                  className="relative h-[132px] cursor-pointer"
                >
                  <SafeImage
                    src={creator.avatar}
                    alt={creator.name}
                    className="w-full h-full object-cover object-top"
                  />
                  <div className="absolute top-1.5 left-1.5 right-1.5 flex items-center justify-between">
                    <StatusBadge status={creator.status} compact />
                    <button
                      type="button"
                      aria-label={`Like ${creator.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLikeCreator(creator.id);
                      }}
                      className="w-5 h-5 rounded-full flex items-center justify-center cursor-pointer drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
                    >
                      <Heart
                        size={13}
                        strokeWidth={2.3}
                        className={liked ? 'text-[#FF1469]' : 'text-white'}
                        fill={liked ? '#FF1469' : 'none'}
                      />
                    </button>
                  </div>

                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#14030A] via-[#14030A]/85 to-transparent pt-5 pb-1 px-1.5">
                    <div className="flex items-center gap-1">
                      <span className="text-[11px] font-bold text-white truncate">
                        {creator.name}
                      </span>
                      {creator.verified && <VerifiedTick size="xs" />}
                    </div>
                    <div className="flex items-center gap-0.5 text-[8.5px] text-[#FFE36B]">
                      <Star size={8} fill="#FFC928" className="text-[#FFC928]" />
                      <span>
                        {creator.rating} ({formatCompact(creator.ratingsCount)})
                      </span>
                    </div>
                    <div className="flex items-center gap-0.5 text-[8px] text-[#E6D6DD]">
                      <MapPin size={8} className="text-[#FF3D8B] shrink-0" />
                      <span className="truncate">{distance}</span>
                    </div>
                  </div>
                </div>

                {/* Photo thumbnails + Meet Rate + Book Now CTA */}
                <div className="p-1.5 space-y-1 bg-[#16040C]">
                  <div
                    onClick={() => openCreatorProfile(creator.id)}
                    className="grid grid-cols-3 gap-1 cursor-pointer"
                  >
                    {creator.photos.slice(0, 2).map((p) => (
                      <SafeImage
                        key={p.id}
                        src={p.url}
                        alt="Preview"
                        className="w-full h-6 rounded object-cover object-top border border-[#8A1A4C]/60"
                      />
                    ))}
                    <div className="h-6 rounded bg-[#2A0817] border border-[#8A1A4C]/70 flex items-center justify-center text-[8.5px] font-bold text-white">
                      +{creator.photos.length + 4}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openCreatorProfile(creator.id)}
                    className="w-full rounded-md bg-[#240A12] border border-[#FFC928]/45 px-1 py-0.5 flex items-center justify-between gap-0.5 cursor-pointer"
                  >
                    <span className="text-[7.5px] font-semibold text-[#F1DDE6] truncate flex items-center gap-0.5">
                      <BedDouble size={9} className="text-[#FFC928] shrink-0" />
                      Book {selectedMeetOption}
                    </span>
                    <span className="text-[8.5px] font-extrabold text-[#FFC928] shrink-0 tabular-nums">
                      ₹{formatInr(displayPrice)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBookingCreator(creator)}
                    className="w-full py-1.5 rounded-full mingle-btn-pink text-[9.5px] font-bold text-white flex items-center justify-center gap-1 cursor-pointer active:scale-95 transition-transform"
                  >
                    <Calendar size={10} />
                    Book Now
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Choose Your Meet Option */}
        <div className="pt-1">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="h-px flex-1 bg-[#FFC928]/40" />
            <Heart size={14} className="text-[#FF3D8B]" />
            <span className="text-xs font-bold text-white">Choose Your Meet Option</span>
            <div className="h-px flex-1 bg-[#FFC928]/40" />
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {meetOptions.map((opt) => {
              const Icon = opt.icon;
              const active = selectedMeetOption === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedMeetOption(opt.id)}
                  className={`rounded-2xl p-2 text-center flex flex-col items-center gap-1 transition-all cursor-pointer ${
                    active ? 'mingle-panel-gold' : 'bg-[#1A050E] border border-[#8A1A4C]/65'
                  }`}
                >
                  <Icon size={17} className="text-[#FFC928]" />
                  <span className="text-[10px] font-bold text-white leading-tight">
                    {opt.title}
                  </span>
                  <span className="text-[8px] text-[#D9C9D0] leading-tight">
                    {opt.subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Booking Request Sheet */}
        {bookingCreator && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1B0410]/65 backdrop-blur-md p-3">
            <div className="w-full max-w-[400px] mingle-panel-pink light-streak-top light-streak-bottom rounded-3xl p-5">
              <h3 className="text-base font-bold text-white mb-1">
                Book {selectedMeetOption} with {bookingCreator.name}
              </h3>
              <p className="text-xs text-[#D9C9D0] mb-3">
                Meet First, Pay After Meet • Verified Profile • {bookingCreator.city}
              </p>

              <label className="block text-[11px] text-[#FFE36B] mb-1">Select Verified Profile</label>
              <select
                value={bookingCreator.id}
                onChange={(e) => {
                  const found = visibleCreators.find((c) => c.id === e.target.value);
                  if (found) setBookingCreator(found);
                }}
                className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2.5 text-xs text-white mb-3"
              >
                {visibleCreators.map((c) => (
                  <option key={c.id} value={c.id} className="bg-[#1A050E]">
                    {c.name}, {c.age} — ₹{formatInr(c.videoSessionPriceInr)}
                  </option>
                ))}
              </select>

              <label className="block text-[11px] text-[#FFE36B] mb-1">Preferred Date &amp; Time</label>
              <select
                value={bookDate}
                onChange={(e) => setBookDate(e.target.value)}
                className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2.5 text-xs text-white mb-4"
              >
                <option value="22 Dec, 9:30 PM">Tonight, 9:30 PM</option>
                <option value="23 Dec, 8:00 PM">Tomorrow, 8:00 PM</option>
                <option value="24 Dec, 7:30 PM">24 Dec, 7:30 PM</option>
              </select>
              <div className="grid grid-cols-2 gap-2.5">
                <GlowButton
                  variant="outline-pink"
                  size="sm"
                  onClick={() => setBookingCreator(null)}
                >
                  Cancel
                </GlowButton>
                <GlowButton
                  variant="gold"
                  size="sm"
                  onClick={() => {
                    bookSession(
                      bookingCreator,
                      selectedMeetOption,
                      bookDate,
                      activeOptionObj.subtitle
                    );
                    setBookingCreator(null);
                  }}
                >
                  Send Request
                </GlowButton>
              </div>
            </div>
          </div>
        )}

        {/* Manage Subscription Plan Sheet */}
        {managePlanOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1B0410]/65 backdrop-blur-md p-3">
            <div className="w-full max-w-[400px] mingle-panel-pink light-streak-top light-streak-bottom rounded-3xl p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white flex items-center gap-1.5">
                  <Crown size={17} className="text-[#FFC928]" fill="#FFC928" />
                  Manage Private Space Plan
                </h3>
                <button
                  type="button"
                  onClick={() => setManagePlanOpen(false)}
                  className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="mingle-panel-gold rounded-2xl p-3 flex items-center justify-between">
                <div>
                  <p className="text-[11px] text-[#E6D6DD]">Active Plan</p>
                  <p className="text-base font-bold text-[#FFE36B] capitalize">
                    {activeSubscriptionPlan} Plan
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#14532D] text-[#86EFAC] text-[10px] font-bold">
                  Active
                </span>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#D9C9D0]">Switch or Upgrade Plan</p>
                <div className="grid grid-cols-3 gap-2">
                  {plans.map((p) => {
                    const isCurrent = p.id === activeSubscriptionPlan;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        disabled={isCurrent}
                        onClick={() => {
                          setManagePlanOpen(false);
                          openSubscriptionCheckout(p.id);
                        }}
                        className={`rounded-xl p-2 text-center border text-xs cursor-pointer ${
                          isCurrent
                            ? 'bg-[#2B1906] border-[#FFC928] text-[#FFE36B] opacity-80 cursor-default'
                            : 'bg-[#13030A] border-[#8A1A4C] text-white hover:border-[#FF4D97]'
                        }`}
                      >
                        <p className="font-bold">{p.name}</p>
                        <p className="text-[10px] text-[#FFE36B] tabular-nums">
                          ₹{formatInr(p.priceInr)}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  cancelSubscription();
                  setManagePlanOpen(false);
                }}
                className="w-full py-2.5 rounded-full bg-[#3A0C12] border border-[#E5383B] text-xs font-bold text-[#FF9CA0] cursor-pointer"
              >
                Cancel Subscription
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // --- NOT SUBSCRIBED PRIVATE SPACE VIEW (Exact Luxury Silk Layout) ---
  const privatePerks = [
    { id: 'dine', label: 'Dine Together', icon: <Utensils size={16} className="text-[#FFC928]" /> },
    { id: 'hangout', label: 'Hangout & Chill', icon: <Wine size={16} className="text-[#FFC928]" /> },
    { id: 'meet', label: 'Meet in Private', icon: <Heart size={16} className="text-[#FFC928]" /> },
    { id: 'verified', label: 'Verified Profiles', icon: <ShieldCheck size={16} className="text-[#FFC928]" /> },
    { id: 'locations', label: 'Real Locations', icon: <MapPin size={16} className="text-[#FFC928]" /> },
    { id: 'discreet', label: '100% Discreet', icon: <Lock size={16} className="text-[#FFC928]" /> },
  ];

  return (
    <div className="px-2.5 pt-2 pb-5 space-y-3.5">
      {/* Hero Banner */}
      <div className="relative rounded-[22px] overflow-hidden pt-1 pb-2 px-1">
        <div className="relative flex items-center justify-between gap-1">
          <div className="w-[62%] relative z-10 pl-1.5">
            <div className="flex items-center gap-1 ml-12 -mb-1.5">
              <Crown size={20} className="text-[#FFE36B] drop-shadow-[0_0_8px_rgba(255,201,40,0.85)]" fill="#FFC928" />
            </div>
            <div className="flex items-center gap-1.5 leading-none">
              <span className="font-script text-[32px] font-bold gold-text-gradient drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
                Private
              </span>
              <span className="font-script text-[32px] font-bold pink-text-gradient drop-shadow-[0_2px_10px_rgba(255,20,105,0.85)]">
                Space
              </span>
              <span className="w-6 h-6 rounded-lg bg-gradient-to-b from-[#FFF099] via-[#FFC928] to-[#D98200] text-[#1A050E] flex items-center justify-center shadow-[0_0_12px_rgba(255,201,40,0.8)] shrink-0">
                <Lock size={13} strokeWidth={2.6} />
              </span>
            </div>
            <span className="inline-block rounded-full bg-[#240614] border border-[#FF2D7A]/75 px-3.5 py-0.5 text-[10.5px] font-semibold text-white mt-1.5 shadow-[0_0_10px_rgba(255,20,105,0.35)]">
              Exclusive • Real • Discreet
            </span>
            <h1 className="text-[16px] font-bold italic text-white leading-snug mt-2">
              Book &amp; Meet a <span className="text-[#FF3D8B]">Real Girl</span>
            </h1>
            <p className="text-[11px] italic text-[#F1DDE6] leading-snug mt-0.5 flex items-center gap-1">
              <span>for Dining, Hangout or Private Meetups!</span>
              <Heart size={13} className="text-[#FF3D8B] shrink-0" />
            </p>
          </div>

          <div className="relative w-[38%] h-[158px] flex items-end justify-end">
            <NeonHeartBackdrop className="absolute -right-3 top-1/2 -translate-y-1/2 w-44 h-40 opacity-95" />
            <SafeImage
              src={MINGLE_ASSETS.portraits.ananya}
              alt="Private Space"
              className="relative z-10 w-[126px] h-[156px] object-cover object-top"
            />
            <div
              className="absolute inset-0 z-10 pointer-events-none"
              style={{
                background:
                  'linear-gradient(90deg, rgba(10,2,6,0.55) 0%, transparent 32%), linear-gradient(0deg, rgba(10,2,6,0.75) 0%, transparent 25%)',
              }}
            />
          </div>
        </div>

        {/* 6 Icon Perks Row */}
        <div className="grid grid-cols-6 gap-1 mt-2 text-center relative z-10">
          {privatePerks.map((perk) => (
            <button
              key={perk.id}
              type="button"
              onClick={() => openSubscriptionCheckout('premium')}
              className="flex flex-col items-center gap-1 cursor-pointer active:scale-95 transition-transform"
            >
              <div className="w-10 h-10 rounded-full bg-gradient-to-b from-[#2E081B] to-[#17030D] border border-[#FF3D8B]/60 shadow-[0_0_12px_rgba(255,20,105,0.32)] flex items-center justify-center">
                {perk.icon}
              </div>
              <span className="text-[8.5px] text-[#F1DDE6] leading-tight font-medium">
                {perk.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Upgrade to Private Space Silk Card */}
      <div className="mingle-banner-silk light-streak-top light-streak-bottom rounded-[22px] p-4 flex items-center gap-3.5">
        <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-[#FFF099] via-[#FFC928] to-[#D98200] text-[#1A050E] flex items-center justify-center shrink-0 shadow-[0_0_22px_rgba(255,201,40,0.7)] border border-[#FFF5C3]/75">
          <Lock size={28} strokeWidth={2.5} />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-[17px] font-extrabold italic text-white leading-tight drop-shadow">
            Upgrade to <span className="text-[#FFE36B]">Private Space</span>
          </h2>
          <p className="text-[11px] text-white/90 mt-1 leading-snug">
            Subscribe now to view Private Profiles, real locations, meet options and book your favorite girl.
          </p>
          <button
            type="button"
            onClick={() => openSubscriptionCheckout('premium')}
            className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 rounded-full mingle-btn-gold px-4 py-2 text-xs font-extrabold text-[#1A050E] active:scale-95 transition-transform cursor-pointer"
          >
            Choose a Plan &amp; Unlock <ArrowRight size={14} strokeWidth={2.8} />
          </button>
        </div>
      </div>

      {/* Choose Your Subscription */}
      <div>
        <div className="flex items-center justify-center gap-2 mb-2.5">
          <div className="h-px flex-1 bg-[#FFC928]/45" />
          <Crown size={15} className="text-[#FFC928]" fill="#FFC928" />
          <span className="text-sm font-bold text-white">Choose Your Subscription</span>
          <div className="h-px flex-1 bg-[#FFC928]/45" />
        </div>

        <div className="grid grid-cols-3 gap-2 items-stretch">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`relative rounded-2xl p-2.5 flex flex-col justify-between light-streak-top ${
                plan.popular ? 'mingle-panel-gold' : 'mingle-panel-pink'
              }`}
            >
              {plan.popular && (
                <span className="absolute -top-2.5 right-1.5 px-2 py-0.5 rounded-full bg-[#FF1469] text-[8.5px] font-bold text-white shadow-[0_0_10px_rgba(255,20,105,0.75)]">
                  Most Popular
                </span>
              )}

              <div>
                <div className="flex justify-center mb-1">
                  {plan.icon === 'crown' ? (
                    <Crown size={18} className="text-[#FFC928]" fill="#FFC928" />
                  ) : (
                    <Gem size={17} className="text-[#F1DDE6]" />
                  )}
                </div>
                <h3
                  className={`text-sm font-bold text-center ${
                    plan.popular ? 'text-[#FFE36B]' : 'text-white'
                  }`}
                >
                  {plan.name}
                </h3>
                <p className="text-center mt-0.5 tabular-nums">
                  <span className="text-sm font-extrabold text-[#FFC928]">
                    ₹{formatInr(plan.priceInr)}
                  </span>
                  <span className="text-[9px] text-[#D9C9D0]"> / {plan.durationLabel}</span>
                </p>

                <ul className="mt-2 space-y-1">
                  {plan.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-1 text-[9px] text-[#F1DDE6] leading-tight"
                    >
                      <Check
                        size={10}
                        className={`shrink-0 mt-0.5 ${
                          plan.popular ? 'text-[#FFC928]' : 'text-[#FF4D97]'
                        }`}
                        strokeWidth={3}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => openSubscriptionCheckout(plan.id)}
                className={`mt-3 w-full py-1.5 rounded-full text-[10px] font-bold active:scale-95 transition-transform cursor-pointer ${
                  plan.popular
                    ? 'mingle-btn-gold text-[#1A050E]'
                    : 'bg-gradient-to-b from-[#FFE6F2] to-[#F7B6D5] text-[#2B0516]'
                }`}
              >
                {plan.ctaLabel}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Private Nearby Girls */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-2.5 px-0.5 relative">
          <div className="flex items-start gap-1.5 min-w-0">
            <MapPin size={16} className="text-[#FF1469] shrink-0 mt-0.5" fill="#FF1469" />
            <div className="min-w-0">
              <h3 className="text-sm font-bold italic text-[#FF4D97] leading-tight">
                Private Nearby Girls
              </h3>
              <p className="text-[10px] text-[#D9C9D0] leading-tight">
                Find Real Profiles Near Your Location
              </p>
            </div>
          </div>

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setRadiusOpen((o) => !o)}
              className="inline-flex items-center gap-1 rounded-full bg-[#1C0611] border border-[#FFC928]/70 px-2.5 py-1 text-[10.5px] font-semibold text-white shadow-[0_0_10px_rgba(255,201,40,0.2)] cursor-pointer"
            >
              <Crosshair size={12} className="text-[#FF4D97]" />
              <span>Within {radiusKm} km</span>
              <ChevronDown size={12} className="text-[#D9C9D0]" />
            </button>

            {radiusOpen && (
              <div className="absolute right-0 mt-1 w-32 rounded-xl bg-[#1A050E] border border-[#FF2D7A]/60 shadow-xl z-30 py-1">
                {([5, 10, 25, 50] as const).map((km) => (
                  <button
                    key={km}
                    type="button"
                    onClick={() => {
                      setRadiusKm(km);
                      setRadiusOpen(false);
                    }}
                    className={`w-full text-left px-3 py-1.5 text-[11px] font-semibold cursor-pointer ${
                      radiusKm === km
                        ? 'text-[#FFC928] bg-[#2D0819]'
                        : 'text-white hover:bg-white/5'
                    }`}
                  >
                    Within {km} km
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {withinRadius.slice(0, 4).map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => openSubscriptionCheckout('premium')}
              className="relative h-36 rounded-xl overflow-hidden mingle-card-gold cursor-pointer group"
            >
              <SafeImage
                src={c.avatar}
                alt="Locked profile"
                className="w-full h-full object-cover object-top blur-[5px] scale-110"
              />
              <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center p-1.5 text-center">
                {/* Diagonal Private Ribbon */}
                <span className="absolute top-1.5 -left-4 -rotate-35 bg-gradient-to-r from-[#FF1469] to-[#E10B57] px-4 py-0.5 text-[7.5px] font-bold text-white shadow">
                  Private
                </span>

                <div className="w-7 h-7 rounded-lg bg-gradient-to-b from-[#FFF099] via-[#FFC928] to-[#D98200] text-[#1A050E] flex items-center justify-center shadow-[0_0_10px_rgba(255,201,40,0.7)] mb-1">
                  <Lock size={14} strokeWidth={2.5} />
                </div>
                <span className="text-[8.5px] font-semibold text-white leading-tight">
                  Subscribe to View Profile
                </span>

                <div className="mt-2 inline-flex items-center gap-0.5 rounded-full bg-[#16040D]/90 border border-[#FF3D8B]/50 px-1.5 py-0.5 text-[7.5px] font-semibold text-white">
                  <MapPin size={8} className="text-[#FF3D8B] shrink-0" />
                  <span className="truncate">{formatCreatorDistance(c)}</span>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
