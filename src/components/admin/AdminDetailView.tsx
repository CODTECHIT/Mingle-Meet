import React from 'react';
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  ExternalLink,
  Pencil,
  Radio,
  ShieldAlert,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Transaction } from '../../models/types';
import { formatInr } from '../../utils/earningsMath';
import { SafeImage, VerifiedTick } from '../shared/CommonUI';
import { AdminSectionId, getAdminSectionMeta } from './adminTypes';

export type AdminDetailSection = Exclude<AdminSectionId, 'dashboard'>;

interface AdminDetailViewProps {
  section: AdminDetailSection;
  recordId: string;
  txLedger?: 'creator' | 'member';
  onBack: () => void;
  onEdit: (record: unknown) => void;
  onDelete: (id: string, label: string, ledger?: 'creator' | 'member') => void;
  onNavigateRecord: (section: AdminDetailSection, id: string, ledger?: 'creator' | 'member') => void;
}

const FieldRow: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="bg-slate-50 border border-slate-200/80 rounded-lg px-3.5 py-2.5">
    <div className="text-[11px] text-slate-500 mb-0.5">{label}</div>
    <div className="text-xs sm:text-sm font-medium text-slate-900 break-words">{value}</div>
  </div>
);

export const AdminDetailView: React.FC<AdminDetailViewProps> = ({
  section,
  recordId,
  txLedger,
  onBack,
  onEdit,
  onDelete,
  onNavigateRecord,
}) => {
  const {
    state,
    adminUpsertVerification,
    adminUpsertLiveSession,
    adminUpsertBooking,
    adminUpsertPayout,
    adminUpsertReport,
    adminUpsertBlock,
    adminUpsertCreator,
  } = useApp();

  const meta = getAdminSectionMeta(section);

  const renderNotFound = () => (
    <div className="bg-white border border-slate-200 rounded-xl p-8 text-center space-y-3">
      <p className="text-base font-semibold text-slate-900">Record not found</p>
      <p className="text-xs text-slate-500">
        This record may have been deleted or its identifier changed.
      </p>
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-200 cursor-pointer"
      >
        <ArrowLeft size={14} /> Back to {meta.label}
      </button>
    </div>
  );

  let title = '';
  let subtitle = '';
  let avatarUrl: string | null = null;
  let verifiedBadge = false;
  let recordObj: unknown = null;
  let deleteId = recordId;
  let deleteLabel = recordId;
  let deleteLedger: 'creator' | 'member' | undefined = txLedger;
  let quickActions: React.ReactNode = null;
  let fields: { label: string; value: React.ReactNode }[] = [];
  let relatedBlock: React.ReactNode = null;

  if (section === 'users') {
    const user = state.registeredUsers.find((u) => u.id === recordId);
    if (!user) return renderNotFound();
    recordObj = user;
    title = user.fullName;
    subtitle = `${user.handle} · ${user.email}`;
    avatarUrl = user.avatar;
    verifiedBadge = user.verified;
    deleteLabel = user.fullName;
    const wallet = state.wallets[user.id];
    const ver = state.verifications[user.id];
    const userTxs: (Transaction & { _ledger: 'creator' | 'member' })[] = [
      ...state.creatorTransactions
        .filter((t) => t.userId === user.id)
        .map((t) => ({ ...t, _ledger: 'creator' as const })),
      ...state.memberTransactions
        .filter((t) => t.userId === user.id)
        .map((t) => ({ ...t, _ledger: 'member' as const })),
    ];

    fields = [
      { label: 'User ID', value: <span className="font-mono text-xs">{user.id}</span> },
      { label: 'Account Role', value: user.role === 'female' ? 'Female Creator' : 'Male Member' },
      { label: 'Age / Date of Birth', value: `${user.age} yrs (${user.dateOfBirth})` },
      { label: 'City (Opt-In)', value: `${user.city} (${user.shareLocationOptIn ? 'Visible' : 'Hidden'})` },
      { label: '18+ KYC Status', value: user.verificationStatus.toUpperCase() },
      { label: 'Subscription Tier', value: user.planTier.toUpperCase() },
      { label: 'Wallet Coins', value: `${(wallet?.coinsBalance ?? 0).toLocaleString('en-IN')} coins` },
      { label: 'Creator Earnings Balance', value: `₹${formatInr(wallet?.earningsInrBalance ?? 0)}` },
      { label: 'Social Stats', value: `${user.followersCount} followers · ${user.followingCount} following · ${user.likesCount} likes` },
      { label: 'Bio', value: user.bio || '—' },
      { label: 'Created At', value: new Date(user.createdAt).toLocaleString() },
    ];

    if (ver && ver.status !== 'verified') {
      quickActions = (
        <button
          type="button"
          onClick={() =>
            adminUpsertVerification({
              ...ver,
              status: 'verified',
              reviewedAt: new Date().toISOString(),
            })
          }
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
        >
          <CheckCircle2 size={14} /> Approve 18+ KYC
        </button>
      );
    }

    relatedBlock = (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
          <h3 className="text-xs font-semibold text-slate-600">Linked KYC Verification</h3>
          {ver ? (
            <button
              type="button"
              onClick={() => onNavigateRecord('verifications', ver.userId)}
              className="w-full text-left p-3 rounded-lg bg-slate-50 border border-slate-200 hover:border-[#E11D64] flex items-center justify-between gap-2 cursor-pointer"
            >
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  {ver.idDocumentType.replace('_', ' ').toUpperCase()} · {ver.status.toUpperCase()}
                </p>
                <p className="text-[11px] text-slate-500">DOB: {ver.dateOfBirth}</p>
              </div>
              <ExternalLink size={14} className="text-[#E11D64]" />
            </button>
          ) : (
            <p className="text-xs text-slate-500">No KYC record submitted.</p>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
          <h3 className="text-xs font-semibold text-slate-600">
            Recent Transactions ({userTxs.length})
          </h3>
          {userTxs.length === 0 ? (
            <p className="text-xs text-slate-500">No ledger transactions for this user.</p>
          ) : (
            <div className="space-y-1.5">
              {userTxs.slice(0, 4).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onNavigateRecord('transactions', t.id, t._ledger)}
                  className="w-full text-left p-2.5 rounded-lg bg-slate-50 border border-slate-200 hover:border-[#E11D64] flex items-center justify-between gap-2 cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-900 truncate">{t.title}</p>
                    <p className="text-[11px] text-slate-500">{t.dateLabel}</p>
                  </div>
                  <span className="text-xs font-semibold text-slate-900 tabular-nums shrink-0">
                    {t.amountInr > 0 ? `₹${formatInr(t.amountInr)}` : `${t.coins ?? 0} coins`}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  } else if (section === 'creators') {
    const creator = state.creators.find((c) => c.id === recordId);
    if (!creator) return renderNotFound();
    recordObj = creator;
    title = `${creator.name}, ${creator.age}`;
    subtitle = `${creator.handle} · ${creator.city}`;
    avatarUrl = creator.avatar;
    verifiedBadge = creator.verified;
    deleteLabel = creator.name;

    const creatorBookings = state.bookings.filter((b) => b.creatorId === creator.id);
    const creatorStreams = state.liveSessions.filter((s) => s.hostId === creator.id);

    quickActions = (
      <button
        type="button"
        onClick={() =>
          adminUpsertCreator({
            ...creator,
            status: creator.status === 'online' ? 'busy' : 'online',
          })
        }
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-xs font-semibold text-[#C8004F] hover:bg-rose-100 cursor-pointer"
      >
        Set {creator.status === 'online' ? 'Busy' : 'Online'}
      </button>
    );

    fields = [
      { label: 'Creator ID', value: <span className="font-mono text-xs">{creator.id}</span> },
      { label: 'Presence Status', value: creator.status.toUpperCase() },
      { label: 'City / Distance Opt-In', value: `${creator.city} · ${creator.locationOptIn ? `~${creator.approxDistanceKm ?? 2} km` : 'City only'}` },
      { label: 'Rating', value: `${creator.rating.toFixed(1)} ★ (${creator.ratingsCount.toLocaleString('en-IN')} reviews)` },
      { label: 'Followers / Likes', value: `${creator.followersCount.toLocaleString('en-IN')} followers · ${creator.likesCount.toLocaleString('en-IN')} likes` },
      { label: 'Voice / Video Call Rate', value: `${creator.voiceCallCoinsPerMin} / ${creator.videoCallCoinsPerMin} coins/min` },
      { label: 'Private Online Session', value: `₹${formatInr(creator.videoSessionPriceInr)} / 30 min` },
      { label: 'Fan Room Enabled', value: creator.fanRoomActivated ? 'Active' : 'Inactive' },
      { label: 'Languages', value: creator.languages.join(', ') || '—' },
      { label: 'Interests', value: creator.interests.join(', ') || '—' },
      { label: 'About Me', value: creator.aboutMe },
    ];

    relatedBlock = (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
          <h3 className="text-xs font-semibold text-slate-600">
            Online Bookings ({creatorBookings.length})
          </h3>
          {creatorBookings.length === 0 ? (
            <p className="text-xs text-slate-500">No online bookings scheduled.</p>
          ) : (
            creatorBookings.slice(0, 4).map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => onNavigateRecord('bookings', b.id)}
                className="w-full text-left p-2.5 rounded-lg bg-slate-50 border border-slate-200 hover:border-[#E11D64] flex items-center justify-between cursor-pointer"
              >
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    {b.memberName} · {b.sessionType}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {b.dateLabel}, {b.timeLabel} · {b.status}
                  </p>
                </div>
                <span className="text-xs font-semibold text-slate-900 tabular-nums">
                  ₹{formatInr(b.priceInr)}
                </span>
              </button>
            ))
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
          <h3 className="text-xs font-semibold text-slate-600">
            Live Streams ({creatorStreams.length})
          </h3>
          {creatorStreams.length === 0 ? (
            <p className="text-xs text-slate-500">No live streams for this creator.</p>
          ) : (
            creatorStreams.slice(0, 4).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onNavigateRecord('live_streams', s.id)}
                className="w-full text-left p-2.5 rounded-lg bg-slate-50 border border-slate-200 hover:border-[#E11D64] flex items-center justify-between cursor-pointer"
              >
                <div>
                  <p className="text-xs font-semibold text-slate-900">{s.title}</p>
                  <p className="text-[11px] text-slate-500">
                    {s.viewersCount.toLocaleString('en-IN')} viewers · {s.isLive ? 'LIVE' : 'Ended'}
                  </p>
                </div>
                <span className="text-xs font-semibold text-slate-900 tabular-nums">
                  ₹{formatInr(s.earningsInr)}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    );
  } else if (section === 'verifications') {
    const ver =
      state.verifications[recordId] ??
      Object.values(state.verifications).find((v) => v.id === recordId);
    if (!ver) return renderNotFound();
    const user = state.registeredUsers.find((u) => u.id === ver.userId);
    recordObj = ver;
    title = user ? `${user.fullName} — 18+ KYC` : `Verification ${ver.id}`;
    subtitle = `User ID: ${ver.userId} · Status: ${ver.status.toUpperCase()}`;
    avatarUrl = user?.avatar ?? null;
    verifiedBadge = ver.status === 'verified';
    deleteId = ver.userId;
    deleteLabel = user?.fullName ?? ver.id;

    quickActions = (
      <div className="flex items-center gap-2 flex-wrap">
        {ver.status !== 'verified' && (
          <button
            type="button"
            onClick={() =>
              adminUpsertVerification({
                ...ver,
                status: 'verified',
                ageVerified: true,
                reviewedAt: new Date().toISOString(),
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
          >
            <CheckCircle2 size={14} /> Approve KYC
          </button>
        )}
        {ver.status !== 'rejected' && (
          <button
            type="button"
            onClick={() =>
              adminUpsertVerification({
                ...ver,
                status: 'rejected',
                reviewedAt: new Date().toISOString(),
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
          >
            <XCircle size={14} /> Reject KYC
          </button>
        )}
      </div>
    );

    fields = [
      { label: 'Verification ID', value: <span className="font-mono text-xs">{ver.id}</span> },
      { label: 'Status', value: ver.status.toUpperCase() },
      { label: 'Date of Birth', value: ver.dateOfBirth },
      { label: 'Age 18+ Confirmed', value: ver.ageVerified ? 'Yes (18+ Verified)' : 'Pending' },
      { label: 'ID Document Type', value: ver.idDocumentType.replace('_', ' ').toUpperCase() },
      { label: 'ID Document Uploaded', value: ver.idDocumentUploaded ? 'Uploaded' : 'Missing' },
      { label: 'Live Selfie Uploaded', value: ver.selfieUploaded ? 'Uploaded' : 'Missing' },
      { label: 'Submitted At', value: new Date(ver.submittedAt).toLocaleString() },
      { label: 'Reviewed At', value: ver.reviewedAt ? new Date(ver.reviewedAt).toLocaleString() : 'Not reviewed yet' },
    ];

    if (user) {
      relatedBlock = (
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <h3 className="text-xs font-semibold text-slate-600 mb-2">Associated User Account</h3>
          <button
            type="button"
            onClick={() => onNavigateRecord('users', user.id)}
            className="w-full sm:w-auto inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-50 border border-slate-200 hover:border-[#E11D64] text-xs font-medium text-slate-900 cursor-pointer"
          >
            Open {user.fullName} ({user.handle}) <ExternalLink size={13} className="text-[#E11D64]" />
          </button>
        </div>
      );
    }
  } else if (section === 'live_streams') {
    const ls = state.liveSessions.find((s) => s.id === recordId);
    if (!ls) return renderNotFound();
    recordObj = ls;
    title = ls.title;
    subtitle = `Hosted by ${ls.hostName} · ${ls.category}`;
    avatarUrl = ls.hostAvatar;
    verifiedBadge = ls.verified;
    deleteLabel = ls.title;

    quickActions = (
      <button
        type="button"
        onClick={() => adminUpsertLiveSession({ ...ls, isLive: !ls.isLive })}
        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer ${
          ls.isLive
            ? 'bg-red-50 border border-red-200 text-red-700 hover:bg-red-100'
            : 'bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100'
        }`}
      >
        <Radio size={14} /> {ls.isLive ? 'End Live Broadcast' : 'Resume Broadcast'}
      </button>
    );

    fields = [
      { label: 'Session ID', value: <span className="font-mono text-xs">{ls.id}</span> },
      { label: 'Broadcast Status', value: ls.isLive ? 'LIVE NOW' : 'Ended' },
      { label: 'Host', value: `${ls.hostName} (${ls.hostId})` },
      { label: 'Category', value: ls.category },
      { label: 'Current Viewers', value: ls.viewersCount.toLocaleString('en-IN') },
      { label: 'Gifts Received', value: ls.giftsCount.toLocaleString('en-IN') },
      { label: 'Room Earnings', value: `₹${formatInr(ls.earningsInr)}` },
      { label: 'Duration / Started', value: `${ls.durationLabel} · ${ls.startedAtLabel}` },
      { label: 'Topic Tags', value: ls.topicTags.join(', ') || '—' },
      { label: 'Room Access', value: ls.isPrivateRoom ? `Private Room (${ls.coinsPerMin ?? 45} coins/min)` : 'Public Live Room' },
    ];
  } else if (section === 'bookings') {
    const bk = state.bookings.find((b) => b.id === recordId);
    if (!bk) return renderNotFound();
    recordObj = bk;
    title = `${bk.sessionType} — ${bk.memberName} & ${bk.creatorName}`;
    subtitle = `${bk.dateLabel} at ${bk.timeLabel} · Online Session`;
    avatarUrl = bk.creatorAvatar;
    verifiedBadge = bk.memberVerified;
    deleteLabel = `${bk.sessionType} (${bk.id})`;

    quickActions = (
      <div className="flex items-center gap-2 flex-wrap">
        {bk.status === 'requested' && (
          <button
            type="button"
            onClick={() => adminUpsertBooking({ ...bk, status: 'confirmed' })}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
          >
            <CheckCircle2 size={14} /> Confirm Booking
          </button>
        )}
        {bk.status === 'confirmed' && (
          <button
            type="button"
            onClick={() => adminUpsertBooking({ ...bk, status: 'completed' })}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-sky-50 border border-sky-200 text-xs font-semibold text-sky-700 hover:bg-sky-100 cursor-pointer"
          >
            <CheckCircle2 size={14} /> Mark Completed
          </button>
        )}
        {bk.status !== 'cancelled' && bk.status !== 'completed' && (
          <button
            type="button"
            onClick={() => adminUpsertBooking({ ...bk, status: 'cancelled' })}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
          >
            <XCircle size={14} /> Cancel
          </button>
        )}
      </div>
    );

    fields = [
      { label: 'Booking ID', value: <span className="font-mono text-xs">{bk.id}</span> },
      { label: 'Status', value: bk.status.toUpperCase() },
      { label: 'Session Type', value: `${bk.sessionType} (100% Online)` },
      { label: 'Member', value: `${bk.memberName} (${bk.memberId})` },
      { label: 'Creator', value: `${bk.creatorName} (${bk.creatorId})` },
      { label: 'Schedule', value: `${bk.dateLabel} · ${bk.timeLabel}` },
      { label: 'Duration', value: `${bk.durationMins} mins` },
      { label: 'Session Price', value: `₹${formatInr(bk.priceInr)}` },
      { label: 'Created At', value: new Date(bk.createdAt).toLocaleString() },
    ];
  } else if (section === 'transactions') {
    const foundCreator = state.creatorTransactions.find((t) => t.id === recordId);
    const foundMember = state.memberTransactions.find((t) => t.id === recordId);
    const tx =
      txLedger === 'member'
        ? foundMember ?? foundCreator
        : foundCreator ?? foundMember;
    if (!tx) return renderNotFound();
    const resolvedLedger: 'creator' | 'member' =
      txLedger ?? (foundCreator ? 'creator' : 'member');
    recordObj = { ...tx, _ledger: resolvedLedger };
    deleteLedger = resolvedLedger;
    title = tx.title;
    subtitle = `${resolvedLedger === 'creator' ? 'Creator Earnings Ledger' : 'Member Wallet Ledger'} · ${tx.dateLabel}`;
    deleteLabel = tx.title;

    fields = [
      { label: 'Transaction ID', value: <span className="font-mono text-xs">{tx.id}</span> },
      { label: 'Ledger', value: resolvedLedger === 'creator' ? 'Creator Ledger' : 'Member Ledger' },
      { label: 'Direction', value: tx.direction.toUpperCase() },
      { label: 'Category', value: tx.category.replace('_', ' ').toUpperCase() },
      { label: 'User ID', value: tx.userId },
      { label: 'Counterparty', value: tx.counterpartyName ?? 'Platform' },
      { label: 'Amount (INR)', value: `₹${formatInr(tx.amountInr)}` },
      { label: 'Coins', value: tx.coins ? `${tx.coins.toLocaleString('en-IN')} coins` : '—' },
      { label: 'Details', value: tx.details },
      { label: 'Timestamp', value: `${tx.dateLabel} (${tx.createdAt})` },
    ];
  } else if (section === 'payouts') {
    const po = state.payouts.find((p) => p.id === recordId);
    if (!po) return renderNotFound();
    const creatorUser = state.registeredUsers.find((u) => u.id === po.creatorId);
    recordObj = po;
    title = `Payout ₹${formatInr(po.amountInr)}`;
    subtitle = `${creatorUser?.fullName ?? po.creatorId} · ${po.method}`;
    avatarUrl = creatorUser?.avatar ?? null;
    deleteLabel = `Payout ${po.id}`;

    quickActions = (
      <div className="flex items-center gap-2 flex-wrap">
        {po.status !== 'completed' && (
          <button
            type="button"
            onClick={() => adminUpsertPayout({ ...po, status: 'completed' })}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
          >
            <CheckCircle2 size={14} /> Mark Completed
          </button>
        )}
        {po.status !== 'failed' && (
          <button
            type="button"
            onClick={() => adminUpsertPayout({ ...po, status: 'failed' })}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
          >
            <XCircle size={14} /> Mark Failed
          </button>
        )}
      </div>
    );

    fields = [
      { label: 'Payout ID', value: <span className="font-mono text-xs">{po.id}</span> },
      { label: 'Status', value: po.status.toUpperCase() },
      { label: 'Creator', value: `${creatorUser?.fullName ?? po.creatorId} (${po.creatorId})` },
      { label: 'Amount (INR)', value: `₹${formatInr(po.amountInr)}` },
      { label: 'Settlement Method', value: po.method },
      { label: 'Destination Account', value: po.destination },
      { label: 'Date Label', value: po.dateLabel },
      { label: 'Requested At', value: new Date(po.createdAt).toLocaleString() },
    ];
  } else if (section === 'plans') {
    const plan = state.plans.find((p) => p.id === recordId);
    if (!plan) return renderNotFound();
    recordObj = plan;
    title = `${plan.name} Subscription Plan`;
    subtitle = `₹${formatInr(plan.priceInr)} / ${plan.durationLabel}`;
    deleteLabel = plan.name;

    fields = [
      { label: 'Tier ID', value: plan.id.toUpperCase() },
      { label: 'Display Name', value: plan.name },
      { label: 'Price (INR)', value: `₹${formatInr(plan.priceInr)}` },
      { label: 'Duration', value: `${plan.durationDays} days (${plan.durationLabel})` },
      { label: 'Highlighted Popular', value: plan.popular ? 'Yes (Most Popular)' : 'No' },
      { label: 'CTA Button Label', value: plan.ctaLabel },
      {
        label: 'Included Perks',
        value: (
          <ul className="list-disc pl-4 space-y-1 text-xs">
            {plan.features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        ),
      },
    ];
  } else if (section === 'gifts') {
    const gift = state.gifts.find((g) => g.id === recordId);
    if (!gift) return renderNotFound();
    recordObj = gift;
    title = `${gift.emoji} ${gift.name}`;
    subtitle = `${gift.coins} coins · ₹${formatInr(gift.inrValue)} creator value`;
    deleteLabel = gift.name;

    fields = [
      { label: 'Gift ID', value: <span className="font-mono text-xs">{gift.id}</span> },
      { label: 'Name', value: gift.name },
      { label: 'Icon / Emoji', value: <span className="text-xl">{gift.emoji}</span> },
      { label: 'Coin Price (Member)', value: `${gift.coins.toLocaleString('en-IN')} coins` },
      { label: 'Creator Payout Value', value: `₹${formatInr(gift.inrValue)}` },
      {
        label: 'Accent Color',
        value: (
          <span className="inline-flex items-center gap-2">
            <span
              className="w-4 h-4 rounded-full border border-slate-300"
              style={{ backgroundColor: gift.accentColor }}
            />
            {gift.accentColor}
          </span>
        ),
      },
    ];
  } else if (section === 'reports') {
    const rep = state.reports.find((r) => r.id === recordId);
    if (!rep) return renderNotFound();
    recordObj = rep;
    const status = rep.status ?? 'open';
    title = `Safety Report — ${rep.targetName}`;
    subtitle = `Context: ${rep.context.toUpperCase()} · Status: ${status.toUpperCase()}`;
    deleteLabel = `Report ${rep.id}`;

    const alreadyBlocked = state.blocks.some((b) => b.blockedUserId === rep.targetUserId);

    quickActions = (
      <div className="flex items-center gap-2 flex-wrap">
        {status !== 'resolved' && (
          <button
            type="button"
            onClick={() =>
              adminUpsertReport({
                ...rep,
                status: 'resolved',
                resolutionNote: rep.resolutionNote || 'Reviewed and resolved by moderation team.',
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
          >
            <CheckCircle2 size={14} /> Mark Resolved
          </button>
        )}
        {status !== 'dismissed' && (
          <button
            type="button"
            onClick={() =>
              adminUpsertReport({
                ...rep,
                status: 'dismissed',
                resolutionNote: rep.resolutionNote || 'No policy violation detected.',
              })
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            <ShieldAlert size={14} /> Dismiss
          </button>
        )}
        {!alreadyBlocked && (
          <button
            type="button"
            onClick={() => {
              const targetUser = state.registeredUsers.find((u) => u.id === rep.targetUserId);
              adminUpsertBlock(
                {
                  id: `blk_${Date.now()}`,
                  blockerId: 'admin_safety',
                  blockedUserId: rep.targetUserId,
                  blockedUserName: rep.targetName,
                  blockedUserAvatar: targetUser?.avatar ?? '',
                  reason: rep.reason,
                  createdAt: new Date().toISOString(),
                },
                true
              );
              adminUpsertReport({
                ...rep,
                status: 'resolved',
                resolutionNote: 'Target account added to platform blocklist.',
              });
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
          >
            <Ban size={14} /> Block Reported User
          </button>
        )}
      </div>
    );

    fields = [
      { label: 'Report ID', value: <span className="font-mono text-xs">{rep.id}</span> },
      { label: 'Status', value: status.toUpperCase() },
      { label: 'Reported User', value: `${rep.targetName} (${rep.targetUserId})` },
      { label: 'Reporter ID', value: rep.reporterId },
      { label: 'Context', value: rep.context.toUpperCase() },
      { label: 'Reason', value: rep.reason },
      { label: 'Incident Details', value: rep.details || '—' },
      { label: 'Resolution Note', value: rep.resolutionNote || 'Pending review' },
      { label: 'Reported At', value: new Date(rep.createdAt).toLocaleString() },
    ];
  } else if (section === 'blocks') {
    const blk = state.blocks.find((b) => b.id === recordId);
    if (!blk) return renderNotFound();
    recordObj = blk;
    title = `Blocked Account — ${blk.blockedUserName}`;
    subtitle = `Blocked by ${blk.blockerId}`;
    avatarUrl = blk.blockedUserAvatar;
    deleteLabel = blk.blockedUserName;

    fields = [
      { label: 'Block ID', value: <span className="font-mono text-xs">{blk.id}</span> },
      { label: 'Blocked User', value: `${blk.blockedUserName} (${blk.blockedUserId})` },
      { label: 'Blocker ID', value: blk.blockerId },
      { label: 'Reason', value: blk.reason || 'Safety restriction' },
      { label: 'Blocked At', value: new Date(blk.createdAt).toLocaleString() },
    ];
  }

  return (
    <div className="space-y-5">
      {/* Top Action Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 self-start px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:text-slate-900 hover:border-slate-300 transition-colors cursor-pointer"
        >
          <ArrowLeft size={14} />
          Back to {meta.label}
        </button>

        <div className="flex items-center gap-2 flex-wrap">
          {quickActions}
          <button
            type="button"
            onClick={() => onEdit(recordObj)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
          >
            <Pencil size={14} /> Edit
          </button>
          <button
            type="button"
            onClick={() => onDelete(deleteId, deleteLabel, deleteLedger)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
          >
            <Trash2 size={14} /> Delete
          </button>
        </div>
      </div>

      {/* Record Hero Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex items-center gap-4">
        {avatarUrl && (
          <SafeImage
            src={avatarUrl}
            alt={title}
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover border-2 border-rose-200 shrink-0"
          />
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-2xl font-bold text-slate-900 truncate">{title}</h1>
            {verifiedBadge && <VerifiedTick size="sm" />}
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5 truncate">{subtitle}</p>
        </div>
      </div>

      {/* Structured Specifications Grid */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
        <h2 className="text-xs font-semibold text-slate-600">Record Details</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {fields.map((f) => (
            <FieldRow key={f.label} label={f.label} value={f.value} />
          ))}
        </div>
      </div>

      {/* Optional Linked Records */}
      {relatedBlock}
    </div>
  );
};
