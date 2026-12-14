import React from 'react';
import { CampaignState, WeeklyReport } from '../game/types';

interface PauseModalProps {
  onResume: () => void;
  onSave: () => void;
  onRestart: () => void;
  onTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onSave,
  onRestart,
  onTitle,
}) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-label="Game Paused"
    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80"
  >
    <div className="noir-panel w-full max-w-sm p-6 space-y-4">
      <h2 className="font-display font-bold text-2xl text-slate-100">Command Paused</h2>
      <p className="text-xs text-slate-400">
        Dome Nine operations and tactical clocks are suspended.
      </p>
      <div className="flex flex-col gap-2.5 pt-2">
        <button
          type="button"
          onClick={onResume}
          className="noir-btn w-full py-2.5 font-display font-bold text-sm bg-[#F59E0B] hover:bg-[#FBBF24] text-[#090B10] cursor-pointer"
        >
          Resume
        </button>
        <button
          type="button"
          onClick={onSave}
          className="noir-btn w-full py-2.5 font-display font-semibold text-sm bg-[#161E2E] hover:bg-[#1E293B] border border-[#334155] text-slate-100 cursor-pointer"
        >
          Save Campaign
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="noir-btn w-full py-2.5 font-display font-semibold text-sm bg-[#161E2E] hover:bg-[#1E293B] border border-[#334155] text-slate-200 cursor-pointer"
        >
          Restart Campaign
        </button>
        <button
          type="button"
          onClick={onTitle}
          className="noir-btn w-full py-2.5 font-display font-semibold text-sm bg-[#111622] hover:bg-[#1C2538] border border-[#263046] text-slate-400 hover:text-slate-200 cursor-pointer"
        >
          Return to Title
        </button>
      </div>
    </div>
  </div>
);

interface WeeklyReportModalProps {
  report: WeeklyReport;
  onDismiss: () => void;
}

export const WeeklyReportModal: React.FC<WeeklyReportModalProps> = ({ report, onDismiss }) => (
  <div
    role="dialog"
    aria-modal="true"
    aria-label="Weekly Civic Council Report"
    className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/75"
  >
    <div className="noir-panel w-full max-w-md p-6 space-y-4">
      <div>
        <div className="text-xs font-mono-num text-sky-400">CIVIC COUNCIL AUDIT</div>
        <h2 className="font-display font-bold text-xl text-slate-100 mt-1">
          Week {report.week} Treasury Report
        </h2>
      </div>
      <div className="space-y-2 text-xs font-mono-num">
        <div className="flex justify-between">
          <span className="text-slate-400">Council & Partner Grants</span>
          <span className="text-emerald-400 font-bold">+${report.councilFunding.toLocaleString()}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Precinct Upkeep</span>
          <span className="text-rose-400">-${report.facilityUpkeep.toLocaleString()}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-400">Personnel Salaries</span>
          <span className="text-rose-400">-${report.staffSalaries.toLocaleString()}</span>
        </div>
        <div className="flex justify-between pt-2 border-t border-[#253047] text-sm font-bold">
          <span className="text-slate-100">Net Weekly Balance</span>
          <span className={report.netChange >= 0 ? 'text-amber-400' : 'text-rose-400'}>
            {report.netChange >= 0 ? '+' : ''}${report.netChange.toLocaleString()}
          </span>
        </div>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="w-full py-2.5 font-display font-bold text-sm bg-[#F59E0B] text-[#090B10] cursor-pointer"
      >
        Acknowledge
      </button>
    </div>
  </div>
);

interface CampaignEndModalProps {
  campaign: CampaignState;
  onPlayAgain: () => void;
  onTitle: () => void;
}

export const CampaignEndModal: React.FC<CampaignEndModalProps> = ({
  campaign,
  onPlayAgain,
  onTitle,
}) => {
  const victory = campaign.campaignOutcome === 'victory';
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={victory ? 'Campaign Victory' : 'Campaign Defeat'}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85"
    >
      <div className="noir-panel w-full max-w-lg p-7 space-y-5">
        <div>
          <div className={`text-xs font-mono-num font-bold ${victory ? 'text-emerald-400' : 'text-rose-400'}`}>
            {victory ? 'DOME NINE SAVED' : 'AEGIS BUREAU DISSOLVED'}
          </div>
          <h2 className="font-display font-bold text-3xl text-slate-100 mt-1">
            {victory ? 'Rift Nexus Collapsed' : 'Campaign Lost'}
          </h2>
          <p className="text-sm text-slate-300 mt-2">
            {victory
              ? 'With the extradimensional spire destroyed, the breaches above Dome Nine seal shut under the morning rain.'
              : campaign.defeatReason ?? 'Dome Nine fell to the Rift incursion.'}
          </p>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center font-mono-num">
          <div className="p-3 bg-[#101622] border border-[#253047]">
            <div className="text-[10px] text-slate-400">DAYS SURVIVED</div>
            <div className="text-lg font-bold text-slate-100">{campaign.day}</div>
          </div>
          <div className="p-3 bg-[#101622] border border-[#253047]">
            <div className="text-[10px] text-slate-400">MISSIONS WON</div>
            <div className="text-lg font-bold text-emerald-400">{campaign.missionsWon}</div>
          </div>
          <div className="p-3 bg-[#101622] border border-[#253047]">
            <div className="text-[10px] text-slate-400">FINAL SCORE</div>
            <div className="text-lg font-bold text-amber-400">{campaign.score}</div>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="flex-1 py-3 font-display font-bold text-sm bg-[#F59E0B] hover:bg-[#FBBF24] text-[#090B10] cursor-pointer"
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="px-5 py-3 font-display font-semibold text-sm bg-[#161E2E] border border-[#334155] text-slate-200 cursor-pointer"
          >
            Title
          </button>
        </div>
      </div>
    </div>
  );
};
