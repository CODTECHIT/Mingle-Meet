import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Coins,
  Crown,
  Edit2,
  Eye,
  EyeOff,
  FileCheck,
  Glasses,
  Image as ImageIcon,
  Lock,
  Mail,
  ScanFace,
  ShieldCheck,
  Sun,
  User,
  Video,
} from 'lucide-react';
import { calcAge, useApp } from '../../context/AppContext';
import { uploadMediaFile } from '../../services/mediaUpload';
import { MINGLE_ASSETS } from '../../theme/theme';
import {
  DobSelector,
  GlowButton,
  NeonHeartBackdrop,
  SafeImage,
  StepIndicator,
} from '../shared/CommonUI';

const INTRO_SLIDES = [
  {
    title: 'Create Your',
    accent: 'Female Account',
    portrait: MINGLE_ASSETS.portraits.ananya,
    perks: [
      { icon: Video, label: 'Go Live & Connect' },
      { icon: Coins, label: 'Earn Real Money' },
      { icon: ShieldCheck, label: 'Safe & Private' },
    ],
  },
  {
    title: 'Host Live',
    accent: 'Interactive Rooms',
    portrait: MINGLE_ASSETS.portraits.priya,
    perks: [
      { icon: Video, label: 'HD Live Streams' },
      { icon: Coins, label: 'Virtual Gifts' },
      { icon: ShieldCheck, label: 'You Set Rates' },
    ],
  },
  {
    title: '100% Online',
    accent: 'Verified Safety',
    portrait: MINGLE_ASSETS.portraits.sneha,
    perks: [
      { icon: ShieldCheck, label: '18+ ID Verified' },
      { icon: Lock, label: 'Privacy First' },
      { icon: Coins, label: 'Fast Payouts' },
    ],
  },
];

const GALLERY_PRESETS: string[] = [
  MINGLE_ASSETS.portraits.ananya,
  MINGLE_ASSETS.portraits.priya,
  MINGLE_ASSETS.portraits.sneha,
  MINGLE_ASSETS.portraits.divya,
  MINGLE_ASSETS.portraits.megha,
];

export const FemaleOnboardingScreen: React.FC = () => {
  const { navigate, checkHandleAvailability, registerUser, openLegalDoc } = useApp();
  const [step, setStep] = useState<number>(0); // 0 = intro slides, 1..5 = onboarding steps
  const [slideIdx, setSlideIdx] = useState(0);

  // Step 1 fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [dob, setDob] = useState('');
  const [handle, setHandle] = useState('');
  const [handleStatus, setHandleStatus] = useState<'idle' | 'checking' | 'available' | 'taken'>('idle');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [city, setCity] = useState('');
  const [bio, setBio] = useState('');
  const [languages, setLanguages] = useState('English, Hindi');
  const [interests, setInterests] = useState('Music, Travel, Dance');
  const [upiId, setUpiId] = useState('');
  const [accountHolderName, setAccountHolderName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [videoSessionPriceInr, setVideoSessionPriceInr] = useState('');
  const [galleryKeys, setGalleryKeys] = useState<string[]>([]);
  const [introVideoKey, setIntroVideoKey] = useState('');
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const introVideoInputRef = useRef<HTMLInputElement | null>(null);

  // Step 2 Verification
  const [selfieCaptured, setSelfieCaptured] = useState(false);
  const [selfieKey, setSelfieKey] = useState('');
  const [selfiePreview, setSelfiePreview] = useState<string>('');
  const [idDocumentKey, setIdDocumentKey] = useState('');
  const [idType, setIdType] = useState<'aadhaar' | 'pan' | 'passport'>('aadhaar');
  const [idUploaded, setIdUploaded] = useState(false);
  const [idFileName, setIdFileName] = useState<string>('');
  const idInputRef = useRef<HTMLInputElement | null>(null);
  const selfieInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  // Step 3 Profile Photo
  const [selectedPhoto, setSelectedPhoto] = useState<string>('');
  const [avatarKey, setAvatarKey] = useState<string>('');
  const [uploading, setUploading] = useState<'selfie' | 'id' | 'avatar' | 'gallery' | 'video' | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Step 4 Review
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [error, setError] = useState('');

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

  const handleUpload = async (file: File, kind: 'selfie' | 'id' | 'avatar' | 'gallery' | 'video') => {
    setError('');
    setUploading(kind);
    try {
      const purpose =
        kind === 'avatar'
          ? 'avatar'
          : kind === 'id'
            ? 'kyc_id'
            : kind === 'selfie'
              ? 'kyc_selfie'
              : 'creator-gallery';
      const { objectKey } = await uploadMediaFile({
        file,
        purpose,
        type: kind === 'video' ? 'video' : 'photo',
        onboarding: true,
      });
      const preview = URL.createObjectURL(file);
      if (kind === 'selfie') {
        setSelfieKey(objectKey);
        setSelfiePreview(preview);
        setSelfieCaptured(true);
      } else if (kind === 'id') {
        setIdDocumentKey(objectKey);
        setIdFileName(file.name);
        setIdUploaded(true);
      } else if (kind === 'gallery') {
        setGalleryKeys((prev) => [...prev, objectKey]);
      } else if (kind === 'video') {
        setIntroVideoKey(objectKey);
      } else {
        setAvatarKey(objectKey);
        setSelectedPhoto(preview);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    } finally {
      setUploading(null);
    }
  };

  const validateStep1 = async () => {
    setError('');
    if (!fullName.trim()) return setError('Please enter your full name.');
    if (!email.includes('@')) return setError('Please enter a valid email address.');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (!dob) return setError('Date of birth is required for 18+ verification.');
    const exactAge = calcAge(dob);
    if (Number.isNaN(exactAge) || exactAge < 18) {
      return setError('You must be at least 18 years old.');
    }
    const clean = handle.trim().replace(/^@/, '');
    if (clean.length < 3) return setError('Please pick a unique Mingle Profile Name (3+ chars).');
    let available = handleStatus === 'available';
    if (handleStatus === 'idle' || handleStatus === 'checking') {
      setHandleStatus('checking');
      available = await checkHandleAvailability(clean);
      setHandleStatus(available ? 'available' : 'taken');
    }
    if (!available) return setError('This Mingle Profile Name is already taken.');
    setStep(2);
  };

  const handleCreateAccount = async () => {
    setError('');
    if (!idDocumentKey) return setError('Please upload your 18+ Government ID photo.');
    if (!selfieKey) return setError('Please upload a live selfie for verification.');
    if (!termsAccepted) {
      setError('Please agree to the Terms & Conditions and Privacy Policy.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await registerUser({
        role: 'female',
        fullName,
        email,
        password,
        phoneNumber: phoneNumber.trim() || undefined,
        handle,
        dateOfBirth: dob,
        city,
        bio,
        languages: languages.split(',').map((s) => s.trim()).filter(Boolean),
        interests: interests.split(',').map((s) => s.trim()).filter(Boolean),
        galleryKeys: galleryKeys.length ? galleryKeys : undefined,
        introVideoKey: introVideoKey || undefined,
        upiId: upiId.trim() || undefined,
        accountHolderName: accountHolderName.trim() || undefined,
        bankAccountNumber: bankAccountNumber.trim() || undefined,
        ifscCode: ifscCode.trim().toUpperCase() || undefined,
        videoSessionPriceInr: videoSessionPriceInr ? Number(videoSessionPriceInr) : undefined,
        avatar: selectedPhoto || selfiePreview,
        avatarKey: avatarKey || undefined,
        idUploaded: true,
        idDocumentType: idType,
        idDocumentKey,
        selfieUploaded: true,
        selfieKey,
      });
      if (!res.ok) {
        setError(res.error ?? 'Could not create account.');
        return;
      }
      setStep(5);
    } finally {
      setSubmitting(false);
    }
  };

  // Intro Carousel (Step 0)
  if (step === 0) {
    const slide = INTRO_SLIDES[slideIdx];
    return (
      <div
        className="min-h-full flex flex-col bg-[#0A0206] px-5 pt-4 pb-6 relative overflow-hidden"
        style={{
          backgroundImage:
            'radial-gradient(ellipse 90% 40% at 50% 0%, rgba(255,20,105,0.32) 0%, transparent 72%)',
        }}
      >
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('join')}
            aria-label="Back"
            className="w-9 h-9 rounded-full bg-[#1F0612] border border-[#8A1A4C]/60 flex items-center justify-center text-white cursor-pointer"
          >
            <ArrowLeft size={18} />
          </button>
          <img src={MINGLE_ASSETS.wordmark} alt="Mingle" className="h-11 object-contain" />
          <div className="w-9" />
        </div>

        <div className="relative flex-1 flex flex-col items-center justify-center mt-2">
          <div className="relative w-64 h-72 flex items-center justify-center">
            <NeonHeartBackdrop className="absolute inset-0 w-full h-full scale-110" />
            <SafeImage
              src={slide.portrait}
              alt="Creator intro"
              className="relative z-10 w-52 h-64 object-cover object-top rounded-[28px] border-2 border-[#FF3D8B]/70 shadow-[0_0_28px_rgba(255,20,105,0.45)]"
            />
          </div>

          <div className="text-center mt-5">
            <p className="text-2xl font-bold italic text-white leading-tight">{slide.title}</p>
            <p className="text-3xl font-bold italic pink-text-gradient leading-tight">
              {slide.accent} ♡
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 w-full mt-6">
            {slide.perks.map((p) => {
              const Icon = p.icon;
              return (
                <div
                  key={p.label}
                  className="flex flex-col items-center text-center gap-1.5 px-1"
                >
                  <div className="w-11 h-11 rounded-2xl bg-[#250715] border border-[#FF2D7A]/75 light-streak-top shadow-[0_0_12px_rgba(255,20,105,0.32)] flex items-center justify-center text-[#FF4D97]">
                    <Icon size={20} />
                  </div>
                  <span className="text-[11px] font-medium text-[#F1E2EA] leading-tight">
                    {p.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Slide Dots */}
          <div className="flex items-center gap-2 mt-5">
            {INTRO_SLIDES.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Slide ${i + 1}`}
                onClick={() => setSlideIdx(i)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  slideIdx === i ? 'w-6 bg-[#FF1469]' : 'w-2 bg-white/30'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="mt-5">
          <GlowButton variant="pink" size="lg" fullWidth onClick={() => setStep(1)}>
            Get Started <ArrowRight size={18} />
          </GlowButton>
        </div>
      </div>
    );
  }

  return (
    <div
      className="min-h-full flex flex-col bg-[#0A0206] px-5 pt-4 pb-6 relative overflow-hidden"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 90% 35% at 50% 0%, rgba(255,20,105,0.28) 0%, transparent 70%), radial-gradient(ellipse 80% 25% at 50% 100%, rgba(255,20,105,0.2) 0%, transparent 70%)',
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-1">
        {step < 5 ? (
          <button
            type="button"
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            aria-label="Previous step"
            className="w-9 h-9 rounded-full bg-[#1F0612] border border-[#8A1A4C]/60 flex items-center justify-center text-white cursor-pointer"
          >
            <ArrowLeft size={18} />
          </button>
        ) : (
          <div className="w-9" />
        )}
        <img src={MINGLE_ASSETS.wordmark} alt="Mingle" className="h-10 object-contain" />
        <div className="w-9" />
      </div>

      {step < 5 && <StepIndicator currentStep={step} totalSteps={5} />}

      {/* STEP 1: Basic Details */}
      {step === 1 && (
        <div className="flex-1 flex flex-col mt-2">
          <h2 className="text-xl font-bold text-center text-white">Basic Details</h2>
          <p className="text-xs text-center text-[#D9C9D0] mt-1 mb-4">
            Tell us a little about you to create your creator account.
          </p>

          <div className="space-y-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#FF8DC0] pl-1">Full Name</label>
              <label className="flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#8A1A4C] focus-within:border-[#FF3D8B] px-3.5 h-12">
                <User size={17} className="text-[#FF8DC0] mr-3 shrink-0" />
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full bg-transparent text-sm text-white placeholder-[#D9C9D0]/50 focus:outline-none"
                />
              </label>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#FF8DC0] pl-1">Email Address</label>
              <label className="flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#8A1A4C] focus-within:border-[#FF3D8B] px-3.5 h-12">
                <Mail size={17} className="text-[#FF8DC0] mr-3 shrink-0" />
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
              <label className="block text-[11px] font-semibold text-[#FF8DC0] pl-1">Password</label>
              <label className="flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#8A1A4C] focus-within:border-[#FF3D8B] px-3.5 h-12">
                <Lock size={17} className="text-[#FF8DC0] mr-3 shrink-0" />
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
              <label className="block text-[11px] font-semibold text-[#FF8DC0] pl-1">Date of Birth (18+ Only)</label>
              <DobSelector value={dob} onChange={setDob} accent="pink" />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-semibold text-[#FF8DC0] pl-1">Mingle Profile Name / Handle</label>
              <label className="flex items-center rounded-2xl bg-[#1A050E] border-[1.5px] border-[#8A1A4C] focus-within:border-[#FF3D8B] px-3.5 h-12">
                <AtSign size={17} className="text-[#FF8DC0] mr-3 shrink-0" />
                <input
                  value={handle}
                  onChange={(e) => setHandle(e.target.value.replace(/\s+/g, ''))}
                  placeholder="e.g. AarohiLive"
                  className="w-full bg-transparent text-sm text-white placeholder-[#D9C9D0]/50 focus:outline-none"
                />
                {handle.trim().length >= 3 && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      handleStatus === 'checking'
                        ? 'bg-white/10 text-[#D9C9D0]'
                        : handleOk
                          ? 'bg-[#22C55E]/20 text-[#4ADE80]'
                          : 'bg-[#E5383B]/20 text-[#FF8A8E]'
                    }`}
                  >
                    {handleStatus === 'checking' ? 'Checking...' : handleOk ? 'Available' : 'Taken'}
                  </span>
                )}
              </label>
              <p className="text-[11px] text-[#D9C9D0] text-center mt-1">
                This will be your public display name (e.g. AarohiLive)
              </p>
            </div>
          </div>

          {error && (
            <p className="mt-3 text-xs text-center text-[#FF8A8E] bg-[#3A0C12] border border-[#E5383B] rounded-xl py-2 px-3">
              {error}
            </p>
          )}

          <div className="mt-auto pt-5">
            <GlowButton variant="pink" size="lg" fullWidth onClick={validateStep1}>
              Continue <ArrowRight size={18} />
            </GlowButton>
          </div>
        </div>
      )}

      {/* STEP 2: Selfie & ID Verification */}
      {step === 2 && (
        <div className="flex-1 flex flex-col items-center mt-2">
          <h2 className="text-xl font-bold text-white">Selfie &amp; ID Verification</h2>
          <p className="text-xs text-center text-[#D9C9D0] mt-1 mb-4">
            Verify you are 18+ and a real person before going live or earning.
          </p>

          {/* Circular Dashed Selfie Ring */}
          <input
            ref={selfieInputRef}
            type="file"
            accept="image/*"
            capture="user"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleUpload(f, 'selfie');
              e.target.value = '';
            }}
            className="hidden"
          />
          <div className="relative w-44 h-44 rounded-full border-2 border-dashed border-[#FF4D97] p-2 shadow-[0_0_24px_rgba(255,20,105,0.45)] flex items-center justify-center">
            {selfiePreview ? (
              <SafeImage
                src={selfiePreview}
                alt="Selfie preview"
                className="w-full h-full rounded-full object-cover object-top"
              />
            ) : (
              <div className="w-full h-full rounded-full bg-[#1A050E] flex flex-col items-center justify-center text-[#D9C9D0]">
                <ScanFace size={36} className="text-[#FF8DC0]" />
                <span className="text-[11px] mt-1">
                  {uploading === 'selfie' ? 'Uploading selfie...' : 'Tap camera'}
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={() => selfieInputRef.current?.click()}
              aria-label="Capture selfie"
              className="absolute bottom-1 right-1 w-11 h-11 rounded-full mingle-btn-pink flex items-center justify-center text-white cursor-pointer"
            >
              {selfieCaptured ? <Check size={20} /> : <Camera size={20} />}
            </button>
          </div>

          <div className="w-full mt-4 space-y-1.5">
            {[
              { icon: ScanFace, text: 'Your face should be clearly visible' },
              { icon: Sun, text: 'Use good lighting' },
              { icon: Glasses, text: 'No masks, sunglasses or filters' },
            ].map((rule) => {
              const Icon = rule.icon;
              return (
                <div
                  key={rule.text}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[#1A050E] border border-[#8A1A4C]/55 text-xs text-[#F1E2EA]"
                >
                  <Icon size={16} className="text-[#FF8DC0] shrink-0" />
                  <span>{rule.text}</span>
                </div>
              );
            })}
          </div>

          {/* Government 18+ ID Verification */}
          <div className="w-full mingle-panel-pink rounded-2xl p-3 mt-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-white">18+ Government ID</span>
              <select
                value={idType}
                onChange={(e) => setIdType(e.target.value as 'aadhaar' | 'pan' | 'passport')}
                className="bg-[#13030A] border border-[#8A1A4C] rounded-lg px-2 py-1 text-[11px] text-white focus:outline-none"
              >
                <option value="aadhaar">Aadhaar Card</option>
                <option value="pan">PAN Card</option>
                <option value="passport">Passport</option>
              </select>
            </div>
            <input
              ref={idInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleUpload(f, 'id');
                e.target.value = '';
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => idInputRef.current?.click()}
              disabled={uploading === 'id'}
              className={`w-full py-2 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer ${
                idUploaded
                  ? 'bg-[#0F331C] border-[#22C55E] text-[#86EFAC]'
                  : 'bg-[#13030A] border-dashed border-[#FF3D8B]/70 text-[#FF8DC0]'
              }`}
            >
              <FileCheck size={15} className="shrink-0" />
              <span className="truncate">
                {uploading === 'id'
                  ? 'Uploading ID document...'
                  : idUploaded
                    ? idFileName
                      ? `Attached: ${idFileName} ✓`
                      : 'ID Document Attached ✓'
                    : 'Upload Government ID Photo'}
              </span>
            </button>
          </div>

          {error && <p className="text-xs text-[#FF8A8E] mt-2 text-center">{error}</p>}

          <div className="w-full mt-auto pt-4 space-y-2">
            {!selfieCaptured ? (
              <GlowButton
                variant="pink"
                size="lg"
                fullWidth
                disabled={uploading !== null}
                onClick={() => selfieInputRef.current?.click()}
              >
                {uploading === 'selfie' ? 'Uploading Selfie...' : 'Take / Upload Selfie'} <Camera size={18} />
              </GlowButton>
            ) : (
              <GlowButton
                variant="pink"
                size="lg"
                fullWidth
                disabled={!idUploaded || uploading !== null}
                onClick={() => {
                  if (!idUploaded) {
                    setError('Please upload your Government ID photo first.');
                    return;
                  }
                  setStep(3);
                }}
              >
                Continue <ArrowRight size={18} />
              </GlowButton>
            )}
          </div>
        </div>
      )}

      {/* STEP 3: Profile Picture */}
      {step === 3 && (
        <div className="flex-1 flex flex-col items-center mt-2">
          <h2 className="text-xl font-bold text-white">Profile Picture &amp; Bio</h2>
          <p className="text-xs text-center text-[#D9C9D0] mt-1 mb-4">
            Upload a tasteful portrait photo and short intro visible to members.
          </p>

          <div className="relative w-40 h-44 rounded-3xl overflow-hidden border-2 border-[#FF3D8B] shadow-[0_0_24px_rgba(255,20,105,0.45)] bg-[#1A050E] flex items-center justify-center">
            {selectedPhoto || selfiePreview ? (
              <SafeImage
                src={selectedPhoto || selfiePreview}
                alt="Selected profile"
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <ImageIcon size={36} className="text-[#FF8DC0]" />
            )}
          </div>

          <input
            ref={photoInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleUpload(file, 'avatar');
              e.target.value = '';
            }}
            className="hidden"
          />

          <div className="w-full space-y-2.5 mt-4">
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              disabled={uploading === 'avatar'}
              className="w-full py-2.5 rounded-full bg-[#1A050E] border-[1.5px] border-[#FF2D7A]/70 text-white text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
            >
              <ImageIcon size={17} className="text-[#FF8DC0]" />
              {uploading === 'avatar' ? 'Uploading photo...' : avatarKey ? 'Change Profile Photo ✓' : 'Upload Profile Photo'}
            </button>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[#FF8DC0] pl-1">City</span>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Mumbai"
                className="w-full rounded-xl bg-[#1A050E] border border-[#8A1A4C]/70 px-3.5 py-2.5 text-xs text-white placeholder-[#D9C9D0]/50 focus:outline-none focus:border-[#FF3D8B]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[#FF8DC0] pl-1">About Me (Short Bio)</span>
              <textarea
                rows={2}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell members a little about yourself..."
                className="w-full rounded-xl bg-[#1A050E] border border-[#8A1A4C]/70 px-3.5 py-2 text-xs text-white placeholder-[#D9C9D0]/50 focus:outline-none focus:border-[#FF3D8B]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[#FF8DC0] pl-1">Mobile Number (Optional)</span>
              <input
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="e.g. +91 98765 43210"
                className="w-full rounded-xl bg-[#1A050E] border border-[#8A1A4C]/70 px-3.5 py-2 text-xs text-white placeholder-[#D9C9D0]/50 focus:outline-none focus:border-[#FF3D8B]"
              />
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[#FF8DC0] pl-1">Languages</span>
                <input
                  type="text"
                  value={languages}
                  onChange={(e) => setLanguages(e.target.value)}
                  placeholder="English, Hindi"
                  className="w-full rounded-xl bg-[#1A050E] border border-[#8A1A4C]/70 px-3 py-2 text-xs text-white placeholder-[#D9C9D0]/50 focus:outline-none focus:border-[#FF3D8B]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[#FF8DC0] pl-1">Interests</span>
                <input
                  type="text"
                  value={interests}
                  onChange={(e) => setInterests(e.target.value)}
                  placeholder="Music, Travel"
                  className="w-full rounded-xl bg-[#1A050E] border border-[#8A1A4C]/70 px-3 py-2 text-xs text-white placeholder-[#D9C9D0]/50 focus:outline-none focus:border-[#FF3D8B]"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[#FFE36B] pl-1">UPI ID (Optional)</span>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="name@upi"
                  className="w-full rounded-xl bg-[#1A050E] border border-[#8A1A4C]/70 px-3 py-2 text-xs text-white placeholder-[#D9C9D0]/50 focus:outline-none focus:border-[#FF3D8B]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[#FFE36B] pl-1">Account Holder Name</span>
                <input
                  type="text"
                  value={accountHolderName}
                  onChange={(e) => setAccountHolderName(e.target.value)}
                  placeholder="As per bank"
                  className="w-full rounded-xl bg-[#1A050E] border border-[#8A1A4C]/70 px-3 py-2 text-xs text-white placeholder-[#D9C9D0]/50 focus:outline-none focus:border-[#FF3D8B]"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[#FFE36B] pl-1">Bank Account No. (Optional)</span>
                <input
                  type="text"
                  value={bankAccountNumber}
                  onChange={(e) => setBankAccountNumber(e.target.value)}
                  placeholder="Account number"
                  className="w-full rounded-xl bg-[#1A050E] border border-[#8A1A4C]/70 px-3 py-2 text-xs text-white placeholder-[#D9C9D0]/50 focus:outline-none focus:border-[#FF3D8B]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-semibold text-[#FFE36B] pl-1">IFSC Code (Optional)</span>
                <input
                  type="text"
                  value={ifscCode}
                  onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                  placeholder="e.g. HDFC0001234"
                  className="w-full rounded-xl bg-[#1A050E] border border-[#8A1A4C]/70 px-3 py-2 text-xs text-white placeholder-[#D9C9D0]/50 focus:outline-none focus:border-[#FF3D8B]"
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-[#FFE36B] pl-1">Private Session Rate ₹ (Optional)</span>
              <input
                type="number"
                min={100}
                max={50000}
                value={videoSessionPriceInr}
                onChange={(e) => setVideoSessionPriceInr(e.target.value)}
                placeholder="Default ₹1,000"
                className="w-full rounded-xl bg-[#1A050E] border border-[#8A1A4C]/70 px-3.5 py-2 text-xs text-white placeholder-[#D9C9D0]/50 focus:outline-none focus:border-[#FF3D8B]"
              />
            </label>
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                files.forEach((f) => void handleUpload(f, 'gallery'));
                e.target.value = '';
              }}
              className="hidden"
            />
            <input
              ref={introVideoInputRef}
              type="file"
              accept="video/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleUpload(f, 'video');
                e.target.value = '';
              }}
              className="hidden"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                disabled={uploading === 'gallery'}
                className="py-2 px-2.5 rounded-xl bg-[#1A050E] border border-[#FF2D7A]/50 text-[11px] font-medium text-white cursor-pointer"
              >
                {uploading === 'gallery'
                  ? 'Uploading...'
                  : galleryKeys.length > 0
                    ? `Gallery (${galleryKeys.length}) ✓`
                    : '+ Add Gallery Photos'}
              </button>
              <button
                type="button"
                onClick={() => introVideoInputRef.current?.click()}
                disabled={uploading === 'video'}
                className="py-2 px-2.5 rounded-xl bg-[#1A050E] border border-[#FFC928]/50 text-[11px] font-medium text-[#FFE36B] cursor-pointer"
              >
                {uploading === 'video'
                  ? 'Uploading...'
                  : introVideoKey
                    ? 'Intro Video ✓'
                    : '+ Intro Video (Opt)'}
              </button>
            </div>
          </div>

          <div className="w-full mt-auto pt-4">
            <GlowButton variant="pink" size="lg" fullWidth onClick={() => setStep(4)}>
              Continue <ArrowRight size={18} />
            </GlowButton>
          </div>
        </div>
      )}

      {/* STEP 4: Review Your Details */}
      {step === 4 && (
        <div className="flex-1 flex flex-col mt-2">
          <h2 className="text-xl font-bold text-center text-white">Review Your Details</h2>
          <p className="text-xs text-center text-[#D9C9D0] mt-1 mb-4">
            Please check your information before creating your account.
          </p>

          <div className="mingle-panel-pink rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-3 pb-3 border-b border-[#8A1A4C]/50">
              <div className="relative">
                <SafeImage
                  src={selectedPhoto}
                  alt={fullName}
                  className="w-16 h-16 rounded-full object-cover object-top border-2 border-[#FF3D8B]"
                />
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  aria-label="Edit photo"
                  className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#FF1469] text-white flex items-center justify-center cursor-pointer"
                >
                  <Camera size={12} />
                </button>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] text-[#D9C9D0]">Full Name</p>
                <p className="text-sm font-bold text-white truncate">{fullName}</p>
              </div>
              <button
                type="button"
                onClick={() => setStep(1)}
                aria-label="Edit basic details"
                className="text-[#D9C9D0] hover:text-white p-1.5 cursor-pointer"
              >
                <Edit2 size={16} />
              </button>
            </div>

            <div className="flex items-center justify-between pb-3 border-b border-[#8A1A4C]/50">
              <div>
                <p className="text-[11px] text-[#D9C9D0]">Email</p>
                <p className="text-sm font-semibold text-white">{email}</p>
              </div>
              <button type="button" onClick={() => setStep(1)} className="text-[#D9C9D0] p-1.5 cursor-pointer">
                <Edit2 size={16} />
              </button>
            </div>

            <div className="flex items-center justify-between pb-3 border-b border-[#8A1A4C]/50">
              <div>
                <p className="text-[11px] text-[#D9C9D0]">Mingle Profile Name</p>
                <p className="text-sm font-semibold text-white">@{handle.replace(/^@/, '')}</p>
              </div>
              <button type="button" onClick={() => setStep(1)} className="text-[#D9C9D0] p-1.5 cursor-pointer">
                <Edit2 size={16} />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] text-[#D9C9D0]">Age &amp; ID Verification</p>
                <p className="text-xs font-semibold text-[#FFE36B]">
                  DOB {dob} • Selfie &amp; {idType.toUpperCase()} attached (Pending Review)
                </p>
              </div>
              <button type="button" onClick={() => setStep(2)} className="text-[#D9C9D0] p-1.5 cursor-pointer">
                <Edit2 size={16} />
              </button>
            </div>
          </div>

          <label className="flex items-start gap-2.5 mt-4 cursor-pointer">
            <button
              type="button"
              onClick={() => setTermsAccepted((v) => !v)}
              className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                termsAccepted
                  ? 'bg-[#22C55E] border-[#22C55E] text-white'
                  : 'bg-transparent border-[#8A1A4C]'
              }`}
            >
              {termsAccepted && <Check size={13} strokeWidth={3} />}
            </button>
            <span className="text-xs text-[#E8D7DF] leading-relaxed">
              I confirm I am 18+ and agree to the{' '}
              <button
                type="button"
                onClick={() => openLegalDoc('terms')}
                className="text-[#FF4D97] underline"
              >
                Terms &amp; Conditions
              </button>{' '}
              and{' '}
              <button
                type="button"
                onClick={() => openLegalDoc('privacy')}
                className="text-[#FF4D97] underline"
              >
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
            <GlowButton variant="pink" size="lg" fullWidth onClick={handleCreateAccount} disabled={submitting || uploading !== null}>
              {submitting ? 'Creating Account...' : 'Create Account'} <Check size={18} />
            </GlowButton>
          </div>
        </div>
      )}

      {/* STEP 5: Account Created */}
      {step === 5 && (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-2">
          <div className="relative mb-5">
            <Crown
              size={34}
              className="text-[#FFC928] mx-auto -mb-2 drop-shadow-[0_0_12px_rgba(255,201,40,0.8)]"
              fill="#FFC928"
            />
            <div className="w-28 h-28 rounded-full mingle-center-orb flex items-center justify-center">
              <CheckCircle2 size={54} className="text-[#FFE36B]" />
            </div>
          </div>

          <h2 className="text-3xl font-bold italic gold-text-gradient">Account Created!</h2>
          <p className="text-sm text-white mt-2">Welcome to Mingle 💕</p>
          <p className="text-xs text-[#D9C9D0] mt-1 max-w-[280px]">
            Your creator account is ready. Your 18+ ID &amp; Selfie status is currently{' '}
            <span className="text-[#FFE36B] font-semibold">Pending Verification</span> until reviewed.
          </p>

          <div className="w-full mt-8 space-y-2.5">
            <GlowButton
              variant="pink"
              size="lg"
              fullWidth
              onClick={() => navigate('female_home', { replace: true })}
            >
              Go to Home <ArrowRight size={18} />
            </GlowButton>
            <button
              type="button"
              onClick={() => navigate('verification_status', { replace: true, backTo: 'female_home' })}
              className="text-xs text-[#FFE36B] underline underline-offset-2 cursor-pointer"
            >
              View Verification Status
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
