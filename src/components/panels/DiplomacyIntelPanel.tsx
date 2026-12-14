import React, { useState } from 'react';
import { INTEL_DATABASE } from '../../game/catalog';
import { bribeFaction, computeWeeklyProjection, getRelationLabel } from '../../game/citySim';
import { CampaignState, FactionId } from '../../game/types';

interface DiplomacyPanelProps {
  campaign: CampaignState;
  onUpdate: (next: CampaignState) => void;
  onRaidCult: () => void;
}

export const DiplomacyPanel: React.FC<DiplomacyPanelProps> = ({
  campaign,
  onUpdate,
  onRaidCult,
}) => {
  const [feedback, setFeedback] = useState<string | null>(null);
  const projection = computeWeeklyProjection(campaign);
  const factions = Object.values(campaign.factions).filter((f) => f.id !== 'aegis');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full">
      {/* Left: 9 Dome Nine Organizations */}
      <div className="lg:col-span-8 space-y-2.5 overflow-y-auto pr-1">
        {feedback && (
          <div className="px-3 py-2 text-xs bg-[#172033] border border-amber-500/40 text-amber-200">
            {feedback}
          </div>
        )}
        {factions.map((fac) => {
          const status = getRelationLabel(fac.relation);
          const barPct = Math.round(((fac.relation + 100) / 200) * 100);
          return (
            <div
              key={fac.id}
              className="p-3 bg-[#111622] border border-[#252F44] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2.5">
                  <span className="font-display font-bold text-sm text-slate-100">{fac.name}</span>
                  <span className="text-xs text-slate-400">· {fac.role}</span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">{fac.description}</p>
                <div className="flex items-center gap-3 mt-2">
                  <div className="w-36 h-1.5 bg-[#090B10]">
                    <div
                      className="h-full"
                      style={{ width: `${barPct}%`, backgroundColor: status.color }}
                    />
                  </div>
                  <span className="text-xs font-mono-num font-semibold" style={{ color: status.color }}>
                    {status.label} ({fac.relation > 0 ? `+${fac.relation}` : fac.relation})
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {fac.id === 'order_veil' ? (
                  <button
                    type="button"
                    onClick={onRaidCult}
                    className="px-3 py-1.5 text-xs font-display font-bold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer whitespace-nowrap"
                  >
                    Raid Cathedral
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={campaign.credits < 8000 || fac.relation >= 100}
                    onClick={() => {
                      const res = bribeFaction(campaign, fac.id as FactionId);
                      if (res.error) setFeedback(res.error);
                      else {
                        setFeedback(`Sent $8,000 grant to ${fac.name}.`);
                        onUpdate(res.state);
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-display font-semibold bg-[#1E293B] hover:bg-[#334155] text-amber-300 border border-[#3B4963] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    Grant ($8,000)
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Right: Weekly Treasury Ledger */}
      <div className="lg:col-span-4 bg-[#101521] border border-[#252F44] p-4 flex flex-col justify-between gap-4">
        <div className="space-y-4">
          <h3 className="font-display font-bold text-base text-slate-100 border-b border-[#252F44] pb-2">
            Weekly Treasury Forecast
          </h3>
          <div className="space-y-2.5 text-xs font-mono-num">
            <div className="flex justify-between">
              <span className="text-slate-400">Civic & Partner Funding</span>
              <span className="text-emerald-400 font-semibold">
                +${projection.councilFunding.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Precinct Facility Upkeep</span>
              <span className="text-rose-400">
                -${projection.facilityUpkeep.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Staff Salaries</span>
              <span className="text-rose-400">
                -${projection.staffSalaries.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-[#252F44] text-sm font-bold">
              <span className="text-slate-100">Projected Weekly Net</span>
              <span className={projection.netChange >= 0 ? 'text-amber-400' : 'text-rose-400'}>
                {projection.netChange >= 0 ? '+' : ''}${projection.netChange.toLocaleString()}
              </span>
            </div>
          </div>

          <div className="p-3 bg-[#141C2B] border border-[#273147] text-xs text-slate-300 space-y-1.5">
            <div className="font-display font-semibold text-amber-400">Campaign Objective</div>
            <p className="leading-relaxed">
              Research <strong className="text-slate-100">Rift-Gate Navigation</strong>, manufacture or acquire an{' '}
              <strong className="text-slate-100">Eclipse Rift-Piercer</strong>, switch to the{' '}
              <strong className="text-teal-300">Rift Realm</strong> map, and destroy the{' '}
              <strong className="text-amber-300">Rift Nexus Core</strong>.
            </p>
          </div>
        </div>

        <div className="text-xs font-mono-num text-slate-400">
          Week {campaign.week} · Missions Won: {campaign.missionsWon} · Vessels Downed: {campaign.vesselsDestroyed}
        </div>
      </div>
    </div>
  );
};

export const IntelPanel: React.FC = () => {
  const [selectedId, setSelectedId] = useState(INTEL_DATABASE[0].id);
  const entry = INTEL_DATABASE.find((e) => e.id === selectedId) ?? INTEL_DATABASE[0];

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-5 h-full">
      <div className="md:col-span-4 space-y-1.5 overflow-y-auto pr-1">
        {INTEL_DATABASE.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSelectedId(item.id)}
            className={`w-full p-2.5 text-left border cursor-pointer ${
              item.id === entry.id
                ? 'bg-[#1A2438] border-[#F59E0B]'
                : 'bg-[#111622] border-[#252F44] hover:border-slate-500'
            }`}
          >
            <div className="text-[11px] font-mono-num text-sky-400">{item.category}</div>
            <div className="font-display font-semibold text-sm text-slate-100">{item.title}</div>
          </button>
        ))}
      </div>

      <div className="md:col-span-8 bg-[#101521] border border-[#252F44] p-5 space-y-4 overflow-y-auto">
        {entry.id === 'intel_rifts' && (
          <img
            src="/src/assets/images/briefing_rift_1797213682484.jpg"
            alt="Rift Dimension obsidian spires"
            referrerPolicy="no-referrer"
            className="w-full h-44 object-cover pixel-canvas border border-[#273147]"
          />
        )}
        <div>
          <div className="text-xs font-mono-num text-amber-400">{entry.subtitle}</div>
          <h3 className="font-display font-bold text-xl text-slate-100 mt-1">{entry.title}</h3>
        </div>
        <p className="text-sm text-slate-300 leading-relaxed max-w-prose">{entry.body}</p>
      </div>
    </div>
  );
};
