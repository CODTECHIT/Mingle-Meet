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
    <div
      className="fixed inset-0 z-[65] flex items-end justify-center bg-black/35"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[430px] mingle-panel-pink light-streak-top rounded-t-2xl px-3 py-3 pb-4 shadow-[0_-10px_32px_rgba(0,0,0,0.55)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-2">
          <div className="min-w-0">
            <h3 className="text-xs font-bold text-white truncate">Send a Gift to {recipientName}</h3>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onClose();
                navigate('wallet');
              }}
              className="inline-flex items-center gap-1 rounded-full bg-[#241307] border border-[#FFC928] px-2 py-0.5 text-[10.5px] font-bold text-[#FFE36B] cursor-pointer"
            >
              <Coins size={11} />
              {formatInr(currentWallet.coinsBalance)} +
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close gifts"
              className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
            >
              <X size={13} />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {gifts.map((gift) => (
            <button
              key={gift.id}
              type="button"
              onClick={() => {
                onSelectGift(gift);
                onClose();
              }}
              className="min-w-[68px] flex-1 shrink-0 rounded-xl bg-[#14030B] border border-[#8A1A4C]/70 hover:border-[#FFC928] py-2 px-1.5 flex flex-col items-center gap-0.5 active:scale-95 transition-all cursor-pointer"
            >
              <span className="text-xl leading-none">{gift.emoji}</span>
              <span className="text-[9.5px] font-semibold text-white truncate w-full text-center">
                {gift.name}
              </span>
              <span className="text-[9px] font-bold text-[#FFC928] tabular-nums whitespace-nowrap">
                {gift.coins} coins
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
