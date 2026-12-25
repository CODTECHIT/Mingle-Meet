import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { UserRole } from '../../models/types';
import { MINGLE_ASSETS } from '../../theme/theme';
import { GlowButton, NeonHeartBackdrop, PinkWaveFooter, SafeImage } from '../shared/CommonUI';

export const LoginScreen: React.FC = () => {
  const { navigate, loginWithCredentials, loginAsDemo } = useApp();
  const [role, setRole] = useState<UserRole>('female');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleChooserOpen, setGoogleChooserOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    window.setTimeout(() => {
      const res = loginWithCredentials(email, password, role);
      setLoading(false);
      if (!res.ok) setError(res.error ?? 'Invalid credentials');
    }, 350);
  };

  return (
    <div
      className="min-h-full flex flex-col bg-[#0A0206] relative overflow-hidden"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 90% 35% at 65% 8%, rgba(255,20,105,0.28) 0%, transparent 70%), radial-gradient(ellipse 80% 25% at 50% 100%, rgba(255,20,105,0.2) 0%, transparent 70%)',
      }}
    >
      {/* Top Bar */}
      <div className="relative z-20 flex items-center justify-between px-4 pt-4">
        <button
          type="button"
          onClick={() => navigate('join')}
          aria-label="Back to Join"
          className="w-10 h-10 rounded-full bg-[#240714] border border-[#8A1A4C]/70 flex items-center justify-center text-white active:scale-95 transition-transform cursor-pointer"
        >
          <ArrowLeft size={20} />
        </button>
        <img
          src={MINGLE_ASSETS.wordmark}
          alt="Mingle"
          className="h-11 w-auto object-contain"
        />
        <div className="w-10" />
      </div>

      {/* Hero Split (Portrait Left + Welcome to Mingle Script Right) */}
      <div className="relative z-10 px-4 pt-3 flex items-center justify-between gap-2">
        <div className="relative w-36 h-44 shrink-0">
          <div className="absolute -inset-2 rounded-full bg-[#FF1469]/25 blur-xl" />
          <SafeImage
            src={MINGLE_ASSETS.portraits.ananya}
            alt="Welcome to Mingle"
            className="relative w-full h-full object-cover object-top rounded-3xl border border-[#FF2D7A]/50 shadow-[0_0_24px_rgba(255,20,105,0.35)]"
          />
        </div>
        <div className="flex-1 text-center relative">
          <NeonHeartBackdrop className="w-28 h-24 mx-auto opacity-35 absolute -top-8 right-0" />
          <p className="font-script text-[26px] text-white leading-none relative z-10">
            Welcome to
          </p>
          <p className="font-script text-[44px] pink-text-gradient leading-none -mt-1 relative z-10 drop-shadow-[0_0_16px_rgba(255,20,105,0.6)]">
            Mingle
          </p>
          <p className="text-xs text-[#E8D7DF] mt-1.5 font-medium relative z-10">
            Login to your account
          </p>
        </div>
      </div>

      {/* Form Card */}
      <form onSubmit={handleSubmit} className="relative z-10 px-5 pt-4 flex-1 flex flex-col">
        {/* Male / Female Toggle */}
        <div className="grid grid-cols-2 p-1 rounded-full bg-[#1A050E] border-[1.5px] border-[#FF2D7A]/55 light-streak-top mb-4 shadow-[0_0_16px_rgba(255,20,105,0.2)]">
          <button
            type="button"
            onClick={() => setRole('male')}
            className={`py-2.5 rounded-full text-sm font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              role === 'male'
                ? 'mingle-btn-gold text-[#1A050E]'
                : 'text-white/80 hover:text-white'
            }`}
          >
            <span>♂</span> Male
          </button>
          <button
            type="button"
            onClick={() => setRole('female')}
            className={`py-2.5 rounded-full text-sm font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              role === 'female'
                ? 'mingle-btn-pink text-white'
                : 'text-white/80 hover:text-white'
            }`}
          >
            <span>♀</span> Female
          </button>
        </div>

        {/* Email */}
        <label className="relative flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#FF2D7A]/60 focus-within:border-[#FF3D8B] light-streak-top px-3.5 h-12 mb-3 transition-colors shadow-[0_0_12px_rgba(255,20,105,0.16)]">
          <Mail size={18} className="text-[#FF8DC0] mr-3 shrink-0" />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email Address"
            className="w-full bg-transparent text-sm text-white placeholder-[#D9C9D0]/65 focus:outline-none"
          />
        </label>

        {/* Password */}
        <label className="relative flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#FF2D7A]/60 focus-within:border-[#FF3D8B] light-streak-top px-3.5 h-12 transition-colors shadow-[0_0_12px_rgba(255,20,105,0.16)]">
          <Lock size={18} className="text-[#FF8DC0] mr-3 shrink-0" />
          <input
            type={showPw ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full bg-transparent text-sm text-white placeholder-[#D9C9D0]/65 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowPw((v) => !v)}
            aria-label={showPw ? 'Hide password' : 'Show password'}
            className="text-[#D9C9D0] hover:text-white ml-2 cursor-pointer"
          >
            {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </label>

        <div className="flex items-center justify-between mt-2 mb-3">
          <button
            type="button"
            onClick={() => {
              setEmail(role === 'male' ? 'rahul@mingle.app' : 'priya@mingle.app');
              setPassword('mingle123');
            }}
            className="text-[11px] text-[#FFE36B] underline underline-offset-2 cursor-pointer"
          >
            Fill Demo Credentials
          </button>
          <button
            type="button"
            onClick={() => navigate('forgot_password')}
            className="text-xs font-medium text-[#FF66A8] hover:text-[#FF8DC0] cursor-pointer"
          >
            Forgot Password?
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-xl bg-[#3D0A14] border border-[#E5383B] px-3 py-2 text-xs text-[#FF9CA0]">
            {error}
          </div>
        )}

        <GlowButton type="submit" variant="pink" size="lg" fullWidth disabled={loading}>
          {loading ? 'Signing in...' : 'Login'}
        </GlowButton>

        {/* OR Divider */}
        <div className="flex items-center gap-3 my-4">
          <div className="h-px flex-1 bg-[#8A1A4C]/55" />
          <span className="text-xs text-[#D9C9D0] font-medium">OR</span>
          <div className="h-px flex-1 bg-[#8A1A4C]/55" />
        </div>

        {/* Continue with Google */}
        <button
          type="button"
          onClick={() => setGoogleChooserOpen(true)}
          className="w-full h-12 rounded-full bg-white text-[#1A050E] font-semibold text-sm flex items-center justify-center gap-2.5 shadow-[0_0_18px_rgba(255,45,122,0.45)] active:scale-[0.98] transition-transform cursor-pointer"
        >
          <span className="w-5 h-5 rounded-full bg-gradient-to-tr from-[#4285F4] via-[#EA4335] to-[#FBBC05] text-white font-extrabold text-xs flex items-center justify-center">
            G
          </span>
          Continue with Google
        </button>

        {/* Sign Up Link */}
        <p className="text-center text-xs text-[#E8D7DF] mt-4">
          Don&apos;t have an account?{' '}
          <button
            type="button"
            onClick={() => navigate(role === 'male' ? 'onboarding_male' : 'onboarding_female')}
            className="text-[#FF4D97] font-bold underline underline-offset-2 cursor-pointer"
          >
            Sign Up
          </button>
        </p>

        {/* 18+ Strip */}
        <div className="mt-auto pt-4 pb-1">
          <div className="rounded-full bg-[#18040E] border border-[#8A1A4C]/80 px-4 py-2 flex items-center justify-center gap-2 text-[11px] text-[#E8D7DF]">
            <span className="inline-flex items-center gap-1 font-bold text-[#FF4D97]">
              <ShieldCheck size={14} /> 18+
            </span>
            <span>18+ Only</span>
            <span className="text-[#8A1A4C]">|</span>
            <span>Safe</span>
            <span className="text-[#8A1A4C]">|</span>
            <span>Private</span>
            <span className="text-[#8A1A4C]">|</span>
            <span>Secure</span>
          </div>
        </div>
      </form>

      <PinkWaveFooter className="-mt-6 shrink-0" />

      {/* Google Account Chooser Modal */}
      {googleChooserOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B0410]/65 backdrop-blur-md p-4">
          <div className="w-full max-w-[360px] mingle-panel-pink rounded-3xl p-5">
            <h3 className="text-base font-bold text-white mb-1">Choose Google Account</h3>
            <p className="text-xs text-[#D9C9D0] mb-4">Sign in instantly to Mingle</p>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setGoogleChooserOpen(false);
                  loginAsDemo('male');
                }}
                className="w-full flex items-center gap-3 p-2.5 rounded-2xl bg-[#16040D] border border-[#FFC928]/60 hover:bg-white/5 text-left cursor-pointer"
              >
                <SafeImage
                  src={MINGLE_ASSETS.portraits.rahul}
                  alt="Rahul Verma"
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white">Rahul Verma (Male)</p>
                  <p className="text-xs text-[#D9C9D0]">rahul@mingle.app</p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => {
                  setGoogleChooserOpen(false);
                  loginAsDemo('female');
                }}
                className="w-full flex items-center gap-3 p-2.5 rounded-2xl bg-[#16040D] border border-[#FF2D7A]/60 hover:bg-white/5 text-left cursor-pointer"
              >
                <SafeImage
                  src={MINGLE_ASSETS.portraits.priya}
                  alt="Priya Sharma"
                  className="w-10 h-10 rounded-full object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-white">Priya Sharma (Female)</p>
                  <p className="text-xs text-[#D9C9D0]">priya@mingle.app</p>
                </div>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setGoogleChooserOpen(false)}
              className="w-full mt-4 py-2 text-xs text-[#D9C9D0] hover:text-white cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
