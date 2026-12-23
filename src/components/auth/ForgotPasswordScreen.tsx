import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, KeyRound, Lock, Mail } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MINGLE_ASSETS } from '../../theme/theme';
import { GlowButton } from '../shared/CommonUI';

export const ForgotPasswordScreen: React.FC = () => {
  const { navigate, showToast } = useApp();
  const [step, setStep] = useState<'email' | 'otp' | 'done'>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');

  const sendOtp = () => {
    if (!email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    setError('');
    setStep('otp');
    showToast('Verification OTP sent to your email (use 123456).', 'gold');
  };

  const resetPw = () => {
    if (otp.trim().length < 4) {
      setError('Enter the 6-digit OTP code.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    setError('');
    setStep('done');
  };

  return (
    <div className="min-h-full flex flex-col bg-[#0A0206] px-5 pt-4 pb-6">
      <div className="flex items-center justify-between mb-6">
        <button
          type="button"
          onClick={() => navigate('login')}
          className="w-9 h-9 rounded-full bg-[#1F0612] border border-[#8A1A4C]/60 flex items-center justify-center text-white cursor-pointer"
        >
          <ArrowLeft size={18} />
        </button>
        <img src={MINGLE_ASSETS.wordmark} alt="Mingle" className="h-10 object-contain" />
        <div className="w-9" />
      </div>

      {step === 'email' && (
        <div className="flex-1 flex flex-col">
          <h2 className="text-2xl font-bold italic text-white">Reset Password</h2>
          <p className="text-xs text-[#D9C9D0] mt-1 mb-6">
            Enter your account email to receive a one-time verification code.
          </p>
          <label className="flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#8A1A4C] px-3.5 h-12 mb-4">
            <Mail size={17} className="text-[#FF8DC0] mr-3" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email Address"
              className="w-full bg-transparent text-sm text-white placeholder-[#D9C9D0]/60 focus:outline-none"
            />
          </label>
          {error && <p className="text-xs text-[#FF8A8E] mb-3">{error}</p>}
          <GlowButton variant="pink" size="lg" fullWidth onClick={sendOtp}>
            Send Verification Code
          </GlowButton>
        </div>
      )}

      {step === 'otp' && (
        <div className="flex-1 flex flex-col">
          <h2 className="text-2xl font-bold italic text-white">Verify OTP</h2>
          <p className="text-xs text-[#D9C9D0] mt-1 mb-5">
            Enter the code sent to <span className="text-white font-semibold">{email}</span>
          </p>
          <div className="space-y-3 mb-4">
            <label className="flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#8A1A4C] px-3.5 h-12">
              <KeyRound size={17} className="text-[#FFC928] mr-3" />
              <input
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="6-digit OTP (e.g. 123456)"
                className="w-full bg-transparent text-sm text-white placeholder-[#D9C9D0]/60 focus:outline-none"
              />
            </label>
            <label className="flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#8A1A4C] px-3.5 h-12">
              <Lock size={17} className="text-[#FF8DC0] mr-3" />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New Password"
                className="w-full bg-transparent text-sm text-white placeholder-[#D9C9D0]/60 focus:outline-none"
              />
            </label>
          </div>
          {error && <p className="text-xs text-[#FF8A8E] mb-3">{error}</p>}
          <GlowButton variant="pink" size="lg" fullWidth onClick={resetPw}>
            Update Password
          </GlowButton>
        </div>
      )}

      {step === 'done' && (
        <div className="flex-1 flex flex-col items-center justify-center text-center">
          <CheckCircle2 size={60} className="text-[#22C55E] mb-3" />
          <h2 className="text-2xl font-bold text-white">Password Updated!</h2>
          <p className="text-xs text-[#D9C9D0] mt-1 mb-6">
            You can now sign in securely with your new password.
          </p>
          <GlowButton variant="pink" size="lg" fullWidth onClick={() => navigate('login')}>
            Back to Login
          </GlowButton>
        </div>
      )}
    </div>
  );
};
