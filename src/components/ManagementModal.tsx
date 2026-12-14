import React from 'react';
import { X } from 'lucide-react';
import { CampaignState, ManagementTab } from '../game/types';
import { BasePanel } from './panels/BasePanel';
import { DiplomacyPanel, IntelPanel } from './panels/DiplomacyIntelPanel';
import { MarketPanel } from './panels/MarketPanel';
import { ResearchPanel } from './panels/ResearchPanel';
import { SquadPanel } from './panels/SquadPanel';

interface ManagementModalProps {
  tab: Exclude<ManagementTab, null>;
  campaign: CampaignState;
  onChangeTab: (tab: ManagementTab) => void;
  onUpdate: (next: CampaignState) => void;
  onRaidCult: () => void;
}

const TABS: Array<{ id: Exclude<ManagementTab, null>; label: string }> = [
  { id: 'base', label: 'Precinct Base' },
  { id: 'squad', label: 'Squad & Staff' },
  { id: 'market', label: 'Market & Fleet' },
  { id: 'research', label: 'Labs & Workshop' },
  { id: 'diplomacy', label: 'Factions & Finance' },
  { id: 'intel', label: 'Field Intel' },
];

export const ManagementModal: React.FC<ManagementModalProps> = ({
  tab,
  campaign,
  onChangeTab,
  onUpdate,
  onRaidCult,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Aegis Bureau Management"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 md:p-6 bg-black/75"
    >
      <div className="noir-panel w-full max-w-6xl h-[86vh] flex flex-col overflow-hidden">
        {/* Modal Header with Tab Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#0C1018] border-b border-[#273147]">
          <nav className="flex flex-wrap items-center gap-1.5" aria-label="Management Sections">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeTab(t.id)}
                className={`px-3 py-1.5 text-xs font-display font-semibold border cursor-pointer whitespace-nowrap ${
                  tab === t.id
                    ? 'bg-[#F59E0B] text-[#090B10] border-[#FCD34D]'
                    : 'bg-[#141A27] text-slate-300 border-[#263046] hover:border-slate-500'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <span className="font-mono-num text-sm font-bold text-amber-400">
              ${campaign.credits.toLocaleString()}
            </span>
            <button
              type="button"
              aria-label="Close Management Panel"
              onClick={() => onChangeTab(null)}
              className="p-1.5 bg-[#161E2E] hover:bg-[#232F46] border border-[#334155] text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Active Management Content */}
        <div className="flex-1 min-h-0 p-4 md:p-5 overflow-hidden">
          {tab === 'base' && <BasePanel campaign={campaign} onUpdate={onUpdate} />}
          {tab === 'squad' && <SquadPanel campaign={campaign} onUpdate={onUpdate} />}
          {tab === 'market' && <MarketPanel campaign={campaign} onUpdate={onUpdate} />}
          {tab === 'research' && <ResearchPanel campaign={campaign} onUpdate={onUpdate} />}
          {tab === 'diplomacy' && (
            <DiplomacyPanel
              campaign={campaign}
              onUpdate={onUpdate}
              onRaidCult={() => {
                onChangeTab(null);
                onRaidCult();
              }}
            />
          )}
          {tab === 'intel' && <IntelPanel />}
        </div>
      </div>
    </div>
  );
};
