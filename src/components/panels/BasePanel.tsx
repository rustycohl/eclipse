import React, { useState } from 'react';
import { FACILITIES } from '../../game/catalog';
import {
  buildFacility,
  computeBaseCapacities,
  demolishFacility,
  purchaseBase,
} from '../../game/citySim';
import { CampaignState, FacilityTypeId } from '../../game/types';

interface BasePanelProps {
  campaign: CampaignState;
  onUpdate: (next: CampaignState) => void;
}

const BUILDABLE_TYPES: FacilityTypeId[] = [
  'living_quarters',
  'general_stores',
  'vehicle_hangar',
  'biochem_lab',
  'quantum_workshop',
  'manufacturing_bay',
  'medical_bay',
  'training_arena',
  'containment_vault',
  'security_station',
];

export const BasePanel: React.FC<BasePanelProps> = ({ campaign, onUpdate }) => {
  const [selectedBaseId, setSelectedBaseId] = useState(campaign.selectedBaseId || campaign.bases[0]?.id);
  const [buildTool, setBuildTool] = useState<FacilityTypeId>('training_arena');
  const [feedback, setFeedback] = useState<string | null>(null);

  const base = campaign.bases.find((b) => b.id === selectedBaseId) ?? campaign.bases[0];
  const caps = computeBaseCapacities(campaign, base.id);
  const buyableBuildings = campaign.buildings.filter(
    (b) => b.layer === 'dome' && b.purchaseCost && !b.baseId && !b.destroyed
  );

  const handleCellClick = (gx: number, gy: number) => {
    const existing = base.facilities.find((f) => f.gx === gx && f.gy === gy);
    if (existing) {
      if (existing.type === 'access_lift') {
        setFeedback('Access Lift is the permanent precinct hub.');
        return;
      }
      const res = demolishFacility(campaign, base.id, existing.id);
      if (res.error) setFeedback(res.error);
      else {
        setFeedback(`Demolished ${FACILITIES[existing.type].name}.`);
        onUpdate(res.state);
      }
      return;
    }

    const res = buildFacility(campaign, base.id, gx, gy, buildTool);
    if (res.error) setFeedback(res.error);
    else {
      setFeedback(`Construction queued: ${FACILITIES[buildTool].name}.`);
      onUpdate(res.state);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 h-full">
      {/* Left: Base Switcher & 8x8 Pixel Facility Grid */}
      <div className="lg:col-span-7 flex flex-col gap-3 overflow-y-auto pr-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {campaign.bases.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setSelectedBaseId(b.id)}
                className={`px-3 py-1.5 text-xs font-display font-semibold border cursor-pointer whitespace-nowrap ${
                  b.id === base.id
                    ? 'bg-[#F59E0B] text-[#090B10] border-[#FCD34D]'
                    : 'bg-[#141A27] text-slate-300 border-[#2A3347] hover:border-slate-500'
                }`}
              >
                {b.name}
              </button>
            ))}
          </div>
          <div className="text-xs text-slate-400 font-mono-num">
            Click empty cell to build · Click module to demolish
          </div>
        </div>

        {/* 8x8 Interactive Sublevel Grid */}
        <div className="grid grid-cols-8 gap-1 p-2.5 bg-[#0A0D14] border border-[#273147] max-w-[440px] w-full mx-auto">
          {Array.from({ length: 64 }, (_, idx) => {
            const gx = idx % 8;
            const gy = Math.floor(idx / 8);
            const fac = base.facilities.find((f) => f.gx === gx && f.gy === gy);
            const def = fac ? FACILITIES[fac.type] : null;
            const building = fac && fac.hoursRemaining > 0;
            return (
              <button
                key={`${gx}_${gy}`}
                type="button"
                aria-label={def ? `${def.name} at ${gx},${gy}` : `Build ${FACILITIES[buildTool].name} at ${gx},${gy}`}
                onClick={() => handleCellClick(gx, gy)}
                className="aspect-square flex flex-col items-center justify-center p-1 border text-center cursor-pointer transition-colors"
                style={{
                  backgroundColor: def
                    ? building
                      ? 'rgba(245, 158, 11, 0.16)'
                      : 'rgba(24, 32, 48, 0.95)'
                    : '#0F1420',
                  borderColor: def ? def.color : '#1E2638',
                }}
              >
                {def ? (
                  <>
                    <span
                      className="w-2.5 h-2.5 mb-1 shrink-0"
                      style={{ backgroundColor: def.color }}
                    />
                    <span className="text-[10px] leading-tight font-display font-semibold text-slate-100 truncate w-full">
                      {def.shortName}
                    </span>
                    {building && (
                      <span className="text-[9px] font-mono-num text-amber-400">
                        {Math.ceil(fac.hoursRemaining)}h
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-[10px] text-slate-600 font-mono-num">+</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Base Capacity Readout Bar */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-xs">
          <div className="p-2.5 bg-[#111622] border border-[#242E42]">
            <div className="text-slate-400">Quarters</div>
            <div className="font-mono-num text-sm font-bold text-slate-100">{caps.staffCap}</div>
          </div>
          <div className="p-2.5 bg-[#111622] border border-[#242E42]">
            <div className="text-slate-400">Hangars</div>
            <div className="font-mono-num text-sm font-bold text-amber-400">{caps.hangarCap}</div>
          </div>
          <div className="p-2.5 bg-[#111622] border border-[#242E42]">
            <div className="text-slate-400">Bio Labs</div>
            <div className="font-mono-num text-sm font-bold text-emerald-400">{caps.bioLabs}</div>
          </div>
          <div className="p-2.5 bg-[#111622] border border-[#242E42]">
            <div className="text-slate-400">Tech Labs</div>
            <div className="font-mono-num text-sm font-bold text-sky-400">{caps.techLabs}</div>
          </div>
          <div className="p-2.5 bg-[#111622] border border-[#242E42]">
            <div className="text-slate-400">Workshops</div>
            <div className="font-mono-num text-sm font-bold text-amber-300">{caps.workshopSeats}</div>
          </div>
          <div className="p-2.5 bg-[#111622] border border-[#242E42]">
            <div className="text-slate-400">Defense</div>
            <div className="font-mono-num text-sm font-bold text-rose-400">{caps.securityScore}</div>
          </div>
        </div>
      </div>

      {/* Right: Construction Palette & New Base Expansion */}
      <div className="lg:col-span-5 flex flex-col gap-4 overflow-y-auto pr-1">
        {feedback && (
          <div className="px-3 py-2 text-xs bg-[#172033] border border-amber-500/40 text-amber-200">
            {feedback}
          </div>
        )}

        <div>
          <h3 className="font-display font-semibold text-sm text-slate-100 mb-2">
            Select Module to Build
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {BUILDABLE_TYPES.map((type) => {
              const def = FACILITIES[type];
              const active = buildTool === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setBuildTool(type)}
                  className={`p-2.5 text-left border cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#1D273B] border-[#F59E0B]'
                      : 'bg-[#111622] border-[#252F44] hover:border-slate-500'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-semibold text-xs text-slate-100">
                      {def.name}
                    </span>
                    <span className="font-mono-num text-xs text-amber-400">
                      ${def.cost.toLocaleString()}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    {def.effectText} · {def.buildHours}h
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-[#242E42] pt-3">
          <h3 className="font-display font-semibold text-sm text-slate-100 mb-2">
            Acquire Additional Precincts
          </h3>
          {buyableBuildings.length === 0 ? (
            <p className="text-xs text-slate-400">All available city buildings have been acquired.</p>
          ) : (
            <div className="space-y-2">
              {buyableBuildings.map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between gap-3 p-2.5 bg-[#111622] border border-[#252F44]"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-100">{b.name}</div>
                    <div className="text-[11px] text-slate-400 font-mono-num">
                      Purchase Cost: ${b.purchaseCost?.toLocaleString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={campaign.credits < (b.purchaseCost ?? 0)}
                    onClick={() => {
                      const res = purchaseBase(campaign, b.id);
                      if (res.error) setFeedback(res.error);
                      else {
                        setFeedback(`Acquired ${b.name}!`);
                        onUpdate(res.state);
                      }
                    }}
                    className="px-3 py-1.5 text-xs font-display font-semibold bg-[#F59E0B] text-[#090B10] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                  >
                    Buy Base
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
