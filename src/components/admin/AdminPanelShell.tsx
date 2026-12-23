import React, { useMemo, useState } from 'react';
import {
  ChevronRight,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Smartphone,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PlanTier, Transaction, Verification } from '../../models/types';
import { formatInr } from '../../utils/earningsMath';
import { SafeImage, VerifiedTick } from '../shared/CommonUI';
import { AdminCrudModal, AdminDeleteDialog } from './AdminCrudModal';
import { AdminDashboardOverview } from './AdminDashboardOverview';
import { AdminDataTable, TableColumn } from './AdminDataTable';
import { AdminDetailSection, AdminDetailView } from './AdminDetailView';
import { AdminNavPane } from './AdminNavPane';
import { AdminSectionId, getAdminSectionMeta } from './adminTypes';

type AdminTransactionRow = Transaction & { _ledger: 'creator' | 'member' };

type VerificationRow = Verification & {
  userName: string;
  userHandle: string;
  userRole: string;
  userAvatar: string;
};

function statusTone(status: string): string {
  const s = status.toLowerCase();
  if (['verified', 'online', 'completed', 'confirmed', 'resolved', 'live', 'active'].includes(s)) {
    return 'text-emerald-700';
  }
  if (['pending', 'processing', 'requested', 'investigating', 'new'].includes(s)) {
    return 'text-amber-700';
  }
  if (['rejected', 'failed', 'cancelled', 'busy', 'open'].includes(s)) {
    return 'text-red-700';
  }
  return 'text-slate-500';
}

export const AdminPanelShell: React.FC = () => {
  const {
    state,
    loginAsDemo,
    navigate,
    resetDemoData,
    adminDeleteUser,
    adminDeleteCreator,
    adminDeleteVerification,
    adminDeleteLiveSession,
    adminDeleteBooking,
    adminDeleteTransaction,
    adminDeletePayout,
    adminDeletePlan,
    adminDeleteGift,
    adminDeleteReport,
    adminDeleteBlock,
  } = useApp();

  const [activeSection, setActiveSection] = useState<AdminSectionId>('dashboard');
  const [desktopPaneOpen, setDesktopPaneOpen] = useState(true);
  const [mobilePaneOpen, setMobilePaneOpen] = useState(false);

  const [detailState, setDetailState] = useState<{
    section: AdminDetailSection;
    id: string;
    ledger?: 'creator' | 'member';
  } | null>(null);

  const [crudModal, setCrudModal] = useState<{
    section: AdminDetailSection;
    mode: 'create' | 'edit';
    record?: unknown;
  } | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<{
    section: AdminDetailSection;
    id: string;
    label: string;
    ledger?: 'creator' | 'member';
  } | null>(null);

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const mergedTransactions: AdminTransactionRow[] = useMemo(
    () => [
      ...state.creatorTransactions.map((t) => ({ ...t, _ledger: 'creator' as const })),
      ...state.memberTransactions.map((t) => ({ ...t, _ledger: 'member' as const })),
    ],
    [state.creatorTransactions, state.memberTransactions]
  );

  const verificationRows: VerificationRow[] = useMemo(
    () =>
      Object.values(state.verifications).map((v) => {
        const user = state.registeredUsers.find((u) => u.id === v.userId);
        return {
          ...v,
          userName: user?.fullName ?? v.userId,
          userHandle: user?.handle ?? '',
          userRole: user?.role === 'female' ? 'Creator' : 'Member',
          userAvatar: user?.avatar ?? '',
        };
      }),
    [state.verifications, state.registeredUsers]
  );

  const navCounts: Record<AdminSectionId, number> = useMemo(
    () => ({
      dashboard: 0,
      users: state.registeredUsers.length,
      creators: state.creators.length,
      verifications: verificationRows.length,
      live_streams: state.liveSessions.length,
      bookings: state.bookings.length,
      transactions: mergedTransactions.length,
      payouts: state.payouts.length,
      plans: state.plans.length,
      gifts: state.gifts.length,
      reports: state.reports.length,
      blocks: state.blocks.length,
    }),
    [state, verificationRows.length, mergedTransactions.length]
  );

  const handleSelectSection = (section: AdminSectionId) => {
    setActiveSection(section);
    setDetailState(null);
  };

  const handleNavigateFromDashboard = (section: AdminSectionId, detailId?: string) => {
    setActiveSection(section);
    if (detailId && section !== 'dashboard') {
      setDetailState({ section, id: detailId });
    } else {
      setDetailState(null);
    }
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const { section, id, ledger } = deleteTarget;
    if (section === 'users') adminDeleteUser(id);
    else if (section === 'creators') adminDeleteCreator(id);
    else if (section === 'verifications') adminDeleteVerification(id);
    else if (section === 'live_streams') adminDeleteLiveSession(id);
    else if (section === 'bookings') adminDeleteBooking(id);
    else if (section === 'transactions') adminDeleteTransaction(id, ledger ?? 'creator');
    else if (section === 'payouts') adminDeletePayout(id);
    else if (section === 'plans') adminDeletePlan(id as PlanTier);
    else if (section === 'gifts') adminDeleteGift(id);
    else if (section === 'reports') adminDeleteReport(id);
    else if (section === 'blocks') adminDeleteBlock(id);

    if (detailState && detailState.section === section && detailState.id === id) {
      setDetailState(null);
    }
    setDeleteTarget(null);
  };

  const handleReturnToMobile = () => {
    if (!state.currentUser) {
      navigate('join');
    } else {
      navigate(state.currentUser.role === 'male' ? 'male_home' : 'female_home');
    }
  };

  const sectionMeta = getAdminSectionMeta(activeSection);

  const renderSectionContent = () => {
    if (detailState) {
      return (
        <AdminDetailView
          section={detailState.section}
          recordId={detailState.id}
          txLedger={detailState.ledger}
          onBack={() => setDetailState(null)}
          onEdit={(record) =>
            setCrudModal({ section: detailState.section, mode: 'edit', record })
          }
          onDelete={(id, label, ledger) =>
            setDeleteTarget({ section: detailState.section, id, label, ledger })
          }
          onNavigateRecord={(section, id, ledger) => {
            setActiveSection(section);
            setDetailState({ section, id, ledger });
          }}
        />
      );
    }

    if (activeSection === 'dashboard') {
      return <AdminDashboardOverview onNavigateSection={handleNavigateFromDashboard} />;
    }

    if (activeSection === 'users') {
      const cols: TableColumn<(typeof state.registeredUsers)[number]>[] = [
        {
          key: 'user',
          label: 'User',
          sortable: true,
          sortValue: (u) => u.fullName,
          render: (u) => (
            <div className="flex items-center gap-2.5">
              <SafeImage
                src={u.avatar}
                alt={u.fullName}
                className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
              />
              <div className="min-w-0 text-left">
                <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                  <span className="truncate">{u.fullName}</span>
                  {u.verified && <VerifiedTick size="xs" />}
                </div>
                <div className="text-[11px] text-slate-500 truncate">{u.email}</div>
              </div>
            </div>
          ),
        },
        {
          key: 'role',
          label: 'Role',
          sortable: true,
          sortValue: (u) => u.role,
          render: (u) => (
            <span className={u.role === 'female' ? 'text-[#C8004F] font-medium' : 'text-amber-700 font-medium'}>
              {u.role === 'female' ? 'Creator' : 'Member'}
            </span>
          ),
        },
        {
          key: 'city',
          label: 'City',
          sortable: true,
          sortValue: (u) => u.city,
          render: (u) => <span className="text-slate-600">{u.city}</span>,
        },
        {
          key: 'kyc',
          label: '18+ KYC',
          sortable: true,
          sortValue: (u) => u.verificationStatus,
          render: (u) => (
            <span className={`font-semibold capitalize ${statusTone(u.verificationStatus)}`}>
              {u.verificationStatus}
            </span>
          ),
        },
        {
          key: 'tier',
          label: 'Plan',
          sortable: true,
          sortValue: (u) => u.planTier,
          render: (u) => <span className="uppercase text-xs text-slate-600">{u.planTier}</span>,
        },
      ];

      return (
        <AdminDataTable
          key="tbl_users"
          title="Users & Members"
          subtitle="Manage registered member and creator accounts, 18+ KYC flags, and plan tiers."
          rows={state.registeredUsers}
          columns={cols}
          searchPlaceholder="Search by name, handle, email, or city..."
          searchFilter={(u, q) =>
            u.fullName.toLowerCase().includes(q) ||
            u.email.toLowerCase().includes(q) ||
            u.handle.toLowerCase().includes(q) ||
            u.city.toLowerCase().includes(q)
          }
          filterLabel="Role"
          filterOptions={[
            { label: 'Male Members', value: 'male' },
            { label: 'Female Creators', value: 'female' },
            { label: 'Pending KYC', value: 'pending_kyc' },
          ]}
          filterPredicate={(u, f) =>
            f === 'pending_kyc' ? u.verificationStatus === 'pending' : u.role === f
          }
          addLabel="Add User"
          onAdd={() => setCrudModal({ section: 'users', mode: 'create' })}
          onView={(u) => setDetailState({ section: 'users', id: u.id })}
          onEdit={(u) => setCrudModal({ section: 'users', mode: 'edit', record: u })}
          onDelete={(u) => setDeleteTarget({ section: 'users', id: u.id, label: u.fullName })}
        />
      );
    }

    if (activeSection === 'creators') {
      const cols: TableColumn<(typeof state.creators)[number]>[] = [
        {
          key: 'creator',
          label: 'Creator',
          sortable: true,
          sortValue: (c) => c.name,
          render: (c) => (
            <div className="flex items-center gap-2.5">
              <SafeImage
                src={c.avatar}
                alt={c.name}
                className="w-8 h-8 rounded-full object-cover border border-rose-200 shrink-0"
              />
              <div className="text-left">
                <div className="flex items-center gap-1.5 font-semibold text-slate-900">
                  <span>
                    {c.name}, {c.age}
                  </span>
                  {c.verified && <VerifiedTick size="xs" />}
                </div>
                <div className="text-[11px] text-slate-500">{c.city}</div>
              </div>
            </div>
          ),
        },
        {
          key: 'status',
          label: 'Presence',
          sortable: true,
          sortValue: (c) => c.status,
          render: (c) => (
            <span className={`font-semibold capitalize ${statusTone(c.status)}`}>{c.status}</span>
          ),
        },
        {
          key: 'rates',
          label: 'Voice / Video',
          align: 'right',
          sortable: true,
          sortValue: (c) => c.videoCallCoinsPerMin,
          render: (c) => (
            <span className="tabular-nums text-slate-700">
              {c.voiceCallCoinsPerMin} / {c.videoCallCoinsPerMin} c/m
            </span>
          ),
        },
        {
          key: 'session',
          label: '30m Session',
          align: 'right',
          sortable: true,
          sortValue: (c) => c.videoSessionPriceInr,
          render: (c) => (
            <span className="tabular-nums font-semibold text-slate-900">
              ₹{formatInr(c.videoSessionPriceInr)}
            </span>
          ),
        },
        {
          key: 'followers',
          label: 'Followers',
          align: 'right',
          sortable: true,
          sortValue: (c) => c.followersCount,
          render: (c) => (
            <span className="tabular-nums text-slate-600">
              {c.followersCount.toLocaleString('en-IN')}
            </span>
          ),
        },
      ];

      return (
        <AdminDataTable
          key="tbl_creators"
          title="Creator Profiles"
          subtitle="Manage creator discovery listings, online presence, and coin/session rates."
          rows={state.creators}
          columns={cols}
          searchPlaceholder="Search creators by name, handle, or city..."
          searchFilter={(c, q) =>
            c.name.toLowerCase().includes(q) ||
            c.handle.toLowerCase().includes(q) ||
            c.city.toLowerCase().includes(q)
          }
          filterLabel="Status"
          filterOptions={[
            { label: 'Online', value: 'online' },
            { label: 'Live', value: 'live' },
            { label: 'Busy', value: 'busy' },
            { label: 'New', value: 'new' },
          ]}
          filterPredicate={(c, f) => c.status === f}
          addLabel="Add Creator"
          onAdd={() => setCrudModal({ section: 'creators', mode: 'create' })}
          onView={(c) => setDetailState({ section: 'creators', id: c.id })}
          onEdit={(c) => setCrudModal({ section: 'creators', mode: 'edit', record: c })}
          onDelete={(c) => setDeleteTarget({ section: 'creators', id: c.id, label: c.name })}
        />
      );
    }

    if (activeSection === 'verifications') {
      const cols: TableColumn<VerificationRow>[] = [
        {
          key: 'user',
          label: 'Applicant',
          sortable: true,
          sortValue: (v) => v.userName,
          render: (v) => (
            <div className="flex items-center gap-2.5">
              <SafeImage
                src={v.userAvatar}
                alt={v.userName}
                className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
              />
              <div className="text-left">
                <div className="font-semibold text-slate-900">{v.userName}</div>
                <div className="text-[11px] text-slate-500">
                  {v.userRole} {v.userHandle}
                </div>
              </div>
            </div>
          ),
        },
        {
          key: 'dob',
          label: 'DOB',
          sortable: true,
          sortValue: (v) => v.dateOfBirth,
          render: (v) => <span className="tabular-nums text-slate-700">{v.dateOfBirth}</span>,
        },
        {
          key: 'doc',
          label: 'ID Document',
          sortable: true,
          sortValue: (v) => v.idDocumentType,
          render: (v) => (
            <span className="uppercase text-xs text-slate-600">
              {v.idDocumentType.replace('_', ' ')}
            </span>
          ),
        },
        {
          key: 'selfie',
          label: 'Selfie',
          render: (v) => (
            <span className={v.selfieUploaded ? 'text-emerald-700 font-medium' : 'text-red-700 font-medium'}>
              {v.selfieUploaded ? 'Uploaded' : 'Missing'}
            </span>
          ),
        },
        {
          key: 'status',
          label: 'Decision',
          sortable: true,
          sortValue: (v) => v.status,
          render: (v) => (
            <span className={`font-semibold capitalize ${statusTone(v.status)}`}>{v.status}</span>
          ),
        },
      ];

      return (
        <AdminDataTable
          key="tbl_verifications"
          title="18+ KYC Verification"
          subtitle="Verify age (18+), government ID documents, and selfie checks before enabling calls or streaming."
          rows={verificationRows}
          columns={cols}
          searchPlaceholder="Search by user name, ID type, or DOB..."
          searchFilter={(v, q) =>
            v.userName.toLowerCase().includes(q) ||
            v.idDocumentType.toLowerCase().includes(q) ||
            v.dateOfBirth.includes(q)
          }
          filterLabel="Status"
          filterOptions={[
            { label: 'Pending', value: 'pending' },
            { label: 'Verified', value: 'verified' },
            { label: 'Rejected', value: 'rejected' },
          ]}
          filterPredicate={(v, f) => v.status === f}
          addLabel="Add KYC Record"
          onAdd={() => setCrudModal({ section: 'verifications', mode: 'create' })}
          onView={(v) => setDetailState({ section: 'verifications', id: v.userId })}
          onEdit={(v) => setCrudModal({ section: 'verifications', mode: 'edit', record: v })}
          onDelete={(v) =>
            setDeleteTarget({ section: 'verifications', id: v.userId, label: v.userName })
          }
        />
      );
    }

    if (activeSection === 'live_streams') {
      const cols: TableColumn<(typeof state.liveSessions)[number]>[] = [
        {
          key: 'title',
          label: 'Live Room',
          sortable: true,
          sortValue: (s) => s.title,
          render: (s) => (
            <div className="flex items-center gap-2.5">
              <SafeImage
                src={s.hostAvatar}
                alt={s.hostName}
                className="w-8 h-8 rounded-full object-cover border border-rose-200 shrink-0"
              />
              <div className="text-left min-w-0">
                <div className="font-semibold text-slate-900 truncate max-w-[200px]">{s.title}</div>
                <div className="text-[11px] text-slate-500">{s.hostName}</div>
              </div>
            </div>
          ),
        },
        {
          key: 'category',
          label: 'Category',
          sortable: true,
          sortValue: (s) => s.category,
          render: (s) => <span className="text-slate-600">{s.category}</span>,
        },
        {
          key: 'viewers',
          label: 'Viewers',
          align: 'right',
          sortable: true,
          sortValue: (s) => s.viewersCount,
          render: (s) => (
            <span className="tabular-nums text-slate-900">
              {s.viewersCount.toLocaleString('en-IN')}
            </span>
          ),
        },
        {
          key: 'earnings',
          label: 'Earnings',
          align: 'right',
          sortable: true,
          sortValue: (s) => s.earningsInr,
          render: (s) => (
            <span className="tabular-nums font-semibold text-slate-900">
              ₹{formatInr(s.earningsInr)}
            </span>
          ),
        },
        {
          key: 'state',
          label: 'State',
          sortable: true,
          sortValue: (s) => (s.isLive ? 'live' : 'ended'),
          render: (s) => (
            <span className={`font-semibold ${s.isLive ? 'text-emerald-700' : 'text-slate-500'}`}>
              {s.isLive ? 'Live' : 'Ended'}
            </span>
          ),
        },
      ];

      return (
        <AdminDataTable
          key="tbl_live"
          title="Live Streams"
          subtitle="Monitor live broadcasts, moderate active rooms, and manage scheduled rooms."
          rows={state.liveSessions}
          columns={cols}
          searchPlaceholder="Search by room title, host name, or category..."
          searchFilter={(s, q) =>
            s.title.toLowerCase().includes(q) ||
            s.hostName.toLowerCase().includes(q) ||
            s.category.toLowerCase().includes(q)
          }
          filterLabel="State"
          filterOptions={[
            { label: 'Live Now', value: 'live' },
            { label: 'Ended', value: 'ended' },
          ]}
          filterPredicate={(s, f) => (f === 'live' ? s.isLive : !s.isLive)}
          addLabel="Create Live Room"
          onAdd={() => setCrudModal({ section: 'live_streams', mode: 'create' })}
          onView={(s) => setDetailState({ section: 'live_streams', id: s.id })}
          onEdit={(s) => setCrudModal({ section: 'live_streams', mode: 'edit', record: s })}
          onDelete={(s) => setDeleteTarget({ section: 'live_streams', id: s.id, label: s.title })}
        />
      );
    }

    if (activeSection === 'bookings') {
      const cols: TableColumn<(typeof state.bookings)[number]>[] = [
        {
          key: 'pair',
          label: 'Member → Creator',
          sortable: true,
          sortValue: (b) => b.memberName,
          render: (b) => (
            <div className="text-left">
              <div className="font-semibold text-slate-900">
                {b.memberName} → {b.creatorName}
              </div>
              <div className="text-[11px] text-slate-500">{b.sessionType}</div>
            </div>
          ),
        },
        {
          key: 'schedule',
          label: 'Schedule',
          sortable: true,
          sortValue: (b) => `${b.dateLabel} ${b.timeLabel}`,
          render: (b) => (
            <span className="text-slate-700">
              {b.dateLabel}, {b.timeLabel}
            </span>
          ),
        },
        {
          key: 'duration',
          label: 'Duration',
          align: 'right',
          sortable: true,
          sortValue: (b) => b.durationMins,
          render: (b) => <span className="tabular-nums text-slate-600">{b.durationMins}m</span>,
        },
        {
          key: 'price',
          label: 'Fee',
          align: 'right',
          sortable: true,
          sortValue: (b) => b.priceInr,
          render: (b) => (
            <span className="tabular-nums font-semibold text-slate-900">
              ₹{formatInr(b.priceInr)}
            </span>
          ),
        },
        {
          key: 'status',
          label: 'Status',
          sortable: true,
          sortValue: (b) => b.status,
          render: (b) => (
            <span className={`font-semibold capitalize ${statusTone(b.status)}`}>{b.status}</span>
          ),
        },
      ];

      return (
        <AdminDataTable
          key="tbl_bookings"
          title="Online Bookings"
          subtitle="Manage scheduled 1-on-1 online video calls, voice sessions, and private rooms."
          rows={state.bookings}
          columns={cols}
          searchPlaceholder="Search by member, creator, or session type..."
          searchFilter={(b, q) =>
            b.memberName.toLowerCase().includes(q) ||
            b.creatorName.toLowerCase().includes(q) ||
            b.sessionType.toLowerCase().includes(q)
          }
          filterLabel="Status"
          filterOptions={[
            { label: 'Requested', value: 'requested' },
            { label: 'Confirmed', value: 'confirmed' },
            { label: 'Completed', value: 'completed' },
            { label: 'Cancelled', value: 'cancelled' },
          ]}
          filterPredicate={(b, f) => b.status === f}
          addLabel="New Booking"
          onAdd={() => setCrudModal({ section: 'bookings', mode: 'create' })}
          onView={(b) => setDetailState({ section: 'bookings', id: b.id })}
          onEdit={(b) => setCrudModal({ section: 'bookings', mode: 'edit', record: b })}
          onDelete={(b) =>
            setDeleteTarget({
              section: 'bookings',
              id: b.id,
              label: `${b.sessionType} (${b.memberName})`,
            })
          }
        />
      );
    }

    if (activeSection === 'transactions') {
      const cols: TableColumn<AdminTransactionRow>[] = [
        {
          key: 'title',
          label: 'Transaction',
          sortable: true,
          sortValue: (t) => t.title,
          render: (t) => (
            <div className="text-left">
              <div className="font-semibold text-slate-900">{t.title}</div>
              <div className="text-[11px] text-slate-500">{t.details}</div>
            </div>
          ),
        },
        {
          key: 'ledger',
          label: 'Ledger',
          sortable: true,
          sortValue: (t) => t._ledger,
          render: (t) => (
            <span className={t._ledger === 'creator' ? 'text-[#C8004F] font-medium' : 'text-sky-700 font-medium'}>
              {t._ledger === 'creator' ? 'Creator' : 'Member'}
            </span>
          ),
        },
        {
          key: 'category',
          label: 'Category',
          sortable: true,
          sortValue: (t) => t.category,
          render: (t) => (
            <span className="capitalize text-slate-600">{t.category.replace('_', ' ')}</span>
          ),
        },
        {
          key: 'amount',
          label: 'Amount',
          align: 'right',
          sortable: true,
          sortValue: (t) => t.amountInr || t.coins || 0,
          render: (t) => (
            <span
              className={`tabular-nums font-semibold ${
                t.direction === 'credit' ? 'text-emerald-700' : 'text-slate-900'
              }`}
            >
              {t.direction === 'credit' ? '+' : '-'}
              {t.amountInr > 0 ? `₹${formatInr(t.amountInr)}` : `${t.coins ?? 0} coins`}
            </span>
          ),
        },
        {
          key: 'date',
          label: 'Date',
          sortable: true,
          sortValue: (t) => t.createdAt,
          render: (t) => <span className="text-xs text-slate-500">{t.dateLabel}</span>,
        },
      ];

      return (
        <AdminDataTable
          key="tbl_transactions"
          title="Transactions Ledger"
          subtitle="Audit platform-wide coin recharges, calls, subscriptions, and creator gift credits."
          rows={mergedTransactions}
          columns={cols}
          searchPlaceholder="Search by title, details, category, or user ID..."
          searchFilter={(t, q) =>
            t.title.toLowerCase().includes(q) ||
            t.details.toLowerCase().includes(q) ||
            t.category.toLowerCase().includes(q) ||
            t.userId.toLowerCase().includes(q)
          }
          filterLabel="Ledger"
          filterOptions={[
            { label: 'Creator Ledger', value: 'creator' },
            { label: 'Member Ledger', value: 'member' },
          ]}
          filterPredicate={(t, f) => t._ledger === f}
          addLabel="Add Transaction"
          onAdd={() => setCrudModal({ section: 'transactions', mode: 'create' })}
          onView={(t) => setDetailState({ section: 'transactions', id: t.id, ledger: t._ledger })}
          onEdit={(t) => setCrudModal({ section: 'transactions', mode: 'edit', record: t })}
          onDelete={(t) =>
            setDeleteTarget({
              section: 'transactions',
              id: t.id,
              label: t.title,
              ledger: t._ledger,
            })
          }
        />
      );
    }

    if (activeSection === 'payouts') {
      const cols: TableColumn<(typeof state.payouts)[number]>[] = [
        {
          key: 'creator',
          label: 'Creator',
          sortable: true,
          sortValue: (p) => p.creatorId,
          render: (p) => {
            const u = state.registeredUsers.find((usr) => usr.id === p.creatorId);
            return (
              <div className="text-left">
                <div className="font-semibold text-slate-900">{u?.fullName ?? p.creatorId}</div>
                <div className="text-[11px] text-slate-500">{p.destination}</div>
              </div>
            );
          },
        },
        {
          key: 'method',
          label: 'Method',
          sortable: true,
          sortValue: (p) => p.method,
          render: (p) => <span className="text-slate-600">{p.method}</span>,
        },
        {
          key: 'amount',
          label: 'Amount',
          align: 'right',
          sortable: true,
          sortValue: (p) => p.amountInr,
          render: (p) => (
            <span className="tabular-nums font-semibold text-slate-900">
              ₹{formatInr(p.amountInr)}
            </span>
          ),
        },
        {
          key: 'status',
          label: 'Status',
          sortable: true,
          sortValue: (p) => p.status,
          render: (p) => (
            <span className={`font-semibold capitalize ${statusTone(p.status)}`}>{p.status}</span>
          ),
        },
        {
          key: 'date',
          label: 'Requested',
          sortable: true,
          sortValue: (p) => p.createdAt,
          render: (p) => <span className="text-xs text-slate-500">{p.dateLabel}</span>,
        },
      ];

      return (
        <AdminDataTable
          key="tbl_payouts"
          title="Payout Requests"
          subtitle="Approve, settle, and track creator UPI and bank withdrawal requests."
          rows={state.payouts}
          columns={cols}
          searchPlaceholder="Search by creator ID, UPI/bank destination, or status..."
          searchFilter={(p, q) =>
            p.creatorId.toLowerCase().includes(q) ||
            p.destination.toLowerCase().includes(q) ||
            p.method.toLowerCase().includes(q)
          }
          filterLabel="Status"
          filterOptions={[
            { label: 'Processing', value: 'processing' },
            { label: 'Completed', value: 'completed' },
            { label: 'Failed', value: 'failed' },
          ]}
          filterPredicate={(p, f) => p.status === f}
          addLabel="New Payout"
          onAdd={() => setCrudModal({ section: 'payouts', mode: 'create' })}
          onView={(p) => setDetailState({ section: 'payouts', id: p.id })}
          onEdit={(p) => setCrudModal({ section: 'payouts', mode: 'edit', record: p })}
          onDelete={(p) =>
            setDeleteTarget({
              section: 'payouts',
              id: p.id,
              label: `Payout ₹${formatInr(p.amountInr)}`,
            })
          }
        />
      );
    }

    if (activeSection === 'plans') {
      const cols: TableColumn<(typeof state.plans)[number]>[] = [
        {
          key: 'name',
          label: 'Plan Tier',
          sortable: true,
          sortValue: (p) => p.name,
          render: (p) => (
            <div className="text-left">
              <div className="font-semibold text-slate-900">
                {p.name}{' '}
                {p.popular && <span className="text-[11px] text-[#E11D64]">· Popular</span>}
              </div>
              <div className="text-[11px] text-slate-500">{p.features.length} perks included</div>
            </div>
          ),
        },
        {
          key: 'duration',
          label: 'Duration',
          sortable: true,
          sortValue: (p) => p.durationDays,
          render: (p) => <span className="text-slate-600">{p.durationLabel}</span>,
        },
        {
          key: 'price',
          label: 'Price',
          align: 'right',
          sortable: true,
          sortValue: (p) => p.priceInr,
          render: (p) => (
            <span className="tabular-nums font-semibold text-slate-900">
              ₹{formatInr(p.priceInr)}
            </span>
          ),
        },
      ];

      return (
        <AdminDataTable
          key="tbl_plans"
          title="Subscription Plans"
          subtitle="Configure Private Space membership pricing, durations, and perks live for the mobile app."
          rows={state.plans}
          columns={cols}
          searchPlaceholder="Search subscription plans..."
          searchFilter={(p, q) =>
            p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q)
          }
          addLabel="Add Plan"
          onAdd={() => setCrudModal({ section: 'plans', mode: 'create' })}
          onView={(p) => setDetailState({ section: 'plans', id: p.id })}
          onEdit={(p) => setCrudModal({ section: 'plans', mode: 'edit', record: p })}
          onDelete={(p) => setDeleteTarget({ section: 'plans', id: p.id, label: p.name })}
        />
      );
    }

    if (activeSection === 'gifts') {
      const cols: TableColumn<(typeof state.gifts)[number]>[] = [
        {
          key: 'gift',
          label: 'Virtual Gift',
          sortable: true,
          sortValue: (g) => g.name,
          render: (g) => (
            <div className="flex items-center gap-2.5">
              <span className="text-xl leading-none">{g.emoji}</span>
              <span className="font-semibold text-slate-900">{g.name}</span>
            </div>
          ),
        },
        {
          key: 'coins',
          label: 'Member Cost',
          align: 'right',
          sortable: true,
          sortValue: (g) => g.coins,
          render: (g) => (
            <span className="tabular-nums text-amber-700 font-semibold">
              {g.coins.toLocaleString('en-IN')} coins
            </span>
          ),
        },
        {
          key: 'inr',
          label: 'Creator Value',
          align: 'right',
          sortable: true,
          sortValue: (g) => g.inrValue,
          render: (g) => (
            <span className="tabular-nums text-emerald-700 font-semibold">
              ₹{formatInr(g.inrValue)}
            </span>
          ),
        },
      ];

      return (
        <AdminDataTable
          key="tbl_gifts"
          title="Virtual Gifts"
          subtitle="Manage the virtual gift catalog used in chats, voice/video calls, and live streams."
          rows={state.gifts}
          columns={cols}
          searchPlaceholder="Search gifts by name..."
          searchFilter={(g, q) => g.name.toLowerCase().includes(q)}
          addLabel="Add Virtual Gift"
          onAdd={() => setCrudModal({ section: 'gifts', mode: 'create' })}
          onView={(g) => setDetailState({ section: 'gifts', id: g.id })}
          onEdit={(g) => setCrudModal({ section: 'gifts', mode: 'edit', record: g })}
          onDelete={(g) => setDeleteTarget({ section: 'gifts', id: g.id, label: g.name })}
        />
      );
    }

    if (activeSection === 'reports') {
      const cols: TableColumn<(typeof state.reports)[number]>[] = [
        {
          key: 'target',
          label: 'Reported Account',
          sortable: true,
          sortValue: (r) => r.targetName,
          render: (r) => (
            <div className="text-left">
              <div className="font-semibold text-slate-900">{r.targetName}</div>
              <div className="text-[11px] text-slate-500">{r.reason}</div>
            </div>
          ),
        },
        {
          key: 'context',
          label: 'Context',
          sortable: true,
          sortValue: (r) => r.context,
          render: (r) => <span className="capitalize text-slate-600">{r.context}</span>,
        },
        {
          key: 'status',
          label: 'Status',
          sortable: true,
          sortValue: (r) => r.status ?? 'open',
          render: (r) => {
            const st = r.status ?? 'open';
            return <span className={`font-semibold capitalize ${statusTone(st)}`}>{st}</span>;
          },
        },
      ];

      return (
        <AdminDataTable
          key="tbl_reports"
          title="Safety Reports"
          subtitle="Investigate user reports across profiles, chats, calls, and live broadcasts."
          rows={state.reports}
          columns={cols}
          searchPlaceholder="Search reports by user name, reason, or context..."
          searchFilter={(r, q) =>
            r.targetName.toLowerCase().includes(q) ||
            r.reason.toLowerCase().includes(q) ||
            r.context.toLowerCase().includes(q)
          }
          filterLabel="Status"
          filterOptions={[
            { label: 'Open', value: 'open' },
            { label: 'Investigating', value: 'investigating' },
            { label: 'Resolved', value: 'resolved' },
            { label: 'Dismissed', value: 'dismissed' },
          ]}
          filterPredicate={(r, f) => (r.status ?? 'open') === f}
          addLabel="Log Report"
          onAdd={() => setCrudModal({ section: 'reports', mode: 'create' })}
          onView={(r) => setDetailState({ section: 'reports', id: r.id })}
          onEdit={(r) => setCrudModal({ section: 'reports', mode: 'edit', record: r })}
          onDelete={(r) =>
            setDeleteTarget({ section: 'reports', id: r.id, label: `Report on ${r.targetName}` })
          }
        />
      );
    }

    const blockCols: TableColumn<(typeof state.blocks)[number]>[] = [
      {
        key: 'user',
        label: 'Blocked User',
        sortable: true,
        sortValue: (b) => b.blockedUserName,
        render: (b) => (
          <div className="flex items-center gap-2.5">
            <SafeImage
              src={b.blockedUserAvatar}
              alt={b.blockedUserName}
              className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
            />
            <div className="text-left">
              <div className="font-semibold text-slate-900">{b.blockedUserName}</div>
              <div className="text-[11px] text-slate-500">{b.blockedUserId}</div>
            </div>
          </div>
        ),
      },
      {
        key: 'reason',
        label: 'Reason',
        render: (b) => <span className="text-slate-700">{b.reason || 'Safety restriction'}</span>,
      },
      {
        key: 'blocker',
        label: 'Initiated By',
        render: (b) => <span className="text-xs text-slate-500">{b.blockerId}</span>,
      },
    ];

    return (
      <AdminDataTable
        key="tbl_blocks"
        title="Blocked Users"
        subtitle="Manage blocked accounts across the platform and restore access if needed."
        rows={state.blocks}
        columns={blockCols}
        searchPlaceholder="Search blocked users by name or reason..."
        searchFilter={(b, q) =>
          b.blockedUserName.toLowerCase().includes(q) ||
          (b.reason ?? '').toLowerCase().includes(q)
        }
        addLabel="Add Block Entry"
        onAdd={() => setCrudModal({ section: 'blocks', mode: 'create' })}
        onView={(b) => setDetailState({ section: 'blocks', id: b.id })}
        onEdit={(b) => setCrudModal({ section: 'blocks', mode: 'edit', record: b })}
        onDelete={(b) =>
          setDeleteTarget({ section: 'blocks', id: b.id, label: b.blockedUserName })
        }
      />
    );
  };

  return (
    <div className="w-full h-[100dvh] bg-slate-50 text-slate-900 flex overflow-hidden">
      {/* MS Word-Style Collapsible Left Navigation Pane */}
      <AdminNavPane
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        counts={navCounts}
        desktopOpen={desktopPaneOpen}
        mobileOpen={mobilePaneOpen}
        onCloseMobile={() => setMobilePaneOpen(false)}
        onSwitchToMobile={(role) => loginAsDemo(role)}
        onResetSeed={() => setResetConfirmOpen(true)}
      />

      {/* Right Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
        {/* Top Utility & Breadcrumb Bar */}
        <header className="h-14 shrink-0 bg-white border-b border-slate-200 px-3 sm:px-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            {/* Mobile Hamburger to Open Navigation Pane */}
            <button
              type="button"
              onClick={() => setMobilePaneOpen(true)}
              aria-label="Open navigation pane"
              className="lg:hidden w-9 h-9 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-700 hover:text-slate-900 hover:bg-slate-100 cursor-pointer shrink-0"
            >
              <Menu size={18} />
            </button>

            {/* Desktop Toggle Navigation Pane Button */}
            <button
              type="button"
              onClick={() => setDesktopPaneOpen((o) => !o)}
              title={desktopPaneOpen ? 'Collapse Navigation Pane' : 'Expand Navigation Pane'}
              aria-label={desktopPaneOpen ? 'Collapse navigation pane' : 'Expand navigation pane'}
              className="hidden lg:inline-flex w-9 h-9 rounded-lg bg-slate-50 border border-slate-200 items-center justify-center text-slate-600 hover:text-slate-900 hover:border-slate-300 cursor-pointer shrink-0"
            >
              {desktopPaneOpen ? <PanelLeftClose size={17} /> : <PanelLeftOpen size={17} />}
            </button>

            {/* Breadcrumb Trail */}
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs sm:text-sm min-w-0 overflow-hidden"
            >
              <button
                type="button"
                onClick={() => handleSelectSection('dashboard')}
                className="text-slate-500 hover:text-slate-900 whitespace-nowrap cursor-pointer hidden sm:inline"
              >
                Mingle Admin
              </button>
              <ChevronRight size={13} className="text-slate-300 shrink-0 hidden sm:inline" />
              <span className="text-slate-500 whitespace-nowrap hidden md:inline">
                {sectionMeta.groupLabel}
              </span>
              <ChevronRight size={13} className="text-slate-300 shrink-0 hidden md:inline" />
              <button
                type="button"
                onClick={() => setDetailState(null)}
                className={`truncate cursor-pointer ${
                  detailState
                    ? 'text-slate-500 hover:text-slate-900'
                    : 'font-semibold text-slate-900'
                }`}
              >
                {sectionMeta.label}
              </button>
              {detailState && (
                <>
                  <ChevronRight size={13} className="text-slate-300 shrink-0" />
                  <span className="font-semibold text-[#C8004F] whitespace-nowrap">Details</span>
                </>
              )}
            </nav>
          </div>

          <button
            type="button"
            onClick={handleReturnToMobile}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800 hover:border-[#E11D64] hover:text-[#C8004F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Smartphone size={14} className="text-[#E11D64]" />
            <span className="hidden sm:inline">Mobile App</span>
            <span className="sm:hidden">App</span>
          </button>
        </header>

        {/* Scrollable Content Viewport */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="max-w-7xl mx-auto">{renderSectionContent()}</div>
        </main>
      </div>

      {/* Create / Edit Modal */}
      {crudModal && (
        <AdminCrudModal
          section={crudModal.section}
          mode={crudModal.mode}
          initialRecord={crudModal.record}
          onClose={() => setCrudModal(null)}
        />
      )}

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <AdminDeleteDialog
          label={deleteTarget.label}
          onConfirm={handleConfirmDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}

      {/* Reset Demo Seed Data Confirmation Dialog */}
      {resetConfirmOpen && (
        <AdminDeleteDialog
          label="all custom changes and restore default seed data"
          onConfirm={() => {
            resetDemoData();
            setDetailState(null);
            setResetConfirmOpen(false);
          }}
          onCancel={() => setResetConfirmOpen(false)}
        />
      )}
    </div>
  );
};
