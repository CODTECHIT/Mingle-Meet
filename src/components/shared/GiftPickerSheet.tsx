import React from 'react';
import { Coins, X } from 'lucide-react';
import { Gift } from '../../models/types';
import { useApp } from '../../context/AppContext';
import { formatInr } from '../../utils/earningsMath';

interface GiftPickerSheetProps {
  open: boolean;
  onClose: () => void;
  onSelectGift: (gift: Gift) => void;
  recipientName: string;
}

export const GiftPickerSheet: React.FC<GiftPickerSheetProps> = ({
  open,
  onClose,
  onSelectGift,
  recipientName,
}) => {
  const { state, currentWallet, navigate } = useApp();
  const gifts = state.gifts;

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[65] flex items-end justify-center bg-[#1B0410]/65 backdrop-blur-md">
      <div className="w-full max-w-[430px] mingle-panel-pink light-streak-top rounded-t-3xl p-4 pb-6">
        <div className="w-10 h-1 rounded-full bg-white/30 mx-auto mb-3" />
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-sm font-bold text-white">Send a Virtual Gift</h3>
            <p className="text-[11px] text-[#D9C9D0]">Support {recipientName} in real time</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('wallet');
              }}
              className="inline-flex items-center gap-1 rounded-full bg-[#241307] border border-[#FFC928] px-2.5 py-1 text-xs font-bold text-[#FFE36B] cursor-pointer"
            >
              <Coins size={13} />
              {formatInr(currentWallet.coinsBalance)} +
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close gifts"
              className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {gifts.map((gift) => (
            <button
              key={gift.id}
              type="button"
              onClick={() => {
                onSelectGift(gift);
                onClose();
              }}
              className="rounded-2xl bg-[#14030B] border border-[#8A1A4C]/70 hover:border-[#FFC928] p-2.5 flex flex-col items-center gap-1 active:scale-95 transition-all cursor-pointer"
            >
              <span className="text-2xl leading-none">{gift.emoji}</span>
              <span className="text-[10px] font-semibold text-white truncate w-full text-center">
                {gift.name}
              </span>
              <span className="text-[10px] font-bold text-[#FFC928] tabular-nums">
                {gift.coins} coins
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
