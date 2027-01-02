import React, { useEffect, useRef, useState } from 'react';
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
import { apiRequest } from '../../services/apiClient';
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
  const { navigate, checkHandleAvailability, registerUser, openLegalDoc } = useApp();
  const [step, setStep] = useState(() => {
    const raw = Number(new URLSearchParams(window.location.search).get('step'));
    return raw === 2 ? 2 : 1;
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set('s', 'onboarding_male');
    params.set('step', String(step));
    window.history.replaceState(window.history.state, '', `${window.location.pathname}?${params.toString()}`);
  }, [step]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [dob, setDob] = useState('');
  const [handle, setHandle] = useState('');
  const [handleStatus, setHandleStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [city, setCity] = useState('');
  const [languages, setLanguages] = useState('');
  const [interests, setInterests] = useState('');
  const [selectedAiAvatar, setSelectedAiAvatar] = useState(MALE_AI_AVATARS[0].url);
  const [avatarKey, setAvatarKey] = useState('');
  const [avatarPreview, setAvatarPreview] = useState('');
  const [idType, setIdType] = useState<'aadhaar' | 'pan' | 'passport' | 'driving_license'>('aadhaar');
  const [idDocumentKey, setIdDocumentKey] = useState('');
  const [idFileName, setIdFileName] = useState('');
  const [selfieKey, setSelfieKey] = useState('');
  const [selfieName, setSelfieName] = useState('');
  const [uploading, setUploading] = useState<'avatar' | 'id' | 'selfie' | null>(null);
  const [checkingAge, setCheckingAge] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [error, setError] = useState('');
  const idInputRef = useRef<HTMLInputElement | null>(null);
  const selfieInputRef = useRef<HTMLInputElement | null>(null);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const clean = handle.trim().replace(/^@/, '');
    if (clean.length < 3) {
      setHandleStatus('idle');
      return;
    }
    let cancelled = false;
    setHandleStatus('checking');
    const timer = window.setTimeout(async () => {
      const ok = await checkHandleAvailability(clean);
      if (!cancelled) {
        setHandleStatus(ok ? 'available' : 'taken');
      }
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [handle]);

  const handleOk = handle.trim().length >= 3 && handleStatus === 'available';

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

  const nextStep = async () => {
    setError('');
    if (!fullName.trim()) return setError('Please enter your full name.');
    if (!email.includes('@')) return setError('Please enter a valid email.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    const exactAge = calcAge(dob);
    if (!dob || Number.isNaN(exactAge) || exactAge < 18) {
      return setError('You must be at least 18 years old to join Mingle.');
    }
    if (!handleOk) return setError('Choose a unique profile name (3+ characters).');
    setCheckingAge(true);
    try {
      await apiRequest<{ eligible: boolean; age: number }>('/auth/check-age', {
        method: 'POST',
        body: JSON.stringify({ dateOfBirth: dob }),
      });
      setStep(2);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'You must be at least 18 years old to join Mingle.');
    } finally {
      setCheckingAge(false);
    }
  };

  const submit = async () => {
    setError('');
    if (!idDocumentKey) {
      return setError('Please upload an 18+ ID document (Aadhaar, PAN, Passport, or Driving License).');
    }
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
        idDocumentType: idType,
        idDocumentKey,
        selfieUploaded: false,
        termsAccepted,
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
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#FFE36B] pl-1">Full Name</label>
              <label className="flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#FFC928]/60 px-3.5 h-12">
                <User size={17} className="text-[#FFC928] mr-3 shrink-0" />
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full bg-transparent text-sm text-white placeholder-[#D9C9D0]/50 focus:outline-none"
                />
              </label>
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#FFE36B] pl-1">Mobile Number (Optional)</label>
              <label className="flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#FFC928]/60 px-3.5 h-12">
                <Phone size={17} className="text-[#FFC928] mr-3 shrink-0" />
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="e.g. +91 98765 43210"
                  className="w-full bg-transparent text-sm text-white placeholder-[#D9C9D0]/50 focus:outline-none"
                />
              </label>
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#FFE36B] pl-1">Email Address</label>
              <label className="flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#FFC928]/60 px-3.5 h-12">
                <Mail size={17} className="text-[#FFC928] mr-3 shrink-0" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full bg-transparent text-sm text-white placeholder-[#D9C9D0]/50 focus:outline-none"
                />
              </label>
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#FFE36B] pl-1">Password</label>
              <label className="flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#FFC928]/60 px-3.5 h-12">
                <Lock size={17} className="text-[#FFC928] mr-3 shrink-0" />
                <input
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full bg-transparent text-sm text-white placeholder-[#D9C9D0]/50 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="text-[#D9C9D0] ml-2 cursor-pointer"
                >
                  {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </label>
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#FFE36B] pl-1">Date of Birth (18+ Only)</label>
              <DobSelector value={dob} onChange={setDob} accent="gold" />
              {dob && calcAge(dob) < 18 && (
                <p className="text-[11px] text-[#FF8A8E] px-1">
                  You must be at least 18 years old to register.
                </p>
              )}
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#FFE36B] pl-1">Mingle Handle / Username</label>
              <label className="flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#FFC928]/60 px-3.5 h-12">
                <AtSign size={17} className="text-[#FFC928] mr-3 shrink-0" />
                <input
                  value={handle}
                  onChange={(e) => setHandle(e.target.value.replace(/\s+/g, ''))}
                  placeholder="e.g. vikram_k"
                  className="w-full bg-transparent text-sm text-white placeholder-[#D9C9D0]/50 focus:outline-none"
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
          </div>

          {error && (
            <p className="mt-3 text-xs text-center text-[#FF8A8E] bg-[#3A0C12] border border-[#E5383B] rounded-xl py-2 px-3">
              {error}
            </p>
          )}

          <div className="mt-auto pt-5">
            <GlowButton variant="gold" size="lg" fullWidth onClick={nextStep} disabled={checkingAge}>
              {checkingAge ? 'Verifying Age...' : 'Continue'} <ArrowRight size={18} />
            </GlowButton>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="flex-1 flex flex-col mt-2 space-y-3.5">
          <div className="text-center">
            <h2 className="text-xl font-bold text-white">Profile &amp; 18+ Verification</h2>
            <p className="text-xs text-[#D9C9D0] mt-0.5">
              Complete your profile and upload an 18+ ID document to get started.
            </p>
          </div>

          {/* Profile Details & Avatar Card */}
          <div className="mingle-panel-pink rounded-2xl p-4 space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#FF8DC0]">
              Profile Details
            </p>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[#FFE36B]">City</span>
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
                <span className="text-[11px] font-semibold text-[#FFE36B]">Languages</span>
                <input
                  type="text"
                  value={languages}
                  onChange={(e) => setLanguages(e.target.value)}
                  placeholder="English, Hindi"
                  className="w-full h-10 rounded-xl bg-[#13030A] border border-[#8A1A4C]/80 px-3 text-xs text-white placeholder-[#D9C9D0]/50 focus:outline-none focus:border-[#FFC928]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[#FFE36B]">Interests</span>
                <input
                  type="text"
                  value={interests}
                  onChange={(e) => setInterests(e.target.value)}
                  placeholder="Music, Travel"
                  className="w-full h-10 rounded-xl bg-[#13030A] border border-[#8A1A4C]/80 px-3 text-xs text-white placeholder-[#D9C9D0]/50 focus:outline-none focus:border-[#FFC928]"
                />
              </label>
            </div>

            {/* Profile Avatar Selector + Optional Custom Upload */}
            <div className="pt-1 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-[#FFE36B]">
                  Profile Avatar (Select AI Avatar or Upload Photo)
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
                className={`w-full py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition ${
                  avatarKey
                    ? 'bg-[#0F331C] border-[#22C55E] text-[#86EFAC]'
                    : 'bg-[#13030A] border-dashed border-[#FF4D97]/70 text-[#FF8DC0] hover:border-[#FF4D97]'
                }`}
              >
                <FileCheck size={14} className="shrink-0" />
                <span className="truncate">
                  {uploading === 'avatar'
                    ? 'Uploading photo...'
                    : avatarKey
                      ? 'Custom Profile Photo Uploaded ✓'
                      : 'Or Upload Custom Photo (Optional)'}
                </span>
              </button>
            </div>
          </div>

          {/* 18+ Age & ID Verification Card */}
          <div className="mingle-panel-gold rounded-2xl p-4 space-y-2.5">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFE36B]">
                18+ Age &amp; ID Verification
              </p>
              <p className="text-[11px] text-[#D9C9D0] mt-0.5">
                Upload any government ID (Aadhaar, PAN, Passport, or Driving License) to verify you are 18+.
              </p>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[#FFE36B]">ID Document Type</span>
              <select
                value={idType}
                onChange={(e) =>
                  setIdType(e.target.value as 'aadhaar' | 'pan' | 'passport' | 'driving_license')
                }
                className="w-full h-10 rounded-xl bg-[#13030A] border border-[#FFC928]/60 px-3 text-xs text-white focus:outline-none focus:border-[#FFC928]"
              >
                <option value="aadhaar">Aadhaar Card</option>
                <option value="pan">PAN Card</option>
                <option value="passport">Passport</option>
                <option value="driving_license">Driving License</option>
              </select>
            </label>

            <input
              ref={idInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleUpload(file, 'id');
                e.target.value = '';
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
                    ? `${idFileName || 'ID Document'} Uploaded ✓`
                    : 'Upload 18+ ID Document'}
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
            Welcome to Mingle! Your account is active and ready. Explore profiles, chats, calls, and live rooms now.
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
          </div>
        </div>
      )}
    </div>
  );
};
