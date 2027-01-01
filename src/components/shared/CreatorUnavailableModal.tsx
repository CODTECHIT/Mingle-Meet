import React from 'react';
import { MessageCircle, PhoneOff, WifiOff, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { GlowButton, SafeImage } from './CommonUI';

export const CreatorUnavailableModal: React.FC = () => {
  const { unavailableCreator, setUnavailableCreator, openChatWithCreator } = useApp();
  if (!unavailableCreator) return null;

  const isBusy = unavailableCreator.status === 'busy';

  return (
    <div className="fixed inset-0 z-[85] flex items-center justify-center bg-[#090206]/80 backdrop-blur-md px-5">
      <div className="w-full max-w-[360px] mingle-panel-pink light-streak-top light-streak-bottom rounded-3xl p-5 relative text-center">
        <button
          type="button"
          onClick={() => setUnavailableCreator(null)}
          aria-label="Close"
          className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-white/80 hover:text-white cursor-pointer"
        >
          <X size={16} />
        </button>

        <div className="relative w-20 h-20 mx-auto mt-1">
          <SafeImage
            src={unavailableCreator.avatar}
            alt={unavailableCreator.name}
            className="w-20 h-20 rounded-full object-cover object-top border-2 border-[#FF4D97]/70 opacity-80 grayscale-[35%]"
          />
          <span
            className={`absolute -bottom-1 -right-1 w-8 h-8 rounded-full border-2 border-[#200514] flex items-center justify-center ${
              isBusy ? 'bg-amber-500 text-[#1A050E]' : 'bg-[#381024] text-[#FF8DC0]'
            }`}
          >
            {isBusy ? <PhoneOff size={15} /> : <WifiOff size={15} />}
          </span>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 mt-3 px-3 py-1 rounded-full text-[11px] font-bold border ${
            isBusy
              ? 'bg-amber-500/20 border-amber-400/50 text-[#FFE36B]'
              : 'bg-white/10 border-white/20 text-[#E8D7DF]'
          }`}
        >
          <span className={`w-2 h-2 rounded-full ${isBusy ? 'bg-amber-400' : 'bg-slate-400'}`} />
          {isBusy ? 'Busy on Another Call' : 'Currently Offline'}
        </span>

        <h3 className="text-lg font-extrabold text-white mt-2.5">
          {unavailableCreator.name} is {isBusy ? 'Busy' : 'Offline'}
        </h3>
        <p className="text-xs text-[#D9C9D0] mt-1.5 leading-relaxed">
          {isBusy
            ? `${unavailableCreator.name} is currently in another call. You can send her a message or try again in a few minutes.`
            : `${unavailableCreator.name} is offline right now and not taking voice or video calls. You can leave her a message or check back when she comes online.`}
        </p>

        <div className="mt-5 flex flex-col gap-2">
          <GlowButton
            variant="pink"
            size="md"
            fullWidth
            onClick={() => {
              const id = unavailableCreator.creatorId;
              setUnavailableCreator(null);
              openChatWithCreator(id);
            }}
          >
            <MessageCircle size={15} /> Send a Message
          </GlowButton>
          <button
            type="button"
            onClick={() => setUnavailableCreator(null)}
            className="w-full py-2.5 rounded-full bg-white/10 border border-white/15 text-xs font-semibold text-white hover:bg-white/15 cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};
