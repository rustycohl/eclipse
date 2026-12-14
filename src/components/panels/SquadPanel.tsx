import React, { useState } from 'react';
import { ITEMS, VEHICLE_HULLS } from '../../game/catalog';
import {
  assignOperativeToVehicle,
  equipOperative,
  getTotalStaffCapacity,
  hirePersonnel,
} from '../../game/citySim';
import { CampaignState } from '../../game/types';
import { getOperativePortraitUrl } from '../../render/pixelSprites';

interface SquadPanelProps {
  campaign: CampaignState;
  onUpdate: (next: CampaignState) => void;
}

export const SquadPanel: React.FC<SquadPanelProps> = ({ campaign, onUpdate }) => {
  const [subTab, setSubTab] = useState<'loadout' | 'recruit'>('loadout');
  const [selectedOpId, setSelectedOpId] = useState(campaign.operatives[0]?.id ?? '');
  const [feedback, setFeedback] = useState<string | null>(null);

  const op = campaign.operatives.find((o) => o.id === selectedOpId) ?? campaign.operatives[0];
  const livingStaff =
    campaign.operatives.filter((o) => o.status !== 'kia').length + campaign.supportStaff.length;
  const staffCap = getTotalStaffCapacity(campaign);

  const transportVehicles = campaign.vehicles.filter(
    (v) => (VEHICLE_HULLS[v.hullId]?.passengerCapacity ?? 0) > 0
  );

  const itemsForSlot = (slot: 'primary' | 'secondary' | 'grenade' | 'armor') => {
    return Object.values(ITEMS).filter((item) => {
      const stock = campaign.inventory[item.id] ?? 0;
      if (stock <= 0) return false;
      if (slot === 'primary') return item.category === 'primary';
      if (slot === 'secondary') return item.category === 'secondary' || item.category === 'utility';
      if (slot === 'grenade') return item.category === 'grenade';
      return item.category === 'armor';
    });
  };

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSubTab('loadout')}
            className={`px-3.5 py-1.5 text-xs font-display font-semibold border cursor-pointer whitespace-nowrap ${
              subTab === 'loadout'
                ? 'bg-[#F59E0B] text-[#090B10] border-[#FCD34D]'
                : 'bg-[#141A27] text-slate-300 border-[#2A3347]'
            }`}
          >
            Squad & Loadout
          </button>
          <button
            type="button"
            onClick={() => setSubTab('recruit')}
            className={`px-3.5 py-1.5 text-xs font-display font-semibold border cursor-pointer whitespace-nowrap ${
              subTab === 'recruit'
                ? 'bg-[#F59E0B] text-[#090B10] border-[#FCD34D]'
                : 'bg-[#141A27] text-slate-300 border-[#2A3347]'
            }`}
          >
            Recruitment ({campaign.recruitPool.operatives.length + campaign.recruitPool.scientists.length + campaign.recruitPool.engineers.length})
          </button>
        </div>
        <div className="text-xs font-mono-num text-slate-300">
          Personnel: {livingStaff} / {staffCap} · Scientists: {campaign.supportStaff.filter((s) => s.role === 'scientist').length} · Engineers: {campaign.supportStaff.filter((s) => s.role === 'engineer').length}
        </div>
      </div>

      {feedback && (
        <div className="px-3 py-2 text-xs bg-[#172033] border border-amber-500/40 text-amber-200">
          {feedback}
        </div>
      )}

      {subTab === 'loadout' && op ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0">
          {/* Operative Roster List */}
          <div className="lg:col-span-5 space-y-2 overflow-y-auto pr-1">
            {campaign.operatives.map((agent) => (
              <button
                key={agent.id}
                type="button"
                onClick={() => setSelectedOpId(agent.id)}
                className={`w-full flex items-center gap-3 p-2.5 text-left border cursor-pointer ${
                  agent.id === op.id
                    ? 'bg-[#1A2438] border-[#F59E0B]'
                    : 'bg-[#111622] border-[#242E42] hover:border-slate-500'
                }`}
              >
                <img
                  src={getOperativePortraitUrl(agent.portraitSeed)}
                  alt={agent.name}
                  className="w-11 h-11 pixel-canvas border border-[#334155] shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-semibold text-sm text-slate-100 truncate">
                      {agent.name}
                    </span>
                    <span className="text-[11px] font-mono-num text-amber-400">
                      {agent.rank}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 flex items-center gap-2 font-mono-num mt-0.5">
                    <span>HP {Math.round(agent.hp)}/{agent.maxHp}</span>
                    <span>·</span>
                    <span>ACC {agent.accuracy}</span>
                    <span>·</span>
                    <span className={agent.status === 'ready' ? 'text-emerald-400' : 'text-rose-400'}>
                      {agent.status.toUpperCase()}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Selected Operative Dossier & Paper-Doll Loadout */}
          <div className="lg:col-span-7 bg-[#101521] border border-[#252F44] p-4 flex flex-col gap-4 overflow-y-auto">
            <div className="flex items-start gap-4">
              <img
                src={getOperativePortraitUrl(op.portraitSeed)}
                alt={op.name}
                className="w-20 h-20 pixel-canvas border-2 border-[#F59E0B] shrink-0"
              />
              <div className="flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-lg text-slate-100">
                    {op.name} — “{op.callsign}”
                  </h3>
                  <span className="text-xs font-mono-num text-slate-400">
                    Kills: {op.kills} · Missions: {op.missions}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-2 mt-3 text-xs font-mono-num">
                  <div className="p-2 bg-[#161E2E]">
                    <div className="text-slate-400 text-[10px]">HEALTH</div>
                    <div className="text-emerald-400 font-bold">{Math.round(op.hp)}/{op.maxHp}</div>
                  </div>
                  <div className="p-2 bg-[#161E2E]">
                    <div className="text-slate-400 text-[10px]">TIME UNITS</div>
                    <div className="text-amber-400 font-bold">{op.maxTu}</div>
                  </div>
                  <div className="p-2 bg-[#161E2E]">
                    <div className="text-slate-400 text-[10px]">ACCURACY</div>
                    <div className="text-sky-400 font-bold">{op.accuracy}%</div>
                  </div>
                  <div className="p-2 bg-[#161E2E]">
                    <div className="text-slate-400 text-[10px]">REACTIONS</div>
                    <div className="text-slate-100 font-bold">{op.reactions}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Assigned Transport Vehicle */}
            <div className="flex items-center justify-between gap-3 py-2 border-y border-[#232D42]">
              <span className="text-xs font-display font-semibold text-slate-300">
                Assigned Strike Transport
              </span>
              <select
                aria-label="Assign transport craft"
                value={op.assignedVehicleId ?? ''}
                onChange={(e) => {
                  onUpdate(assignOperativeToVehicle(campaign, op.id, e.target.value || null));
                }}
                className="bg-[#161E2E] border border-[#334155] text-xs text-slate-100 px-2.5 py-1.5"
              >
                <option value="">Unassigned (Precinct Reserve)</option>
                {transportVehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.crewIds.length}/{VEHICLE_HULLS[v.hullId]?.passengerCapacity ?? 0})
                  </option>
                ))}
              </select>
            </div>

            {/* Paper-Doll Equipment Slots */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  { slot: 'primary', label: 'Primary Weapon', cur: op.primaryWeaponId },
                  { slot: 'secondary', label: 'Secondary / Medikit', cur: op.secondaryItemId },
                  { slot: 'grenade', label: `Grenades (${op.grenadeCount} carried)`, cur: op.grenadeId },
                  { slot: 'armor', label: 'Tactical Armor', cur: op.armorId },
                ] as const
              ).map(({ slot, label, cur }) => {
                const curItem = ITEMS[cur];
                const options = itemsForSlot(slot);
                return (
                  <div key={slot} className="p-3 bg-[#141B29] border border-[#273147] space-y-2">
                    <div className="text-[11px] font-display text-slate-400">{label}</div>
                    <div className="text-sm font-semibold text-amber-300">
                      {curItem?.name ?? 'Empty'}
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {options.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            const res = equipOperative(campaign, op.id, slot, item.id);
                            if (res.error) setFeedback(res.error);
                            else {
                              setFeedback(`Equipped ${item.name} on ${op.name}.`);
                              onUpdate(res.state);
                            }
                          }}
                          className="px-2 py-1 text-[11px] bg-[#1E293B] hover:bg-[#334155] text-slate-200 border border-[#3B4963] cursor-pointer"
                        >
                          {slot === 'grenade' ? '+' : 'Equip'} {item.name} ({campaign.inventory[item.id]})
                        </button>
                      ))}
                      {options.length === 0 && (
                        <span className="text-[11px] text-slate-500">No spares in Armory</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* Recruitment Pool */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 overflow-y-auto">
          <div className="space-y-2">
            <h3 className="font-display font-semibold text-sm text-amber-400">Field Operatives ($4,000)</h3>
            {campaign.recruitPool.operatives.map((rec) => (
              <div key={rec.id} className="p-3 bg-[#111622] border border-[#242E42] flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-slate-100">{rec.name} ({rec.callsign})</div>
                  <div className="text-[11px] font-mono-num text-slate-400">
                    HP {rec.maxHp} · TU {rec.maxTu} · ACC {rec.accuracy}%
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const res = hirePersonnel(campaign, 'operative', rec.id);
                    if (res.error) setFeedback(res.error);
                    else {
                      setFeedback(`Hired ${rec.name}.`);
                      onUpdate(res.state);
                    }
                  }}
                  className="px-2.5 py-1.5 text-xs font-display font-semibold bg-[#F59E0B] text-[#090B10] cursor-pointer whitespace-nowrap"
                >
                  Hire
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <h3 className="font-display font-semibold text-sm text-emerald-400">Scientists ($3,500)</h3>
            {campaign.recruitPool.scientists.map((rec) => (
              <div key={rec.id} className="p-3 bg-[#111622] border border-[#242E42] flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-slate-100">{rec.name}</div>
                  <div className="text-[11px] font-mono-num text-slate-400">Skill {rec.skill} · ${rec.salary}/wk</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const res = hirePersonnel(campaign, 'scientist', rec.id);
                    if (res.error) setFeedback(res.error);
                    else {
                      setFeedback(`Hired ${rec.name}.`);
                      onUpdate(res.state);
                    }
                  }}
                  className="px-2.5 py-1.5 text-xs font-display font-semibold bg-emerald-500 text-[#090B10] cursor-pointer whitespace-nowrap"
                >
                  Hire
                </button>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <h3 className="font-display font-semibold text-sm text-sky-400">Engineers ($3,500)</h3>
            {campaign.recruitPool.engineers.map((rec) => (
              <div key={rec.id} className="p-3 bg-[#111622] border border-[#242E42] flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-slate-100">{rec.name}</div>
                  <div className="text-[11px] font-mono-num text-slate-400">Skill {rec.skill} · ${rec.salary}/wk</div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const res = hirePersonnel(campaign, 'engineer', rec.id);
                    if (res.error) setFeedback(res.error);
                    else {
                      setFeedback(`Hired ${rec.name}.`);
                      onUpdate(res.state);
                    }
                  }}
                  className="px-2.5 py-1.5 text-xs font-display font-semibold bg-sky-400 text-[#090B10] cursor-pointer whitespace-nowrap"
                >
                  Hire
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
