import React, { useState } from 'react';
import {
  CheckCircle2,
  Coins,
  CreditCard,
  Crown,
  ShieldCheck,
  Sparkles,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MingleRepository } from '../../repository/mingleRepository';
import { formatInr } from '../../utils/earningsMath';
import { GlowButton } from '../shared/CommonUI';

export const WalletScreen: React.FC = () => {
  const { state, userMemberTransactions, currentWallet, rechargeCoins, navigate } = useApp();
  const packs = state.coinPacks;

  return (
    <div className="px-3 pt-3 pb-6 space-y-3.5">
      <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-4 flex items-center justify-between">
        <div>
          <p className="text-xs text-[#E6D6DD]">Coin Wallet Balance</p>
          <p className="text-3xl font-extrabold text-[#FFE36B] tabular-nums mt-0.5">
            {formatInr(currentWallet.coinsBalance)}{' '}
            <span className="text-sm font-semibold text-white">coins</span>
          </p>
          <p className="text-[11px] text-[#D9C9D0] mt-1">
            Rewards Points: {formatInr(currentWallet.rewardsPoints)} pts
          </p>
        </div>
        <div className="w-14 h-14 rounded-2xl bg-[#2B1906] border border-[#FFC928] flex items-center justify-center text-[#FFC928]">
          <Wallet size={28} />
        </div>
      </div>

      {/* Coin Packs */}
      <div>
        <h2 className="text-sm font-bold text-white mb-2 flex items-center gap-1.5">
          <Coins size={16} className="text-[#FFC928]" /> Recharge Coins
        </h2>
        <div className="grid grid-cols-2 gap-2.5">
          {packs.map((pack) => (
            <button
              key={pack.id}
              type="button"
              onClick={() => rechargeCoins(pack.coins, pack.bonusCoins, pack.priceInr, pack.id)}
              className={`relative rounded-2xl p-3.5 text-left active:scale-[0.98] transition-transform cursor-pointer ${
                pack.popular ? 'mingle-panel-gold' : 'mingle-panel-pink'
              }`}
            >
              {pack.popular && (
                <span className="absolute -top-2 right-2 px-2 py-0.5 rounded-full bg-[#FF1469] text-[9px] font-bold text-white">
                  Best Value
                </span>
              )}
              <p className="text-lg font-extrabold text-white tabular-nums">
                {formatInr(pack.coins)} <span className="text-xs font-medium">coins</span>
              </p>
              <p className="text-[11px] font-semibold text-[#4ADE80] mt-0.5">
                +{pack.bonusCoins} Bonus Coins
              </p>
              <div className="mt-2.5 inline-block rounded-full bg-white/10 border border-[#FFC928]/70 px-3 py-1 text-xs font-bold text-[#FFE36B] tabular-nums">
                ₹ {formatInr(pack.priceInr)}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Transaction History */}
      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-3.5">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-bold text-white">Transaction History</h2>
          <button
            type="button"
            onClick={() => navigate('transaction_history')}
            className="text-[11px] font-semibold text-[#FFE36B] underline cursor-pointer"
          >
            Full History &amp; Receipts →
          </button>
        </div>
        <div className="divide-y divide-[#8A1A4C]/40">
          {userMemberTransactions.length === 0 ? (
            <p className="py-5 text-center text-xs text-[#D9C9D0]">
              No transactions yet. Recharge a coin pack above to get started.
            </p>
          ) : (
            userMemberTransactions.map((tx) => (
              <div key={tx.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-white">{tx.title}</p>
                  <p className="text-[10.5px] text-[#D9C9D0]">
                    {tx.details} • {tx.dateLabel}
                  </p>
                </div>
                <span
                  className={`font-bold tabular-nums ${
                    tx.direction === 'credit' ? 'text-[#4ADE80]' : 'text-[#FF66A8]'
                  }`}
                >
                  {tx.coins
                    ? `${tx.direction === 'credit' ? '+' : '-'}${tx.coins} coins`
                    : `₹${formatInr(tx.amountInr)}`}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export const SubscriptionCheckoutScreen: React.FC = () => {
  const { state, selectedPlanTier, activateSubscription, navigate } = useApp();
  const plans = state.plans;
  const plan = plans.find((p) => p.id === selectedPlanTier) ?? plans[1] ?? plans[0];

  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'store'>('upi');
  const [status, setStatus] = useState<'checkout' | 'success' | 'failed'>('checkout');

  if (status === 'success') {
    return (
      <div className="px-5 py-12 text-center flex flex-col items-center">
        <CheckCircle2 size={64} className="text-[#22C55E] mb-3" />
        <h2 className="text-2xl font-bold italic gold-text-gradient">Private Space Unlocked!</h2>
        <p className="text-xs text-[#D9C9D0] mt-2 mb-6 max-w-[280px]">
          Your <span className="text-white font-semibold">{plan.name}</span> subscription is now active for {plan.durationLabel}.
        </p>
        <GlowButton
          variant="gold"
          size="lg"
          fullWidth
          onClick={() => navigate('male_private_space')}
        >
          Enter Private Space
        </GlowButton>
      </div>
    );
  }

  if (status === 'failed') {
    return (
      <div className="px-5 py-12 text-center flex flex-col items-center">
        <XCircle size={64} className="text-[#E5383B] mb-3" />
        <h2 className="text-2xl font-bold text-white">Payment Failed</h2>
        <p className="text-xs text-[#D9C9D0] mt-2 mb-6 max-w-[280px]">
          Your bank declined this test charge. No amount was deducted.
        </p>
        <GlowButton variant="pink" size="lg" fullWidth onClick={() => setStatus('checkout')}>
          Try Again
        </GlowButton>
      </div>
    );
  }

  return (
    <div className="px-3.5 pt-3 pb-6 space-y-4">
      <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-4">
        <div className="flex items-center justify-between">
          <div>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#FFC928]">
              <Crown size={14} fill="#FFC928" /> Private Space
            </span>
            <h2 className="text-xl font-bold text-white mt-0.5">{plan.name} Plan</h2>
          </div>
          <div className="text-right tabular-nums">
            <p className="text-2xl font-extrabold text-[#FFE36B]">₹{formatInr(plan.priceInr)}</p>
            <p className="text-[11px] text-[#D9C9D0]">for {plan.durationLabel}</p>
          </div>
        </div>
        <ul className="mt-3 space-y-1.5 border-t border-[#FFC928]/30 pt-3">
          {plan.features.map((f) => (
            <li key={f} className="text-xs text-[#F3E5EC] flex items-center gap-2">
              <Sparkles size={12} className="text-[#FFC928]" /> {f}
            </li>
          ))}
        </ul>
      </div>

      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4 space-y-2.5">
        <h3 className="text-sm font-bold text-white">Payment Method</h3>
        {[
          { id: 'upi', label: 'UPI (GPay / PhonePe / Paytm)' },
          { id: 'card', label: 'Credit / Debit Card' },
          { id: 'store', label: 'In-App Store Billing' },
        ].map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setPaymentMethod(m.id as 'upi' | 'card' | 'store')}
            className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl border text-xs font-semibold cursor-pointer ${
              paymentMethod === m.id
                ? 'bg-[#36091F] border-[#FF4D97] text-white'
                : 'bg-[#13030A] border-[#8A1A4C]/60 text-[#D9C9D0]'
            }`}
          >
            <span className="flex items-center gap-2">
              <CreditCard size={15} className="text-[#FFC928]" />
              {m.label}
            </span>
            <span
              className={`w-4 h-4 rounded-full border-2 ${
                paymentMethod === m.id ? 'border-[#FF4D97] bg-[#FF1469]' : 'border-[#8A1A4C]'
              }`}
            />
          </button>
        ))}
      </div>

      <div className="space-y-2">
        <GlowButton
          variant="gold"
          size="lg"
          fullWidth
          onClick={() => {
            activateSubscription(plan.id, plan.priceInr, plan.durationDays, paymentMethod);
            setStatus('success');
          }}
        >
          Pay ₹{formatInr(plan.priceInr)} &amp; Unlock
        </GlowButton>
        <button
          type="button"
          onClick={() => setStatus('failed')}
          className="w-full py-2 text-[11px] text-[#D9C9D0] hover:text-white cursor-pointer"
        >
          Simulate Failed Payment State
        </button>
      </div>
    </div>
  );
};

export const WithdrawScreen: React.FC = () => {
  const { state, userPayouts, currentWallet, submitWithdrawal, updateCreatorBankDetails, navigate } = useApp();
  const selfCreator = state.creators.find((c) => c.userId === state.currentUser?.id);
  const [method, setMethod] = useState<'UPI' | 'Bank Transfer'>('Bank Transfer');
  const [amount, setAmount] = useState('500');
  const [upiId, setUpiId] = useState(selfCreator?.upiId ?? '');
  const [accountHolderName, setAccountHolderName] = useState(selfCreator?.accountHolderName ?? '');
  const [bankAccountNumber, setBankAccountNumber] = useState(selfCreator?.bankAccountNumber ?? '');
  const [ifscCode, setIfscCode] = useState(selfCreator?.ifscCode ?? '');
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (!selfCreator) return;
    if (selfCreator.upiId && !upiId) setUpiId(selfCreator.upiId);
    if (selfCreator.accountHolderName && !accountHolderName) setAccountHolderName(selfCreator.accountHolderName);
    if (selfCreator.bankAccountNumber && !bankAccountNumber) setBankAccountNumber(selfCreator.bankAccountNumber);
    if (selfCreator.ifscCode && !ifscCode) setIfscCode(selfCreator.ifscCode);
  }, [selfCreator?.upiId, selfCreator?.accountHolderName, selfCreator?.bankAccountNumber, selfCreator?.ifscCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!accountHolderName.trim() || !bankAccountNumber.trim() || !ifscCode.trim()) {
      setError('Account Holder Name, Bank Account Number, and IFSC Code are mandatory for withdrawal.');
      return;
    }
    if (method === 'UPI' && (!upiId.trim() || !upiId.includes('@'))) {
      setError('Please enter a valid UPI ID.');
      return;
    }
    updateCreatorBankDetails({
      accountHolderName: accountHolderName.trim(),
      bankAccountNumber: bankAccountNumber.trim(),
      ifscCode: ifscCode.trim().toUpperCase(),
      ...(upiId.trim() ? { upiId: upiId.trim() } : {}),
    });
    const destination =
      method === 'UPI'
        ? upiId.trim()
        : `${accountHolderName.trim()} • A/C ${bankAccountNumber.trim()} (${ifscCode.trim().toUpperCase()})`;
    const res = submitWithdrawal(Number(amount), method, destination);
    if (!res.ok) setError(res.error ?? 'Could not process withdrawal.');
  };

  return (
    <div className="px-3.5 pt-3 pb-6 space-y-3.5">
      <div className="mingle-panel-gold light-streak-top light-streak-bottom rounded-2xl p-4">
        <p className="text-xs text-[#E6D6DD]">Withdrawable Earnings</p>
        <p className="text-3xl font-extrabold text-[#FFE36B] tabular-nums mt-0.5">
          ₹ {formatInr(currentWallet.earningsInrBalance)}
        </p>
        <div className="flex items-center justify-between mt-2.5 pt-2.5 border-t border-[#FFC928]/25 text-xs">
          <span className="inline-flex items-center gap-1.5 text-[#86EFAC] font-semibold">
            <ShieldCheck size={15} />
            KYC: {state.currentUser?.verified ? 'Verified' : 'Pending'}
          </span>
          <button
            type="button"
            onClick={() => navigate('verification_status')}
            className="text-[#FFE36B] underline cursor-pointer"
          >
            KYC Details
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-4 space-y-3">
        <h2 className="text-sm font-bold text-white">Request Payout</h2>

        <div className="grid grid-cols-2 gap-2">
          {(['Bank Transfer', 'UPI'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethod(m)}
              className={`py-2 rounded-xl text-xs font-semibold border cursor-pointer ${
                method === m
                  ? 'mingle-chip-active text-white'
                  : 'bg-[#13030A] border-[#8A1A4C] text-[#D9C9D0]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <label className="block text-xs text-[#D9C9D0]">
          Amount (₹) — min ₹500 *
          <input
            type="number"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="mt-1 w-full h-11 rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 text-sm font-bold text-white tabular-nums focus:outline-none focus:border-[#FF3D8B]"
          />
        </label>

        <div className="space-y-2.5 pt-1 border-t border-[#8A1A4C]/40">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFE36B]">
            Bank Account Details (Mandatory — Auto-Saved)
          </p>
          <label className="block text-xs text-[#D9C9D0]">
            Account Holder Name *
            <input
              type="text"
              required
              value={accountHolderName}
              onChange={(e) => setAccountHolderName(e.target.value)}
              placeholder="Full name as per bank"
              className="mt-1 w-full h-10 rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 text-xs text-white focus:outline-none focus:border-[#FF3D8B]"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-xs text-[#D9C9D0]">
              Bank Account No. *
              <input
                type="text"
                required
                value={bankAccountNumber}
                onChange={(e) => setBankAccountNumber(e.target.value)}
                placeholder="Account number"
                className="mt-1 w-full h-10 rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 text-xs text-white focus:outline-none focus:border-[#FF3D8B]"
              />
            </label>
            <label className="block text-xs text-[#D9C9D0]">
              IFSC Code *
              <input
                type="text"
                required
                value={ifscCode}
                onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                placeholder="e.g. HDFC0001234"
                className="mt-1 w-full h-10 rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 text-xs text-white focus:outline-none focus:border-[#FF3D8B]"
              />
            </label>
          </div>
          <label className="block text-xs text-[#D9C9D0]">
            UPI ID {method === 'UPI' ? '*' : '(Saved)'}
            <input
              type="text"
              required={method === 'UPI'}
              value={upiId}
              onChange={(e) => setUpiId(e.target.value)}
              placeholder="name@okaxis"
              className="mt-1 w-full h-10 rounded-xl bg-[#13030A] border border-[#8A1A4C] px-3 text-xs text-white focus:outline-none focus:border-[#FF3D8B]"
            />
          </label>
        </div>

        {error && <p className="text-xs text-[#FF8A8E]">{error}</p>}

        <GlowButton type="submit" variant="pink" size="lg" fullWidth>
          Save Bank Details &amp; Withdraw
        </GlowButton>
      </form>

      <div className="mingle-panel-pink light-streak-top light-streak-bottom rounded-2xl p-3.5">
        <h3 className="text-xs font-bold text-white mb-2">Recent Payouts</h3>
        <div className="divide-y divide-[#8A1A4C]/40">
          {userPayouts.length === 0 ? (
            <p className="py-4 text-center text-xs text-[#D9C9D0]">
              No payout requests yet.
            </p>
          ) : (
            userPayouts.map((po) => (
              <div key={po.id} className="py-2 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-white">
                    {po.method} • {po.destination}
                  </p>
                  <p className="text-[10px] text-[#D9C9D0]">{po.dateLabel}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-[#FFE36B] tabular-nums">₹{formatInr(po.amountInr)}</p>
                  <span className="text-[10px] text-[#4ADE80] capitalize">{po.status}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
