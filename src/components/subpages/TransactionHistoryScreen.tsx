import React, { useMemo, useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, Coins, Crown, Gift, Receipt, Video, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Transaction } from '../../models/types';
import { formatInr } from '../../utils/earningsMath';
import { FilterChip } from '../shared/CommonUI';

export const TransactionHistoryScreen: React.FC = () => {
  const { userMemberTransactions, currentWallet, navigate } = useApp();
  const [filter, setFilter] = useState<'all' | 'recharges' | 'subscriptions' | 'calls' | 'gifts'>('all');
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

  const totals = useMemo(() => {
    const spentInr = userMemberTransactions
      .filter((t) => t.category === 'coin_recharge' || t.category === 'subscription')
      .reduce((acc, t) => acc + t.amountInr, 0);
    const coinsAdded = userMemberTransactions
      .filter((t) => t.direction === 'credit' && t.coins)
      .reduce((acc, t) => acc + (t.coins ?? 0), 0);
    return { spentInr, coinsAdded };
  }, [userMemberTransactions]);

  const filtered = useMemo(() => {
    return userMemberTransactions.filter((t) => {
      if (filter === 'recharges') return t.category === 'coin_recharge';
      if (filter === 'subscriptions') return t.category === 'subscription';
      if (filter === 'calls')
        return t.category === 'video_call' || t.category === 'voice_call' || t.category === 'paid_chat';
      if (filter === 'gifts') return t.category === 'fan_gifts';
      return true;
    });
  }, [userMemberTransactions, filter]);

  const renderIcon = (cat: Transaction['category']) => {
    if (cat === 'coin_recharge') return <Coins size={16} className="text-[#FFC928]" />;
    if (cat === 'subscription') return <Crown size={16} className="text-[#FFC928]" />;
    if (cat === 'fan_gifts') return <Gift size={16} className="text-[#FF4D97]" />;
    return <Video size={16} className="text-[#FF4D97]" />;
  };

  return (
    <div className="px-3 pt-3 pb-6 space-y-3">
      {/* Header + Summary */}
      <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-base font-bold text-white flex items-center gap-1.5">
              <Receipt size={16} className="text-[#FFC928]" />
              Transaction History
            </h1>
            <p className="text-[11px] text-[#E6D6DD]">
              Tap any item to view its payment receipt
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('wallet')}
            className="rounded-full mingle-btn-pink px-3 py-1.5 text-[11px] font-bold text-white cursor-pointer"
          >
            + Add Coins
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center pt-1">
          <div className="rounded-xl bg-[#14030B] border border-[#8A1A4C]/60 p-2">
            <p className="text-[10px] text-[#D9C9D0]">Balance</p>
            <p className="text-sm font-extrabold text-[#FFE36B] tabular-nums">
              {formatInr(currentWallet.coinsBalance)}
            </p>
          </div>
          <div className="rounded-xl bg-[#14030B] border border-[#8A1A4C]/60 p-2">
            <p className="text-[10px] text-[#D9C9D0]">Recharged</p>
            <p className="text-sm font-extrabold text-[#4ADE80] tabular-nums">
              +{formatInr(totals.coinsAdded)}
            </p>
          </div>
          <div className="rounded-xl bg-[#14030B] border border-[#8A1A4C]/60 p-2">
            <p className="text-[10px] text-[#D9C9D0]">Total Spend</p>
            <p className="text-sm font-extrabold text-white tabular-nums">
              ₹{formatInr(totals.spentInr)}
            </p>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
        <FilterChip active={filter === 'all'} label="All" onClick={() => setFilter('all')} />
        <FilterChip active={filter === 'recharges'} label="Recharges" onClick={() => setFilter('recharges')} />
        <FilterChip active={filter === 'subscriptions'} label="Plans" onClick={() => setFilter('subscriptions')} />
        <FilterChip active={filter === 'calls'} label="Calls & Chats" onClick={() => setFilter('calls')} />
        <FilterChip active={filter === 'gifts'} label="Gifts" onClick={() => setFilter('gifts')} />
      </div>

      {/* Ledger */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl divide-y divide-[#FF2D7A]/30 px-3.5">
        {filtered.length === 0 ? (
          <p className="py-8 text-center text-xs text-[#D9C9D0]">
            No transactions in this category yet.
          </p>
        ) : (
          filtered.map((tx) => (
            <button
              key={tx.id}
              type="button"
              onClick={() => setSelectedTx(tx)}
              className="w-full py-3 flex items-center gap-2.5 text-left hover:bg-white/5 rounded cursor-pointer"
            >
              <div className="w-9 h-9 rounded-full bg-[#14030B] border border-[#8A1A4C]/70 flex items-center justify-center shrink-0">
                {renderIcon(tx.category)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-white truncate">{tx.title}</p>
                <p className="text-[10.5px] text-[#D9C9D0] truncate">
                  {tx.details} • {tx.dateLabel}
                </p>
              </div>
              <div className="text-right shrink-0">
                <span
                  className={`inline-flex items-center gap-0.5 text-xs font-bold tabular-nums ${
                    tx.direction === 'credit' ? 'text-[#4ADE80]' : 'text-[#FF66A8]'
                  }`}
                >
                  {tx.direction === 'credit' ? <ArrowDownLeft size={12} /> : <ArrowUpRight size={12} />}
                  {tx.coins ? `${tx.coins} coins` : `₹${formatInr(tx.amountInr)}`}
                </span>
              </div>
            </button>
          ))
        )}
      </div>

      {/* Receipt Modal */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B0410]/65 backdrop-blur-md p-4">
          <div className="w-full max-w-[360px] mingle-panel-gold light-streak-top light-streak-bottom rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#FFE36B] flex items-center gap-1.5">
                <Receipt size={16} /> Payment Receipt
              </h2>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
              >
                <X size={15} />
              </button>
            </div>
            <div className="rounded-2xl bg-[#13030A] border border-[#8A1A4C]/60 p-3.5 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#D9C9D0]">Item</span>
                <span className="font-semibold text-white">{selectedTx.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#D9C9D0]">Details</span>
                <span className="text-white">{selectedTx.details}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#D9C9D0]">Date</span>
                <span className="text-white">{selectedTx.dateLabel}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#D9C9D0]">Receipt ID</span>
                <span className="text-white font-mono text-[10.5px]">{selectedTx.id}</span>
              </div>
              <div className="flex justify-between pt-2 border-t border-[#8A1A4C]/50">
                <span className="text-[#D9C9D0]">Amount</span>
                <span className="font-extrabold text-[#FFE36B]">
                  {selectedTx.amountInr > 0
                    ? `₹${formatInr(selectedTx.amountInr)}`
                    : `${selectedTx.coins ?? 0} coins`}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
