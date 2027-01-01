import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  Calendar,
  Check,
  CheckCircle2,
  Crown,
  Eye,
  EyeOff,
  FileCheck,
  Lock,
  Mail,
  Phone,
  User,
} from 'lucide-react';
import { calcAge, useApp } from '../../context/AppContext';
import { uploadMediaFile } from '../../services/mediaUpload';
import { MINGLE_ASSETS } from '../../theme/theme';
import { DobSelector, GlowButton, StepIndicator } from '../shared/CommonUI';

const MALE_AI_AVATARS = [
  { id: 'male-1', url: '/assets/avatars/male-1.jpg', label: 'Aarav' },
  { id: 'male-2', url: '/assets/avatars/male-2.jpg', label: 'Kabir' },
  { id: 'male-3', url: '/assets/avatars/male-3.jpg', label: 'Rohan' },
  { id: 'male-4', url: '/assets/avatars/male-4.jpg', label: 'Vikram' },
];

export const MaleRegistrationScreen: React.FC = () => {
  const { navigate, isHandleAvailable, registerUser, openLegalDoc } = useApp();
  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [dob, setDob] = useState('');
  const [handle, setHandle] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [city, setCity] = useState('');
  const [languages, setLanguages] = useState('');
  const [interests, setInterests] = useState('');
  const [selectedAiAvatar, setSelectedAiAvatar] = useState(MALE_AI_AVATARS[0].url);
  const [avatarKey, setAvatarKey] = useState('');
  const [avatarPreview, setAvatarPreview] = useState('');
  const [idDocumentKey, setIdDocumentKey] = useState('');
  const [idFileName, setIdFileName] = useState('');
  const [selfieKey, setSelfieKey] = useState('');
  const [selfieName, setSelfieName] = useState('');
  const [uploading, setUploading] = useState<'avatar' | 'id' | 'selfie' | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(true);
  const [error, setError] = useState('');
  const idInputRef = useRef<HTMLInputElement | null>(null);
  const selfieInputRef = useRef<HTMLInputElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  const handleOk = handle.trim().length >= 3 && isHandleAvailable(handle);

  const handleUpload = async (file: File, kind: 'avatar' | 'id' | 'selfie') => {
    setError('');
    setUploading(kind);
    try {
      const purpose = kind === 'avatar' ? 'avatar' : kind === 'id' ? 'kyc_id' : 'kyc_selfie';
      const { objectKey } = await uploadMediaFile({ file, purpose, onboarding: true });
      if (kind === 'avatar') {
        setAvatarKey(objectKey);
        setAvatarPreview(URL.createObjectURL(file));
      } else if (kind === 'id') {
        setIdDocumentKey(objectKey);
        setIdFileName(file.name);
      } else {
        setSelfieKey(objectKey);
        setSelfieName(file.name);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    } finally {
      setUploading(null);
    }
  };

  const nextStep = () => {
    setError('');
    if (!fullName.trim()) return setError('Please enter your full name.');
    if (!email.includes('@')) return setError('Please enter a valid email.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    const exactAge = calcAge(dob);
    if (!dob || Number.isNaN(exactAge) || exactAge < 18) {
      return setError('You must be at least 18 years old to join Mingle.');
    }
    if (!handleOk) return setError('Choose a unique profile name (3+ characters).');
    setStep(2);
  };

  const submit = async () => {
    setError('');
    if (!idDocumentKey) return setError('Please upload your 18+ ID verification document.');
    if (!selfieKey) return setError('Please upload a live selfie for verification.');
    if (!termsAccepted) return setError('Please accept the Terms & Privacy Policy.');
    setSubmitting(true);
    try {
      const res = await registerUser({
        role: 'male',
        fullName,
        email,
        password,
        phoneNumber: phoneNumber.trim() || undefined,
        handle,
        dateOfBirth: dob,
        city,
        languages: languages.split(',').map((s) => s.trim()).filter(Boolean),
        interests: interests.split(',').map((s) => s.trim()).filter(Boolean),
        avatar: avatarPreview || selectedAiAvatar,
        avatarKey: avatarKey || selectedAiAvatar,
        idUploaded: true,
        idDocumentKey,
        selfieUploaded: true,
        selfieKey,
      });
      if (!res.ok) return setError(res.error ?? 'Registration failed.');
      setStep(3);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-full flex flex-col bg-[#0A0206] px-5 pt-4 pb-6 relative overflow-hidden"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 90% 35% at 50% 0%, rgba(255,201,40,0.22) 0%, rgba(255,20,105,0.14) 45%, transparent 75%), radial-gradient(ellipse 80% 25% at 50% 100%, rgba(255,201,40,0.14) 0%, transparent 70%)',
      }}
    >
      <div className="flex items-center justify-between mb-1">
        {step < 3 ? (
          <button
            type="button"
            onClick={() => (step === 1 ? navigate('join') : setStep(1))}
            className="w-9 h-9 rounded-full bg-[#1F0612] border border-[#FFC928]/50 flex items-center justify-center text-[#FFE36B] cursor-pointer"
          >
            <ArrowLeft size={18} />
          </button>
        ) : (
          <div className="w-9" />
        )}
        <img src={MINGLE_ASSETS.wordmark} alt="Mingle" className="h-10 object-contain" />
        <div className="w-9" />
      </div>

      {step < 3 && <StepIndicator currentStep={step} totalSteps={3} />}

      {step === 1 && (
        <div className="flex-1 flex flex-col mt-2">
          <h2 className="text-xl font-bold text-center gold-text-gradient">
            Create Member Account
          </h2>
          <p className="text-xs text-center text-[#D9C9D0] mt-1 mb-4">
            Join Mingle for verified 18+ online chats, calls &amp; live rooms.
          </p>

          <div className="space-y-3">
            <label className="flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#FFC928]/60 px-3.5 h-12">
              <User size={17} className="text-[#FFC928] mr-3 shrink-0" />
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                className="w-full bg-transparent text-sm text-white placeholder-[#D9C9D0]/60 focus:outline-none"
              />
            </label>
            <label className="flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#FFC928]/60 px-3.5 h-12">
              <Phone size={17} className="text-[#FFC928] mr-3 shrink-0" />
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="Mobile Number (optional)"
                className="w-full bg-transparent text-sm text-white placeholder-[#D9C9D0]/60 focus:outline-none"
              />
            </label>
            <label className="flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#FFC928]/60 px-3.5 h-12">
              <Mail size={17} className="text-[#FFC928] mr-3 shrink-0" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="w-full bg-transparent text-sm text-white placeholder-[#D9C9D0]/60 focus:outline-none"
              />
            </label>
            <label className="flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#FFC928]/60 px-3.5 h-12">
              <Lock size={17} className="text-[#FFC928] mr-3 shrink-0" />
              <input
                type={showPw ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password (min 6 chars)"
                className="w-full bg-transparent text-sm text-white placeholder-[#D9C9D0]/60 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="text-[#D9C9D0] ml-2 cursor-pointer"
              >
                {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </label>
            <DobSelector value={dob} onChange={setDob} accent="gold" />
            <label className="flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#FFC928]/60 px-3.5 h-12">
              <AtSign size={17} className="text-[#FFC928] mr-3 shrink-0" />
              <input
                value={handle}
                onChange={(e) => setHandle(e.target.value.replace(/\s+/g, ''))}
                placeholder="Profile Name (e.g. vikram_k)"
                className="w-full bg-transparent text-sm text-white placeholder-[#D9C9D0]/60 focus:outline-none"
              />
              {handle.trim().length >= 3 && (
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    handleOk ? 'bg-[#22C55E]/20 text-[#4ADE80]' : 'bg-[#E5383B]/20 text-[#FF8A8E]'
                  }`}
                >
                  {handleOk ? 'Available' : 'Taken'}
                </span>
              )}
            </label>
          </div>

          {error && (
            <p className="mt-3 text-xs text-center text-[#FF8A8E] bg-[#3A0C12] border border-[#E5383B] rounded-xl py-2 px-3">
              {error}
            </p>
          )}

          <div className="mt-auto pt-5">
            <GlowButton variant="gold" size="lg" fullWidth onClick={nextStep}>
              Continue <ArrowRight size={18} />
            </GlowButton>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="flex-1 flex flex-col mt-2 space-y-3">
          <div className="text-center">
            <h2 className="text-xl font-bold text-white">Profile &amp; 18+ Verification</h2>
            <p className="text-xs text-[#D9C9D0] mt-0.5">
              Complete your profile and 18+ ID check to unlock calls &amp; live rooms.
            </p>
          </div>

          {/* Profile Details Card */}
          <div className="mingle-panel-pink rounded-2xl p-3.5 space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#FF8DC0]">
              Profile Details
            </p>
            <label className="block space-y-1">
              <span className="text-[10.5px] font-medium text-[#D9C9D0]">City</span>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Hyderabad"
                className="w-full h-10 rounded-xl bg-[#13030A] border border-[#8A1A4C]/80 px-3 text-xs text-white placeholder-[#D9C9D0]/50 focus:outline-none focus:border-[#FFC928]"
              />
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-[10.5px] font-medium text-[#D9C9D0]">Languages</span>
                <input
                  type="text"
                  value={languages}
                  onChange={(e) => setLanguages(e.target.value)}
                  placeholder="English, Hindi"
                  className="w-full h-10 rounded-xl bg-[#13030A] border border-[#8A1A4C]/80 px-3 text-xs text-white placeholder-[#D9C9D0]/50 focus:outline-none focus:border-[#FFC928]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[10.5px] font-medium text-[#D9C9D0]">Interests</span>
                <input
                  type="text"
                  value={interests}
                  onChange={(e) => setInterests(e.target.value)}
                  placeholder="Music, Travel"
                  className="w-full h-10 rounded-xl bg-[#13030A] border border-[#8A1A4C]/80 px-3 text-xs text-white placeholder-[#D9C9D0]/50 focus:outline-none focus:border-[#FFC928]"
                />
              </label>
            </div>

            {/* AI Avatar Selector or Custom Photo Upload */}
            <div className="pt-1 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10.5px] font-medium text-[#D9C9D0]">
                  Choose an AI Avatar (or upload your photo)
                </span>
                {avatarKey && (
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarKey('');
                      setAvatarPreview('');
                    }}
                    className="text-[10px] font-semibold text-[#FFC928] cursor-pointer"
                  >
                    Use AI Avatar
                  </button>
                )}
              </div>
              <div className="grid grid-cols-4 gap-2">
                {MALE_AI_AVATARS.map((av) => {
                  const isSelected = !avatarKey && selectedAiAvatar === av.url;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      onClick={() => {
                        setAvatarKey('');
                        setAvatarPreview('');
                        setSelectedAiAvatar(av.url);
                      }}
                      className={`relative rounded-xl overflow-hidden aspect-square border-2 transition cursor-pointer ${
                        isSelected
                          ? 'border-[#FFC928] shadow-[0_0_12px_rgba(255,201,40,0.65)] scale-[1.03]'
                          : 'border-[#8A1A4C]/60 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img src={av.url} alt={av.label} className="w-full h-full object-cover" />
                      {isSelected && (
                        <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-[#FFC928] text-[#1A050E] flex items-center justify-center">
                          <Check size={10} strokeWidth={3.2} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 18+ Verification Card */}
          <div className="mingle-panel-gold rounded-2xl p-3.5 space-y-2.5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFE36B]">
                18+ Identity Verification
              </p>
              <p className="text-[11px] text-[#D9C9D0] mt-0.5">
                Verification documents remain private and are never shown on your profile.
              </p>
            </div>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleUpload(file, 'avatar');
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              disabled={uploading === 'avatar'}
              className={`w-full py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition ${
                avatarKey
                  ? 'bg-[#0F331C] border-[#22C55E] text-[#86EFAC]'
                  : 'bg-[#13030A] border-dashed border-[#FF4D97]/80 text-[#FF8DC0] hover:border-[#FF4D97]'
              }`}
            >
              <FileCheck size={15} className="shrink-0" />
              <span className="truncate">
                {uploading === 'avatar'
                  ? 'Uploading photo...'
                  : avatarKey
                    ? 'Profile Photo Uploaded ✓'
                    : 'Upload Profile Photo (Optional)'}
              </span>
            </button>
            <input
              ref={idInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleUpload(file, 'id');
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => idInputRef.current?.click()}
              disabled={uploading === 'id'}
              className={`w-full py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition ${
                idDocumentKey
                  ? 'bg-[#0F331C] border-[#22C55E] text-[#86EFAC]'
                  : 'bg-[#13030A] border-dashed border-[#FFC928]/80 text-[#FFE36B] hover:border-[#FFC928]'
              }`}
            >
              <FileCheck size={15} className="shrink-0" />
              <span className="truncate">
                {uploading === 'id'
                  ? 'Uploading ID document...'
                  : idDocumentKey
                    ? `ID Uploaded: ${idFileName} ✓`
                    : 'Upload 18+ Government ID'}
              </span>
            </button>
            <input
              ref={selfieInputRef}
              type="file"
              accept="image/*"
              capture="user"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleUpload(file, 'selfie');
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => selfieInputRef.current?.click()}
              disabled={uploading === 'selfie'}
              className={`w-full py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition ${
                selfieKey
                  ? 'bg-[#0F331C] border-[#22C55E] text-[#86EFAC]'
                  : 'bg-[#13030A] border-dashed border-[#FFC928]/80 text-[#FFE36B] hover:border-[#FFC928]'
              }`}
            >
              <FileCheck size={15} className="shrink-0" />
              <span className="truncate">
                {uploading === 'selfie'
                  ? 'Uploading selfie...'
                  : selfieKey
                    ? `Selfie Uploaded: ${selfieName} ✓`
                    : 'Upload Live Selfie'}
              </span>
            </button>
          </div>

          <label className="flex items-start gap-2.5 mt-4 cursor-pointer">
            <button
              type="button"
              onClick={() => setTermsAccepted((v) => !v)}
              className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                termsAccepted ? 'bg-[#22C55E] border-[#22C55E] text-white' : 'border-[#8A1A4C]'
              }`}
            >
              {termsAccepted && <Check size={13} strokeWidth={3} />}
            </button>
            <span className="text-xs text-[#E8D7DF]">
              I confirm I am 18+ and accept the{' '}
              <button type="button" onClick={() => openLegalDoc('terms')} className="text-[#FFC928] underline">
                Terms
              </button>{' '}
              &amp;{' '}
              <button type="button" onClick={() => openLegalDoc('privacy')} className="text-[#FFC928] underline">
                Privacy Policy
              </button>
              .
            </span>
          </label>

          {error && (
            <p className="mt-3 text-xs text-center text-[#FF8A8E] bg-[#3A0C12] border border-[#E5383B] rounded-xl py-2 px-3">
              {error}
            </p>
          )}

          <div className="mt-auto pt-5">
            <GlowButton variant="gold" size="lg" fullWidth onClick={submit} disabled={submitting || uploading !== null}>
              {submitting ? 'Creating Account...' : 'Create Account'} <Check size={18} />
            </GlowButton>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="flex-1 flex flex-col items-center justify-center text-center">
          <Crown size={34} className="text-[#FFC928] -mb-2" fill="#FFC928" />
          <div className="w-28 h-28 rounded-full mingle-center-orb flex items-center justify-center mb-4">
            <CheckCircle2 size={54} className="text-[#FFE36B]" />
          </div>
          <h2 className="text-3xl font-bold italic gold-text-gradient">Account Created!</h2>
          <p className="text-xs text-[#D9C9D0] mt-2 max-w-[270px]">
            Welcome to Mingle! Your 18+ ID verification is currently{' '}
            <span className="text-[#FFE36B] font-semibold">Pending</span>. You can browse profiles now and unlock calls once verified.
          </p>
          <div className="w-full mt-7 space-y-2.5">
            <GlowButton
              variant="pink"
              size="lg"
              fullWidth
              onClick={() => navigate('male_home', { replace: true })}
            >
              Go to Home <ArrowRight size={18} />
            </GlowButton>
            <button
              type="button"
              onClick={() => navigate('verification_status', { replace: true, backTo: 'male_home' })}
              className="text-xs text-[#FFE36B] underline cursor-pointer"
            >
              Check Verification Status
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
