import React, { useMemo } from 'react';
import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  CreditCard,
  Radio,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { computeEarningsSummary, formatInr } from '../../utils/earningsMath';
import { DonutChart, SafeImage } from '../shared/CommonUI';
import { AdminSectionId } from './adminTypes';

interface AdminDashboardOverviewProps {
  onNavigateSection: (section: AdminSectionId, detailId?: string) => void;
}

export const AdminDashboardOverview: React.FC<AdminDashboardOverviewProps> = ({
  onNavigateSection,
}) => {
  const { state, adminUpsertVerification, adminUpsertPayout } = useApp();

  const verificationsList = useMemo(
    () => Object.values(state.verifications),
    [state.verifications]
  );

  const pendingKycs = useMemo(
    () => verificationsList.filter((v) => v.status === 'pending'),
    [verificationsList]
  );

  const verifiedUsersCount = useMemo(
    () => state.registeredUsers.filter((u) => u.verificationStatus === 'verified').length,
    [state.registeredUsers]
  );

  const activeLiveStreams = useMemo(
    () => state.liveSessions.filter((s) => s.isLive),
    [state.liveSessions]
  );

  const pendingPayouts = useMemo(
    () => state.payouts.filter((p) => p.status === 'processing'),
    [state.payouts]
  );

  const pendingPayoutTotal = useMemo(
    () => pendingPayouts.reduce((acc, p) => acc + p.amountInr, 0),
    [pendingPayouts]
  );

  const openReports = useMemo(
    () => state.reports.filter((r) => (r.status ?? 'open') === 'open' || r.status === 'investigating'),
    [state.reports]
  );

  const earningsSummary = useMemo(
    () => computeEarningsSummary(state.creatorTransactions, 'all'),
    [state.creatorTransactions]
  );

  const activeBookingsCount = useMemo(
    () => state.bookings.filter((b) => b.status === 'requested' || b.status === 'confirmed').length,
    [state.bookings]
  );

  const kpis: {
    label: string;
    value: string;
    sub: string;
    icon: React.ReactNode;
    accent: string;
    section: AdminSectionId;
  }[] = [
    {
      label: 'Total Users',
      value: String(state.registeredUsers.length),
      sub: `${verifiedUsersCount} verified 18+`,
      icon: <Users size={16} />,
      accent: 'text-[#E11D64]',
      section: 'users',
    },
    {
      label: 'Pending 18+ KYC',
      value: String(pendingKycs.length),
      sub: `${verificationsList.length} total submissions`,
      icon: <ShieldCheck size={16} />,
      accent: 'text-amber-600',
      section: 'verifications',
    },
    {
      label: 'Live Rooms Active',
      value: String(activeLiveStreams.length),
      sub: `${activeLiveStreams.reduce((a, s) => a + s.viewersCount, 0).toLocaleString('en-IN')} watching`,
      icon: <Radio size={16} />,
      accent: 'text-emerald-600',
      section: 'live_streams',
    },
    {
      label: 'Creator Earnings',
      value: `₹${formatInr(earningsSummary.allTimeInr)}`,
      sub: `₹${formatInr(earningsSummary.todayInr)} today`,
      icon: <TrendingUp size={16} />,
      accent: 'text-amber-600',
      section: 'transactions',
    },
    {
      label: 'Pending Payouts',
      value: `₹${formatInr(pendingPayoutTotal)}`,
      sub: `${pendingPayouts.length} requests processing`,
      icon: <CreditCard size={16} />,
      accent: 'text-sky-600',
      section: 'payouts',
    },
    {
      label: 'Open Reports',
      value: String(openReports.length),
      sub: `${state.blocks.length} blocked accounts`,
      icon: <ShieldAlert size={16} />,
      accent: 'text-red-600',
      section: 'reports',
    },
  ];

  const getUserName = (userId: string) => {
    const user = state.registeredUsers.find((u) => u.id === userId);
    return user ? user.fullName : userId;
  };

  const getUserAvatar = (userId: string) => {
    const user = state.registeredUsers.find((u) => u.id === userId);
    return user?.avatar ?? '';
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Platform Overview
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Real-time snapshot of Mingle members, creators, 18+ verification, revenue, and safety.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigateSection('bookings')}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 hover:border-[#E11D64] hover:text-slate-900 transition-colors cursor-pointer"
        >
          <Calendar size={14} className="text-[#E11D64]" />
          <span>{activeBookingsCount} Active Online Bookings</span>
          <ArrowUpRight size={13} />
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {kpis.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => onNavigateSection(kpi.section)}
            className="text-left bg-white border border-slate-200 hover:border-[#E11D64]/70 rounded-xl p-3.5 transition-colors cursor-pointer group"
          >
            <div className="flex items-center justify-between gap-2 text-slate-500 mb-2">
              <span className="text-[11px] font-medium truncate">{kpi.label}</span>
              <span className={`${kpi.accent} shrink-0`}>{kpi.icon}</span>
            </div>
            <div className="text-xl sm:text-2xl font-bold text-slate-900 tabular-nums tracking-tight">
              {kpi.value}
            </div>
            <div className="text-[11px] text-slate-500 mt-1 truncate group-hover:text-slate-700">
              {kpi.sub}
            </div>
          </button>
        ))}
      </div>

      {/* Main Analytics + Action Queues Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Revenue Breakdown Panel */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Creator Revenue Mix</h2>
              <p className="text-xs text-slate-500">All-time online sessions, calls & gifts</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSection('transactions')}
              className="text-xs font-medium text-[#E11D64] hover:text-[#C8004F] inline-flex items-center gap-1 cursor-pointer"
            >
              Ledger <ArrowUpRight size={13} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
            <DonutChart
              theme="light"
              slices={earningsSummary.breakdown.map((b) => ({
                label: b.label,
                percentage: b.percentage,
                color: b.color,
              }))}
              centerAmount={formatInr(earningsSummary.allTimeInr)}
              centerLabel="Gross Volume"
            />

            <div className="space-y-2.5">
              {earningsSummary.breakdown.map((item) => (
                <div key={item.category} className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-slate-700 truncate">{item.label}</span>
                  </div>
                  <div className="text-right tabular-nums shrink-0">
                    <span className="font-semibold text-slate-900">₹{formatInr(item.amountInr)}</span>
                    <span className="text-slate-500 ml-1.5 text-[11px]">{item.percentage}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Pending 18+ KYC Review Queue */}
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Pending 18+ KYC Queue</h2>
              <p className="text-xs text-slate-500">
                Verify age & identity before accounts can call, stream, or earn
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSection('verifications')}
              className="text-xs font-medium text-[#E11D64] hover:text-[#C8004F] inline-flex items-center gap-1 cursor-pointer"
            >
              View all <ArrowUpRight size={13} />
            </button>
          </div>

          {pendingKycs.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
              <CheckCircle2 size={28} className="text-emerald-600 mb-2" />
              <p className="text-sm font-medium text-slate-900">All 18+ verifications reviewed</p>
              <p className="text-xs text-slate-500">No pending KYC items in queue.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingKycs.slice(0, 5).map((ver) => (
                <div
                  key={ver.id}
                  className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <SafeImage
                      src={getUserAvatar(ver.userId)}
                      alt={getUserName(ver.userId)}
                      className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                        {getUserName(ver.userId)}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        DOB {ver.dateOfBirth} · {ver.idDocumentType.replace('_', ' ').toUpperCase()} ·
                        Selfie {ver.selfieUploaded ? 'Uploaded' : 'Missing'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        adminUpsertVerification({
                          ...ver,
                          status: 'verified',
                          reviewedAt: new Date().toISOString(),
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigateSection('verifications', ver.userId)}
                      className="px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-200 cursor-pointer"
                    >
                      Inspect
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Pending Payouts & Safety Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Pending Payouts */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Creator Payout Queue</h2>
              <p className="text-xs text-slate-500">UPI & Bank transfer withdrawal requests</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSection('payouts')}
              className="text-xs font-medium text-[#E11D64] hover:text-[#C8004F] inline-flex items-center gap-1 cursor-pointer"
            >
              Manage <ArrowUpRight size={13} />
            </button>
          </div>
          {pendingPayouts.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No pending payouts waiting for settlement.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingPayouts.slice(0, 4).map((po) => (
                <div key={po.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                      {getUserName(po.creatorId)}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {po.method} · {po.destination} · {po.dateLabel}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-bold text-slate-900 tabular-nums">
                      ₹{formatInr(po.amountInr)}
                    </span>
                    <button
                      type="button"
                      onClick={() => adminUpsertPayout({ ...po, status: 'completed' })}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                    >
                      Mark Paid
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Open Safety Reports */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Trust & Safety Reports</h2>
              <p className="text-xs text-slate-500">Open moderation tickets across rooms & chats</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSection('reports')}
              className="text-xs font-medium text-[#E11D64] hover:text-[#C8004F] inline-flex items-center gap-1 cursor-pointer"
            >
              Review all <ArrowUpRight size={13} />
            </button>
          </div>
          {openReports.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              Zero open safety reports. Community standing is healthy.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {openReports.slice(0, 4).map((rep) => (
                <div key={rep.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-semibold text-slate-900 truncate">
                      {rep.targetName}{' '}
                      <span className="text-[11px] font-normal text-[#E11D64]">
                        ({rep.context})
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">{rep.reason}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigateSection('reports', rep.id)}
                    className="px-3 py-1.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-[#C8004F] hover:bg-rose-100 shrink-0 cursor-pointer"
                  >
                    Inspect
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
