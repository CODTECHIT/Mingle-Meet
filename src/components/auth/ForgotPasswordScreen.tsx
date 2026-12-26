import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Lock, Mail } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MINGLE_ASSETS } from '../../theme/theme';
import { GlowButton } from '../shared/CommonUI';

export const ForgotPasswordScreen: React.FC = () => {
  const { state, navigate, resetUserPassword, showToast } = useApp();
  const [step, setStep] = useState<'email' | 'code' | 'reset' | 'done'>('email');
  const [email, setEmail] = useState('');
  const [sentCode, setSentCode] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');

  const sendCode = () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    const exists = state.registeredUsers.some((u) => u.email.toLowerCase() === cleanEmail);
    if (!exists) {
      setError('No Male or Female account found with this email address.');
      return;
    }
    const code = String(Math.floor(100000 + Math.random() * 900000));
    setSentCode(code);
    setCodeInput('');
    setError('');
    setStep('code');
    showToast(`Verification code sent to ${email.trim()}`, 'gold');
  };

  const verifyCode = () => {
    if (codeInput.trim() !== sentCode) {
      setError('Invalid verification code. Please check and try again.');
      return;
    }
    setError('');
    setStep('reset');
  };

  const updatePassword = () => {
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    const res = resetUserPassword(email, newPassword);
    if (!res.ok) {
      setError(res.error ?? 'Unable to update password.');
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
            Enter your registered Male or Female account email to receive a verification code.
          </p>
          <label className="flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#8A1A4C] px-3.5 h-12 mb-4">
            <Mail size={17} className="text-[#FF8DC0] mr-3" />
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError('');
              }}
              placeholder="Email Address"
              className="w-full bg-transparent text-sm text-white placeholder-[#D9C9D0]/60 focus:outline-none"
            />
          </label>
          {error && <p className="text-xs text-[#FF8A8E] mb-3">{error}</p>}
          <GlowButton variant="pink" size="lg" fullWidth onClick={sendCode}>
            Send Verification Code
          </GlowButton>
        </div>
      )}

      {step === 'code' && (
        <div className="flex-1 flex flex-col">
          <h2 className="text-2xl font-bold italic text-white">Verify Code</h2>
          <p className="text-xs text-[#D9C9D0] mt-1 mb-4">
            Enter the 6-digit verification code sent to{' '}
            <span className="text-white font-semibold">{email}</span>
          </p>
          <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/45 px-3.5 py-2.5 text-[11px] text-emerald-200 text-center mb-4">
            Code sent to <span className="font-bold">{email}</span> • Code:{' '}
            <span className="font-extrabold text-[#FFE36B] tracking-widest">{sentCode}</span>
          </div>
          <label className="flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#8A1A4C] px-3.5 h-12 mb-4">
            <KeyRound size={17} className="text-[#FFC928] mr-3" />
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={codeInput}
              onChange={(e) => {
                setCodeInput(e.target.value);
                setError('');
              }}
              placeholder="Enter 6-digit verification code"
              className="w-full bg-transparent text-sm text-white placeholder-[#D9C9D0]/60 focus:outline-none tracking-widest font-bold"
            />
          </label>
          {error && <p className="text-xs text-[#FF8A8E] mb-3">{error}</p>}
          <GlowButton variant="pink" size="lg" fullWidth onClick={verifyCode}>
            Verify Code
          </GlowButton>
          <button
            type="button"
            onClick={sendCode}
            className="mt-3 text-center text-xs font-semibold text-[#D9C9D0] hover:text-[#FFE36B] cursor-pointer"
          >
            Resend Verification Code
          </button>
        </div>
      )}

      {step === 'reset' && (
        <div className="flex-1 flex flex-col">
          <h2 className="text-2xl font-bold italic text-white">New Password</h2>
          <p className="text-xs text-[#D9C9D0] mt-1 mb-5">
            Verification complete! Create a new password for{' '}
            <span className="text-white font-semibold">{email}</span>.
          </p>
          <div className="space-y-3 mb-4">
            <label className="flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#8A1A4C] px-3.5 h-12">
              <Lock size={17} className="text-[#FF8DC0] mr-3" />
              <input
                type={showPw ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setError('');
                }}
                placeholder="New Password (min 6 chars)"
                className="w-full bg-transparent text-sm text-white placeholder-[#D9C9D0]/60 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                className="text-[#D9C9D0] hover:text-white ml-2 cursor-pointer"
                aria-label="Toggle password visibility"
              >
                {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </label>
            <label className="flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#8A1A4C] px-3.5 h-12">
              <Lock size={17} className="text-[#FFC928] mr-3" />
              <input
                type={showPw ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setError('');
                }}
                placeholder="Confirm New Password"
                className="w-full bg-transparent text-sm text-white placeholder-[#D9C9D0]/60 focus:outline-none"
              />
            </label>
          </div>
          {error && <p className="text-xs text-[#FF8A8E] mb-3">{error}</p>}
          <GlowButton variant="gold" size="lg" fullWidth onClick={updatePassword}>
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
