import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Coins,
  Crown,
  Edit2,
  HeartHandshake,
  Info,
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

export const FemaleMyFansScreen: React.FC = () => {
  const {
    state,
    activateFanRoom,
    updateAvailability,
    respondToBooking,
    startCall,
    navigate,
  } = useApp();

  const config = MingleRepository.getConfig();
  const [bookingTab, setBookingTab] = useState<BookingStatus>('requested');
  const [customPriceOpen, setCustomPriceOpen] = useState(false);
  const [customPriceVal, setCustomPriceVal] = useState(
    String(state.availability.pricePerSessionInr)
  );

  const user = state.currentUser!;
  const stats = useMemo(() => {
    const requested = state.bookings.filter((b) => b.status === 'requested').length;
    const confirmed = state.bookings.filter((b) => b.status === 'confirmed').length;
    const completed = state.bookings.filter((b) => b.status === 'completed').length;
    const cancelled = state.bookings.filter((b) => b.status === 'cancelled').length;
    const earnings = state.bookings
      .filter((b) => b.status === 'confirmed' || b.status === 'completed')
      .reduce((acc, b) => acc + b.priceInr, 0);
    return { requested, confirmed, completed, cancelled, earnings };
  }, [state.bookings]);

  const tabBookings = state.bookings.filter((b) => b.status === bookingTab);

  // --- BEFORE ACTIVATION (Screenshot 13 layout, Online-Only My Fans copy) ---
  if (!state.fanRoomActivated) {
    return (
      <div className="px-2.5 pt-2 pb-5 space-y-3">
        {/* Title */}
        <div className="flex items-center gap-2 px-1">
          <HeartHandshake size={22} className="text-[#FF3D8B]" />
          <h1 className="text-lg font-bold text-white">My Fans</h1>
        </div>

        {/* Hero Banner */}
        <div className="mingle-panel-pink light-streak-top rounded-[20px] p-3 flex items-center gap-3 overflow-hidden relative">
          <SafeImage
            src={user.avatar}
            alt={user.fullName}
            className="w-28 h-40 rounded-2xl object-cover object-top border border-[#FF3D8B]/70 shrink-0"
          />
          <div className="flex-1 min-w-0">
            <h2 className="text-[15px] font-bold text-white leading-snug">
              Connect with Fans &amp;{' '}
              <span className="text-[#FFE36B]">Earn from Private Rooms</span>
            </h2>
            <div className="inline-block mt-1.5 px-2.5 py-1 rounded-xl bg-gradient-to-r from-[#FFE36B] to-[#F5A300] text-[#1A050E] font-extrabold text-xs shadow">
              Starting from ₹500 / Session
            </div>
            <ul className="mt-2 space-y-1 text-[10px] text-[#F1DDE6]">
              <li className="flex items-center gap-1.5">
                <Check size={11} className="text-[#FF4D97] shrink-0" strokeWidth={3} />
                Verified 18+ Genuine Members
              </li>
              <li className="flex items-center gap-1.5">
                <Check size={11} className="text-[#FF4D97] shrink-0" strokeWidth={3} />
                Choose Your Own Schedule &amp; Rate
              </li>
              <li className="flex items-center gap-1.5">
                <Check size={11} className="text-[#FF4D97] shrink-0" strokeWidth={3} />
                Get Paid for Every Video Session
              </li>
              <li className="flex items-center gap-1.5">
                <Check size={11} className="text-[#FF4D97] shrink-0" strokeWidth={3} />
                100% Online • Safe &amp; Private
              </li>
            </ul>
          </div>
        </div>

        {/* Activate Card */}
        <div className="mingle-panel-pink rounded-2xl p-3.5 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[#2B1906] border border-[#FFC928]/70 flex items-center justify-center text-[#FFC928] shrink-0">
              <UserPlus size={22} />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold text-white leading-tight">
                Activate Your Fan Room
              </p>
              <p className="text-[10.5px] text-[#D9C9D0] leading-snug mt-0.5">
                Start receiving private online video &amp; room requests.
              </p>
            </div>
          </div>
          <GlowButton variant="pink" size="sm" onClick={activateFanRoom}>
            <Crown size={13} className="text-[#FFC928]" fill="#FFC928" />
            Activate &gt;
          </GlowButton>
        </div>

        {/* How It Works? (5 steps) */}
        <div className="mingle-panel-pink rounded-2xl p-3">
          <h3 className="text-xs font-bold text-white flex items-center gap-1.5 mb-3">
            <Settings size={14} className="text-[#FFC928]" /> How It Works?
          </h3>
          <div className="grid grid-cols-5 gap-1 text-center">
            {config.femaleMyFansSteps.map((s) => (
              <div key={s.step} className="flex flex-col items-center gap-1">
                <div className="w-9 h-9 rounded-xl bg-[#2A0717] border border-[#FF3D8B]/60 flex items-center justify-center text-[#FF4D97]">
                  {s.step === 1 && <UserPlus size={16} />}
                  {s.step === 2 && <Calendar size={16} />}
                  {s.step === 3 && <Bell size={16} />}
                  {s.step === 4 && <Video size={16} />}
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
        <div className="mingle-panel-pink rounded-2xl p-3.5">
          <h3 className="text-xs font-bold text-white flex items-center gap-1.5 mb-2.5">
            <Info size={14} className="text-[#FFC928]" /> Things to Know
          </h3>
          <div className="grid grid-cols-2 gap-x-2 gap-y-2">
            {config.femaleThingsToKnow.map((item) => (
              <div key={item} className="flex items-start gap-1.5 text-[10.5px] text-[#F1DDE6]">
                <CheckCircle2 size={13} className="text-[#22C55E] shrink-0 mt-0.5" />
                <span className="leading-snug">{item}</span>
              </div>
            ))}
          </div>
        </div>

        <GlowButton variant="pink" size="lg" fullWidth onClick={activateFanRoom}>
          <Crown size={18} className="text-[#FFC928]" fill="#FFC928" />
          Activate My Fan Profile
        </GlowButton>
      </div>
    );
  }

  // --- ACTIVATED MY FANS VIEW (Screenshot 14 layout, Online-Only — NO location!) ---
  return (
    <div className="px-2.5 pt-2 pb-4 space-y-2.5">
      {/* Header + Profile Activated Badge */}
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('female_home')}
            className="text-white p-1 cursor-pointer"
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-lg font-bold text-white">My Fans</h1>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F331C] border border-[#22C55E] px-3 py-1 text-[11px] font-bold text-white">
          <CheckCircle2 size={13} className="text-[#4ADE80]" />
          Profile Activated
        </span>
      </div>

      {/* 3 Dynamic Stat Tiles */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="mingle-panel-pink rounded-2xl p-2.5">
          <Users size={18} className="text-[#FF66A8] mx-auto mb-1" />
          <p className="text-[10px] text-[#D9C9D0]">Requests</p>
          <p className="text-lg font-extrabold text-[#FFE36B] tabular-nums">{stats.requested}</p>
        </div>
        <div className="mingle-panel-pink rounded-2xl p-2.5">
          <Calendar size={18} className="text-[#FF66A8] mx-auto mb-1" />
          <p className="text-[10px] text-[#D9C9D0]">Confirmed</p>
          <p className="text-lg font-extrabold text-[#FFE36B] tabular-nums">{stats.confirmed}</p>
        </div>
        <div className="mingle-panel-pink rounded-2xl p-2.5">
          <Coins size={18} className="text-[#FFC928] mx-auto mb-1" />
          <p className="text-[10px] text-[#D9C9D0]">Session Earnings</p>
          <p className="text-lg font-extrabold text-[#FFE36B] tabular-nums">
            ₹ {formatInr(stats.earnings)}
          </p>
        </div>
      </div>

      {/* Set Your Price per Video Session */}
      <div className="mingle-panel-pink light-streak-top rounded-2xl p-3 space-y-2">
        <h2 className="text-xs font-bold text-white flex items-center gap-1.5">
          <Coins size={14} className="text-[#FFC928]" /> Set Your Price per Video Session
        </h2>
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
            Custom
          </button>
        </div>

        {customPriceOpen && (
          <div className="flex items-center gap-2 pt-1">
            <input
              type="number"
              min={200}
              max={10000}
              value={customPriceVal}
              onChange={(e) => setCustomPriceVal(e.target.value)}
              className="flex-1 rounded-xl bg-[#13030A] border border-[#FF3D8B] px-3 py-1.5 text-xs text-white focus:outline-none"
              placeholder="Enter rate in ₹"
            />
            <button
              type="button"
              onClick={() => {
                const parsed = Number(customPriceVal);
                if (parsed >= 200) {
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

      {/* Your Availability (Date & Time only — NO physical location) */}
      <div className="mingle-panel-pink rounded-2xl p-3 space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-bold text-white flex items-center gap-1.5">
            <Calendar size={14} className="text-[#FF4D97]" /> Your Online Availability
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

        <div className="grid grid-cols-2 gap-2">
          <label className="rounded-xl bg-[#13030A] border border-[#8A1A4C]/70 px-2.5 py-2 flex items-center gap-2">
            <Calendar size={14} className="text-[#FF8DC0] shrink-0" />
            <select
              value={state.availability.selectedDate}
              onChange={(e) => updateAvailability({ selectedDate: e.target.value })}
              className="w-full bg-transparent text-[11px] text-white font-semibold focus:outline-none"
            >
              <option value="22 Dec, 2026" className="bg-[#1A050E]">22 Dec, 2026</option>
              <option value="23 Dec, 2026" className="bg-[#1A050E]">23 Dec, 2026</option>
              <option value="24 Dec, 2026" className="bg-[#1A050E]">24 Dec, 2026</option>
            </select>
          </label>
          <label className="rounded-xl bg-[#13030A] border border-[#8A1A4C]/70 px-2.5 py-2 flex items-center gap-2">
            <Clock size={14} className="text-[#FF8DC0] shrink-0" />
            <select
              value={state.availability.timeWindow}
              onChange={(e) => updateAvailability({ timeWindow: e.target.value })}
              className="w-full bg-transparent text-[11px] text-white font-semibold focus:outline-none"
            >
              <option value="7:00 PM – 11:00 PM" className="bg-[#1A050E]">7:00 PM – 11:00 PM</option>
              <option value="5:00 PM – 9:00 PM" className="bg-[#1A050E]">5:00 PM – 9:00 PM</option>
              <option value="8:00 PM – 12:00 AM" className="bg-[#1A050E]">8:00 PM – 12:00 AM</option>
            </select>
          </label>
        </div>
      </div>

      {/* Booking Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        <FilterChip
          active={bookingTab === 'requested'}
          label={`Requests (${stats.requested})`}
          onClick={() => setBookingTab('requested')}
        />
        <FilterChip
          active={bookingTab === 'confirmed'}
          label={`Confirmed (${stats.confirmed})`}
          onClick={() => setBookingTab('confirmed')}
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

      {/* Booking Rows */}
      <div className="space-y-2">
        {tabBookings.length === 0 ? (
          <div className="mingle-panel-pink rounded-2xl p-6 text-center text-xs text-[#D9C9D0]">
            No {bookingTab} online sessions right now.
          </div>
        ) : (
          tabBookings.map((bk) => (
            <div
              key={bk.id}
              className="mingle-panel-pink light-streak-top rounded-2xl p-2.5 flex items-center gap-2.5"
            >
              <SafeImage
                src={bk.memberAvatar}
                alt={bk.memberName}
                className="w-12 h-12 rounded-full object-cover object-top border-2 border-[#FFC928] shrink-0"
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-bold text-white truncate">{bk.memberName}</span>
                  {bk.memberVerified && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#1D4ED8] text-[9px] font-bold text-white">
                      ★ Verified
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-[#FFE36B] font-medium">
                  {bk.sessionType} • {bk.timeLabel}
                </p>
                <p className="text-[10px] text-[#D9C9D0] flex items-center gap-1 mt-0.5">
                  <Calendar size={10} className="text-[#FF8DC0]" /> {bk.dateLabel} • Online Only
                </p>
              </div>

              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <span className="text-sm font-extrabold text-[#FFE36B] tabular-nums">
                  ₹ {formatInr(bk.priceInr)}
                </span>
                {bk.status === 'requested' ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => respondToBooking(bk.id, 'confirmed')}
                      className="px-2.5 py-1 rounded-full bg-[#15803D] border border-[#4ADE80] text-[10px] font-bold text-white flex items-center gap-0.5 cursor-pointer active:scale-95"
                    >
                      <Check size={11} /> Accept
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
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        startCall(
                          bk.memberId,
                          bk.memberName,
                          bk.memberAvatar,
                          bk.sessionType === 'Voice Call' ? 'voice' : 'video',
                          bk.sessionType === 'Voice Call' ? 25 : 60
                        )
                      }
                      className="px-2.5 py-1 rounded-full mingle-btn-pink text-[10px] font-bold text-white flex items-center gap-1 cursor-pointer active:scale-95"
                    >
                      <Video size={10} /> Start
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
                        : 'bg-[#3A0C12] text-[#FF8A8E]'
                    }`}
                  >
                    {bk.status}
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
