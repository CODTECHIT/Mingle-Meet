import React, { useState } from 'react';
import { Ban, Flag, ShieldAlert, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MingleRepository } from '../../repository/mingleRepository';
import { GlowButton } from './CommonUI';

export const ReportBlockModal: React.FC = () => {
  const { reportTarget, closeReportBlock, submitReport, blockUser } = useApp();
  const reasons = MingleRepository.getConfig().reportReasons;
  const [selectedReason, setSelectedReason] = useState(reasons[0]);
  const [details, setDetails] = useState('');

  if (!reportTarget) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-[#1B0410]/65 backdrop-blur-md p-3">
      <div className="w-full max-w-[400px] mingle-panel-pink light-streak-top light-streak-bottom rounded-3xl p-5 text-white">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <ShieldAlert size={20} className="text-[#FF3D8B]" />
            <h3 className="font-bold text-base">Safety Actions</h3>
          </div>
          <button
            type="button"
            onClick={closeReportBlock}
            aria-label="Close safety dialog"
            className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <p className="text-xs text-[#D9C9D0] mb-3">
          Report or block <span className="font-semibold text-white">{reportTarget.name}</span>. Mingle enforces strict 18+ online-only safety guidelines.
        </p>

        <div className="space-y-1.5 mb-3">
          {reasons.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setSelectedReason(r)}
              className={`w-full text-left px-3 py-2 rounded-xl text-xs border transition-colors cursor-pointer ${
                selectedReason === r
                  ? 'bg-[#FF1469]/25 border-[#FF3D8B] text-white font-semibold'
                  : 'bg-[#13030A] border-[#8A1A4C]/50 text-[#D9C9D0]'
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        <textarea
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Optional details for our moderation team..."
          rows={2}
          className="w-full rounded-xl bg-[#13030A] border border-[#8A1A4C]/70 px-3 py-2 text-xs text-white placeholder-[#D9C9D0]/50 focus:outline-none focus:border-[#FF3D8B] mb-4"
        />

        <div className="grid grid-cols-2 gap-2.5">
          <GlowButton
            variant="pink"
            size="sm"
            onClick={() => {
              submitReport(selectedReason, details);
              setDetails('');
            }}
          >
            <Flag size={14} />
            Submit Report
          </GlowButton>
          <button
            type="button"
            onClick={() => blockUser(reportTarget)}
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#3A0C12] border border-[#E5383B] px-3 py-2 text-xs font-semibold text-[#FF8A8E] active:scale-95 transition-transform cursor-pointer"
          >
            <Ban size={14} />
            Block User
          </button>
        </div>
      </div>
    </div>
  );
};
