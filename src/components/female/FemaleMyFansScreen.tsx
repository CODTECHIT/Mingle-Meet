import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Coins,
  Crown,
  Edit2,
  Heart,
  HeartHandshake,
  Info,
  MapPin,
  MoreVertical,
  Settings,
  UserPlus,
  Users,
  Video,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MingleRepository } from '../../repository/mingleRepository';
import { BookingStatus } from '../../models/types';
import { formatInr } from '../../utils/earningsMath';
import { FilterChip, GlowButton, SafeImage } from '../shared/CommonUI';

const MEETUP_LOCATIONS = [
  'Hyderabad',
  'Gachibowli',
  'Madhapur',
  'Banjara Hills',
  'Mumbai',
  'Bengaluru',
  'Delhi',
];

export const FemaleMyFansScreen: React.FC = () => {
  const {
    state,
    activateFanRoom,
    updateAvailability,
    updateCreatorStudio,
    respondToBooking,
    rescheduleBooking,
    openReportBlock,
    startCall,
  } = useApp();

  const config = MingleRepository.getConfig();
  const [viewIntro, setViewIntro] = useState(false);
  const [activateRateModalOpen, setActivateRateModalOpen] = useState(false);
  const [activationRateInput, setActivationRateInput] = useState(
    String(state.availability.pricePerSessionInr || 10000)
  );
  const [bookingTab, setBookingTab] = useState<BookingStatus>('requested');
  const [customPriceOpen, setCustomPriceOpen] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState<{
    id: string;
    memberName: string;
    dateLabel: string;
    timeLabel: string;
  } | null>(null);
  const [proposedDate, setProposedDate] = useState('');
  const [proposedTime, setProposedTime] = useState('');
  const [rescheduleNote, setRescheduleNote] = useState('');
  const [customPriceVal, setCustomPriceVal] = useState(
    String(state.availability.pricePerSessionInr)
  );

  const user = state.currentUser!;
  const stats = useMemo(() => {
    const requested = state.bookings.filter((b) => b.status === 'requested').length;
    const confirmed = state.bookings.filter((b) => b.status === 'confirmed').length;
    const rescheduled = state.bookings.filter((b) => b.status === 'rescheduled').length;
    const completed = state.bookings.filter((b) => b.status === 'completed').length;
    const cancelled = state.bookings.filter((b) => b.status === 'cancelled').length;
    const earnings = state.bookings
      .filter((b) => b.status === 'confirmed' || b.status === 'completed')
      .reduce((acc, b) => acc + b.priceInr, 0);
    return { requested, confirmed, rescheduled, completed, cancelled, earnings };
  }, [state.bookings]);

  const tabBookings = state.bookings.filter((b) => b.status === bookingTab);
  const currentLocation = state.availability.location ?? 'Hyderabad';

  // --- BEFORE ACTIVATION (Meet Ups Image 1) ---
  if (!state.fanRoomActivated || viewIntro) {
    const handleActivate = () => {
      if (!state.fanRoomActivated) {
        setActivateRateModalOpen(true);
        return;
      }
      setViewIntro(false);
    };

    const handleConfirmActivation = (e: React.FormEvent) => {
      e.preventDefault();
      const rate = Math.max(100, Number(activationRateInput) || 10000);
      updateAvailability({ pricePerSessionInr: rate });
      updateCreatorStudio({ videoSessionPriceInr: rate });
      activateFanRoom();
      setActivateRateModalOpen(false);
      setViewIntro(false);
    };

    return (
      <div className="px-2.5 pt-2 pb-5 space-y-3">
        {/* Title + Laser Divider */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <Heart size={20} className="text-[#FF3D8B] drop-shadow-[0_0_8px_#FF1469]" fill="#FF1469" />
              <h1 className="text-lg font-bold text-white">Meet Ups</h1>
            </div>
            {state.fanRoomActivated && (
              <button
                type="button"
                onClick={() => setViewIntro(false)}
                className="rounded-full bg-[#0F331C] border border-[#22C55E] px-2.5 py-0.5 text-[10px] font-bold text-white cursor-pointer"
              >
                Open Dashboard →
              </button>
            )}
          </div>
          <div className="mingle-laser-divider" />
        </div>

        {/* Hero Silk Banner */}
        <div className="mingle-banner-silk light-streak-top light-streak-bottom rounded-[22px] p-3 flex items-center gap-3 overflow-hidden relative">
          <div className="relative w-28 h-40 rounded-2xl overflow-hidden border border-[#FF4D97]/75 shrink-0 shadow-[0_0_18px_rgba(255,20,105,0.45)]">
            <SafeImage
              src={user.avatar}
              alt={user.fullName}
              className="w-full h-full object-cover object-top"
            />
          </div>
          <div className="flex-1 min-w-0 relative z-10">
            <div className="flex items-start gap-1.5">
              <span className="w-5 h-5 rounded-full bg-[#FF1469]/30 border border-[#FF4D97] flex items-center justify-center shrink-0 mt-0.5">
                <Heart size={11} className="text-[#FF4D97]" fill="#FF4D97" />
              </span>
              <h2 className="text-[15px] font-bold text-white leading-snug drop-shadow">
                Meet Real-Time Boys{' '}
                <span className="block text-[#FFE36B]">&amp; Earn Money Per Meet</span>
              </h2>
            </div>

            <div className="mt-1.5 inline-block px-3 py-1 rounded-xl bg-gradient-to-r from-[#FFF099] via-[#FFC928] to-[#F5A300] text-[#1A050E] font-extrabold text-xs shadow-[0_0_14px_rgba(255,201,40,0.55)] text-center">
              <span className="block text-[9px] font-bold leading-none">Starting from</span>
              ₹10,000 per Meet
            </div>

            <ul className="mt-2 space-y-1 text-[10px] text-white/95">
              <li className="flex items-center gap-1.5">
                <Check size={11} className="text-[#FF8DC0] shrink-0" strokeWidth={3} />
                Meet Verified &amp; Genuine Boys
              </li>
              <li className="flex items-center gap-1.5">
                <Check size={11} className="text-[#FF8DC0] shrink-0" strokeWidth={3} />
                Choose Your Own Time &amp; Location
              </li>
              <li className="flex items-center gap-1.5">
                <Check size={11} className="text-[#FF8DC0] shrink-0" strokeWidth={3} />
                Get Paid for Every Successful Meet
              </li>
              <li className="flex items-center gap-1.5">
                <Check size={11} className="text-[#FF8DC0] shrink-0" strokeWidth={3} />
                Your Safety &amp; Privacy is Our Priority
              </li>
            </ul>
          </div>
        </div>

        {/* Activate Card */}
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-3.5 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[#2B1906] border border-[#FFC928]/80 flex items-center justify-center text-[#FFC928] shrink-0 shadow-[0_0_12px_rgba(255,201,40,0.35)]">
              <UserPlus size={22} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white leading-tight">
                Activate Your Meet Up Profile
              </p>
              <p className="text-[10.5px] text-[#D9C9D0] leading-snug mt-0.5">
                Start receiving meeting requests from real boys and earn per meet.
              </p>
            </div>
          </div>
          <div className="h-9 w-px bg-[#FFC928]/45 shrink-0" />
          <GlowButton variant="pink" size="sm" onClick={handleActivate}>
            <Crown size={13} className="text-[#FFC928]" fill="#FFC928" />
            Activate Profile &gt;
          </GlowButton>
        </div>

        {/* How It Works? (5 steps with arrows) */}
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-3">
          <h3 className="text-xs font-bold text-white flex items-center gap-1.5 mb-3">
            <Settings size={14} className="text-[#FFC928]" /> How It Works?
          </h3>
          <div className="grid grid-cols-5 gap-1 text-center">
            {config.femaleMyFansSteps.map((s) => (
              <div key={s.step} className="flex flex-col items-center gap-1 relative">
                <div className="w-9 h-9 rounded-xl bg-[#2A0717] border border-[#FF3D8B]/70 flex items-center justify-center text-[#FF4D97] shadow-[0_0_10px_rgba(255,20,105,0.28)]">
                  {s.step === 1 && <UserPlus size={16} />}
                  {s.step === 2 && <Calendar size={16} />}
                  {s.step === 3 && <Bell size={16} />}
                  {s.step === 4 && <HeartHandshake size={16} />}
                  {s.step === 5 && <Wallet size={16} className="text-[#FFC928]" />}
                </div>
                <span className="w-4 h-4 rounded-full bg-[#FFC928] text-[#1A050E] text-[9px] font-extrabold flex items-center justify-center">
                  {s.step}
                </span>
                <span className="text-[9px] text-[#F1DDE6] leading-tight font-medium">
                  {s.label}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Things to Know */}
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-3.5">
          <h3 className="text-xs font-bold text-white flex items-center gap-1.5 mb-2.5">
            <Info size={14} className="text-[#FFC928]" /> Things to Know
          </h3>
          <div className="grid grid-cols-2 gap-x-3 gap-y-2">
            {config.femaleThingsToKnow.map((item) => (
              <div key={item} className="flex items-start gap-1.5 text-[10.5px] text-[#F1DDE6]">
                <CheckCircle2 size={13} className="text-[#22C55E] shrink-0 mt-0.5" />
                <span className="leading-snug">{item}</span>
              </div>
            ))}
          </div>
        </div>

        <GlowButton variant="pink" size="lg" fullWidth onClick={handleActivate}>
          <Crown size={18} className="text-[#FFC928]" fill="#FFC928" />
          {state.fanRoomActivated ? 'Open Meet Ups Dashboard' : 'Activate My Meet Up Profile'}
        </GlowButton>

        {activateRateModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <form
              onSubmit={handleConfirmActivation}
              className="w-full max-w-[360px] mingle-panel-pink light-streak-top rounded-3xl p-5 space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white">Set Private Session Rate</h3>
                <button
                  type="button"
                  onClick={() => setActivateRateModalOpen(false)}
                  className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>
              <p className="text-xs text-[#D9C9D0]">
                Choose your Private Session Rate (₹) before activating Private Space / Meet Ups.
              </p>
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[#FFE36B]">Private Session Rate (₹) *</span>
                <input
                  type="number"
                  min={100}
                  max={100000}
                  required
                  value={activationRateInput}
                  onChange={(e) => setActivationRateInput(e.target.value)}
                  className="w-full h-11 rounded-xl bg-[#13030A] border border-[#FFC928]/70 px-3 text-sm font-bold text-white tabular-nums focus:outline-none focus:border-[#FFC928]"
                />
              </label>
              <GlowButton type="submit" variant="gold" size="md" fullWidth>
                Save Rate &amp; Activate
              </GlowButton>
            </form>
          </div>
        )}
      </div>
    );
  }

  // --- ACTIVATED MEET UPS VIEW (Meet Ups Image 2) ---
  return (
    <div className="px-2.5 pt-2 pb-4 space-y-2.5">
      {/* Header + Profile Activated Badge */}
      <div className="space-y-2">
        <div className="flex items-center justify-between px-0.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewIntro(true)}
              aria-label="Back to Meet Ups overview"
              className="text-white p-1 cursor-pointer"
            >
              <ArrowLeft size={20} />
            </button>
            <h1 className="text-lg font-bold text-white">Meet Ups</h1>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#16A34A] to-[#15803D] border border-[#4ADE80]/80 px-3 py-1 text-[11px] font-bold text-white shadow-[0_0_10px_rgba(34,197,94,0.5)]">
            <CheckCircle2 size={13} className="text-[#86EFAC]" />
            Profile Activated
          </span>
        </div>
        <div className="mingle-laser-divider" />
      </div>

      {/* Activated Hero Silk Banner */}
      <div className="mingle-banner-silk light-streak-top light-streak-bottom rounded-[22px] p-3 flex items-center gap-3 overflow-hidden">
        <div className="w-24 h-32 rounded-2xl overflow-hidden border border-[#FF4D97]/75 shrink-0 shadow-[0_0_16px_rgba(255,20,105,0.45)]">
          <SafeImage
            src={user.avatar}
            alt={user.fullName}
            className="w-full h-full object-cover object-top"
          />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start gap-1.5">
            <HeartHandshake size={16} className="text-[#FF8DC0] shrink-0 mt-0.5" />
            <h2 className="text-sm font-bold text-white leading-snug">
              Meet Real-Time Boys{' '}
              <span className="block text-[#FFE36B]">&amp; Earn Money Per Meet</span>
            </h2>
          </div>
          <div className="inline-block mt-1 px-2.5 py-0.5 rounded-lg bg-gradient-to-r from-[#FFF099] via-[#FFC928] to-[#F5A300] text-[#1A050E] font-extrabold text-[11px]">
            Starting from ₹10,000 per Meet
          </div>
          <ul className="mt-1.5 space-y-0.5 text-[9.5px] text-white/95">
            <li className="flex items-center gap-1">
              <Check size={10} className="text-[#FF8DC0] shrink-0" strokeWidth={3} />
              Receive Meet Up Requests from Verified Boys
            </li>
            <li className="flex items-center gap-1">
              <Check size={10} className="text-[#FF8DC0] shrink-0" strokeWidth={3} />
              Set Your Own Price Per Meet
            </li>
            <li className="flex items-center gap-1">
              <Check size={10} className="text-[#FF8DC0] shrink-0" strokeWidth={3} />
              Choose Date, Time &amp; Location
            </li>
            <li className="flex items-center gap-1">
              <Check size={10} className="text-[#FF8DC0] shrink-0" strokeWidth={3} />
              Accept or Reject Requests Anytime
            </li>
          </ul>
        </div>
      </div>

      {/* 3 Dynamic Stat Tiles */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="relative mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-2.5">
          {stats.requested > 0 && (
            <span className="absolute top-2 right-2 w-2.5 h-2.5 rounded-full bg-[#FF1469] shadow-[0_0_6px_#FF1469]" />
          )}
          <Users size={18} className="text-[#FF66A8] mx-auto mb-1" />
          <p className="text-[10px] text-[#D9C9D0]">Meet Up Requests</p>
          <p className="text-lg font-extrabold text-[#FFE36B] tabular-nums">{stats.requested}</p>
        </div>
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-2.5">
          <Calendar size={18} className="text-[#FF66A8] mx-auto mb-1" />
          <p className="text-[10px] text-[#D9C9D0]">Confirmed Meets</p>
          <p className="text-lg font-extrabold text-[#FFE36B] tabular-nums">{stats.confirmed}</p>
        </div>
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-2.5">
          <Coins size={18} className="text-[#FFC928] mx-auto mb-1" />
          <p className="text-[10px] text-[#D9C9D0]">Total Earnings</p>
          <p className="text-lg font-extrabold text-[#FFE36B] tabular-nums">
            ₹ {formatInr(stats.earnings)}
          </p>
        </div>
      </div>

      {/* Set Your Price Per Meet */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-3 space-y-2">
        <h2 className="text-xs font-bold text-white flex items-center gap-1.5">
          <Coins size={14} className="text-[#FFC928]" /> Set Your Price Per Meet
        </h2>
        <p className="text-[10px] text-[#D9C9D0]">Your Price (Per Meet)</p>
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="flex items-center gap-1.5 rounded-xl bg-[#13030A] border border-[#FF3D8B]/70 px-3 py-1.5 text-sm font-bold text-white tabular-nums">
            ₹ {formatInr(state.availability.pricePerSessionInr)}
            <button
              type="button"
              onClick={() => setCustomPriceOpen((v) => !v)}
              aria-label="Edit custom price"
              className="text-[#D9C9D0] hover:text-white cursor-pointer"
            >
              <Edit2 size={13} />
            </button>
          </div>
          {state.availability.pricePresets.map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => updateAvailability({ pricePerSessionInr: preset })}
              className={`px-2.5 py-1.5 rounded-xl text-xs font-bold tabular-nums cursor-pointer ${
                state.availability.pricePerSessionInr === preset
                  ? 'mingle-chip-active text-white'
                  : 'bg-[#17040D] border border-[#8A1A4C] text-[#E6D6DD]'
              }`}
            >
              ₹{formatInr(preset)}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setCustomPriceOpen((v) => !v)}
            className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-[#17040D] border border-[#8A1A4C] text-[#FFE36B] cursor-pointer"
          >
            Custom Price
          </button>
        </div>

        {customPriceOpen && (
          <div className="flex items-center gap-2 pt-1">
            <input
              type="number"
              min={1000}
              max={100000}
              value={customPriceVal}
              onChange={(e) => setCustomPriceVal(e.target.value)}
              className="flex-1 rounded-xl bg-[#13030A] border border-[#FF3D8B] px-3 py-1.5 text-xs text-white focus:outline-none"
              placeholder="Enter price in ₹"
            />
            <button
              type="button"
              onClick={() => {
                const parsed = Number(customPriceVal);
                if (parsed >= 500) {
                  updateAvailability({ pricePerSessionInr: parsed });
                  setCustomPriceOpen(false);
                }
              }}
              className="px-3.5 py-1.5 rounded-xl mingle-btn-gold text-xs font-bold text-[#1A050E] cursor-pointer"
            >
              Save
            </button>
          </div>
        )}
      </div>

      {/* Your Availability (Date, Time & Meet Up Location) */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-3 space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-white flex items-center gap-1.5">
            <Calendar size={14} className="text-[#FF4D97]" /> Your Availability
          </h2>
          <button
            type="button"
            onClick={() =>
              updateAvailability({ isAvailable: !state.availability.isAvailable })
            }
            className="inline-flex items-center gap-1.5 cursor-pointer"
          >
            <span
              className={`w-10 h-5 rounded-full p-0.5 flex items-center transition-colors ${
                state.availability.isAvailable
                  ? 'bg-[#22C55E] justify-end'
                  : 'bg-[#4A142B] justify-start'
              }`}
            >
              <span className="w-4 h-4 rounded-full bg-white shadow" />
            </span>
            <span className="text-[11px] font-semibold text-white">
              {state.availability.isAvailable ? 'Available' : 'Paused'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1.5">
          <label className="rounded-xl bg-[#13030A] border border-[#8A1A4C]/70 px-2 py-2 flex flex-col gap-0.5">
            <span className="text-[9px] text-[#D9C9D0] flex items-center gap-1">
              <Calendar size={10} className="text-[#FF8DC0]" /> Select Date
            </span>
            <select
              value={state.availability.selectedDate}
              onChange={(e) => updateAvailability({ selectedDate: e.target.value })}
              className="w-full bg-transparent text-[10.5px] text-white font-semibold focus:outline-none"
            >
              <option value="22 Dec, 2026" className="bg-[#1A050E]">22 Dec, 2026</option>
              <option value="23 Dec, 2026" className="bg-[#1A050E]">23 Dec, 2026</option>
              <option value="24 Dec, 2026" className="bg-[#1A050E]">24 Dec, 2026</option>
            </select>
          </label>
          <label className="rounded-xl bg-[#13030A] border border-[#8A1A4C]/70 px-2 py-2 flex flex-col gap-0.5">
            <span className="text-[9px] text-[#D9C9D0] flex items-center gap-1">
              <Clock size={10} className="text-[#FF8DC0]" /> Select Time
            </span>
            <select
              value={state.availability.timeWindow}
              onChange={(e) => updateAvailability({ timeWindow: e.target.value })}
              className="w-full bg-transparent text-[10.5px] text-white font-semibold focus:outline-none truncate"
            >
              <option value="7:00 PM – 11:00 PM" className="bg-[#1A050E]">7:00 PM – 11:00 PM</option>
              <option value="5:00 PM – 9:00 PM" className="bg-[#1A050E]">5:00 PM – 9:00 PM</option>
              <option value="8:00 PM – 12:00 AM" className="bg-[#1A050E]">8:00 PM – 12:00 AM</option>
            </select>
          </label>
          <button
            type="button"
            onClick={() => setLocationModalOpen(true)}
            className="rounded-xl bg-[#13030A] border border-[#8A1A4C]/70 px-2 py-2 flex flex-col gap-0.5 text-left cursor-pointer hover:border-[#FF4D97]"
          >
            <span className="text-[9px] text-[#D9C9D0] flex items-center gap-1">
              <MapPin size={10} className="text-[#FF4D97]" /> Meet Up Location
            </span>
            <span className="text-[10.5px] text-white font-semibold flex items-center justify-between w-full truncate">
              <span className="truncate">{currentLocation}</span>
              <ChevronRight size={11} className="text-[#D9C9D0] shrink-0" />
            </span>
          </button>
        </div>

        {/* Per-Service Availability & Quiet Hours */}
        <div className="pt-1.5 border-t border-[#8A1A4C]/40 flex flex-wrap items-center gap-1.5">
          {(
            [
              ['allowChat', 'Chat'],
              ['allowAudio', 'Audio'],
              ['allowVideo', 'Video'],
              ['allowRandom', 'Random'],
            ] as const
          ).map(([key, label]) => {
            const active = state.availability[key] ?? true;
            return (
              <button
                key={key}
                type="button"
                onClick={() => updateAvailability({ [key]: !active })}
                className={`px-2.5 py-1 rounded-full text-[10px] font-semibold border cursor-pointer ${
                  active
                    ? 'bg-[#22C55E]/15 border-[#22C55E]/60 text-[#86EFAC]'
                    : 'bg-[#13030A] border-[#8A1A4C]/60 text-[#9E8892]'
                }`}
              >
                {active ? '✓' : '✕'} {label}
              </button>
            );
          })}
          <input
            type="text"
            value={state.availability.quietHoursStart ?? ''}
            onChange={(e) => updateAvailability({ quietHoursStart: e.target.value })}
            placeholder="Quiet Start (23:00)"
            className="w-28 rounded-lg bg-[#13030A] border border-[#8A1A4C]/60 px-2 py-1 text-[10px] text-white placeholder-[#9E8892]"
          />
          <input
            type="text"
            value={state.availability.quietHoursEnd ?? ''}
            onChange={(e) => updateAvailability({ quietHoursEnd: e.target.value })}
            placeholder="Quiet End (08:00)"
            className="w-28 rounded-lg bg-[#13030A] border border-[#8A1A4C]/60 px-2 py-1 text-[10px] text-white placeholder-[#9E8892]"
          />
        </div>
      </div>

      {/* Booking Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        <FilterChip
          active={bookingTab === 'requested'}
          label={`Meet Up Requests (${stats.requested})`}
          onClick={() => setBookingTab('requested')}
        />
        <FilterChip
          active={bookingTab === 'confirmed'}
          label={`Confirmed (${stats.confirmed})`}
          onClick={() => setBookingTab('confirmed')}
        />
        <FilterChip
          active={bookingTab === 'rescheduled'}
          label={`Rescheduled (${stats.rescheduled})`}
          onClick={() => setBookingTab('rescheduled')}
        />
        <FilterChip
          active={bookingTab === 'completed'}
          label={`Completed (${stats.completed})`}
          onClick={() => setBookingTab('completed')}
        />
        <FilterChip
          active={bookingTab === 'cancelled'}
          label={`Cancelled (${stats.cancelled})`}
          onClick={() => setBookingTab('cancelled')}
        />
      </div>

      {/* Booking Rows inside Luminous Container */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl overflow-hidden">
        {tabBookings.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#D9C9D0]">
            No {bookingTab} meet up requests right now.
          </div>
        ) : (
          tabBookings.map((bk, idx) => (
            <React.Fragment key={bk.id}>
              <div className="p-3 flex items-center gap-2.5 hover:bg-[#FF1469]/10 transition-colors">
                <div className="relative shrink-0">
                  <SafeImage
                    src={bk.memberAvatar}
                    alt={bk.memberName}
                    className="w-12 h-12 rounded-full object-cover object-top border-2 border-[#FFC928] shadow-[0_0_10px_rgba(255,201,40,0.35)]"
                  />
                  <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-[#22C55E] border-2 border-[#16040C]" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-white truncate">{bk.memberName}</span>
                    {bk.memberVerified && (
                      <span className="px-1.5 py-0.5 rounded-full bg-[#1D4ED8] border border-[#60A5FA]/60 text-[9px] font-bold text-white">
                        ★ Verified
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label={`Safety actions for ${bk.memberName}`}
                      onClick={() =>
                        openReportBlock({
                          userId: bk.memberId,
                          name: bk.memberName,
                          avatar: bk.memberAvatar,
                          context: 'profile',
                        })
                      }
                      className="p-1 rounded-full text-[#D9C9D0] hover:text-white cursor-pointer"
                    >
                      <MoreVertical size={13} />
                    </button>
                  </div>
                  <p className="text-[11px] text-[#FFE36B] font-medium">Meet Up Request</p>
                  <p className="text-[10px] text-[#D9C9D0] flex items-center gap-1.5 mt-0.5 truncate">
                    <span className="inline-flex items-center gap-0.5">
                      <Calendar size={10} className="text-[#FF8DC0]" /> {bk.dateLabel}
                    </span>
                    <span className="inline-flex items-center gap-0.5 truncate">
                      <MapPin size={10} className="text-[#FF4D97]" /> {bk.locationLabel ?? `${currentLocation} (10 km)`}
                    </span>
                  </p>
                  {bk.status === 'rescheduled' && bk.proposedDateLabel && (
                    <p className="text-[10px] text-[#FFE36B] mt-0.5 truncate">
                      Proposed: {bk.proposedDateLabel} • {bk.proposedTimeLabel}
                      {bk.note ? ` (${bk.note})` : ''}
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-end gap-1.5 shrink-0">
                  <span className="text-sm font-extrabold text-[#FFE36B] tabular-nums">
                    ₹ {formatInr(bk.priceInr)}
                  </span>
                  {bk.status === 'requested' ? (
                    <div className="flex items-center gap-1 flex-wrap justify-end">
                      <button
                        type="button"
                        onClick={() => respondToBooking(bk.id, 'confirmed')}
                        className="px-2.5 py-1 rounded-full bg-[#15803D] border border-[#4ADE80] text-[10px] font-bold text-white flex items-center gap-0.5 cursor-pointer active:scale-95"
                      >
                        <Check size={11} /> Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleTarget({
                            id: bk.id,
                            memberName: bk.memberName,
                            dateLabel: bk.dateLabel,
                            timeLabel: bk.timeLabel,
                          });
                          setProposedDate(bk.dateLabel);
                          setProposedTime(bk.timeLabel);
                          setRescheduleNote('');
                        }}
                        className="px-2 py-1 rounded-full bg-[#2B1906] border border-[#FFC928] text-[10px] font-bold text-[#FFE36B] flex items-center gap-0.5 cursor-pointer active:scale-95"
                      >
                        <Clock size={10} /> Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => respondToBooking(bk.id, 'cancelled')}
                        className="px-2.5 py-1 rounded-full bg-[#5A1118] border border-[#E5383B] text-[10px] font-bold text-white flex items-center gap-0.5 cursor-pointer active:scale-95"
                      >
                        <X size={11} /> Reject
                      </button>
                    </div>
                  ) : bk.status === 'confirmed' ? (
                    <div className="flex items-center gap-1 flex-wrap justify-end">
                      <span className="px-2.5 py-1 rounded-full bg-[#133A22] border border-[#22C55E]/60 text-[10px] font-bold text-[#4ADE80]">
                        Confirmed
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleTarget({
                            id: bk.id,
                            memberName: bk.memberName,
                            dateLabel: bk.dateLabel,
                            timeLabel: bk.timeLabel,
                          });
                          setProposedDate(bk.dateLabel);
                          setProposedTime(bk.timeLabel);
                          setRescheduleNote('');
                        }}
                        className="px-2 py-1 rounded-full bg-[#2B1906] border border-[#FFC928] text-[10px] font-bold text-[#FFE36B] flex items-center gap-0.5 cursor-pointer active:scale-95"
                      >
                        <Clock size={10} /> Reschedule
                      </button>
                      <button
                        type="button"
                        onClick={() => respondToBooking(bk.id, 'completed')}
                        className="px-2 py-1 rounded-full bg-[#2B1906] border border-[#FFC928] text-[10px] font-bold text-[#FFE36B] flex items-center gap-0.5 cursor-pointer active:scale-95"
                      >
                        <Check size={10} /> Done
                      </button>
                    </div>
                  ) : (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold capitalize ${
                        bk.status === 'completed'
                          ? 'bg-[#2B1906] text-[#FFE36B]'
                          : bk.status === 'rescheduled'
                            ? 'bg-[#2B1906] border border-[#FFC928]/60 text-[#FFE36B]'
                            : 'bg-[#3A0C12] text-[#FF8A8E]'
                      }`}
                    >
                      {bk.status}
                    </span>
                  )}
                </div>
              </div>
              {idx < tabBookings.length - 1 && <div className="mingle-laser-divider" />}
            </React.Fragment>
          ))
        )}
      </div>

      {/* Reschedule Booking Modal */}
      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1B0410]/65 backdrop-blur-md p-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!proposedDate.trim() || !proposedTime.trim()) return;
              rescheduleBooking(
                rescheduleTarget.id,
                proposedDate.trim(),
                proposedTime.trim(),
                rescheduleNote.trim() || undefined
              );
              setRescheduleTarget(null);
            }}
            className="w-full max-w-[400px] mingle-panel-pink light-streak-top rounded-3xl p-5 space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-1.5">
                <Clock size={16} className="text-[#FFC928]" /> Reschedule with {rescheduleTarget.memberName}
              </h3>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <div className="space-y-2.5">
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#FFE36B]">Proposed Date</label>
                <input
                  type="text"
                  required
                  value={proposedDate}
                  onChange={(e) => setProposedDate(e.target.value)}
                  placeholder="e.g. 24 Dec, 2026"
                  className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FF3D8B]"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#FFE36B]">Proposed Time</label>
                <input
                  type="text"
                  required
                  value={proposedTime}
                  onChange={(e) => setProposedTime(e.target.value)}
                  placeholder="e.g. 8:30 PM"
                  className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FF3D8B]"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-[#FFE36B]">Note for Member (Optional)</label>
                <input
                  type="text"
                  value={rescheduleNote}
                  onChange={(e) => setRescheduleNote(e.target.value)}
                  placeholder="Optional note for member..."
                  className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FF3D8B]"
                />
              </div>
            </div>
            <GlowButton type="submit" variant="gold" size="md" fullWidth>
              Send Reschedule Proposal
            </GlowButton>
          </form>
        </div>
      )}

      {/* Meet Up Location Picker Modal */}
      {locationModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#1B0410]/65 backdrop-blur-md p-3">
          <div className="w-full max-w-[400px] mingle-panel-pink light-streak-top rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white flex items-center gap-1.5">
                <MapPin size={16} className="text-[#FF4D97]" /> Select Meet Up Location
              </h3>
              <button
                type="button"
                onClick={() => setLocationModalOpen(false)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {MEETUP_LOCATIONS.map((loc) => (
                <FilterChip
                  key={loc}
                  active={currentLocation === loc}
                  label={loc}
                  onClick={() => {
                    updateAvailability({ location: loc });
                    setLocationModalOpen(false);
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
