import React, { useState } from 'react';
import { MANUFACTURING_BLUEPRINTS, RESEARCH_TREE } from '../../game/catalog';
import { assignScientistsToResearch, queueManufacturing } from '../../game/citySim';
import { CampaignState } from '../../game/types';

interface ResearchPanelProps {
  campaign: CampaignState;
  onUpdate: (next: CampaignState) => void;
}

export const ResearchPanel: React.FC<ResearchPanelProps> = ({ campaign, onUpdate }) => {
  const [subTab, setSubTab] = useState<'research' | 'manufacturing'>('research');
  const [feedback, setFeedback] = useState<string | null>(null);

  const totalSci = campaign.supportStaff.filter((s) => s.role === 'scientist').length;
  const usedSci = Object.values(campaign.research).reduce(
    (sum, r) => sum + (r.completed ? 0 : r.assignedScientists),
    0
  );
  const freeSci = Math.max(0, totalSci - usedSci);

  const totalEng = campaign.supportStaff.filter((s) => s.role === 'engineer').length;

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('research')}
            className={`px-3.5 py-1.5 text-xs font-display font-semibold border cursor-pointer whitespace-nowrap ${
              subTab === 'research'
                ? 'bg-[#F59E0B] text-[#090B10] border-[#FCD34D]'
                : 'bg-[#141A27] text-slate-300 border-[#2A3347]'
            }`}
          >
            Research Labs
          </button>
          <button
            type="button"
            onClick={() => setSubTab('manufacturing')}
            className={`px-3.5 py-1.5 text-xs font-display font-semibold border cursor-pointer whitespace-nowrap ${
              subTab === 'manufacturing'
                ? 'bg-[#F59E0B] text-[#090B10] border-[#FCD34D]'
                : 'bg-[#141A27] text-slate-300 border-[#2A3347]'
            }`}
          >
            Manufacturing Bay ({campaign.manufacturing.length} Active)
          </button>
        </div>

        <div className="text-xs font-mono-num text-slate-300">
          {subTab === 'research'
            ? `Available Scientists: ${freeSci} / ${totalSci}`
            : `Workshop Engineers: ${totalEng}`}
        </div>
      </div>

      {feedback && (
        <div className="px-3 py-2 text-xs bg-[#172033] border border-amber-500/40 text-amber-200">
          {feedback}
        </div>
      )}

      {subTab === 'research' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 overflow-y-auto pr-1">
          {RESEARCH_TREE.map((def) => {
            const prog = campaign.research[def.id];
            const prereqsMet = def.prereqs.every((p) => campaign.research[p]?.completed);
            const pct = Math.min(100, Math.round(((prog?.hoursDone ?? 0) / def.hoursRequired) * 100));

            return (
              <div
                key={def.id}
                className={`p-3.5 border flex flex-col justify-between gap-3 ${
                  prog?.completed
                    ? 'bg-[#0F1F1D] border-emerald-500/40'
                    : prereqsMet
                    ? 'bg-[#111622] border-[#29344B]'
                    : 'bg-[#0C1018] border-[#1D2434] opacity-65'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-sm text-slate-100">{def.name}</h3>
                    <span className="text-[11px] font-mono-num text-sky-400">
                      {def.category === 'biochem' ? 'Biochemistry' : 'Quantum Tech'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{def.description}</p>
                  <p className="text-[11px] text-amber-300 mt-1.5">{def.unlocksText}</p>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs font-mono-num mb-1">
                    <span className="text-slate-300">
                      {prog?.completed
                        ? 'COMPLETED'
                        : !prereqsMet
                        ? `Requires: ${def.prereqs
                            .map((p) => RESEARCH_TREE.find((r) => r.id === p)?.name)
                            .join(', ')}`
                        : `${pct}% (${Math.round(prog?.hoursDone ?? 0)}/${def.hoursRequired}h)`}
                    </span>
                    {prereqsMet && !prog?.completed && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Remove scientist from ${def.name}`}
                          onClick={() => onUpdate(assignScientistsToResearch(campaign, def.id, -1))}
                          className="w-6 h-6 bg-[#1E293B] border border-[#334155] text-slate-100 cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-6 text-center text-amber-400 font-bold">
                          {prog?.assignedScientists ?? 0}
                        </span>
                        <button
                          type="button"
                          aria-label={`Assign scientist to ${def.name}`}
                          onClick={() => onUpdate(assignScientistsToResearch(campaign, def.id, 1))}
                          className="w-6 h-6 bg-[#1E293B] border border-[#334155] text-slate-100 cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="h-1.5 w-full bg-[#090C12] overflow-hidden">
                    <div
                      className="h-full"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: prog?.completed ? '#10B981' : '#38BDF8',
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 overflow-y-auto">
          <div className="lg:col-span-7 space-y-2.5">
            <h3 className="font-display font-semibold text-sm text-slate-100">Blueprints</h3>
            {MANUFACTURING_BLUEPRINTS.map((bp) => {
              const unlocked = !bp.requiresResearch || campaign.research[bp.requiresResearch]?.completed;
              return (
                <div
                  key={bp.id}
                  className="p-3 bg-[#111622] border border-[#273147] flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-display font-semibold text-sm text-slate-100">{bp.name}</div>
                    <div className="text-xs text-slate-400">{bp.description}</div>
                    <div className="text-[11px] font-mono-num text-amber-400 mt-1">
                      ${bp.cost.toLocaleString()} · {bp.hoursRequired}h build
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!unlocked || campaign.credits < bp.cost}
                    onClick={() => {
                      const res = queueManufacturing(campaign, bp.id, 1);
                      if (res.error) setFeedback(res.error);
                      else {
                        setFeedback(`Started producing ${bp.name}.`);
                        onUpdate(res.state);
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-display font-bold bg-[#F59E0B] text-[#090B10] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    {unlocked ? 'Produce' : 'Locked'}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-5 space-y-2.5">
            <h3 className="font-display font-semibold text-sm text-slate-100">Active Production Queue</h3>
            {campaign.manufacturing.length === 0 ? (
              <p className="text-xs text-slate-400 p-3 bg-[#101521] border border-[#242E42]">
                No items in production. Complete Research projects to unlock experimental gear and the Rift-Piercer craft.
              </p>
            ) : (
              campaign.manufacturing.map((order) => {
                const bp = MANUFACTURING_BLUEPRINTS.find((b) => b.id === order.blueprintId);
                const pct = bp ? Math.min(100, Math.round((order.hoursDone / bp.hoursRequired) * 100)) : 0;
                return (
                  <div key={order.id} className="p-3 bg-[#111622] border border-[#273147] space-y-1.5">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-100">{bp?.name} x{order.quantity}</span>
                      <span className="font-mono-num text-amber-400">{pct}%</span>
                    </div>
                    <div className="h-1.5 bg-[#090C12]">
                      <div className="h-full bg-[#F59E0B]" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono-num">
                      Engineers assigned: {order.assignedEngineers}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};
