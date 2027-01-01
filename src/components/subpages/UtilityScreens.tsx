import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Calendar,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileCheck,
  FileText,
  Headphones,
  Heart,
  Lock,
  MapPin,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { uploadMediaFile } from '../../services/mediaUpload';
import { formatInr } from '../../utils/earningsMath';
import { GlowButton, SafeImage, VerifiedTick } from '../shared/CommonUI';

export const NotificationsScreen: React.FC = () => {
  const { state, markAllNotificationsRead } = useApp();
  const items = state.notifications.filter((n) => n.role === state.currentUser?.role);

  return (
    <div className="px-3.5 pt-3 pb-6 space-y-3">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-white flex items-center gap-2">
          <Bell size={18} className="text-[#FFC928]" /> Notifications
        </h1>
        <button
          type="button"
          onClick={markAllNotificationsRead}
          className="text-xs font-semibold text-[#FF4D97] cursor-pointer"
        >
          Mark all read
        </button>
      </div>

      <div className="space-y-2">
        {items.map((n) => (
          <div
            key={n.id}
            className={`rounded-2xl p-3.5 flex items-start gap-3 ${
              n.read ? 'bg-[#16040C] border border-[#8A1A4C]/45' : 'mingle-panel-pink'
            }`}
          >
            <span
              className={`mt-1 w-2.5 h-2.5 rounded-full shrink-0 ${
                n.read ? 'bg-white/25' : 'bg-[#FF1469] shadow-[0_0_8px_#FF1469]'
              }`}
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-white">{n.title}</p>
                <span className="text-[10px] text-[#D9C9D0] shrink-0">{n.timeLabel}</span>
              </div>
              <p className="text-xs text-[#E6D6DD] mt-0.5">{n.body}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const EditProfileScreen: React.FC = () => {
  const { state, updateUserProfile, goBack } = useApp();
  const user = state.currentUser!;
  const [fullName, setFullName] = useState(user.fullName);
  const [handle, setHandle] = useState(user.handle);
  const [city, setCity] = useState(user.city);
  const [bio, setBio] = useState(user.bio);
  const [avatar, setAvatar] = useState(user.avatar);
  const [avatarKey, setAvatarKey] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [shareLocationOptIn, setShareLocationOptIn] = useState(user.shareLocationOptIn);

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError('');
    setUploadingAvatar(true);
    try {
      const res = await uploadMediaFile({ file, purpose: 'avatar', type: 'photo' });
      const nextUrl = res.url || avatar;
      setAvatar(nextUrl);
      setAvatarKey(res.objectKey);
      await updateUserProfile({ avatar: nextUrl, avatarKey: res.objectKey } as never);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to upload photo. Please try again.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateUserProfile({
      fullName,
      handle,
      city,
      bio,
      avatar,
      ...(avatarKey ? { avatarKey } : {}),
      shareLocationOptIn,
    } as never);
    goBack();
  };

  return (
    <form onSubmit={handleSave} className="px-4 pt-3 pb-6 space-y-3.5">
      <div className="flex flex-col items-center">
        <SafeImage
          src={avatar}
          alt={user.fullName}
          className="w-24 h-24 rounded-full object-cover object-top border-2 border-[#FFC928] shadow-[0_0_20px_rgba(255,201,40,0.4)]"
        />
        <label className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#380923] border border-[#FF4D97]/50 text-[11px] font-semibold text-[#FFE36B] cursor-pointer">
          {uploadingAvatar ? 'Uploading...' : 'Change Photo'}
          <input
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            className="hidden"
          />
        </label>
        {uploadError && (
          <p className="mt-1.5 text-[11px] text-[#FF8A8E] text-center">{uploadError}</p>
        )}
        <p className="text-xs text-[#D9C9D0] mt-1.5">{user.email}</p>
      </div>

      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4 space-y-3">
        <label className="block text-xs text-[#D9C9D0]">
          Full Name
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1 w-full h-11 rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 text-sm text-white"
          />
        </label>
        <label className="block text-xs text-[#D9C9D0]">
          Mingle Handle
          <input
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            className="mt-1 w-full h-11 rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 text-sm text-white"
          />
        </label>
        <label className="block text-xs text-[#D9C9D0]">
          City (Never exact address)
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="mt-1 w-full h-11 rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 text-sm text-white"
          />
        </label>
        <label className="block text-xs text-[#D9C9D0]">
          About Me
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="mt-1 w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] p-3 text-xs text-white"
          />
        </label>

        <div className="flex items-center justify-between pt-1">
          <div>
            <p className="text-xs font-semibold text-white">Show Approximate Distance</p>
            <p className="text-[10px] text-[#D9C9D0]">Opt-in only. Exact GPS is never shared.</p>
          </div>
          <button
            type="button"
            onClick={() => setShareLocationOptIn((v) => !v)}
            className={`w-11 h-6 rounded-full p-0.5 flex items-center cursor-pointer ${
              shareLocationOptIn ? 'bg-[#22C55E] justify-end' : 'bg-[#4A142B] justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white" />
          </button>
        </div>
      </div>

      <GlowButton type="submit" variant="pink" size="lg" fullWidth>
        Save Profile
      </GlowButton>
    </form>
  );
};

export const SocialListsScreen: React.FC<{
  mode: 'followers' | 'following' | 'liked_profiles' | 'blocked_users' | 'bookings';
}> = ({ mode }) => {
  const {
    state,
    openCreatorProfile,
    toggleFollowCreator,
    toggleLikeCreator,
    unblockUser,
  } = useApp();

  if (mode === 'blocked_users') {
    return (
      <div className="px-3.5 pt-3 pb-6 space-y-3">
        <h1 className="text-lg font-bold text-white">Blocked Users</h1>
        {state.blocks.length === 0 ? (
          <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-8 text-center text-xs text-[#D9C9D0]">
            You haven&apos;t blocked anyone. You can report or block any user from their profile, chat, call, or live room.
          </div>
        ) : (
          <div className="space-y-2">
            {state.blocks.map((b) => (
              <div
                key={b.id}
                className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <SafeImage
                    src={b.blockedUserAvatar}
                    alt={b.blockedUserName}
                    className="w-11 h-11 rounded-full object-cover object-top"
                  />
                  <div>
                    <p className="text-sm font-bold text-white">{b.blockedUserName}</p>
                    <p className="text-[10.5px] text-[#D9C9D0]">Blocked</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => unblockUser(b.blockedUserId)}
                  className="px-3 py-1.5 rounded-full bg-[#240614] border border-[#FF4D97] text-xs font-semibold text-white cursor-pointer"
                >
                  Unblock
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (mode === 'bookings') {
    return (
      <div className="px-3.5 pt-3 pb-6 space-y-3">
        <h1 className="text-lg font-bold text-white flex items-center gap-2">
          <Calendar size={18} className="text-[#FFC928]" /> My Online Bookings
        </h1>
        {state.bookings.length === 0 ? (
          <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-8 text-center text-xs text-[#D9C9D0]">
            No online session bookings yet.
          </div>
        ) : (
          <div className="space-y-2">
            {state.bookings.map((b) => (
              <div key={b.id} className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-3 flex items-center gap-3">
                <SafeImage
                  src={b.creatorAvatar}
                  alt={b.creatorName}
                  className="w-12 h-12 rounded-full object-cover object-top border border-[#FFC928]"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white">{b.creatorName}</p>
                  <p className="text-xs text-[#FFE36B]">{b.sessionType} • {b.timeLabel}</p>
                  <p className="text-[10.5px] text-[#D9C9D0]">{b.dateLabel} • Online Only</p>
                </div>
                <div className="text-right">
                  <p className="text-xs font-bold text-[#FFE36B] tabular-nums">
                    ₹{formatInr(b.priceInr)}
                  </p>
                  <span className="text-[10px] capitalize text-[#4ADE80] font-semibold">
                    {b.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (mode === 'followers') {
    return (
      <div className="px-3.5 pt-3 pb-6 space-y-3">
        <h1 className="text-lg font-bold text-white">My Followers</h1>
        {state.followers.length === 0 ? (
          <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-8 text-center text-xs text-[#D9C9D0]">
            No followers yet.
          </div>
        ) : (
          <div className="space-y-2">
            {state.followers.map((f) => {
              const isCreator = Boolean(f.creatorId);
              const isFollowed = f.creatorId ? state.followedCreatorIds.includes(f.creatorId) : false;
              return (
                <div
                  key={f.id}
                  onClick={() => f.creatorId && openCreatorProfile(f.creatorId)}
                  className={`mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-3 flex items-center justify-between gap-2.5 ${
                    isCreator ? 'cursor-pointer' : ''
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <SafeImage
                      src={f.avatar}
                      alt={f.name}
                      className="w-12 h-12 rounded-full object-cover object-top border border-[#FFC928]"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1">
                        <span className="text-sm font-bold text-white truncate">{f.name}</span>
                        {f.verified && <VerifiedTick size="xs" />}
                      </div>
                      <p className="text-[11px] text-[#D9C9D0] truncate">
                        {f.handle} {f.city ? `• ${f.city}` : ''}
                      </p>
                    </div>
                  </div>
                  {f.creatorId && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFollowCreator(f.creatorId!);
                      }}
                      className="px-3 py-1.5 rounded-full bg-[#240614] border border-[#FF4D97] text-xs font-semibold text-white cursor-pointer"
                    >
                      {isFollowed ? 'Following' : 'Follow Back'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const list =
    mode === 'liked_profiles'
      ? state.creators.filter((c) => state.likedCreatorIds.includes(c.id))
      : state.creators.filter((c) => state.followedCreatorIds.includes(c.id));

  const title = mode === 'liked_profiles' ? 'Liked Profiles' : 'Following';

  return (
    <div className="px-3.5 pt-3 pb-6 space-y-3">
      <h1 className="text-lg font-bold text-white">{title}</h1>
      {list.length === 0 ? (
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-8 text-center text-xs text-[#D9C9D0]">
          Nothing here yet.
        </div>
      ) : (
        <div className="space-y-2">
          {list.map((c) => (
            <div
              key={c.id}
              onClick={() => openCreatorProfile(c.id)}
              className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-3 flex items-center justify-between gap-2.5 cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <SafeImage
                  src={c.avatar}
                  alt={c.name}
                  className="w-12 h-12 rounded-full object-cover object-top border border-[#FFC928]"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-bold text-white truncate">
                      {c.name}, {c.age}
                    </span>
                    {c.verified && <VerifiedTick size="xs" />}
                  </div>
                  <p className="text-[11px] text-[#D9C9D0]">{c.city}</p>
                </div>
              </div>

              {mode === 'liked_profiles' ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleLikeCreator(c.id);
                  }}
                  className="w-9 h-9 rounded-full bg-[#3A0A20] flex items-center justify-center text-[#FF1469] cursor-pointer"
                >
                  <Heart size={16} fill="#FF1469" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFollowCreator(c.id);
                  }}
                  className="px-3 py-1 rounded-full bg-[#2A0817] border border-[#FF4D97] text-[11px] font-semibold text-white cursor-pointer"
                >
                  {state.followedCreatorIds.includes(c.id) ? 'Following' : 'Follow'}
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const VerificationStatusScreen: React.FC = () => {
  const { state, resubmitKyc } = useApp();
  const user = state.currentUser!;
  const ver = state.verifications[user.id];
  const status = ver?.status ?? user.verificationStatus;
  const isVerified = status === 'verified';
  const isRejected = status === 'rejected';
  const isReverify = status === 'reverification';

  const [resubmitOpen, setResubmitOpen] = useState(false);
  const [idType, setIdType] = useState<'aadhaar' | 'pan' | 'passport' | 'driving_license'>(
    ver?.idDocumentType ?? 'aadhaar'
  );
  const [idDocumentKey, setIdDocumentKey] = useState('');
  const [idFileName, setIdFileName] = useState('');
  const [selfieKey, setSelfieKey] = useState('');
  const [selfieFileName, setSelfieFileName] = useState('');
  const [uploading, setUploading] = useState<'id' | 'selfie' | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const idInputRef = useRef<HTMLInputElement | null>(null);
  const selfieInputRef = useRef<HTMLInputElement | null>(null);

  const handleUploadKyc = async (file: File, kind: 'id' | 'selfie') => {
    setError('');
    setUploading(kind);
    try {
      const { objectKey } = await uploadMediaFile({
        file,
        purpose: kind === 'id' ? 'kyc_id' : 'kyc_selfie',
      });
      if (kind === 'id') {
        setIdDocumentKey(objectKey);
        setIdFileName(file.name);
      } else {
        setSelfieKey(objectKey);
        setSelfieFileName(file.name);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed. Please try again.');
    } finally {
      setUploading(null);
    }
  };

  const handleResubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!idDocumentKey) return setError('Please upload your Government ID photo.');
    if (!selfieKey) return setError('Please upload a live selfie.');
    setSubmitting(true);
    try {
      const res = await resubmitKyc({
        idDocumentType: idType,
        idDocumentKey,
        selfieKey,
      });
      if (res.ok) {
        setResubmitOpen(false);
        setIdDocumentKey('');
        setIdFileName('');
        setSelfieKey('');
        setSelfieFileName('');
      } else {
        setError(res.error ?? 'Failed to resubmit KYC.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="px-4 pt-4 pb-6 space-y-4">
      <div className="mingle-panel-pink rounded-3xl p-5 text-center">
        {isVerified ? (
          <CheckCircle2 size={54} className="text-[#22C55E] mx-auto mb-2" />
        ) : isRejected ? (
          <AlertTriangle size={54} className="text-rose-400 mx-auto mb-2" />
        ) : (
          <Clock size={54} className="text-[#FFC928] mx-auto mb-2" />
        )}
        <h1 className="text-xl font-bold text-white">
          {isVerified
            ? '18+ Identity Verified'
            : isRejected
              ? 'Verification Rejected'
              : isReverify
                ? 'Re-verification Required'
                : 'Verification Pending'}
        </h1>
        <p className="text-xs text-[#D9C9D0] mt-1.5 leading-relaxed">
          {isVerified
            ? 'Your age (18+), selfie, and government ID have been approved. You have full access to voice calls, video calls, live rooms, and creator earnings.'
            : isRejected
              ? 'Your profile verification was rejected by the admin team. Please review the reason below.'
              : isReverify
                ? 'The admin team requested re-verification of your KYC details. Please check the reason below and resubmit.'
                : 'Your 18+ ID & selfie submission is pending review. Calls, live streaming, and withdrawals remain locked until verified.'}
        </p>

        {!isVerified && ver?.reviewReason ? (
          <div className="mt-4 rounded-2xl bg-[#2E071D]/90 border border-[#FF4D97]/50 p-3.5 text-left">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFE36B]">
              Admin Review Reason
            </p>
            <p className="text-xs text-white mt-1 leading-relaxed">{ver.reviewReason}</p>
          </div>
        ) : null}

        {!isVerified && (isRejected || isReverify) && !resubmitOpen && (
          <div className="mt-5">
            <GlowButton
              variant="pink"
              fullWidth
              onClick={() => setResubmitOpen(true)}
            >
              <ShieldCheck size={17} /> Resubmit 18+ KYC Documents
            </GlowButton>
          </div>
        )}

        {!isVerified && (isRejected || isReverify) && resubmitOpen && (
          <form onSubmit={handleResubmit} className="mt-5 space-y-3 text-left">
            <input
              ref={idInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleUploadKyc(f, 'id');
                e.target.value = '';
              }}
              className="hidden"
            />
            <input
              ref={selfieInputRef}
              type="file"
              accept="image/*"
              capture="user"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void handleUploadKyc(f, 'selfie');
                e.target.value = '';
              }}
              className="hidden"
            />

            <div>
              <label className="block text-[11px] font-semibold text-[#FFE36B] mb-1">
                Government ID Type
              </label>
              <select
                value={idType}
                onChange={(e) =>
                  setIdType(e.target.value as 'aadhaar' | 'pan' | 'passport' | 'driving_license')
                }
                className="w-full rounded-xl bg-[#1A050E] border border-[#8A1A4C] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FF3D8B]"
              >
                <option value="aadhaar">Aadhaar Card</option>
                <option value="pan">PAN Card</option>
                <option value="passport">Passport</option>
                <option value="driving_license">Driving License</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={uploading !== null}
                onClick={() => idInputRef.current?.click()}
                className="py-2.5 px-3 rounded-xl bg-[#1A050E] border border-[#FF3D8B]/70 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <FileCheck size={14} className="text-[#FF8DC0]" />
                {uploading === 'id'
                  ? 'Uploading...'
                  : idDocumentKey
                    ? 'ID Uploaded ✓'
                    : 'Upload ID'}
              </button>
              <button
                type="button"
                disabled={uploading !== null}
                onClick={() => selfieInputRef.current?.click()}
                className="py-2.5 px-3 rounded-xl bg-[#1A050E] border border-[#FFC928]/70 text-xs font-semibold text-[#FFE36B] flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Camera size={14} />
                {uploading === 'selfie'
                  ? 'Uploading...'
                  : selfieKey
                    ? 'Selfie Ready ✓'
                    : 'Upload Selfie'}
              </button>
            </div>

            {(idFileName || selfieFileName) && (
              <p className="text-[10.5px] text-[#4ADE80] truncate">
                {idFileName ? `ID: ${idFileName}` : ''}{' '}
                {selfieFileName ? `• Selfie: ${selfieFileName}` : ''}
              </p>
            )}

            {error && (
              <p className="text-xs text-[#FF8A8E] bg-[#3A0C12] border border-[#E5383B] rounded-xl py-2 px-3">
                {error}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setResubmitOpen(false)}
                className="py-2.5 rounded-full bg-white/10 text-xs font-semibold text-white cursor-pointer"
              >
                Cancel
              </button>
              <GlowButton
                type="submit"
                variant="pink"
                fullWidth
                disabled={submitting || uploading !== null}
              >
                {submitting ? 'Submitting...' : 'Submit KYC'}
              </GlowButton>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export const SettingsScreen: React.FC = () => {
  const {
    state,
    updateUserProfile,
    navigate,
    openLegalDoc,
    deleteAccount,
  } = useApp();
  const user = state.currentUser!;
  const notifEnabled = user.pushNotificationsEnabled ?? true;
  const [confirmDelete, setConfirmDelete] = useState(false);

  return (
    <div className="px-3.5 pt-3 pb-6 space-y-3">
      <h1 className="text-lg font-bold text-white">Settings &amp; Privacy</h1>

      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl divide-y divide-[#8A1A4C]/45">
        <div className="p-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <MapPin size={18} className="text-[#FF4D97]" />
            <div>
              <p className="text-xs font-bold text-white">Share Approximate Distance</p>
              <p className="text-[10px] text-[#D9C9D0]">Never exposes exact location</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              updateUserProfile({ shareLocationOptIn: !user.shareLocationOptIn })
            }
            className={`w-11 h-6 rounded-full p-0.5 flex items-center cursor-pointer ${
              user.shareLocationOptIn ? 'bg-[#22C55E] justify-end' : 'bg-[#4A142B] justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white" />
          </button>
        </div>

        <div className="p-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Bell size={18} className="text-[#FFC928]" />
            <div>
              <p className="text-xs font-bold text-white">Push Notifications</p>
              <p className="text-[10px] text-[#D9C9D0]">Calls, live rooms &amp; messages</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => updateUserProfile({ pushNotificationsEnabled: !notifEnabled })}
            className={`w-11 h-6 rounded-full p-0.5 flex items-center cursor-pointer ${
              notifEnabled ? 'bg-[#22C55E] justify-end' : 'bg-[#4A142B] justify-start'
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-white" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => navigate('verification_status')}
          className="w-full p-3.5 flex items-center justify-between text-left cursor-pointer"
        >
          <span className="flex items-center gap-2.5 text-xs font-semibold text-white">
            <ShieldCheck size={18} className="text-[#4ADE80]" /> 18+ Verification Status
          </span>
          <ChevronRight size={16} className="text-[#D9C9D0]" />
        </button>

        <button
          type="button"
          onClick={() => navigate('forgot_password')}
          className="w-full p-3.5 flex items-center justify-between text-left cursor-pointer"
        >
          <span className="flex items-center gap-2.5 text-xs font-semibold text-white">
            <Lock size={18} className="text-[#FFC928]" /> Change Password
          </span>
          <ChevronRight size={16} className="text-[#D9C9D0]" />
        </button>
      </div>

      {/* Policies */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl divide-y divide-[#8A1A4C]/45">
        {(
          [
            ['terms', 'Terms & Conditions'],
            ['privacy', 'Privacy Policy'],
            ['guidelines', '18+ Community Guidelines'],
            ['about', 'About Mingle'],
          ] as const
        ).map(([doc, label]) => (
          <button
            key={doc}
            type="button"
            onClick={() => openLegalDoc(doc)}
            className="w-full p-3.5 flex items-center justify-between text-left cursor-pointer"
          >
            <span className="flex items-center gap-2.5 text-xs font-semibold text-white">
              <FileText size={16} className="text-[#FF8DC0]" /> {label}
            </span>
            <ChevronRight size={16} className="text-[#D9C9D0]" />
          </button>
        ))}
      </div>

      {/* Delete Account */}
      <div className="pt-2">
        {!confirmDelete ? (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="w-full py-3 rounded-2xl bg-[#2E0A10] border border-[#E5383B]/70 text-xs font-bold text-[#FF8A8E] flex items-center justify-center gap-2 cursor-pointer"
          >
            <Trash2 size={15} /> Delete Account
          </button>
        ) : (
          <div className="rounded-2xl bg-[#3A0C12] border border-[#E5383B] p-4 space-y-2.5 text-center">
            <p className="text-xs font-semibold text-white">
              Permanently delete your account and clear saved data?
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                className="py-2 rounded-full bg-white/10 text-xs font-semibold text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={deleteAccount}
                className="py-2 rounded-full bg-[#E5383B] text-xs font-bold text-white cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const HelpSupportScreen: React.FC = () => {
  const { state, submitSupportTicket, showToast } = useApp();
  const [category, setCategory] = useState<'Coins & Billing' | 'Account & KYC' | 'Safety & Report' | 'Technical' | 'Other'>('Coins & Billing');
  const [subject, setSubject] = useState('');
  const [msg, setMsg] = useState('');

  const handleSubmit = () => {
    if (!subject.trim() || !msg.trim()) {
      showToast('Please enter both a subject and message', 'pink');
      return;
    }
    submitSupportTicket({
      category,
      subject: subject.trim(),
      message: msg.trim(),
    });
    setSubject('');
    setMsg('');
  };

  return (
    <div className="px-3.5 pt-3 pb-6 space-y-3.5">
      <h1 className="text-lg font-bold text-white flex items-center gap-2">
        <Headphones size={18} className="text-[#FFC928]" /> Help &amp; Support
      </h1>
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4 space-y-2.5 text-xs text-[#E6D6DD]">
        <p className="font-bold text-white">Safety &amp; 24/7 Support Policy</p>
        <p>
          Mingle is strictly an 18+ social platform with verified members, encrypted private spaces, and 24/7 moderation. Submit a support ticket below for billing, KYC, or safety help.
        </p>
      </div>
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4 space-y-3">
        <p className="text-sm font-bold text-white">Raise a Support Ticket</p>
        <div className="flex flex-wrap gap-1.5">
          {(['Coins & Billing', 'Account & KYC', 'Safety & Report', 'Technical', 'Other'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                category === cat
                  ? 'bg-[#FF1469] text-white border-[#FF6B9D]'
                  : 'bg-[#1A050E] text-[#D9C9D0] border-[#661238]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Ticket subject (e.g. Coins not credited)"
          className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FF1469]"
        />
        <textarea
          rows={3}
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
          placeholder="Describe your question or issue..."
          className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C] p-3 text-xs text-white focus:outline-none focus:border-[#FF1469]"
        />
        <GlowButton variant="pink" fullWidth onClick={handleSubmit}>
          Submit Support Ticket
        </GlowButton>
      </div>

      {state.supportTickets.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-[#FFC928] uppercase tracking-wider px-1">
            My Support Tickets ({state.supportTickets.length})
          </p>
          {state.supportTickets.map((t) => (
            <div
              key={t.id}
              className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-3.5 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#FF8BB3]">{t.category}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    t.status === 'resolved' || t.status === 'closed'
                      ? 'bg-[#10B981]/20 text-[#34D399] border border-[#10B981]/40'
                      : t.status === 'in_progress'
                        ? 'bg-[#FFC928]/20 text-[#FFC928] border border-[#FFC928]/40'
                        : 'bg-[#FF1469]/20 text-[#FF6B9D] border border-[#FF1469]/40'
                  }`}
                >
                  {t.status.replace('_', ' ')}
                </span>
              </div>
              <p className="text-xs font-bold text-white">{t.subject}</p>
              <p className="text-[11px] text-[#E6D6DD]">{t.message}</p>
              {t.adminReply && (
                <div className="mt-2 rounded-xl bg-[#13030A]/80 border border-[#661238] p-2.5 text-[11px] text-[#34D399]">
                  <span className="font-bold">Support Reply:</span> {t.adminReply}
                </div>
              )}
              <p className="text-[10px] text-[#9E8892]">{t.createdAt}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const BankDetailsScreen: React.FC = () => {
  const { state, updateCreatorBankDetails, goBack } = useApp();
  const uid = state.currentUser?.id;
  const creator = state.creators.find((c) => c.userId === uid);
  const [accountHolderName, setAccountHolderName] = useState(
    (creator as { accountHolderName?: string } | undefined)?.accountHolderName ?? state.currentUser?.fullName ?? '',
  );
  const [upiId, setUpiId] = useState((creator as { upiId?: string } | undefined)?.upiId ?? '');
  const [bankAccountNumber, setBankAccountNumber] = useState(
    (creator as { bankAccountNumber?: string } | undefined)?.bankAccountNumber ?? '',
  );
  const [ifscCode, setIfscCode] = useState((creator as { ifscCode?: string } | undefined)?.ifscCode ?? '');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateCreatorBankDetails({
      accountHolderName: accountHolderName.trim() || undefined,
      upiId: upiId.trim() || undefined,
      bankAccountNumber: bankAccountNumber.trim() || undefined,
      ifscCode: ifscCode.trim().toUpperCase() || undefined,
    });
    goBack();
  };

  return (
    <form onSubmit={handleSave} className="px-4 pt-3 pb-6 space-y-3.5">
      <div className="mingle-banner-silk light-streak-top light-streak-bottom rounded-2xl p-4">
        <h1 className="text-base font-bold text-white">Bank &amp; UPI Payout Details</h1>
        <p className="text-[11px] text-[#E6D6DD] mt-0.5">
          Save your verified payout destination for faster creator withdrawals.
        </p>
      </div>
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4 space-y-3">
        <label className="block text-xs text-[#D9C9D0]">
          Account Holder Name
          <input
            value={accountHolderName}
            onChange={(e) => setAccountHolderName(e.target.value)}
            placeholder="Full legal name"
            className="mt-1 w-full h-11 rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 text-sm text-white"
          />
        </label>
        <label className="block text-xs text-[#D9C9D0]">
          UPI ID (Optional)
          <input
            value={upiId}
            onChange={(e) => setUpiId(e.target.value)}
            placeholder="name@okaxis"
            className="mt-1 w-full h-11 rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 text-sm text-white"
          />
        </label>
        <label className="block text-xs text-[#D9C9D0]">
          Bank Account Number (Optional)
          <input
            value={bankAccountNumber}
            onChange={(e) => setBankAccountNumber(e.target.value)}
            placeholder="Account number"
            className="mt-1 w-full h-11 rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 text-sm text-white"
          />
        </label>
        <label className="block text-xs text-[#D9C9D0]">
          IFSC Code (Optional)
          <input
            value={ifscCode}
            onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
            placeholder="HDFC0001234"
            className="mt-1 w-full h-11 rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 text-sm text-white uppercase"
          />
        </label>
      </div>
      <GlowButton type="submit" variant="pink" size="lg" fullWidth>
        Save Payout Details
      </GlowButton>
    </form>
  );
};

export const LegalDocScreen: React.FC = () => {
  const { state, legalDocType } = useApp();
  const fallback: Record<typeof legalDocType, { title: string; points: string[] }> = {
    about: {
      title: 'About Mingle',
      points: [
        'Mingle (Meet • Talk • Connect) is an 18+ social community for live streaming, private chat, voice calls, video calls, and creator gifting.',
        'All members and creators complete 18+ age & identity verification prior to calling, streaming, or withdrawing earnings.',
      ],
    },
    terms: {
      title: 'Terms & Conditions',
      points: [
        'Users must be 18 years or older with valid identity verification.',
        'Access to creator calls, chats, and live streams is governed by active subscription plans and platform rules.',
      ],
    },
    privacy: {
      title: 'Privacy Policy',
      points: [
        'Exact GPS coordinates are never exposed to other users. Approximate distance is displayed only when enabled.',
        'Identity verification documents are encrypted and used solely for 18+ age and safety verification.',
      ],
    },
    guidelines: {
      title: '18+ Community Guidelines',
      points: [
        'Zero tolerance for harassment, underage accounts, or non-consensual behavior.',
        'Female creators have instant Report and Block controls across chats, calls, and meet-up requests.',
      ],
    },
  };

  const doc = state.legalDocs?.[legalDocType] ?? fallback[legalDocType];
  return (
    <div className="px-4 pt-4 pb-6 space-y-3">
      <h1 className="text-xl font-bold italic gold-text-gradient">{doc.title}</h1>
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4 space-y-3">
        {doc.points.map((p) => (
          <p key={p} className="text-xs text-[#F1DDE6] leading-relaxed">
            • {p}
          </p>
        ))}
      </div>
    </div>
  );
};
