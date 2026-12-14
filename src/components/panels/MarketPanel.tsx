import React, { useState } from 'react';
import { ITEMS, VEHICLE_HULLS } from '../../game/catalog';
import {
  buyMarketItem,
  buyVehicle,
  getFactionPriceMultiplier,
  refitVehicle,
  sellMarketItem,
} from '../../game/citySim';
import { CampaignState } from '../../game/types';

interface MarketPanelProps {
  campaign: CampaignState;
  onUpdate: (next: CampaignState) => void;
}

export const MarketPanel: React.FC<MarketPanelProps> = ({ campaign, onUpdate }) => {
  const [subTab, setSubTab] = useState<'gear' | 'vehicles' | 'refit'>('gear');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [selectedVehId, setSelectedVehId] = useState(campaign.vehicles[0]?.id ?? '');

  const gearList = Object.values(ITEMS);
  const selectedVeh = campaign.vehicles.find((v) => v.id === selectedVehId) ?? campaign.vehicles[0];

  return (
    <div className="flex flex-col gap-4 h-full">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(
            [
              { id: 'gear', label: 'Armory & Modules' },
              { id: 'vehicles', label: 'Hovercraft Market' },
              { id: 'refit', label: 'Fleet Refit' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3.5 py-1.5 text-xs font-display font-semibold border cursor-pointer whitespace-nowrap ${
                subTab === t.id
                  ? 'bg-[#F59E0B] text-[#090B10] border-[#FCD34D]'
                  : 'bg-[#141A27] text-slate-300 border-[#2A3347]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="font-mono-num text-sm font-bold text-amber-400">
          Treasury: ${campaign.credits.toLocaleString()}
        </div>
      </div>

      {feedback && (
        <div className="px-3 py-2 text-xs bg-[#172033] border border-amber-500/40 text-amber-200">
          {feedback}
        </div>
      )}

      {subTab === 'gear' && (
        <div className="overflow-y-auto flex-1 border border-[#242E42]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#111622] text-slate-400 sticky top-0">
              <tr>
                <th className="py-2.5 px-3 font-display">Item</th>
                <th className="py-2.5 px-3 font-display">Category</th>
                <th className="py-2.5 px-3 font-display">Stats</th>
                <th className="py-2.5 px-3 font-display text-right">Stock</th>
                <th className="py-2.5 px-3 font-display text-right">Price</th>
                <th className="py-2.5 px-3 font-display text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2638]">
              {gearList.map((item) => {
                const owned = campaign.inventory[item.id] ?? 0;
                const locked =
                  !!item.requiresResearch && !campaign.research[item.requiresResearch]?.completed;
                const buyPrice =
                  item.price > 0
                    ? Math.round(item.price * getFactionPriceMultiplier(campaign, item.manufacturerFaction))
                    : 0;

                return (
                  <tr key={item.id} className="hover:bg-[#151C2B]">
                    <td className="py-2.5 px-3">
                      <div className="font-semibold text-slate-100">{item.name}</div>
                      <div className="text-[11px] text-slate-400">{item.description}</div>
                    </td>
                    <td className="py-2.5 px-3 text-slate-300 capitalize">
                      {item.category.replace('_', ' ')}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-slate-300">
                      {item.damage ? `DMG ${item.damage} ` : ''}
                      {item.stunDamage ? `STUN ${item.stunDamage} ` : ''}
                      {item.armorRating ? `ARM ${item.armorRating} ` : ''}
                      {item.firePower ? `AIR ${item.firePower} ` : ''}
                      {item.shieldBonus ? `SHD +${item.shieldBonus} ` : ''}
                      {item.speedBonus ? `SPD +${item.speedBonus}` : ''}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-right font-semibold text-slate-100">
                      {owned}
                    </td>
                    <td className="py-2.5 px-3 font-mono-num text-right text-amber-400">
                      {buyPrice > 0 ? `$${buyPrice.toLocaleString()}` : 'Salvage'}
                    </td>
                    <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-1.5">
                      {buyPrice > 0 && (
                        <button
                          type="button"
                          disabled={locked || campaign.credits < buyPrice}
                          onClick={() => {
                            const res = buyMarketItem(campaign, item.id, 1);
                            if (res.error) setFeedback(res.error);
                            else {
                              setFeedback(`Purchased ${item.name}.`);
                              onUpdate(res.state);
                            }
                          }}
                          className="px-2.5 py-1 font-display font-semibold bg-[#F59E0B] text-[#090B10] disabled:opacity-35 cursor-pointer"
                        >
                          {locked ? 'Locked' : 'Buy'}
                        </button>
                      )}
                      {owned > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = sellMarketItem(campaign, item.id, 1);
                            if (res.error) setFeedback(res.error);
                            else {
                              setFeedback(`Sold ${item.name} (+$${item.sellPrice.toLocaleString()}).`);
                              onUpdate(res.state);
                            }
                          }}
                          className="px-2.5 py-1 font-display font-semibold bg-[#1E293B] text-slate-200 border border-[#334155] hover:border-slate-400 cursor-pointer"
                        >
                          Sell ${item.sellPrice.toLocaleString()}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {subTab === 'vehicles' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 overflow-y-auto">
          {Object.values(VEHICLE_HULLS).map((hull) => {
            const locked =
              !!hull.requiresResearch && !campaign.research[hull.requiresResearch]?.completed;
            return (
              <div
                key={hull.id}
                className="p-4 bg-[#111622] border border-[#273147] flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display font-bold text-base text-slate-100">{hull.name}</h3>
                    <span className="font-mono-num text-sm font-bold text-amber-400">
                      ${hull.price.toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{hull.description}</p>
                  <div className="flex flex-wrap gap-3 text-xs font-mono-num text-slate-300 mt-3">
                    <span>Hull {hull.maxHull}</span>
                    <span>·</span>
                    <span>Shield {hull.maxShield}</span>
                    <span>·</span>
                    <span>Speed {hull.speed}</span>
                    <span>·</span>
                    <span>Crew {hull.passengerCapacity}</span>
                    {hull.riftCapable && <span className="text-teal-300">· Rift-Capable</span>}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={locked || campaign.credits < hull.price}
                  onClick={() => {
                    const res = buyVehicle(campaign, hull.id);
                    if (res.error) setFeedback(res.error);
                    else {
                      setFeedback(`Commissioned ${hull.name}.`);
                      onUpdate(res.state);
                    }
                  }}
                  className="px-4 py-2 text-xs font-display font-bold bg-[#F59E0B] text-[#090B10] disabled:opacity-40 cursor-pointer self-start"
                >
                  {locked ? 'Requires Rift-Gate Navigation' : 'Commission Craft'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {subTab === 'refit' && selectedVeh && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 flex-1">
          <div className="md:col-span-4 space-y-2">
            {campaign.vehicles.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedVehId(v.id)}
                className={`w-full p-3 text-left border cursor-pointer ${
                  v.id === selectedVeh.id
                    ? 'bg-[#1A2438] border-[#F59E0B]'
                    : 'bg-[#111622] border-[#252F44]'
                }`}
              >
                <div className="font-display font-semibold text-sm text-slate-100">{v.name}</div>
                <div className="text-xs font-mono-num text-slate-400">
                  {VEHICLE_HULLS[v.hullId]?.name} · Hull {Math.round(v.hull)}/{v.maxHull}
                </div>
              </button>
            ))}
          </div>

          <div className="md:col-span-8 p-4 bg-[#101521] border border-[#252F44] space-y-4">
            <h3 className="font-display font-bold text-base text-slate-100">
              Refit Modules — {selectedVeh.name}
            </h3>
            {(
              [
                { slot: 'weapon', label: 'Weapon Hardpoint', cat: 'vehicle_weapon', cur: selectedVeh.weaponId },
                { slot: 'engine', label: 'Propulsion Turbine', cat: 'vehicle_engine', cur: selectedVeh.engineId },
                { slot: 'shield', label: 'Deflector Shield', cat: 'vehicle_shield', cur: selectedVeh.shieldModuleId },
              ] as const
            ).map(({ slot, label, cat, cur }) => {
              const spares = Object.values(ITEMS).filter(
                (i) => i.category === cat && (campaign.inventory[i.id] ?? 0) > 0
              );
              return (
                <div key={slot} className="p-3 bg-[#151C2B] border border-[#273147] space-y-2">
                  <div className="text-xs text-slate-400">{label}</div>
                  <div className="text-sm font-semibold text-amber-300">
                    Installed: {ITEMS[cur]?.name ?? cur}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {spares.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          const res = refitVehicle(campaign, selectedVeh.id, slot, m.id);
                          if (res.error) setFeedback(res.error);
                          else {
                            setFeedback(`Installed ${m.name} on ${selectedVeh.name}.`);
                            onUpdate(res.state);
                          }
                        }}
                        className="px-2.5 py-1 text-xs bg-[#1E293B] hover:bg-[#334155] text-slate-100 border border-[#3B4963] cursor-pointer"
                      >
                        Install {m.name} ({campaign.inventory[m.id]})
                      </button>
                    ))}
                    {spares.length === 0 && (
                      <span className="text-xs text-slate-500">Purchase upgraded modules in Armory tab to refit.</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
