import React, { useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Gift,
  Headphones,
  Image as ImageIcon,
  Plus,
  Save,
  Shield,
  Sparkles,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { uploadMediaFile } from '../services/mediaUpload';
import type {
  BannerSlide,
  CoinPack,
  FreeCoinsConfig,
  ServicePricing,
  SubAdmin,
  SupportTicket,
} from '../models/types';
import { Badge, ConfirmDialog, fmtInr } from './ui';

const cardCls =
  'mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-5';
const inputCls =
  'w-full rounded-xl bg-[#2E071D] border border-[#FF2D7A]/45 px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FFC928]';
const labelCls = 'block text-[11px] font-semibold text-[#D9C9D0] mb-1';

export const PricingAndRewardsPage: React.FC = () => {
  const {
    state,
    adminUpdateServicePricing,
    adminUpdateFreeCoinsConfig,
    adminUpsertCoinPack,
    adminDeleteCoinPack,
  } = useApp();

  const [pricing, setPricing] = useState<ServicePricing>(state.servicePricing);
  const [freeCfg, setFreeCfg] = useState<FreeCoinsConfig>(state.freeCoinsConfig);
  const [packModal, setPackModal] = useState<{ open: boolean; isNew: boolean; pack: CoinPack }>({
    open: false,
    isNew: true,
    pack: { id: '', coins: 500, bonus: 50, priceInr: 199, tag: '' },
  });
  const [deletePackId, setDeletePackId] = useState<string | null>(null);

  const numField = (
    label: string,
    value: number,
    onChange: (v: number) => void,
    suffix?: string,
  ) => (
    <div>
      <label className={labelCls}>
        {label} {suffix ? <span className="text-[#9E8892]">({suffix})</span> : null}
      </label>
      <input
        type="number"
        min={0}
        value={value}
        onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
        className={inputCls}
      />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Service Pricing & Earning Rates */}
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FF1469]/20 border border-[#FF1469]/40 flex items-center justify-center text-[#FF4F93]">
              <Coins size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Service Coin Pricing &amp; Female Creator Share</h2>
              <p className="text-xs text-[#D9C9D0]">
                Set per-minute coin charges for Male members and per-minute ₹ share for Female creators. Private Space remains subscription-gated.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => adminUpdateServicePricing(pricing)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF1469] to-[#E10B57] text-xs font-bold text-white shadow-[0_0_14px_rgba(255,20,105,0.45)] cursor-pointer"
          >
            <Save size={14} /> Save Coin Pricing
          </button>
        </div>

        <div className="rounded-xl bg-[#2E071D] border border-[#FFC928]/45 px-4 py-2.5 mb-4 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[#FFE36B]">
            Duration Payout Rule: &lt;30s → ₹0 • 30s–1m20s → Half-min pay • &gt;1m20s → Full per-minute share
          </span>
          <span className="text-[#D9C9D0]">Rate updates apply to new sessions</span>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#FF4D97]/40 bg-[#2E071D]/90 mb-4">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#4B0B2E]/90 text-[#FFE36B] text-[11px] font-bold border-b border-[#FF4D97]/35">
                <th className="px-3 py-2.5 uppercase">Service</th>
                <th className="px-3 py-2.5 uppercase">Male Charge (Coins/min)</th>
                <th className="px-3 py-2.5 uppercase">Female Share (₹/min)</th>
                <th className="px-3 py-2.5 uppercase">Billing Interval</th>
                <th className="px-3 py-2.5 uppercase">Min Billed</th>
                <th className="px-3 py-2.5 uppercase">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D7A]/20 text-xs">
              {(
                [
                  ['Video Call', 'videoCallCoinsPerMin', 'videoCallFemaleInrPerMin'],
                  ['Audio Call', 'audioCallCoinsPerMin', 'audioCallFemaleInrPerMin'],
                  ['Private Chat', 'privateChatCoinsPerMin', 'privateChatFemaleInrPerMin'],
                  ['Random Video', 'randomVideoCoinsPerMin', 'randomVideoFemaleInrPerMin'],
                  ['Random Audio', 'randomAudioCoinsPerMin', 'randomAudioFemaleInrPerMin'],
                  ['Random Chat', 'randomChatCoinsPerMin', 'randomChatFemaleInrPerMin'],
                  ['Live Stream', 'liveStreamCoinsPerMin', 'liveStreamFemaleInrPerMin'],
                  ['Group Room', 'groupRoomCoinsPerMin', 'groupRoomFemaleInrPerMin'],
                ] as const
              ).map(([label, maleKey, femaleKey]) => (
                <tr key={maleKey} className="hover:bg-[#FF1469]/10">
                  <td className="px-3 py-2 font-bold text-white whitespace-nowrap">{label}</td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min={0}
                      value={Number(pricing[maleKey] ?? 0)}
                      onChange={(e) =>
                        setPricing({ ...pricing, [maleKey]: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-24 rounded-lg bg-[#1A050E] border border-[#FF2D7A]/45 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#FFC928]"
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="number"
                      min={0}
                      value={Number(pricing[femaleKey] ?? 0)}
                      onChange={(e) =>
                        setPricing({ ...pricing, [femaleKey]: Math.max(0, Number(e.target.value) || 0) })
                      }
                      className="w-24 rounded-lg bg-[#1A050E] border border-[#FFC928]/45 px-2.5 py-1.5 text-xs text-[#FFE36B] focus:outline-none focus:border-[#FFC928]"
                    />
                  </td>
                  <td className="px-3 py-2 text-[#D9C9D0] whitespace-nowrap">Per minute</td>
                  <td className="px-3 py-2 text-[#D9C9D0] whitespace-nowrap">None</td>
                  <td className="px-3 py-2 whitespace-nowrap">
                    <Badge value={Number(pricing[maleKey] ?? 0) > 0 ? 'Active' : 'Free'} tone="green" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {numField('Min Withdrawal Limit', pricing.minWithdrawalInr ?? 500, (v) =>
            setPricing({ ...pricing, minWithdrawalInr: v }),
            'INR',
          )}
          {numField('Referral Bonus', pricing.referralBonusCoins ?? 50, (v) =>
            setPricing({ ...pricing, referralBonusCoins: v }),
            'coins',
          )}
          {numField('Welcome Bonus', pricing.welcomeBonusCoins ?? 50, (v) =>
            setPricing({ ...pricing, welcomeBonusCoins: v }),
            'coins',
          )}
        </div>
      </div>

      {/* Free Coins & Daily Check-In Config */}
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FFC928]/15 border border-[#FFC928]/40 flex items-center justify-center text-[#FFC928]">
              <Gift size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">Free Coins &amp; Daily Rewards</h2>
              <p className="text-xs text-[#D9C9D0]">
                Configure daily check-in coins, streak bonuses, and free talk time for new members.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => adminUpdateFreeCoinsConfig(freeCfg)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FFC928] text-xs font-bold text-[#380923] cursor-pointer"
          >
            <Save size={14} /> Save Rewards
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
          {numField('Daily Check-In Base', freeCfg.dailyCheckInCoins, (v) =>
            setFreeCfg({ ...freeCfg, dailyCheckInCoins: v }),
            'coins',
          )}
          {numField('Streak Bonus / Day', freeCfg.streakBonusCoins, (v) =>
            setFreeCfg({ ...freeCfg, streakBonusCoins: v }),
            'coins',
          )}
          {numField('New User Free Talk Time', freeCfg.newUserFreeMinutes, (v) =>
            setFreeCfg({ ...freeCfg, newUserFreeMinutes: v }),
            'mins',
          )}
        </div>

        <div className="flex flex-wrap gap-4">
          <label className="inline-flex items-center gap-2 text-xs text-white cursor-pointer">
            <input
              type="checkbox"
              checked={freeCfg.enableDailyCheckIn}
              onChange={(e) => setFreeCfg({ ...freeCfg, enableDailyCheckIn: e.target.checked })}
              className="accent-[#FF1469]"
            />
            Enable Daily Check-In Rewards
          </label>
          <label className="inline-flex items-center gap-2 text-xs text-white cursor-pointer">
            <input
              type="checkbox"
              checked={freeCfg.enableAdRewards}
              onChange={(e) => setFreeCfg({ ...freeCfg, enableAdRewards: e.target.checked })}
              className="accent-[#FF1469]"
            />
            Enable Bonus Reward Claims
          </label>
        </div>
      </div>

      {/* Coin Recharge Packages */}
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#10B981]/15 border border-[#10B981]/40 flex items-center justify-center text-[#34D399]">
              <Sparkles size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                Coin Recharge Packages ({state.coinPacks.length})
              </h2>
              <p className="text-xs text-[#D9C9D0]">
                Live packages shown in the Male Wallet &amp; Recharge screen.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              setPackModal({
                open: true,
                isNew: true,
                pack: {
                  id: `pack-${Date.now()}`,
                  coins: 500,
                  bonus: 50,
                  priceInr: 199,
                  tag: 'Popular',
                },
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FF1469]/20 border border-[#FF1469]/50 text-xs font-bold text-[#FF8BB3] hover:bg-[#FF1469]/30 cursor-pointer"
          >
            <Plus size={14} /> Add Package
          </button>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#FF4D97]/40 bg-[#2E071D]/90">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#4B0B2E]/90 text-[#FFE36B] text-[11px] font-bold border-b border-[#FF4D97]/35">
                <th className="px-3 py-2.5 uppercase">Base Coins</th>
                <th className="px-3 py-2.5 uppercase">Bonus</th>
                <th className="px-3 py-2.5 uppercase">Total Coins</th>
                <th className="px-3 py-2.5 uppercase">Price</th>
                <th className="px-3 py-2.5 uppercase">Tag</th>
                <th className="px-3 py-2.5 uppercase text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D7A]/20">
              {state.coinPacks.map((pack) => {
                const bonus = pack.bonusCoins ?? pack.bonus ?? 0;
                return (
                <tr key={pack.id} className="hover:bg-[#FF1469]/10">
                  <td className="px-3 py-2.5 text-xs font-bold text-white whitespace-nowrap">{pack.coins.toLocaleString('en-IN')} Coins</td>
                  <td className="px-3 py-2.5 text-xs font-semibold text-[#34D399] whitespace-nowrap">+{bonus.toLocaleString('en-IN')}</td>
                  <td className="px-3 py-2.5 text-xs font-extrabold text-[#FFE36B] whitespace-nowrap">{(pack.coins + bonus).toLocaleString('en-IN')}</td>
                  <td className="px-3 py-2.5 text-xs font-bold text-[#FFC928] whitespace-nowrap">{fmtInr(pack.priceInr)}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    {pack.tag ? <Badge value={pack.tag} tone="gold" /> : pack.popular ? <Badge value="Popular" tone="pink" /> : <span className="text-xs text-[#9E8892]">Active</span>}
                  </td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPackModal({ open: true, isNew: false, pack: { ...pack } })}
                        className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-white hover:bg-white/20 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletePackId(pack.id)}
                        className="p-1.5 rounded-full bg-red-500/15 text-red-400 hover:bg-red-500/25 cursor-pointer"
                        aria-label="Delete package"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pack Modal */}
      {packModal.open && (
        <div className="fixed inset-0 z-50 bg-[#1B0410]/65 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl mingle-panel-pink light-streak-top light-streak-bottom p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                {packModal.isNew ? 'Add Coin Package' : 'Edit Coin Package'}
              </h3>
              <button
                type="button"
                onClick={() => setPackModal({ ...packModal, open: false })}
                className="text-[#D9C9D0] hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {numField('Base Coins', packModal.pack.coins, (v) =>
                setPackModal({ ...packModal, pack: { ...packModal.pack, coins: v } }),
              )}
              {numField('Bonus Coins', packModal.pack.bonusCoins ?? packModal.pack.bonus ?? 0, (v) =>
                setPackModal({ ...packModal, pack: { ...packModal.pack, bonusCoins: v, bonus: v } }),
              )}
              {numField('Price (INR)', packModal.pack.priceInr, (v) =>
                setPackModal({ ...packModal, pack: { ...packModal.pack, priceInr: v } }),
              )}
              <div>
                <label className={labelCls}>Badge Tag (optional)</label>
                <input
                  type="text"
                  value={packModal.pack.tag ?? ''}
                  onChange={(e) =>
                    setPackModal({
                      ...packModal,
                      pack: { ...packModal.pack, tag: e.target.value },
                    })
                  }
                  placeholder="Popular / Best Value"
                  className={inputCls}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPackModal({ ...packModal, open: false })}
                className="px-3.5 py-2 rounded-xl bg-white/10 text-xs font-semibold text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  adminUpsertCoinPack(packModal.pack, packModal.isNew);
                  setPackModal({ ...packModal, open: false });
                }}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF1469] to-[#E10B57] text-xs font-bold text-white cursor-pointer"
              >
                Save Package
              </button>
            </div>
          </div>
        </div>
      )}

      {deletePackId && (
        <ConfirmDialog
          message="Remove this recharge package from the member wallet?"
          onClose={() => setDeletePackId(null)}
          onConfirm={() => {
            adminDeleteCoinPack(deletePackId);
            setDeletePackId(null);
          }}
        />
      )}
    </div>
  );
};

export const SupportTicketsPage: React.FC = () => {
  const {
    state,
    adminUpdateSupportTicket,
    adminDeleteSupportTicket,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState<'all' | SupportTicket['status']>('all');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const tickets = (state.supportTickets ?? []).filter(
    (t) => statusFilter === 'all' || t.status === statusFilter,
  );

  return (
    <div className="space-y-6">
      {/* Support Tickets */}
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FF1469]/20 border border-[#FF1469]/40 flex items-center justify-center text-[#FF4F93]">
              <Headphones size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                Customer Support Tickets ({state.supportTickets.length})
              </h2>
              <p className="text-xs text-[#D9C9D0]">
                Reply to member &amp; creator issues and update ticket resolution status.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['all', 'open', 'in_progress', 'resolved', 'closed'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold capitalize cursor-pointer ${
                  statusFilter === s
                    ? 'bg-[#FF1469] text-white'
                    : 'bg-[#2E071D] text-[#D9C9D0] border border-[#661238]'
                }`}
              >
                {s.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#FF4D97]/40 bg-[#2E071D]/90">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#4B0B2E]/90 text-[#FFE36B] text-[11px] font-bold border-b border-[#FF4D97]/35">
                <th className="px-3 py-2.5 uppercase">User</th>
                <th className="px-3 py-2.5 uppercase">Category</th>
                <th className="px-3 py-2.5 uppercase">Subject &amp; Message</th>
                <th className="px-3 py-2.5 uppercase">Reply</th>
                <th className="px-3 py-2.5 uppercase">Status</th>
                <th className="px-3 py-2.5 uppercase text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D7A]/20">
              {tickets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-[#D9C9D0]">
                    No support tickets match this filter.
                  </td>
                </tr>
              ) : (
                tickets.map((ticket) => (
                  <tr key={ticket.id} className="hover:bg-[#FF1469]/10">
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="text-xs font-bold text-white">{ticket.userName}</div>
                      <Badge value={ticket.userRole} tone={ticket.userRole === 'female' ? 'pink' : 'gold'} />
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <Badge value={ticket.category} tone="gray" />
                    </td>
                    <td className="px-3 py-2.5 max-w-[220px]">
                      <p className="text-xs font-bold text-[#FFC928] truncate">{ticket.subject}</p>
                      <p className="text-[11px] text-[#E6D6DD] truncate">{ticket.message}</p>
                    </td>
                    <td className="px-3 py-2.5 min-w-[200px]">
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={replyDrafts[ticket.id] ?? ticket.adminReply ?? ''}
                          onChange={(e) =>
                            setReplyDrafts({ ...replyDrafts, [ticket.id]: e.target.value })
                          }
                          placeholder="Write reply..."
                          className="w-full rounded-lg bg-[#380923] border border-[#FF4D97]/45 px-2.5 py-1 text-[11px] text-white"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const reply = (replyDrafts[ticket.id] ?? ticket.adminReply ?? '').trim();
                            if (!reply) return;
                            adminUpdateSupportTicket({
                              ...ticket,
                              adminReply: reply,
                              status: ticket.status === 'open' ? 'resolved' : ticket.status,
                            });
                          }}
                          className="shrink-0 px-2.5 py-1 rounded-full bg-[#10B981]/20 border border-[#10B981]/40 text-[11px] font-bold text-[#34D399] cursor-pointer"
                        >
                          Send
                        </button>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <select
                        value={ticket.status}
                        onChange={(e) =>
                          adminUpdateSupportTicket({
                            ...ticket,
                            status: e.target.value as SupportTicket['status'],
                          })
                        }
                        className="rounded-lg bg-[#380923] border border-[#661238] px-2 py-1 text-[11px] text-white"
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                      </select>
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => adminDeleteSupportTicket(ticket.id)}
                        className="p-1.5 rounded-full bg-red-500/15 text-red-400 hover:bg-red-500/25 cursor-pointer"
                        aria-label="Delete ticket"
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const BannersOffersPage: React.FC = () => {
  const { state, adminUpsertBanner, adminDeleteBanner } = useApp();
  const [bannerModal, setBannerModal] = useState<{
    open: boolean;
    isNew: boolean;
    banner: BannerSlide;
  }>({
    open: false,
    isNew: true,
    banner: {
      id: '',
      title: '',
      subtitle: '',
      imageUrl: '',
      cta: 'Explore Now',
      targetScreen: 'discover',
    },
  });
  const [deleteBannerId, setDeleteBannerId] = useState<string | null>(null);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  const handleBannerImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingBanner(true);
    try {
      const res = await uploadMediaFile({ file, purpose: 'banner', type: 'photo' });
      setBannerModal((prev) => ({
        ...prev,
        banner: { ...prev.banner, imageUrl: res.url || res.objectKey },
      }));
    } finally {
      setUploadingBanner(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Banners & Offers */}
      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FFC928]/15 border border-[#FFC928]/40 flex items-center justify-center text-[#FFC928]">
              <ImageIcon size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                Home Carousel Banners ({state.banners.length})
              </h2>
              <p className="text-xs text-[#D9C9D0]">
                Promotional hero banners displayed on the Member Home carousel.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              setBannerModal({
                open: true,
                isNew: true,
                banner: {
                  id: `banner-${Date.now()}`,
                  title: 'New Mingle Event',
                  subtitle: 'Limited-time creator & coin offer',
                  imageUrl: '/assets/banners/banner-1.jpg',
                  cta: 'Explore Now',
                  targetScreen: 'discover',
                },
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FF1469]/20 border border-[#FF1469]/50 text-xs font-bold text-[#FF8BB3] hover:bg-[#FF1469]/30 cursor-pointer"
          >
            <Plus size={14} /> Add Banner
          </button>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#FF4D97]/40 bg-[#2E071D]/90">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#4B0B2E]/90 text-[#FFE36B] text-[11px] font-bold border-b border-[#FF4D97]/35">
                <th className="px-3 py-2.5 uppercase">Title</th>
                <th className="px-3 py-2.5 uppercase">Subtitle</th>
                <th className="px-3 py-2.5 uppercase">CTA</th>
                <th className="px-3 py-2.5 uppercase">Screen</th>
                <th className="px-3 py-2.5 uppercase text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D7A]/20">
              {state.banners.map((b) => (
                <tr key={b.id} className="hover:bg-[#FF1469]/10">
                  <td className="px-3 py-2.5 text-xs font-bold text-white whitespace-nowrap">{b.title}</td>
                  <td className="px-3 py-2.5 text-xs text-[#D9C9D0] max-w-[220px] truncate">{b.subtitle}</td>
                  <td className="px-3 py-2.5 text-xs font-semibold text-[#FFC928] whitespace-nowrap">{b.cta}</td>
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <Badge value={b.targetScreen} tone="pink" />
                  </td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setBannerModal({ open: true, isNew: false, banner: { ...b } })}
                        className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-white hover:bg-white/20 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteBannerId(b.id)}
                        className="p-1.5 rounded-full bg-red-500/15 text-red-400 hover:bg-red-500/25 cursor-pointer"
                        aria-label="Delete banner"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Banner Modal */}
      {bannerModal.open && (
        <div className="fixed inset-0 z-50 bg-[#1B0410]/65 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl mingle-panel-pink light-streak-top light-streak-bottom p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                {bannerModal.isNew ? 'Add Home Banner' : 'Edit Home Banner'}
              </h3>
              <button
                type="button"
                onClick={() => setBannerModal({ ...bannerModal, open: false })}
                className="text-[#D9C9D0] hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div>
              <label className={labelCls}>Title</label>
              <input
                type="text"
                value={bannerModal.banner.title}
                onChange={(e) =>
                  setBannerModal({
                    ...bannerModal,
                    banner: { ...bannerModal.banner, title: e.target.value },
                  })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Subtitle</label>
              <input
                type="text"
                value={bannerModal.banner.subtitle}
                onChange={(e) =>
                  setBannerModal({
                    ...bannerModal,
                    banner: { ...bannerModal.banner, subtitle: e.target.value },
                  })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Banner Image</label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={bannerModal.banner.imageUrl}
                  onChange={(e) =>
                    setBannerModal({
                      ...bannerModal,
                      banner: { ...bannerModal.banner, imageUrl: e.target.value },
                    })
                  }
                  placeholder="Upload image or enter URL"
                  className={inputCls}
                />
                <label className="shrink-0 px-3 py-2 rounded-xl bg-[#FF1469]/20 border border-[#FF1469]/50 text-[11px] font-bold text-[#FF8BB3] cursor-pointer">
                  {uploadingBanner ? 'Uploading...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleBannerImageUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>CTA Label</label>
                <input
                  type="text"
                  value={bannerModal.banner.cta}
                  onChange={(e) =>
                    setBannerModal({
                      ...bannerModal,
                      banner: { ...bannerModal.banner, cta: e.target.value },
                    })
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Target Screen</label>
                <select
                  value={bannerModal.banner.targetScreen}
                  onChange={(e) =>
                    setBannerModal({
                      ...bannerModal,
                      banner: {
                        ...bannerModal.banner,
                        targetScreen: e.target.value as BannerSlide['targetScreen'],
                      },
                    })
                  }
                  className={inputCls}
                >
                  <option value="discover">Discover</option>
                  <option value="live">Live Rooms</option>
                  <option value="wallet">Wallet</option>
                  <option value="subscribe">Private Space</option>
                  <option value="rewards">Free Coins &amp; Rewards</option>
                  <option value="group_rooms">Group Rooms</option>
                  <option value="random_connect">Random Connect</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBannerModal({ ...bannerModal, open: false })}
                className="px-3.5 py-2 rounded-xl bg-white/10 text-xs font-semibold text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  adminUpsertBanner(bannerModal.banner, bannerModal.isNew);
                  setBannerModal({ ...bannerModal, open: false });
                }}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FF1469] to-[#E10B57] text-xs font-bold text-white cursor-pointer"
              >
                Save Banner
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteBannerId && (
        <ConfirmDialog
          message="Remove this banner from the Member Home carousel?"
          onClose={() => setDeleteBannerId(null)}
          onConfirm={() => {
            adminDeleteBanner(deleteBannerId);
            setDeleteBannerId(null);
          }}
        />
      )}
    </div>
  );
};

const ALL_ADMIN_PAGES: { id: string; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'all_users', label: 'All Users' },
  { id: 'males', label: 'Male Customers' },
  { id: 'creators', label: 'Female Creators' },
  { id: 'female_approvals', label: 'Female Profile Approvals' },
  { id: 'payouts', label: 'Withdrawals' },
  { id: 'audio_calls', label: 'Audio Calls' },
  { id: 'video_calls', label: 'Video Calls' },
  { id: 'chats', label: 'Chats' },
  { id: 'live', label: 'Live Streams' },
  { id: 'random_connect', label: 'Random Connect' },
  { id: 'group_rooms', label: 'Group Rooms' },
  { id: 'gifts', label: 'Virtual Gifts & Logs' },
  { id: 'ratings_gifts', label: 'Creator Ratings' },
  { id: 'bookings', label: 'Bookings' },
  { id: 'meetups_ops', label: 'Meet-Up Profiles' },
  { id: 'media', label: 'Media & Posts' },
  { id: 'wallets', label: 'Wallet Management' },
  { id: 'revenue', label: 'Revenue Management' },
  { id: 'female_earnings', label: 'Female Earnings' },
  { id: 'finances', label: 'Finances & Commissions' },
  { id: 'pricing', label: 'Pricing, Coins & Rewards' },
  { id: 'transactions', label: 'Transactions' },
  { id: 'plans', label: 'Subscription' },
  { id: 'banners', label: 'Banners & Offers' },
  { id: 'announcements', label: 'Notifications' },
  { id: 'reports', label: 'Reports & Complaints' },
  { id: 'support', label: 'Customer Support' },
  { id: 'blocks', label: 'Blocked Users' },
  { id: 'legal_cms', label: 'Legal & Policy Pages' },
  { id: 'audit_exports', label: 'Download Reports' },
  { id: 'settings', label: 'Settings' },
];

export const SubAdminsPage: React.FC = () => {
  const { state, adminUpsertSubAdmin, adminDeleteSubAdmin } = useApp();
  const [roleFilter, setRoleFilter] = useState<'All' | SubAdmin['role']>('All');
  const [staffQuery, setStaffQuery] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [modal, setModal] = useState<{ open: boolean; isNew: boolean; sub: SubAdmin }>({
    open: false,
    isNew: true,
    sub: {
      id: '',
      name: '',
      email: '',
      password: '',
      role: 'Operations',
      permissions: ['Dashboard', 'Female Profile Approvals'],
      allowedSections: ['dashboard', 'female_approvals'],
      status: 'active',
      active: true,
      createdAt: new Date().toISOString().slice(0, 10),
    },
  });
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const toggleSection = (pageId: string, pageLabel: string) => {
    const currentIds = modal.sub.allowedSections ?? [];
    const has = currentIds.includes(pageId);
    const nextIds = has ? currentIds.filter((id) => id !== pageId) : [...currentIds, pageId];
    const nextLabels = ALL_ADMIN_PAGES.filter((p) => nextIds.includes(p.id)).map((p) => p.label);
    setModal({
      ...modal,
      sub: {
        ...modal.sub,
        allowedSections: nextIds,
        permissions: nextLabels.length > 0 ? nextLabels : [pageLabel],
      },
    });
  };

  const allStaff = state.subAdmins ?? [];
  const activeCount = allStaff.filter((s) => s.status === 'active').length;
  const suspendedCount = allStaff.filter((s) => s.status === 'suspended').length;
  const departmentsCovered = new Set(allStaff.map((s) => s.role)).size;
  const filteredStaff = allStaff.filter((s) => {
    if (roleFilter !== 'All' && s.role !== roleFilter) return false;
    const q = staffQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.role.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* Staff Summary KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-[#F1DDE6]">Total Staff</p>
          <p className="text-2xl font-extrabold text-white mt-0.5">{allStaff.length}</p>
        </div>
        <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-[#FFE36B]">Active Access</p>
          <p className="text-2xl font-extrabold text-emerald-300 mt-0.5">{activeCount}</p>
        </div>
        <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-[#F1DDE6]">Suspended</p>
          <p className="text-2xl font-extrabold text-rose-300 mt-0.5">{suspendedCount}</p>
        </div>
        <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-4">
          <p className="text-[11px] font-semibold text-[#FFE36B]">Departments</p>
          <p className="text-2xl font-extrabold text-[#FFC928] mt-0.5">{departmentsCovered} / 4</p>
        </div>
      </div>

      <div className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FF1469]/20 border border-[#FF1469]/40 flex items-center justify-center text-[#FF4F93]">
              <Shield size={18} />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white">
                Staff Management ({filteredStaff.length})
              </h2>
              <p className="text-xs text-[#D9C9D0]">
                Manage operations, finance, moderation, and support team members &amp; permissions.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              setModal({
                open: true,
                isNew: true,
                sub: {
                  id: `sub-${Date.now()}`,
                  name: '',
                  email: '',
                  password: 'Staff@2026',
                  role: 'Operations',
                  permissions: ['Dashboard', 'Female Profile Approvals'],
                  allowedSections: ['dashboard', 'female_approvals'],
                  status: 'active',
                  active: true,
                  createdAt: new Date().toISOString().slice(0, 10),
                },
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl mingle-btn-pink text-xs font-bold text-white cursor-pointer"
          >
            <UserPlus size={14} /> Add Staff Member
          </button>
        </div>

        {/* Search & Department Filter */}
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <input
            type="text"
            value={staffQuery}
            onChange={(e) => setStaffQuery(e.target.value)}
            placeholder="Search staff by name, email, or department..."
            className={inputCls}
          />
          <div className="flex flex-wrap gap-1.5 shrink-0">
            {(['All', 'Operations', 'Finance', 'Moderation', 'Support'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRoleFilter(r)}
                className={`px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer ${
                  roleFilter === r
                    ? 'mingle-chip-active text-white'
                    : 'mingle-chip-idle text-[#D9C9D0]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-[#FF4D97]/40 bg-[#2E071D]/90">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#4B0B2E]/90 text-[#FFE36B] text-[11px] font-bold border-b border-[#FF4D97]/35">
                <th className="px-3 py-2.5 uppercase">Staff</th>
                <th className="px-3 py-2.5 uppercase">Department</th>
                <th className="px-3 py-2.5 uppercase">Pages</th>
                <th className="px-3 py-2.5 uppercase">Status</th>
                <th className="px-3 py-2.5 uppercase">Added</th>
                <th className="px-3 py-2.5 uppercase text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#FF2D7A]/20">
              {filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-[#D9C9D0]">
                    No staff members added yet.
                  </td>
                </tr>
              ) : (
                filteredStaff.map((sub) => (
                  <tr key={sub.id} className="hover:bg-[#FF1469]/10">
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <p className="text-xs font-bold text-white">{sub.name}</p>
                      <p className="text-[11px] text-[#D9C9D0]">{sub.email}</p>
                    </td>
                    <td className="px-3 py-2.5 text-xs font-semibold text-[#FFC928] whitespace-nowrap">
                      {sub.role}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-[#F1DDE6] whitespace-nowrap">
                      {(sub.allowedSections ?? []).length} pages
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <Badge value={sub.status ?? 'active'} tone={sub.status === 'active' ? 'green' : 'red'} />
                    </td>
                    <td className="px-3 py-2.5 text-[11px] text-[#D9C9D0] whitespace-nowrap">
                      {sub.createdAt}
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            adminUpsertSubAdmin({
                              ...sub,
                              status: sub.status === 'active' ? 'suspended' : 'active',
                              active: sub.status !== 'active',
                            })
                          }
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                            sub.status === 'active'
                              ? 'bg-amber-400/15 text-amber-200'
                              : 'bg-emerald-500/15 text-emerald-200'
                          }`}
                        >
                          {sub.status === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setModal({ open: true, isNew: false, sub: { ...sub } })}
                          className="px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-white hover:bg-white/20 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteId(sub.id)}
                          className="p-1.5 rounded-full bg-red-500/15 text-red-400 hover:bg-red-500/25 cursor-pointer"
                          aria-label="Delete staff member"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Staff Member Modal */}
      {modal.open && (
        <div className="fixed inset-0 z-50 bg-[#1B0410]/65 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl mingle-panel-pink light-streak-top light-streak-bottom p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">
                {modal.isNew ? 'Add Staff Member' : 'Edit Staff Member'}
              </h3>
              <button
                type="button"
                onClick={() => setModal({ ...modal, open: false })}
                className="text-[#D9C9D0] hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div>
              <label className={labelCls}>Full Name</label>
              <input
                type="text"
                value={modal.sub.name}
                onChange={(e) => setModal({ ...modal, sub: { ...modal.sub, name: e.target.value } })}
                placeholder="e.g. Ananya Ops"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Login Email</label>
              <input
                type="email"
                value={modal.sub.email}
                onChange={(e) => setModal({ ...modal, sub: { ...modal.sub, email: e.target.value } })}
                placeholder="staff@mingle.app"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Login Password</label>
              <div className="flex gap-2">
                <input
                  type={showPass ? 'text' : 'password'}
                  value={modal.sub.password ?? ''}
                  onChange={(e) =>
                    setModal({ ...modal, sub: { ...modal.sub, password: e.target.value } })
                  }
                  placeholder="Create password for staff sign-in"
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  className="px-3 rounded-xl bg-white/10 text-[11px] font-semibold text-white shrink-0 cursor-pointer"
                >
                  {showPass ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Role</label>
                <select
                  value={modal.sub.role}
                  onChange={(e) =>
                    setModal({
                      ...modal,
                      sub: { ...modal.sub, role: e.target.value as SubAdmin['role'] },
                    })
                  }
                  className={inputCls}
                >
                  <option value="Operations">Operations</option>
                  <option value="Finance">Finance</option>
                  <option value="Moderation">Moderation</option>
                  <option value="Support">Support</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Status</label>
                <select
                  value={modal.sub.status}
                  onChange={(e) =>
                    setModal({
                      ...modal,
                      sub: { ...modal.sub, status: e.target.value as SubAdmin['status'] },
                    })
                  }
                  className={inputCls}
                >
                  <option value="active">Active</option>
                  <option value="suspended">Suspended</option>
                </select>
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className={labelCls}>Allowed Admin Pages ({(modal.sub.allowedSections ?? []).length})</label>
                <div className="flex gap-2 text-[10.5px]">
                  <button
                    type="button"
                    onClick={() =>
                      setModal({
                        ...modal,
                        sub: {
                          ...modal.sub,
                          allowedSections: ALL_ADMIN_PAGES.map((p) => p.id),
                          permissions: ALL_ADMIN_PAGES.map((p) => p.label),
                        },
                      })
                    }
                    className="text-[#FFC928] font-bold hover:underline cursor-pointer"
                  >
                    Select All
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setModal({
                        ...modal,
                        sub: { ...modal.sub, allowedSections: ['dashboard'], permissions: ['Dashboard'] },
                      })
                    }
                    className="text-[#D9C9D0] hover:text-white cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5 max-h-40 overflow-y-auto pr-1 pt-1">
                {ALL_ADMIN_PAGES.map((p) => (
                  <label
                    key={p.id}
                    className="inline-flex items-center gap-2 text-[11px] text-white cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={(modal.sub.allowedSections ?? []).includes(p.id)}
                      onChange={() => toggleSection(p.id, p.label)}
                      className="accent-[#FF1469]"
                    />
                    <span className="truncate">{p.label}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModal({ ...modal, open: false })}
                className="px-3.5 py-2 rounded-xl bg-white/10 text-xs font-semibold text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!modal.sub.name.trim() || !modal.sub.email.trim() || !(modal.sub.password ?? '').trim()) return;
                  adminUpsertSubAdmin(
                    {
                      ...modal.sub,
                      active: modal.sub.status !== 'suspended',
                    },
                    modal.isNew,
                  );
                  setModal({ ...modal, open: false });
                }}
                className="px-4 py-2 rounded-xl mingle-btn-pink text-xs font-bold text-white cursor-pointer"
              >
                Save Staff Member
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteId && (
        <ConfirmDialog
          message="Revoke this staff member's admin console access?"
          onClose={() => setDeleteId(null)}
          onConfirm={() => {
            adminDeleteSubAdmin(deleteId);
            setDeleteId(null);
          }}
        />
      )}
    </div>
  );
};
