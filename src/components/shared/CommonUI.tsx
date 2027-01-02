import React, { useEffect, useRef, useState } from 'react';
import { Calendar, Check, ChevronLeft, ChevronRight, Play, Sparkles } from 'lucide-react';
import { PresenceStatus } from '../../models/types';

export const VerifiedTick: React.FC<{ size?: 'xs' | 'sm' | 'md' }> = ({ size = 'sm' }) => {
  const dim =
    size === 'xs' ? 'w-3.5 h-3.5' : size === 'md' ? 'w-5 h-5' : 'w-4 h-4';
  const iconDim = size === 'xs' ? 9 : size === 'md' ? 12 : 10;
  return (
    <span
      title="Verified 18+"
      className={`${dim} inline-flex items-center justify-center rounded-full bg-[#FF1469] text-white shrink-0 shadow-[0_0_8px_rgba(255,20,105,0.75)]`}
    >
      <Check size={iconDim} strokeWidth={3.2} />
    </span>
  );
};

export const StatusBadge: React.FC<{ status: PresenceStatus; compact?: boolean }> = ({
  status,
  compact = false,
}) => {
  const pad = compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]';
  if (status === 'live') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#FF3D8B] to-[#E00054] border border-[#FF99C8]/75 text-white font-bold ${pad} animate-live-pulse shadow-[0_0_12px_rgba(255,20,105,0.85)]`}
      >
        <Play size={compact ? 8 : 9} fill="currentColor" />
        Live
      </span>
    );
  }
  if (status === 'busy') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full bg-[#7F1D1D]/95 border border-[#F87171]/75 text-white font-semibold ${pad}`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#FCA5A5]" />
        Busy
      </span>
    );
  }
  if (status === 'offline') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full bg-[#260D14]/95 border border-[#8A1A4C] text-[#D9C9D0] font-semibold ${pad}`}
      >
        <span className="w-1.5 h-1.5 rounded-full bg-[#9E8892]" />
        Offline
      </span>
    );
  }
  if (status === 'new') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#92400E] to-[#78350F] border border-[#FFC928]/85 text-[#FFE36B] font-bold ${pad}`}
      >
        <Sparkles size={9} />
        New
      </span>
    );
  }
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#16A34A] to-[#15803D] border border-[#4ADE80]/80 text-white font-bold ${pad} shadow-[0_0_10px_rgba(34,197,94,0.65)]`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-[#86EFAC] shadow-[0_0_6px_#86EFAC]" />
      Online
    </span>
  );
};

export const GlowButton: React.FC<{
  variant?: 'pink' | 'gold' | 'outline-gold' | 'outline-pink';
  fullWidth?: boolean;
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  type?: 'button' | 'submit';
  onClick?: () => void;
  className?: string;
  children: React.ReactNode;
}> = ({
  variant = 'pink',
  fullWidth = false,
  size = 'md',
  disabled = false,
  type = 'button',
  onClick,
  className = '',
  children,
}) => {
  const sizeCls =
    size === 'sm'
      ? 'px-3 py-1.5 text-xs min-h-[34px]'
      : size === 'lg'
        ? 'px-6 py-3.5 text-base min-h-[50px]'
        : 'px-5 py-2.5 text-sm min-h-[44px]';

  const variantCls =
    variant === 'gold'
      ? 'mingle-btn-gold text-[#1A050E] font-bold'
      : variant === 'outline-gold'
        ? 'bg-[#1D0B07]/90 border-[1.5px] border-[#FFC928] text-white font-semibold shadow-[0_0_12px_rgba(255,201,40,0.3)]'
        : variant === 'outline-pink'
          ? 'bg-[#260715]/90 border-[1.5px] border-[#FF2D7A]/80 text-white font-semibold shadow-[0_0_12px_rgba(255,20,105,0.3)]'
          : 'mingle-btn-pink text-white font-semibold';

  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex items-center justify-center gap-2 rounded-full transition-transform duration-150 active:scale-[0.97] disabled:opacity-45 disabled:pointer-events-none whitespace-nowrap cursor-pointer ${sizeCls} ${variantCls} ${fullWidth ? 'w-full' : ''} ${className}`}
    >
      {children}
    </button>
  );
};

export const FilterChip: React.FC<{
  active: boolean;
  label: string;
  icon?: React.ReactNode;
  badgeCount?: number;
  onClick: () => void;
}> = ({ active, label, icon, badgeCount, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`relative inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-transform duration-150 active:scale-[0.96] cursor-pointer ${
      active ? 'mingle-chip-active text-white font-semibold' : 'mingle-chip-idle text-[#F3E5EC] hover:border-[#FF3D8B]/70'
    }`}
  >
    {icon}
    <span>{label}</span>
    {typeof badgeCount === 'number' && badgeCount > 0 && (
      <span className="ml-0.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF1469] border border-white/60 text-[10px] font-bold text-white shadow-[0_0_8px_rgba(255,20,105,0.8)]">
        {badgeCount}
      </span>
    )}
  </button>
);

export const StepIndicator: React.FC<{ currentStep: number; totalSteps?: number }> = ({
  currentStep,
  totalSteps = 5,
}) => (
  <div className="flex items-center justify-center w-full px-6 py-2">
    {Array.from({ length: totalSteps }, (_, idx) => {
      const stepNum = idx + 1;
      const done = stepNum < currentStep;
      const active = stepNum === currentStep;
      return (
        <React.Fragment key={stepNum}>
          <div
            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold shrink-0 transition-all ${
              done || active
                ? 'bg-gradient-to-b from-[#FF4D97] to-[#C8004F] text-white border border-white/70 shadow-[0_0_12px_rgba(255,20,105,0.75)]'
                : 'bg-[#1A050E] text-[#D9C9D0] border border-[#8A1A4C]'
            }`}
          >
            {done ? <Check size={14} strokeWidth={3} /> : stepNum}
          </div>
          {stepNum < totalSteps && (
            <div
              className={`h-[2px] flex-1 mx-1 rounded-full ${
                stepNum < currentStep
                  ? 'bg-gradient-to-r from-[#FF3D8B] to-[#FF1469] shadow-[0_0_8px_rgba(255,20,105,0.6)]'
                  : 'bg-[#5A1835]'
              }`}
            />
          )}
        </React.Fragment>
      );
    })}
  </div>
);

export const NeonHeartBackdrop: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 240 215"
    fill="none"
    aria-hidden="true"
    className={`pointer-events-none ${className}`}
  >
    <defs>
      <filter id="neon-heart-blur" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="5" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
    <path
      d="M120 198C120 198 20 135 20 72C20 38 47 14 78 14C98 14 113 25 120 38C127 25 142 14 162 14C193 14 220 38 220 72C220 135 120 198 120 198Z"
      stroke="#FF2A85"
      strokeWidth="4.5"
      filter="url(#neon-heart-blur)"
      opacity="0.9"
    />
    <path
      d="M120 198C120 198 20 135 20 72C20 38 47 14 78 14C98 14 113 25 120 38C127 25 142 14 162 14C193 14 220 38 220 72C220 135 120 198 120 198Z"
      stroke="#FFC7E2"
      strokeWidth="1.4"
      opacity="0.9"
    />
  </svg>
);

export const PinkWaveFooter: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 390 64"
    fill="none"
    preserveAspectRatio="none"
    aria-hidden="true"
    className={`w-full h-14 pointer-events-none ${className}`}
  >
    <defs>
      <linearGradient id="mingleWaveGrad" x1="0" y1="0" x2="390" y2="0" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FF1469" stopOpacity="0.65" />
        <stop offset="50%" stopColor="#FF4D97" stopOpacity="0.25" />
        <stop offset="100%" stopColor="#FF1469" stopOpacity="0.7" />
      </linearGradient>
    </defs>
    <path
      d="M0 16C75 56 155 62 245 30C305 10 352 6 390 22V64H0V16Z"
      fill="url(#mingleWaveGrad)"
    />
    <path
      d="M0 24C88 58 174 56 268 24C320 7 358 12 390 28"
      stroke="#FF4D97"
      strokeWidth="2"
      opacity="0.85"
    />
  </svg>
);

export const SafeImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
}> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);

  React.useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed || !src) {
    return (
      <div
        className={`flex items-center justify-center bg-gradient-to-br from-[#3A0A20] via-[#1A050E] to-[#2B1206] text-[#FFC928] font-bold text-lg ${className}`}
      >
        {alt.slice(0, 1).toUpperCase()}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      loading="eager"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

export interface DonutSlice {
  label: string;
  percentage: number;
  color: string;
}

export const DonutChart: React.FC<{
  slices: DonutSlice[];
  centerAmount: string;
  centerLabel: string;
  theme?: 'dark' | 'light';
}> = ({ slices, centerAmount, centerLabel, theme = 'dark' }) => {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let offsetAcc = 0;

  const hasData = slices.some((s) => s.percentage > 0);
  const isLight = theme === 'light';

  return (
    <div className="relative w-32 h-32 mx-auto flex items-center justify-center">
      <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90">
        <circle
          cx="55"
          cy="55"
          r={radius}
          fill="none"
          stroke={isLight ? '#E2E8F0' : '#2A0B19'}
          strokeWidth="14"
        />
        {hasData &&
          slices.map((s) => {
            const dash = (s.percentage / 100) * circumference;
            const dashOffset = -offsetAcc;
            offsetAcc += dash;
            if (s.percentage <= 0) return null;
            return (
              <circle
                key={s.label}
                cx="55"
                cy="55"
                r={radius}
                fill="none"
                stroke={s.color}
                strokeWidth="14"
                strokeDasharray={`${dash} ${circumference - dash}`}
                strokeDashoffset={dashOffset}
                strokeLinecap="butt"
              />
            );
          })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-2">
        <span
          className={`text-[13px] font-bold tabular-nums leading-tight ${
            isLight ? 'text-slate-900' : 'text-white'
          }`}
        >
          ₹ {centerAmount}
        </span>
        <span
          className={`text-[9px] leading-tight mt-0.5 ${
            isLight ? 'text-slate-500' : 'text-[#D9C9D0]'
          }`}
        >
          {centerLabel}
        </span>
      </div>
    </div>
  );
};

function isoToDisplay(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DAYS_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export const DobSelector: React.FC<{
  value: string;
  onChange: (dob: string) => void;
  accent?: 'gold' | 'pink';
}> = ({ value, onChange, accent = 'gold' }) => {
  const [text, setText] = useState(() => isoToDisplay(value));
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const maxDateObj = new Date();
  maxDateObj.setFullYear(maxDateObj.getFullYear() - 18);
  const maxYear = maxDateObj.getFullYear();

  const initialYear = value ? Number(value.slice(0, 4)) || maxYear - 4 : maxYear - 4;
  const initialMonth = value ? (Number(value.slice(5, 7)) || 1) - 1 : 0;
  const [viewYear, setViewYear] = useState(Math.min(initialYear, maxYear));
  const [viewMonth, setViewMonth] = useState(initialMonth);

  useEffect(() => {
    setText(isoToDisplay(value));
    if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      setViewYear(Math.min(Number(value.slice(0, 4)), maxYear));
      setViewMonth(Number(value.slice(5, 7)) - 1);
    }
  }, [value, maxYear]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [open]);

  const handleTextChange = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 8);
    let formatted = digits;
    if (digits.length > 4) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
    } else if (digits.length > 2) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2)}`;
    }
    setText(formatted);
    if (digits.length === 8) {
      const dd = Number(digits.slice(0, 2));
      const mm = Number(digits.slice(2, 4));
      const yyyy = Number(digits.slice(4, 8));
      const check = new Date(yyyy, mm - 1, dd);
      if (
        yyyy >= 1920 &&
        check.getFullYear() === yyyy &&
        check.getMonth() === mm - 1 &&
        check.getDate() === dd
      ) {
        onChange(`${yyyy}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`);
        return;
      }
    }
    onChange('');
  };

  const selectDay = (day: number) => {
    const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    setText(isoToDisplay(iso));
    onChange(iso);
    setOpen(false);
  };

  const shiftMonth = (delta: number) => {
    let m = viewMonth + delta;
    let y = viewYear;
    if (m < 0) {
      m = 11;
      y -= 1;
    } else if (m > 11) {
      m = 0;
      y += 1;
    }
    if (y < 1940 || y > maxYear) return;
    setViewMonth(m);
    setViewYear(y);
  };

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const years: number[] = [];
  for (let y = maxYear; y >= 1940; y--) years.push(y);

  const borderCls =
    accent === 'gold'
      ? 'border-[#FFC928]/60 focus-within:border-[#FFC928]'
      : 'border-[#8A1A4C] focus-within:border-[#FF3D8B]';
  const iconCls = accent === 'gold' ? 'text-[#FFC928]' : 'text-[#FF8DC0]';
  const activeDayCls =
    accent === 'gold'
      ? 'bg-gradient-to-br from-[#FFE36B] to-[#F5A300] text-[#1A050E] font-bold shadow-[0_0_10px_rgba(255,201,40,0.6)]'
      : 'bg-gradient-to-br from-[#FF4D97] to-[#FF1469] text-white font-bold shadow-[0_0_10px_rgba(255,20,105,0.6)]';
  const popoverBorderCls = accent === 'gold' ? 'border-[#FFC928]/60' : 'border-[#FF3D8B]/70';

  return (
    <div ref={wrapperRef} className="relative">
      <div className={`flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] ${borderCls} px-3.5 h-12`}>
        <Calendar size={17} className={`${iconCls} mr-3 shrink-0`} />
        <input
          type="text"
          inputMode="numeric"
          aria-label="Date of Birth"
          value={text}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder="DD/MM/YYYY"
          className="w-full bg-transparent text-sm text-white placeholder-[#D9C9D0]/50 focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Open calendar"
          className={`ml-2 shrink-0 w-8 h-8 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center cursor-pointer transition ${iconCls}`}
        >
          <Calendar size={15} />
        </button>
      </div>

      {open && (
        <div
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-[300px] rounded-2xl bg-[#17040D]/95 backdrop-blur-xl border ${popoverBorderCls} shadow-[0_16px_40px_rgba(0,0,0,0.85)] p-3.5`}
          >
            <div className="flex items-center justify-between gap-1.5 mb-2.5">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-[#D9C9D0] cursor-pointer shrink-0"
            >
              <ChevronLeft size={14} />
            </button>

            <div className="flex items-center gap-1.5">
              <select
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                aria-label="Month"
                className="h-7 rounded-lg bg-[#260816] border border-white/15 px-1.5 text-xs font-semibold text-white focus:outline-none cursor-pointer"
              >
                {MONTHS_SHORT.map((m, i) => (
                  <option key={m} value={i}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                aria-label="Year"
                className="h-7 rounded-lg bg-[#260816] border border-white/15 px-1.5 text-xs font-semibold text-white focus:outline-none cursor-pointer"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-[#D9C9D0] cursor-pointer shrink-0"
            >
              <ChevronRight size={14} />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center mb-1">
            {DAYS_SHORT.map((d, idx) => (
              <span key={idx} className="text-[10px] font-semibold text-[#9E8892]">
                {d}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {Array.from({ length: firstWeekday }).map((_, i) => (
              <span key={`empty-${i}`} className="h-7" />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const candDate = new Date(viewYear, viewMonth, day);
              const isDisabled = candDate > maxDateObj;
              const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const isSelected = value === iso;
              return (
                <button
                  key={day}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => selectDay(day)}
                  className={`h-7 w-7 mx-auto rounded-lg text-[11px] flex items-center justify-center transition ${
                    isDisabled
                      ? 'text-white/20 cursor-not-allowed'
                      : isSelected
                        ? activeDayCls
                        : 'text-white/90 hover:bg-white/10 cursor-pointer'
                  }`}
                >
                  {day}
                </button>
              );
            })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
