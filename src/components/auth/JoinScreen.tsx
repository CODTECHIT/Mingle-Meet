import React from 'react';
import {
  ArrowRight,
  Coins,
  Heart,
  LayoutDashboard,
  Lock,
  MessageCircle,
  ShieldCheck,
  Video,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MingleRepository } from '../../repository/mingleRepository';
import { MINGLE_ASSETS } from '../../theme/theme';
import { GlowButton, PinkWaveFooter, SafeImage } from '../shared/CommonUI';

function renderStripIcon(icon: string) {
  switch (icon) {
    case 'video':
      return <Video size={18} className="text-[#FF3D8B]" />;
    case 'message':
      return <MessageCircle size={18} className="text-[#FF3D8B]" />;
    case 'heart':
      return <Heart size={18} className="text-[#FF3D8B]" fill="#FF1469" />;
    case 'coins':
      return <Coins size={18} className="text-[#FFC928]" />;
    default:
      return <ShieldCheck size={18} className="text-[#FF3D8B]" />;
  }
}

export const JoinScreen: React.FC = () => {
  const { navigate, loginAsDemo } = useApp();
  const strip = MingleRepository.getConfig().joinFeatureStrip;

  return (
    <div className="min-h-full flex flex-col bg-[#0A0206] relative overflow-hidden">
      {/* Ambient romantic top glow & silk waves */}
      <div
        className="absolute inset-x-0 top-0 h-64 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 85% 60% at 50% 0%, rgba(255,20,105,0.42) 0%, rgba(255,201,40,0.12) 48%, transparent 78%)',
        }}
      />
      <svg
        viewBox="0 0 430 110"
        fill="none"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute top-0 inset-x-0 w-full h-24 pointer-events-none opacity-60"
      >
        <path d="M-20 80 C95 30, 225 100, 450 25" stroke="rgba(255,77,151,0.55)" strokeWidth="2.5" />
        <path d="M-10 95 C120 55, 250 105, 450 52" stroke="rgba(255,201,40,0.35)" strokeWidth="1.5" />
      </svg>

      <div className="relative z-10 px-4 pt-5 pb-3 flex-1 flex flex-col">
        {/* Official Logo Lockup (Heart Icon + Wordmark) */}
        <div className="flex flex-col items-center">
          <img
            src={MINGLE_ASSETS.icon}
            alt="Mingle emblem"
            className="h-14 w-auto object-contain drop-shadow-[0_0_16px_rgba(255,20,105,0.55)]"
          />
          <img
            src={MINGLE_ASSETS.wordmark}
            alt="Mingle — Meet • Talk • Connect"
            className="h-12 w-auto object-contain -mt-1"
          />
        </div>

        {/* Heading */}
        <div className="text-center mt-2">
          <h1 className="text-[28px] font-bold italic text-white leading-tight inline-flex items-center gap-1.5">
            <span>Join Mingle</span>
            <Heart size={24} className="text-[#FF2D7A] drop-shadow-[0_0_10px_#FF1469]" />
          </h1>
          <p className="text-xs text-[#E8D7DF] mt-0.5">
            Choose how you want to use Mingle
          </p>
        </div>

        {/* Male (Gold) & Female (Pink) Side-by-Side Role Cards */}
        <div className="grid grid-cols-2 gap-3 mt-4">
          {/* Male Member Card */}
          <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-[22px] overflow-hidden flex flex-col relative">
            <div className="relative h-44 overflow-hidden">
              <SafeImage
                src={MINGLE_ASSETS.portraits.rahul}
                alt="Male member"
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#16050B] via-[#16050B]/25 to-transparent" />
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-[#1F0F06]/90 border-2 border-[#FFC928] flex items-center justify-center text-[#FFC928] font-bold text-lg shadow-[0_0_12px_rgba(255,201,40,0.65)]">
                ♂
              </div>
            </div>

            <div className="px-2.5 pb-3 pt-1 text-center flex-1 flex flex-col justify-between">
              <div>
                <p className="text-[11px] font-medium text-[#E6D6DD]">Join as</p>
                <h2 className="text-xl font-bold gold-text-gradient leading-tight">Male</h2>
                <p className="text-[10.5px] text-[#D9C9D0] leading-snug mt-1 min-h-[30px]">
                  Discover, Chat, Call &amp; Join Verified Live Rooms
                </p>
              </div>
              <div className="mt-2.5 space-y-1.5">
                <GlowButton
                  variant="outline-gold"
                  size="sm"
                  fullWidth
                  onClick={() => loginAsDemo('male')}
                >
                  <span className="text-[11px]">Continue as Male</span>
                  <ArrowRight size={13} />
                </GlowButton>
                <button
                  type="button"
                  onClick={() => navigate('onboarding_male')}
                  className="text-[10px] text-[#FFE36B]/90 underline underline-offset-2 cursor-pointer"
                >
                  Create New Account
                </button>
              </div>
            </div>
          </div>

          {/* Female Creator Card */}
          <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-[22px] overflow-hidden flex flex-col relative">
            <div className="relative h-44 overflow-hidden">
              <SafeImage
                src={MINGLE_ASSETS.portraits.ananya}
                alt="Female creator"
                className="w-full h-full object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#18040E] via-[#18040E]/25 to-transparent" />
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 w-10 h-10 rounded-full bg-[#38061C]/90 border-2 border-[#FF4D97] flex items-center justify-center text-[#FF69B0] font-bold text-lg shadow-[0_0_12px_rgba(255,20,105,0.75)]">
                ♀
              </div>
            </div>

            <div className="px-2.5 pb-3 pt-1 text-center flex-1 flex flex-col justify-between">
              <div>
                <p className="text-[11px] font-medium text-[#E6D6DD]">Join as</p>
                <h2 className="text-xl font-bold pink-text-gradient leading-tight">Female</h2>
                <p className="text-[10.5px] text-[#D9C9D0] leading-snug mt-1 min-h-[30px]">
                  Go Live, Chat &amp; Earn from Gifts
                </p>
              </div>
              <div className="mt-2.5 space-y-1.5">
                <GlowButton
                  variant="pink"
                  size="sm"
                  fullWidth
                  onClick={() => loginAsDemo('female')}
                >
                  <span className="text-[11px]">Continue as Female</span>
                  <ArrowRight size={13} />
                </GlowButton>
                <button
                  type="button"
                  onClick={() => navigate('onboarding_female')}
                  className="text-[10px] text-[#FF8DC0] underline underline-offset-2 cursor-pointer"
                >
                  Creator Onboarding
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Feature Strip */}
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl px-2 py-2.5 mt-4 grid grid-cols-5 gap-1 text-center">
          {strip.map((item) => (
            <div key={item.id} className="flex flex-col items-center gap-1">
              {renderStripIcon(item.icon)}
              <span className="text-[9.5px] leading-tight text-[#F1E2EA] font-medium">
                {item.label}
              </span>
            </div>
          ))}
        </div>

        {/* Already have an account & Admin Panel shortcut */}
        <div className="text-center mt-3.5 space-y-2">
          <div>
            <button
              type="button"
              onClick={() => navigate('login')}
              className="text-xs text-[#D9C9D0] hover:text-white cursor-pointer"
            >
              Already have an account?{' '}
              <span className="text-[#FF4D97] font-semibold underline underline-offset-2">
                Login
              </span>
            </button>
          </div>
          <div>
            <button
              type="button"
              onClick={() => navigate('admin_panel')}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1C0712] border border-[#8A1A4C] hover:border-[#FFC928] px-3.5 py-1.5 text-[11px] font-semibold text-[#FFE36B] transition-colors cursor-pointer"
            >
              <LayoutDashboard size={13} />
              Open Admin Panel
            </button>
          </div>
        </div>

        {/* 18+ Badge Footer */}
        <div className="mt-auto pt-4 flex flex-col items-center text-center relative z-10">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#240513] border border-[#FF2D7A]/80 px-4 py-1 text-xs font-bold text-white shadow-[0_0_12px_rgba(255,20,105,0.45)]">
            <Lock size={12} className="text-[#FFC928]" fill="#FFC928" />
            18+ Only
          </span>
          <p className="text-[11px] text-[#D9C9D0] mt-1.5">
            A Secure &amp; Private Online Community for Adults
          </p>
        </div>
      </div>

      <PinkWaveFooter className="-mt-8 shrink-0" />
    </div>
  );
};
