import React, { useState } from 'react';
import { AlertTriangle, Save, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  Block,
  Booking,
  FemaleProfile,
  Gift,
  LiveSession,
  Payout,
  Plan,
  PlanTier,
  PresenceStatus,
  Report,
  Transaction,
  User,
  UserRole,
  Verification,
  VerificationStatus,
} from '../../models/types';
import { resolvePortrait } from '../../repository/mingleRepository';
import { AdminDetailSection } from './AdminDetailView';

const PORTRAIT_PRESETS = ['ananya', 'priya', 'sneha', 'divya', 'megha', 'rahul'] as const;

interface AdminCrudModalProps {
  section: AdminDetailSection;
  mode: 'create' | 'edit';
  initialRecord?: unknown;
  onClose: () => void;
}

const inputCls =
  'w-full h-10 rounded-lg bg-white border border-slate-300 px-3 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#E11D64] focus:ring-2 focus:ring-rose-100';
const textareaCls =
  'w-full rounded-lg bg-white border border-slate-300 p-3 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#E11D64] focus:ring-2 focus:ring-rose-100';
const labelCls = 'block text-[11px] font-medium text-slate-600 mb-1';

export const AdminCrudModal: React.FC<AdminCrudModalProps> = ({
  section,
  mode,
  initialRecord,
  onClose,
}) => {
  const {
    state,
    adminUpsertUser,
    adminUpsertCreator,
    adminUpsertVerification,
    adminUpsertLiveSession,
    adminUpsertBooking,
    adminUpsertTransaction,
    adminUpsertPayout,
    adminUpsertPlan,
    adminUpsertGift,
    adminUpsertReport,
    adminUpsertBlock,
  } = useApp();

  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState<Record<string, string | number | boolean>>(
    (): Record<string, string | number | boolean> => {
      const rec = initialRecord as Record<string, unknown> | undefined;
      if (section === 'users') {
        const u = rec as User | undefined;
        return {
          id: u?.id ?? `u_${Date.now()}`,
          fullName: u?.fullName ?? '',
          handle: u?.handle ?? '@newuser',
          email: u?.email ?? '',
          role: u?.role ?? 'male',
          age: u?.age ?? 24,
          dateOfBirth: u?.dateOfBirth ?? '2002-05-15',
          city: u?.city ?? 'Hyderabad',
          verificationStatus: u?.verificationStatus ?? 'pending',
          planTier: u?.planTier ?? 'free',
          bio: u?.bio ?? '',
          avatarKey: 'rahul',
          avatarUrl: u?.avatar ?? resolvePortrait('rahul'),
          shareLocationOptIn: u?.shareLocationOptIn ?? false,
        };
      }
      if (section === 'creators') {
        const c = rec as FemaleProfile | undefined;
        return {
          id: c?.id ?? `c_${Date.now()}`,
          userId: c?.userId ?? `u_c_${Date.now()}`,
          name: c?.name ?? '',
          handle: c?.handle ?? '@creator',
          age: c?.age ?? 24,
          status: c?.status ?? 'online',
          city: c?.city ?? 'Mumbai',
          approxDistanceKm: c?.approxDistanceKm ?? 2.5,
          verified: c?.verified ?? true,
          isLiveHost: c?.isLiveHost ?? true,
          voiceCallCoinsPerMin: c?.voiceCallCoinsPerMin ?? 25,
          videoCallCoinsPerMin: c?.videoCallCoinsPerMin ?? 45,
          videoSessionPriceInr: c?.videoSessionPriceInr ?? 2999,
          languages: c?.languages?.join(', ') ?? 'English, Hindi',
          interests: c?.interests?.join(', ') ?? 'Music, Chat, Movies',
          aboutMe: c?.aboutMe ?? 'Friendly creator hosting online chats & live sessions.',
          avatarKey: 'ananya',
          avatarUrl: c?.avatar ?? resolvePortrait('ananya'),
        };
      }
      if (section === 'verifications') {
        const v = rec as Verification | undefined;
        return {
          id: v?.id ?? `ver_${Date.now()}`,
          userId: v?.userId ?? state.registeredUsers[0]?.id ?? 'u_rahul',
          dateOfBirth: v?.dateOfBirth ?? '2001-08-12',
          idDocumentType: v?.idDocumentType ?? 'aadhaar',
          status: v?.status ?? 'pending',
          ageVerified: v?.ageVerified ?? true,
          idDocumentUploaded: v?.idDocumentUploaded ?? true,
          selfieUploaded: v?.selfieUploaded ?? true,
        };
      }
      if (section === 'live_streams') {
        const ls = rec as LiveSession | undefined;
        return {
          id: ls?.id ?? `ls_${Date.now()}`,
          hostId: ls?.hostId ?? state.creators[0]?.id ?? 'c_ananya',
          hostName: ls?.hostName ?? state.creators[0]?.name ?? 'Ananya',
          hostAvatar: ls?.hostAvatar ?? state.creators[0]?.avatar ?? resolvePortrait('ananya'),
          title: ls?.title ?? '',
          category: ls?.category ?? 'Trending',
          topicTags: ls?.topicTags?.join(', ') ?? 'Music, Chat',
          viewersCount: ls?.viewersCount ?? 120,
          giftsCount: ls?.giftsCount ?? 15,
          earningsInr: ls?.earningsInr ?? 850,
          durationLabel: ls?.durationLabel ?? '25:00',
          isLive: ls?.isLive ?? true,
          isPrivateRoom: ls?.isPrivateRoom ?? false,
        };
      }
      if (section === 'bookings') {
        const bk = rec as Booking | undefined;
        return {
          id: bk?.id ?? `bk_${Date.now()}`,
          memberId: bk?.memberId ?? 'u_rahul',
          memberName: bk?.memberName ?? 'Rahul Sharma',
          creatorId: bk?.creatorId ?? 'c_ananya',
          creatorName: bk?.creatorName ?? 'Ananya',
          sessionType: bk?.sessionType ?? 'Video Call',
          dateLabel: bk?.dateLabel ?? 'Today',
          timeLabel: bk?.timeLabel ?? '8:30 PM',
          durationMins: bk?.durationMins ?? 30,
          priceInr: bk?.priceInr ?? 2999,
          status: bk?.status ?? 'requested',
        };
      }
      if (section === 'transactions') {
        const tx = rec as (Transaction & { _ledger?: 'creator' | 'member' }) | undefined;
        return {
          id: tx?.id ?? `tx_${Date.now()}`,
          ledger: tx?._ledger ?? 'creator',
          userId: tx?.userId ?? 'u_priya',
          direction: tx?.direction ?? 'credit',
          category: tx?.category ?? 'video_call',
          title: tx?.title ?? '',
          details: tx?.details ?? '',
          amountInr: tx?.amountInr ?? 500,
          coins: tx?.coins ?? 0,
          counterpartyName: tx?.counterpartyName ?? 'Rahul Sharma',
          dateLabel: tx?.dateLabel ?? '22 Dec, 9:30 PM',
        };
      }
      if (section === 'payouts') {
        const po = rec as Payout | undefined;
        return {
          id: po?.id ?? `po_${Date.now()}`,
          creatorId: po?.creatorId ?? 'u_priya',
          amountInr: po?.amountInr ?? 2500,
          method: po?.method ?? 'UPI',
          destination: po?.destination ?? 'priya@okicici',
          status: po?.status ?? 'processing',
          dateLabel: po?.dateLabel ?? '22 Dec, 2026',
        };
      }
      if (section === 'plans') {
        const pl = rec as Plan | undefined;
        return {
          id: pl?.id ?? 'basic',
          name: pl?.name ?? '',
          priceInr: pl?.priceInr ?? 499,
          durationDays: pl?.durationDays ?? 7,
          durationLabel: pl?.durationLabel ?? '7 Days',
          popular: pl?.popular ?? false,
          icon: pl?.icon ?? 'diamond',
          ctaLabel: pl?.ctaLabel ?? 'Subscribe',
          features: pl?.features?.join('\n') ?? 'Private Online Rooms\nPriority Chat Support',
        };
      }
      if (section === 'gifts') {
        const g = rec as Gift | undefined;
        return {
          id: g?.id ?? `g_${Date.now()}`,
          name: g?.name ?? '',
          emoji: g?.emoji ?? '🌹',
          coins: g?.coins ?? 50,
          inrValue: g?.inrValue ?? 80,
          accentColor: g?.accentColor ?? '#FF1469',
        };
      }
      if (section === 'reports') {
        const r = rec as Report | undefined;
        return {
          id: r?.id ?? `rep_${Date.now()}`,
          reporterId: r?.reporterId ?? 'u_rahul',
          targetUserId: r?.targetUserId ?? 'u_kiran',
          targetName: r?.targetName ?? '',
          context: r?.context ?? 'chat',
          reason: r?.reason ?? 'Inappropriate messages',
          details: r?.details ?? '',
          status: r?.status ?? 'open',
          resolutionNote: r?.resolutionNote ?? '',
        };
      }
      const b = rec as Block | undefined;
      return {
        id: b?.id ?? `blk_${Date.now()}`,
        blockerId: b?.blockerId ?? 'admin_safety',
        blockedUserId: b?.blockedUserId ?? `u_blk_${Date.now()}`,
        blockedUserName: b?.blockedUserName ?? '',
        reason: b?.reason ?? 'Community guidelines violation',
      };
    }
  );

  const setField = (key: string, value: string | number | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const isNew = mode === 'create';

    if (section === 'users') {
      if (!String(form.fullName).trim() || !String(form.email).trim()) {
        setError('Full name and email are required.');
        return;
      }
      if (Number(form.age) < 18) {
        setError('Users must be at least 18 years old.');
        return;
      }
      const prev = initialRecord as User | undefined;
      const verStatus = form.verificationStatus as VerificationStatus;
      adminUpsertUser(
        {
          id: String(form.id),
          role: form.role as UserRole,
          fullName: String(form.fullName).trim(),
          handle: String(form.handle).startsWith('@')
            ? String(form.handle).trim()
            : `@${String(form.handle).trim()}`,
          email: String(form.email).trim(),
          age: Number(form.age),
          dateOfBirth: String(form.dateOfBirth),
          avatar: isNew
            ? resolvePortrait(String(form.avatarKey))
            : String(form.avatarUrl || resolvePortrait(String(form.avatarKey))),
          city: String(form.city).trim() || 'Hyderabad',
          shareLocationOptIn: Boolean(form.shareLocationOptIn),
          verified: verStatus === 'verified',
          verificationStatus: verStatus,
          planTier: form.planTier as PlanTier,
          bio: String(form.bio),
          followersCount: prev?.followersCount ?? 0,
          followingCount: prev?.followingCount ?? 0,
          likesCount: prev?.likesCount ?? 0,
          createdAt: prev?.createdAt ?? new Date().toISOString(),
        },
        isNew
      );
      onClose();
      return;
    }

    if (section === 'creators') {
      if (!String(form.name).trim()) {
        setError('Creator display name is required.');
        return;
      }
      if (Number(form.age) < 18) {
        setError('Creators must be at least 18 years old.');
        return;
      }
      const prev = initialRecord as FemaleProfile | undefined;
      const avatar = isNew
        ? resolvePortrait(String(form.avatarKey))
        : String(form.avatarUrl || resolvePortrait(String(form.avatarKey)));
      adminUpsertCreator(
        {
          id: String(form.id),
          userId: String(form.userId),
          name: String(form.name).trim(),
          handle: String(form.handle).startsWith('@')
            ? String(form.handle).trim()
            : `@${String(form.handle).trim()}`,
          age: Number(form.age),
          avatar,
          status: form.status as PresenceStatus,
          isNew: prev?.isNew ?? isNew,
          verified: Boolean(form.verified),
          isLiveHost: Boolean(form.isLiveHost),
          city: String(form.city).trim() || 'Mumbai',
          approxDistanceKm: Number(form.approxDistanceKm) || 2.0,
          locationOptIn: prev?.locationOptIn ?? true,
          rating: prev?.rating ?? 4.8,
          ratingsCount: prev?.ratingsCount ?? 120,
          followersCount: prev?.followersCount ?? 500,
          followingCount: prev?.followingCount ?? 42,
          likesCount: prev?.likesCount ?? 950,
          aboutMe: String(form.aboutMe),
          height: prev?.height ?? "5'5\"",
          bodyType: prev?.bodyType ?? 'Fit',
          languages: String(form.languages)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          interests: String(form.interests)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          photos: prev?.photos ?? [
            {
              id: `${String(form.id)}_m0`,
              ownerId: String(form.userId),
              type: 'photo',
              url: avatar,
              locked: false,
              caption: 'Profile Portrait',
              createdAt: new Date().toISOString(),
            },
          ],
          privateRoomCoinsPerMin: prev?.privateRoomCoinsPerMin ?? 60,
          videoCallCoinsPerMin: Number(form.videoCallCoinsPerMin) || 45,
          voiceCallCoinsPerMin: Number(form.voiceCallCoinsPerMin) || 25,
          videoSessionPriceInr: Number(form.videoSessionPriceInr) || 2999,
          fanRoomActivated: prev?.fanRoomActivated ?? true,
          topicTags: prev?.topicTags ?? ['Chat', 'Music'],
          currentViewers: prev?.currentViewers ?? 0,
        },
        isNew
      );
      onClose();
      return;
    }

    if (section === 'verifications') {
      const prev = initialRecord as Verification | undefined;
      const status = form.status as VerificationStatus;
      adminUpsertVerification({
        id: String(form.id),
        userId: String(form.userId),
        ageVerified: Boolean(form.ageVerified),
        dateOfBirth: String(form.dateOfBirth),
        idDocumentType: form.idDocumentType as Verification['idDocumentType'],
        idDocumentUploaded: Boolean(form.idDocumentUploaded),
        selfieUploaded: Boolean(form.selfieUploaded),
        status,
        submittedAt: prev?.submittedAt ?? new Date().toISOString(),
        reviewedAt: status !== 'pending' ? new Date().toISOString() : undefined,
      });
      onClose();
      return;
    }

    if (section === 'live_streams') {
      if (!String(form.title).trim()) {
        setError('Live stream title is required.');
        return;
      }
      const prev = initialRecord as LiveSession | undefined;
      const host = state.creators.find((c) => c.id === String(form.hostId));
      adminUpsertLiveSession(
        {
          id: String(form.id),
          hostId: String(form.hostId),
          hostName: host?.name ?? String(form.hostName),
          hostAvatar: host?.avatar ?? String(form.hostAvatar),
          verified: host?.verified ?? true,
          title: String(form.title).trim(),
          topicTags: String(form.topicTags)
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          viewersCount: Number(form.viewersCount) || 0,
          giftsCount: Number(form.giftsCount) || 0,
          earningsInr: Number(form.earningsInr) || 0,
          durationLabel: String(form.durationLabel) || '15:00',
          startedAtLabel: prev?.startedAtLabel ?? 'Live Now',
          isLive: Boolean(form.isLive),
          isPrivateRoom: Boolean(form.isPrivateRoom),
          coinsPerMin: Boolean(form.isPrivateRoom) ? 50 : undefined,
          category: form.category as LiveSession['category'],
        },
        isNew
      );
      onClose();
      return;
    }

    if (section === 'bookings') {
      const prev = initialRecord as Booking | undefined;
      const member = state.registeredUsers.find((u) => u.id === String(form.memberId));
      const creator = state.creators.find((c) => c.id === String(form.creatorId));
      adminUpsertBooking(
        {
          id: String(form.id),
          memberId: String(form.memberId),
          memberName: member?.fullName ?? String(form.memberName),
          memberAvatar: member?.avatar ?? prev?.memberAvatar ?? resolvePortrait('rahul'),
          memberVerified: member?.verified ?? true,
          creatorId: String(form.creatorId),
          creatorName: creator?.name ?? String(form.creatorName),
          creatorAvatar: creator?.avatar ?? prev?.creatorAvatar ?? resolvePortrait('ananya'),
          sessionType: form.sessionType as Booking['sessionType'],
          dateLabel: String(form.dateLabel) || 'Today',
          timeLabel: String(form.timeLabel) || '8:00 PM',
          durationMins: Number(form.durationMins) || 30,
          priceInr: Number(form.priceInr) || 1999,
          status: form.status as Booking['status'],
          createdAt: prev?.createdAt ?? new Date().toISOString(),
        },
        isNew
      );
      onClose();
      return;
    }

    if (section === 'transactions') {
      if (!String(form.title).trim()) {
        setError('Transaction title is required.');
        return;
      }
      const prev = initialRecord as Transaction | undefined;
      const ledger = (form.ledger === 'member' ? 'member' : 'creator') as 'creator' | 'member';
      adminUpsertTransaction(
        {
          id: String(form.id),
          userId: String(form.userId),
          direction: form.direction as 'credit' | 'debit',
          category: form.category as Transaction['category'],
          title: String(form.title).trim(),
          details: String(form.details).trim() || 'Admin ledger entry',
          amountInr: Number(form.amountInr) || 0,
          coins: Number(form.coins) || undefined,
          counterpartyName: String(form.counterpartyName).trim() || undefined,
          createdAt: prev?.createdAt ?? new Date().toISOString(),
          dateLabel: String(form.dateLabel) || '22 Dec, 2026',
        },
        ledger,
        isNew
      );
      onClose();
      return;
    }

    if (section === 'payouts') {
      if (Number(form.amountInr) < 100 || !String(form.destination).trim()) {
        setError('Amount (min ₹100) and destination are required.');
        return;
      }
      const prev = initialRecord as Payout | undefined;
      adminUpsertPayout(
        {
          id: String(form.id),
          creatorId: String(form.creatorId),
          amountInr: Number(form.amountInr),
          method: form.method as Payout['method'],
          destination: String(form.destination).trim(),
          status: form.status as Payout['status'],
          createdAt: prev?.createdAt ?? new Date().toISOString(),
          dateLabel: String(form.dateLabel) || '22 Dec, 2026',
        },
        isNew
      );
      onClose();
      return;
    }

    if (section === 'plans') {
      if (!String(form.name).trim()) {
        setError('Plan name is required.');
        return;
      }
      adminUpsertPlan(
        {
          id: form.id as PlanTier,
          name: String(form.name).trim(),
          priceInr: Number(form.priceInr) || 499,
          durationDays: Number(form.durationDays) || 7,
          durationLabel: String(form.durationLabel).trim() || `${form.durationDays} Days`,
          popular: Boolean(form.popular),
          icon: form.icon as 'diamond' | 'crown',
          ctaLabel: String(form.ctaLabel).trim() || 'Subscribe',
          features: String(form.features)
            .split('\n')
            .map((f) => f.trim())
            .filter(Boolean),
        },
        isNew
      );
      onClose();
      return;
    }

    if (section === 'gifts') {
      if (!String(form.name).trim() || Number(form.coins) <= 0) {
        setError('Gift name and positive coin cost are required.');
        return;
      }
      adminUpsertGift(
        {
          id: String(form.id),
          name: String(form.name).trim(),
          emoji: String(form.emoji).trim() || '🎁',
          coins: Number(form.coins),
          inrValue: Number(form.inrValue) || Math.round(Number(form.coins) * 1.6),
          accentColor: String(form.accentColor) || '#FF1469',
        },
        isNew
      );
      onClose();
      return;
    }

    if (section === 'reports') {
      if (!String(form.targetName).trim() || !String(form.reason).trim()) {
        setError('Reported user name and reason are required.');
        return;
      }
      const prev = initialRecord as Report | undefined;
      adminUpsertReport(
        {
          id: String(form.id),
          reporterId: String(form.reporterId),
          targetUserId: String(form.targetUserId),
          targetName: String(form.targetName).trim(),
          context: form.context as Report['context'],
          reason: String(form.reason).trim(),
          details: String(form.details).trim(),
          status: form.status as Report['status'],
          resolutionNote: String(form.resolutionNote).trim() || undefined,
          createdAt: prev?.createdAt ?? new Date().toISOString(),
        },
        isNew
      );
      onClose();
      return;
    }

    if (section === 'blocks') {
      if (!String(form.blockedUserName).trim()) {
        setError('Blocked user name is required.');
        return;
      }
      const prev = initialRecord as Block | undefined;
      adminUpsertBlock(
        {
          id: String(form.id),
          blockerId: String(form.blockerId),
          blockedUserId: String(form.blockedUserId),
          blockedUserName: String(form.blockedUserName).trim(),
          blockedUserAvatar: prev?.blockedUserAvatar ?? resolvePortrait('rahul'),
          reason: String(form.reason).trim() || undefined,
          createdAt: prev?.createdAt ?? new Date().toISOString(),
        },
        isNew
      );
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/45 backdrop-blur-xs">
      <div className="w-full max-w-xl max-h-[90dvh] flex flex-col bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2 bg-slate-50/70">
          <h2 className="text-base font-bold text-slate-900">
            {mode === 'create' ? 'Create New Record' : 'Edit Record'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer"
          >
            <X size={17} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          {section === 'users' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelCls}>Full Name *</label>
                <input
                  className={inputCls}
                  value={String(form.fullName)}
                  onChange={(e) => setField('fullName', e.target.value)}
                  placeholder="e.g. Aarav Verma"
                />
              </div>
              <div>
                <label className={labelCls}>Handle *</label>
                <input
                  className={inputCls}
                  value={String(form.handle)}
                  onChange={(e) => setField('handle', e.target.value)}
                  placeholder="@aarav"
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Email *</label>
                <input
                  type="email"
                  className={inputCls}
                  value={String(form.email)}
                  onChange={(e) => setField('email', e.target.value)}
                  placeholder="name@mingle.app"
                />
              </div>
              <div>
                <label className={labelCls}>Role</label>
                <select
                  className={inputCls}
                  value={String(form.role)}
                  onChange={(e) => setField('role', e.target.value)}
                >
                  <option value="male">Male Member</option>
                  <option value="female">Female Creator</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Age (18+)</label>
                <input
                  type="number"
                  min={18}
                  max={99}
                  className={inputCls}
                  value={Number(form.age)}
                  onChange={(e) => setField('age', Number(e.target.value))}
                />
              </div>
              <div>
                <label className={labelCls}>Date of Birth</label>
                <input
                  type="date"
                  className={inputCls}
                  value={String(form.dateOfBirth)}
                  onChange={(e) => setField('dateOfBirth', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>City</label>
                <input
                  className={inputCls}
                  value={String(form.city)}
                  onChange={(e) => setField('city', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>18+ KYC Status</label>
                <select
                  className={inputCls}
                  value={String(form.verificationStatus)}
                  onChange={(e) => setField('verificationStatus', e.target.value)}
                >
                  <option value="pending">Pending</option>
                  <option value="verified">Verified</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Subscription Tier</label>
                <select
                  className={inputCls}
                  value={String(form.planTier)}
                  onChange={(e) => setField('planTier', e.target.value)}
                >
                  <option value="free">Free</option>
                  <option value="basic">Basic</option>
                  <option value="premium">Premium</option>
                  <option value="diamond">Diamond</option>
                </select>
              </div>
              {mode === 'create' && (
                <div className="sm:col-span-2">
                  <label className={labelCls}>Portrait Preset</label>
                  <select
                    className={inputCls}
                    value={String(form.avatarKey)}
                    onChange={(e) => setField('avatarKey', e.target.value)}
                  >
                    {PORTRAIT_PRESETS.map((k) => (
                      <option key={k} value={k}>
                        {k.charAt(0).toUpperCase() + k.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="sm:col-span-2">
                <label className={labelCls}>Bio</label>
                <textarea
                  rows={2}
                  className={textareaCls}
                  value={String(form.bio)}
                  onChange={(e) => setField('bio', e.target.value)}
                />
              </div>
            </div>
          )}

          {section === 'creators' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelCls}>Creator Name *</label>
                <input
                  className={inputCls}
                  value={String(form.name)}
                  onChange={(e) => setField('name', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Handle *</label>
                <input
                  className={inputCls}
                  value={String(form.handle)}
                  onChange={(e) => setField('handle', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Age (18+)</label>
                <input
                  type="number"
                  min={18}
                  className={inputCls}
                  value={Number(form.age)}
                  onChange={(e) => setField('age', Number(e.target.value))}
                />
              </div>
              <div>
                <label className={labelCls}>Presence Status</label>
                <select
                  className={inputCls}
                  value={String(form.status)}
                  onChange={(e) => setField('status', e.target.value)}
                >
                  <option value="online">Online</option>
                  <option value="live">Live</option>
                  <option value="busy">Busy</option>
                  <option value="new">New</option>
                  <option value="offline">Offline</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>City</label>
                <input
                  className={inputCls}
                  value={String(form.city)}
                  onChange={(e) => setField('city', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Video Session Price (₹)</label>
                <input
                  type="number"
                  min={0}
                  className={inputCls}
                  value={Number(form.videoSessionPriceInr)}
                  onChange={(e) => setField('videoSessionPriceInr', Number(e.target.value))}
                />
              </div>
              <div>
                <label className={labelCls}>Voice Coins/Min</label>
                <input
                  type="number"
                  min={1}
                  className={inputCls}
                  value={Number(form.voiceCallCoinsPerMin)}
                  onChange={(e) => setField('voiceCallCoinsPerMin', Number(e.target.value))}
                />
              </div>
              <div>
                <label className={labelCls}>Video Coins/Min</label>
                <input
                  type="number"
                  min={1}
                  className={inputCls}
                  value={Number(form.videoCallCoinsPerMin)}
                  onChange={(e) => setField('videoCallCoinsPerMin', Number(e.target.value))}
                />
              </div>
              <div>
                <label className={labelCls}>Languages (comma separated)</label>
                <input
                  className={inputCls}
                  value={String(form.languages)}
                  onChange={(e) => setField('languages', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Interests (comma separated)</label>
                <input
                  className={inputCls}
                  value={String(form.interests)}
                  onChange={(e) => setField('interests', e.target.value)}
                />
              </div>
              {mode === 'create' && (
                <div className="sm:col-span-2">
                  <label className={labelCls}>Portrait Preset</label>
                  <select
                    className={inputCls}
                    value={String(form.avatarKey)}
                    onChange={(e) => setField('avatarKey', e.target.value)}
                  >
                    {PORTRAIT_PRESETS.filter((k) => k !== 'rahul').map((k) => (
                      <option key={k} value={k}>
                        {k.charAt(0).toUpperCase() + k.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="sm:col-span-2">
                <label className={labelCls}>About Me</label>
                <textarea
                  rows={2}
                  className={textareaCls}
                  value={String(form.aboutMe)}
                  onChange={(e) => setField('aboutMe', e.target.value)}
                />
              </div>
            </div>
          )}

          {section === 'verifications' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className={labelCls}>User Account</label>
                <select
                  className={inputCls}
                  value={String(form.userId)}
                  disabled={mode === 'edit'}
                  onChange={(e) => setField('userId', e.target.value)}
                >
                  {state.registeredUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.fullName} ({u.handle})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Date of Birth</label>
                <input
                  type="date"
                  className={inputCls}
                  value={String(form.dateOfBirth)}
                  onChange={(e) => setField('dateOfBirth', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>ID Document Type</label>
                <select
                  className={inputCls}
                  value={String(form.idDocumentType)}
                  onChange={(e) => setField('idDocumentType', e.target.value)}
                >
                  <option value="aadhaar">Aadhaar</option>
                  <option value="pan">PAN Card</option>
                  <option value="passport">Passport</option>
                  <option value="driving_license">Driving License</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Verification Decision</label>
                <select
                  className={inputCls}
                  value={String(form.status)}
                  onChange={(e) => setField('status', e.target.value)}
                >
                  <option value="pending">Pending Review</option>
                  <option value="verified">Approved / Verified</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>
          )}

          {section === 'live_streams' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <label className={labelCls}>Stream Title *</label>
                <input
                  className={inputCls}
                  value={String(form.title)}
                  onChange={(e) => setField('title', e.target.value)}
                  placeholder="Evening Music & Q&A"
                />
              </div>
              <div>
                <label className={labelCls}>Creator Host</label>
                <select
                  className={inputCls}
                  value={String(form.hostId)}
                  onChange={(e) => setField('hostId', e.target.value)}
                >
                  {state.creators.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.handle})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Category</label>
                <select
                  className={inputCls}
                  value={String(form.category)}
                  onChange={(e) => setField('category', e.target.value)}
                >
                  <option value="Trending">Trending</option>
                  <option value="Popular">Popular</option>
                  <option value="Nearby">Nearby</option>
                  <option value="Following">Following</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Viewers Count</label>
                <input
                  type="number"
                  min={0}
                  className={inputCls}
                  value={Number(form.viewersCount)}
                  onChange={(e) => setField('viewersCount', Number(e.target.value))}
                />
              </div>
              <div>
                <label className={labelCls}>Earnings (₹)</label>
                <input
                  type="number"
                  min={0}
                  className={inputCls}
                  value={Number(form.earningsInr)}
                  onChange={(e) => setField('earningsInr', Number(e.target.value))}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Topics (comma separated)</label>
                <input
                  className={inputCls}
                  value={String(form.topicTags)}
                  onChange={(e) => setField('topicTags', e.target.value)}
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.isLive)}
                  onChange={(e) => setField('isLive', e.target.checked)}
                />
                Currently Live
              </label>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.isPrivateRoom)}
                  onChange={(e) => setField('isPrivateRoom', e.target.checked)}
                />
                Private Fan Room
              </label>
            </div>
          )}

          {section === 'bookings' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelCls}>Member</label>
                <select
                  className={inputCls}
                  value={String(form.memberId)}
                  onChange={(e) => setField('memberId', e.target.value)}
                >
                  {state.registeredUsers
                    .filter((u) => u.role === 'male')
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.fullName}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Creator</label>
                <select
                  className={inputCls}
                  value={String(form.creatorId)}
                  onChange={(e) => setField('creatorId', e.target.value)}
                >
                  {state.creators.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Online Session Type</label>
                <select
                  className={inputCls}
                  value={String(form.sessionType)}
                  onChange={(e) => setField('sessionType', e.target.value)}
                >
                  <option value="Video Call">Video Call</option>
                  <option value="Voice Call">Voice Call</option>
                  <option value="Private Live">Private Live</option>
                  <option value="Group Room">Group Room</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Status</label>
                <select
                  className={inputCls}
                  value={String(form.status)}
                  onChange={(e) => setField('status', e.target.value)}
                >
                  <option value="requested">Requested</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Date Label</label>
                <input
                  className={inputCls}
                  value={String(form.dateLabel)}
                  onChange={(e) => setField('dateLabel', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Time Label</label>
                <input
                  className={inputCls}
                  value={String(form.timeLabel)}
                  onChange={(e) => setField('timeLabel', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Duration (mins)</label>
                <input
                  type="number"
                  min={10}
                  className={inputCls}
                  value={Number(form.durationMins)}
                  onChange={(e) => setField('durationMins', Number(e.target.value))}
                />
              </div>
              <div>
                <label className={labelCls}>Session Fee (₹)</label>
                <input
                  type="number"
                  min={0}
                  className={inputCls}
                  value={Number(form.priceInr)}
                  onChange={(e) => setField('priceInr', Number(e.target.value))}
                />
              </div>
            </div>
          )}

          {section === 'transactions' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelCls}>Ledger</label>
                <select
                  className={inputCls}
                  value={String(form.ledger)}
                  disabled={mode === 'edit'}
                  onChange={(e) => setField('ledger', e.target.value)}
                >
                  <option value="creator">Creator Earnings Ledger</option>
                  <option value="member">Member Wallet Ledger</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Direction</label>
                <select
                  className={inputCls}
                  value={String(form.direction)}
                  onChange={(e) => setField('direction', e.target.value)}
                >
                  <option value="credit">Credit (+)</option>
                  <option value="debit">Debit (-)</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Title *</label>
                <input
                  className={inputCls}
                  value={String(form.title)}
                  onChange={(e) => setField('title', e.target.value)}
                  placeholder="e.g. Private Video Call"
                />
              </div>
              <div>
                <label className={labelCls}>Category</label>
                <select
                  className={inputCls}
                  value={String(form.category)}
                  onChange={(e) => setField('category', e.target.value)}
                >
                  <option value="video_call">Video Call</option>
                  <option value="voice_call">Voice Call</option>
                  <option value="paid_chat">Paid Chat</option>
                  <option value="live_stream">Live Stream</option>
                  <option value="fan_gifts">Fan Gifts</option>
                  <option value="coin_recharge">Coin Recharge</option>
                  <option value="subscription">Subscription</option>
                  <option value="session_booking">Session Booking</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>User ID</label>
                <select
                  className={inputCls}
                  value={String(form.userId)}
                  onChange={(e) => setField('userId', e.target.value)}
                >
                  {state.registeredUsers.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.fullName} ({u.role})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Amount (₹)</label>
                <input
                  type="number"
                  min={0}
                  className={inputCls}
                  value={Number(form.amountInr)}
                  onChange={(e) => setField('amountInr', Number(e.target.value))}
                />
              </div>
              <div>
                <label className={labelCls}>Coins (optional)</label>
                <input
                  type="number"
                  min={0}
                  className={inputCls}
                  value={Number(form.coins)}
                  onChange={(e) => setField('coins', Number(e.target.value))}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Details</label>
                <input
                  className={inputCls}
                  value={String(form.details)}
                  onChange={(e) => setField('details', e.target.value)}
                />
              </div>
            </div>
          )}

          {section === 'payouts' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelCls}>Creator Account</label>
                <select
                  className={inputCls}
                  value={String(form.creatorId)}
                  onChange={(e) => setField('creatorId', e.target.value)}
                >
                  {state.registeredUsers
                    .filter((u) => u.role === 'female')
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.fullName}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Amount (₹) *</label>
                <input
                  type="number"
                  min={100}
                  className={inputCls}
                  value={Number(form.amountInr)}
                  onChange={(e) => setField('amountInr', Number(e.target.value))}
                />
              </div>
              <div>
                <label className={labelCls}>Method</label>
                <select
                  className={inputCls}
                  value={String(form.method)}
                  onChange={(e) => setField('method', e.target.value)}
                >
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Status</label>
                <select
                  className={inputCls}
                  value={String(form.status)}
                  onChange={(e) => setField('status', e.target.value)}
                >
                  <option value="processing">Processing</option>
                  <option value="completed">Completed</option>
                  <option value="failed">Failed</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>UPI ID or Bank Account *</label>
                <input
                  className={inputCls}
                  value={String(form.destination)}
                  onChange={(e) => setField('destination', e.target.value)}
                />
              </div>
            </div>
          )}

          {section === 'plans' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelCls}>Tier Key</label>
                <select
                  className={inputCls}
                  value={String(form.id)}
                  disabled={mode === 'edit'}
                  onChange={(e) => setField('id', e.target.value)}
                >
                  <option value="basic">Basic</option>
                  <option value="premium">Premium</option>
                  <option value="diamond">Diamond</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Display Name *</label>
                <input
                  className={inputCls}
                  value={String(form.name)}
                  onChange={(e) => setField('name', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Price (₹)</label>
                <input
                  type="number"
                  min={0}
                  className={inputCls}
                  value={Number(form.priceInr)}
                  onChange={(e) => setField('priceInr', Number(e.target.value))}
                />
              </div>
              <div>
                <label className={labelCls}>Duration (days)</label>
                <input
                  type="number"
                  min={1}
                  className={inputCls}
                  value={Number(form.durationDays)}
                  onChange={(e) => setField('durationDays', Number(e.target.value))}
                />
              </div>
              <div>
                <label className={labelCls}>Duration Label</label>
                <input
                  className={inputCls}
                  value={String(form.durationLabel)}
                  onChange={(e) => setField('durationLabel', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>CTA Label</label>
                <input
                  className={inputCls}
                  value={String(form.ctaLabel)}
                  onChange={(e) => setField('ctaLabel', e.target.value)}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Features (one per line)</label>
                <textarea
                  rows={4}
                  className={textareaCls}
                  value={String(form.features)}
                  onChange={(e) => setField('features', e.target.value)}
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(form.popular)}
                  onChange={(e) => setField('popular', e.target.checked)}
                />
                Mark as Most Popular
              </label>
            </div>
          )}

          {section === 'gifts' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelCls}>Gift Name *</label>
                <input
                  className={inputCls}
                  value={String(form.name)}
                  onChange={(e) => setField('name', e.target.value)}
                  placeholder="Golden Crown"
                />
              </div>
              <div>
                <label className={labelCls}>Emoji Icon *</label>
                <input
                  className={inputCls}
                  value={String(form.emoji)}
                  onChange={(e) => setField('emoji', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Coin Cost *</label>
                <input
                  type="number"
                  min={1}
                  className={inputCls}
                  value={Number(form.coins)}
                  onChange={(e) => setField('coins', Number(e.target.value))}
                />
              </div>
              <div>
                <label className={labelCls}>Creator Payout (₹)</label>
                <input
                  type="number"
                  min={1}
                  className={inputCls}
                  value={Number(form.inrValue)}
                  onChange={(e) => setField('inrValue', Number(e.target.value))}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Accent Color Hex</label>
                <input
                  className={inputCls}
                  value={String(form.accentColor)}
                  onChange={(e) => setField('accentColor', e.target.value)}
                />
              </div>
            </div>
          )}

          {section === 'reports' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className={labelCls}>Reported User Name *</label>
                <input
                  className={inputCls}
                  value={String(form.targetName)}
                  onChange={(e) => setField('targetName', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Context</label>
                <select
                  className={inputCls}
                  value={String(form.context)}
                  onChange={(e) => setField('context', e.target.value)}
                >
                  <option value="profile">Profile</option>
                  <option value="chat">Chat</option>
                  <option value="call">Call</option>
                  <option value="live">Live Stream</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Reason *</label>
                <input
                  className={inputCls}
                  value={String(form.reason)}
                  onChange={(e) => setField('reason', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Moderation Status</label>
                <select
                  className={inputCls}
                  value={String(form.status)}
                  onChange={(e) => setField('status', e.target.value)}
                >
                  <option value="open">Open</option>
                  <option value="investigating">Investigating</option>
                  <option value="resolved">Resolved</option>
                  <option value="dismissed">Dismissed</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Incident Details</label>
                <textarea
                  rows={2}
                  className={textareaCls}
                  value={String(form.details)}
                  onChange={(e) => setField('details', e.target.value)}
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Admin Resolution Note</label>
                <input
                  className={inputCls}
                  value={String(form.resolutionNote)}
                  onChange={(e) => setField('resolutionNote', e.target.value)}
                />
              </div>
            </div>
          )}

          {section === 'blocks' && (
            <div className="grid grid-cols-1 gap-3.5">
              <div>
                <label className={labelCls}>Blocked User Name *</label>
                <input
                  className={inputCls}
                  value={String(form.blockedUserName)}
                  onChange={(e) => setField('blockedUserName', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Blocked User ID</label>
                <input
                  className={inputCls}
                  value={String(form.blockedUserId)}
                  onChange={(e) => setField('blockedUserId', e.target.value)}
                />
              </div>
              <div>
                <label className={labelCls}>Reason</label>
                <input
                  className={inputCls}
                  value={String(form.reason)}
                  onChange={(e) => setField('reason', e.target.value)}
                />
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E11D64] hover:bg-[#C8004F] text-xs sm:text-sm font-semibold text-white cursor-pointer"
            >
              <Save size={15} />
              {mode === 'create' ? 'Create' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface AdminDeleteDialogProps {
  label: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const AdminDeleteDialog: React.FC<AdminDeleteDialogProps> = ({
  label,
  onConfirm,
  onCancel,
}) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/45 backdrop-blur-xs">
    <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-2xl">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 flex items-center justify-center text-red-600 shrink-0">
          <AlertTriangle size={20} />
        </div>
        <div>
          <h3 className="text-base font-bold text-slate-900">Delete Record?</h3>
          <p className="text-xs text-slate-600 mt-1">
            Are you sure you want to permanently remove{' '}
            <span className="font-semibold text-slate-900">&ldquo;{label}&rdquo;</span>? This
            updates both the admin panel and mobile app immediately.
          </p>
        </div>
      </div>

      <div className="flex items-center justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded-lg bg-white border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-xs font-semibold text-white cursor-pointer"
        >
          Confirm Delete
        </button>
      </div>
    </div>
  </div>
);
