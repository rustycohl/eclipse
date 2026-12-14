import React, { useEffect, useRef, useState } from 'react';
import { Pause, Save, Volume2, VolumeX } from 'lucide-react';
import { VEHICLE_HULLS } from '../game/catalog';
import {
  dispatchVehicle,
  formatGameClock,
  getRelationLabel,
  spawnVoidWave,
  tickCitySimulation,
} from '../game/citySim';
import { noirAudio } from '../game/audio';
import {
  CampaignState,
  CityBuilding,
  CityLayer,
  CombatMode,
  ManagementTab,
  MissionAlert,
  PlayerVehicle,
  TimeSpeed,
  VoidVessel,
} from '../game/types';
import {
  hitTestCityEntity,
  renderCityscape,
  screenToCityGrid,
} from '../render/cityCanvas';

interface CityViewProps {
  campaign: CampaignState;
  onSyncCampaign: (next: CampaignState) => void;
  activeTab: ManagementTab;
  onOpenTab: (tab: ManagementTab) => void;
  onLaunchMission: (mission: MissionAlert, mode: CombatMode) => void;
  onOpenPause: () => void;
  onSaveGame: () => void;
  muted: boolean;
  onToggleMute: () => void;
  isModalOpen: boolean;
}

export const CityView: React.FC<CityViewProps> = ({
  campaign,
  onSyncCampaign,
  activeTab,
  onOpenTab,
  onLaunchMission,
  onOpenPause,
  onSaveGame,
  muted,
  onToggleMute,
  isModalOpen,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<CampaignState>(campaign);
  const modalOpenRef = useRef<boolean>(isModalOpen);
  const selectedIdRef = useRef<string | null>(null);
  const hoveredIdRef = useRef<string | null>(null);

  const [selectedEntity, setSelectedEntity] = useState<
    | { kind: 'building'; id: string }
    | { kind: 'vehicle'; id: string }
    | { kind: 'vessel'; id: string }
    | null
  >(null);
  const [missionPrompt, setMissionPrompt] = useState<MissionAlert | null>(null);
  const [saveToast, setSaveToast] = useState(false);

  // Keep simulation ref synced when external actions (management panels) update campaign
  useEffect(() => {
    simRef.current = campaign;
    if (campaign.pendingMission && !missionPrompt) {
      setMissionPrompt(campaign.pendingMission);
    }
  }, [campaign, missionPrompt]);

  useEffect(() => {
    modalOpenRef.current = isModalOpen || !!missionPrompt;
  }, [isModalOpen, missionPrompt]);

  useEffect(() => {
    selectedIdRef.current = selectedEntity?.id ?? null;
  }, [selectedEntity]);

  // Isolated 60 FPS Canvas + Cityscape Simulation Loop (throttled React HUD sync at ~4Hz)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const w = Math.max(320, parent.clientWidth);
      const h = Math.max(200, parent.clientHeight);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };
    resize();
    const ro = new ResizeObserver(resize);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    let rafId = 0;
    let last = performance.now();
    let lastDraw = 0;
    let hudSyncAccum = 0;
    let elapsedSec = 0;

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      if (now - lastDraw < 42) return;
      const rawDt = (now - last) / 1000;
      last = now;
      lastDraw = now;
      const dt = Math.min(rawDt, 0.05);
      elapsedSec += dt;

      if (!modalOpenRef.current && simRef.current.timeSpeed > 0 && simRef.current.campaignOutcome === 'ongoing') {
        const res = tickCitySimulation(simRef.current, dt);
        simRef.current = res.state;
        if (res.events.includes('air_laser')) noirAudio.play('shoot');
        if (res.events.includes('vessel_down')) noirAudio.play('explosion');
        if (res.events.includes('rift_spawn')) noirAudio.play('alert');
        if (res.events.includes('research_done')) noirAudio.play('success');
        if (res.events.includes('mission_arrived') && simRef.current.pendingMission) {
          noirAudio.play('alert');
          setMissionPrompt(simRef.current.pendingMission);
          onSyncCampaign(simRef.current);
        }
        hudSyncAccum += dt;
        if (hudSyncAccum >= 0.55 || res.events.length > 0) {
          hudSyncAccum = 0;
          onSyncCampaign(simRef.current);
        }
      }

      renderCityscape(
        ctx,
        canvas.width,
        canvas.height,
        simRef.current,
        elapsedSec,
        selectedIdRef.current,
        hoveredIdRef.current
      );
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [onSyncCampaign]);

  // Keyboard shortcuts for Cityscape time controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isModalOpen || missionPrompt) return;
      if (e.key === '0' || e.key === ' ') {
        e.preventDefault();
        setSpeed(simRef.current.timeSpeed === 0 ? 1 : 0);
      } else if (e.key === '1') setSpeed(1);
      else if (e.key === '2') setSpeed(2);
      else if (e.key === '4') setSpeed(4);
      else if (e.key === '6') setSpeed(6);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen, missionPrompt]);

  const setSpeed = (speed: TimeSpeed) => {
    noirAudio.play('click');
    const next = { ...simRef.current, timeSpeed: speed };
    simRef.current = next;
    onSyncCampaign(next);
  };

  const toggleLayer = () => {
    const nextLayer: CityLayer = campaign.activeLayer === 'dome' ? 'rift' : 'dome';
    noirAudio.play('click');
    const next: CampaignState = { ...simRef.current, activeLayer: nextLayer };
    simRef.current = next;
    setSelectedEntity(null);
    onSyncCampaign(next);
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { gx, gy } = screenToCityGrid(e.clientX, e.clientY, canvas.getBoundingClientRect());
    const hit = hitTestCityEntity(simRef.current, gx, gy);
    if (hit) {
      noirAudio.play('click');
      setSelectedEntity({ kind: hit.kind, id: hit.entity.id });
    } else {
      setSelectedEntity(null);
    }
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const { gx, gy } = screenToCityGrid(e.clientX, e.clientY, canvas.getBoundingClientRect());
    const hit = hitTestCityEntity(simRef.current, gx, gy);
    hoveredIdRef.current = hit ? hit.entity.id : null;
  };

  const selectedBuilding: CityBuilding | undefined =
    selectedEntity?.kind === 'building'
      ? campaign.buildings.find((b) => b.id === selectedEntity.id)
      : undefined;
  const selectedVehicle: PlayerVehicle | undefined =
    selectedEntity?.kind === 'vehicle'
      ? campaign.vehicles.find((v) => v.id === selectedEntity.id)
      : undefined;
  const selectedVessel: VoidVessel | undefined =
    selectedEntity?.kind === 'vessel'
      ? campaign.voidVessels.find((v) => v.id === selectedEntity.id)
      : undefined;

  const hasRiftCraft = campaign.vehicles.some((v) => VEHICLE_HULLS[v.hullId]?.riftCapable);
  const activeVessels = campaign.voidVessels.filter((v) => v.state !== 'crashed');
  const firstTransport = campaign.vehicles.find(
    (v) => (VEHICLE_HULLS[v.hullId]?.passengerCapacity ?? 0) > 0
  );
  const firstInterceptor = campaign.vehicles.find(
    (v) => VEHICLE_HULLS[v.hullId]?.role === 'interceptor' || VEHICLE_HULLS[v.hullId]?.role === 'gunship'
  );

  const openMissionForBuilding = (b: CityBuilding) => {
    const alert: MissionAlert = campaign.alerts.find((a) => a.buildingId === b.id) ?? {
      id: `m_${b.id}_${Date.now()}`,
      title: `${b.layer === 'rift' ? 'Rift Assault' : 'Sector Sweep'}: ${b.name}`,
      kind: b.layer === 'rift' ? 'rift_assault' : b.factionId === 'order_veil' ? 'cult_raid' : 'infiltration',
      buildingId: b.id,
      layer: b.layer,
      threatLevel: b.layer === 'rift' ? 4 : Math.max(1, Math.min(4, Math.ceil(b.infiltration / 25))) as 1 | 2 | 3 | 4 | 5,
      description: `Deploy your Aegis ground squad into ${b.name}. Choose classic Turn-Based or Real-Time with Pause command.`,
      createdAtHours: campaign.day * 24 + campaign.hour,
    };
    setMissionPrompt(alert);
  };

  return (
    <div className="relative w-screen h-screen flex flex-col bg-[#080A10] overflow-hidden">
      {/* TOP PERIMETER COMMAND STRIP */}
      <header className="z-20 flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#0B0F18] border-b border-[#253047]">
        {/* Clock & Time Speed Controls */}
        <div className="flex items-center gap-2.5">
          <div className="px-2.5 py-1 bg-[#131926] border border-[#2A354D] font-mono-num text-xs font-semibold text-amber-300 whitespace-nowrap">
            {formatGameClock(campaign.day, campaign.hour)}
          </div>
          <div className="flex items-center border border-[#2A354D] bg-[#101521]" role="group" aria-label="Simulation Speed">
            {(
              [
                { s: 0, label: 'Pause' },
                { s: 1, label: '1x' },
                { s: 2, label: '2x' },
                { s: 4, label: '4x' },
                { s: 6, label: '6x' },
              ] as const
            ).map(({ s, label }) => (
              <button
                key={s}
                type="button"
                onClick={() => setSpeed(s)}
                className={`px-2.5 py-1 text-xs font-mono-num font-semibold cursor-pointer whitespace-nowrap ${
                  campaign.timeSpeed === s
                    ? 'bg-[#F59E0B] text-[#090B10]'
                    : 'text-slate-300 hover:bg-[#1C2538]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleLayer}
            className={`px-3 py-1 text-xs font-display font-semibold border cursor-pointer whitespace-nowrap ${
              campaign.activeLayer === 'rift'
                ? 'bg-teal-500 text-[#071115] border-teal-300'
                : 'bg-[#131C2B] text-teal-300 border-teal-500/40 hover:border-teal-400'
            }`}
          >
            {campaign.activeLayer === 'dome' ? 'View Rift Realm' : 'Return to Dome Nine'}
          </button>
        </div>

        {/* Treasury & Threat Readout */}
        <div className="flex items-center gap-4 text-xs font-mono-num">
          <div>
            <span className="text-slate-400 mr-1.5">FUNDS </span>
            <span className="text-sm font-bold text-amber-400">
              ${campaign.credits.toLocaleString()}
            </span>
          </div>
          <div className="hidden sm:block">
            <span className="text-slate-400 mr-1.5">SCORE </span>
            <span className="text-sm font-bold text-slate-100">{campaign.score}</span>
          </div>
          <div className="hidden md:block">
            <span className="text-slate-400 mr-1.5">AIR THREATS </span>
            <span className={`text-sm font-bold ${activeVessels.length > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>
              {activeVessels.length}
            </span>
          </div>
        </div>

        {/* Top-Right Compact Utility Buttons */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Save Campaign"
            onClick={(e) => {
              e.currentTarget.blur();
              onSaveGame();
              setSaveToast(true);
              setTimeout(() => setSaveToast(false), 1800);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-display bg-[#141B29] hover:bg-[#1E293B] border border-[#2C374F] text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{saveToast ? 'Saved' : 'Save'}</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="p-1.5 bg-[#141B29] hover:bg-[#1E293B] border border-[#2C374F] text-slate-200 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause Menu"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenPause();
            }}
            className="p-1.5 bg-[#141B29] hover:bg-[#1E293B] border border-[#2C374F] text-slate-200 cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* MAIN FULL-BLEED INTERACTIVE CITYSCAPE / RIFT REALM CANVAS */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <canvas
          ref={canvasRef}
          data-testid="cityscape-canvas"
          onClick={handleCanvasClick}
          onMouseMove={handleCanvasMove}
          className="absolute inset-0 w-full h-full block pixel-canvas cursor-crosshair"
        />

        {/* Floating Left-Top Compact Alert Card (never obstructs Precinct Zero) */}
        <div className="absolute top-2.5 left-2.5 z-10 w-64 max-w-[calc(100vw-24px)] space-y-1.5 pointer-events-none">
          {campaign.alerts.slice(0, 1).map((alert) => (
            <div
              key={alert.id}
              className="noir-hud-bar p-2 pointer-events-auto"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-bold text-[11px] text-rose-400 truncate">
                  {alert.title}
                </span>
                <span className="text-[10px] font-mono-num text-amber-400 shrink-0">
                  L{alert.threatLevel}
                </span>
              </div>
              <div className="flex items-center gap-1.5 mt-1.5">
                <button
                  type="button"
                  aria-label={`Deploy Squad to ${alert.title}`}
                  onClick={() => setMissionPrompt(alert)}
                  className="px-2 py-1 text-[11px] font-display font-bold bg-[#F59E0B] hover:bg-[#FBBF24] text-[#090B10] cursor-pointer whitespace-nowrap"
                >
                  Deploy Squad
                </button>
                {alert.buildingId && firstTransport && (
                  <button
                    type="button"
                    aria-label={`Send ${firstTransport.name} to ${alert.title}`}
                    onClick={() => {
                      const next = dispatchVehicle(simRef.current, firstTransport.id, {
                        kind: 'deploy',
                        buildingId: alert.buildingId!,
                      });
                      simRef.current = next;
                      onSyncCampaign(next);
                      if (simRef.current.timeSpeed === 0) setSpeed(2);
                    }}
                    className="px-2 py-1 text-[11px] font-display font-semibold bg-[#182235] hover:bg-[#23314C] text-sky-300 border border-sky-500/40 cursor-pointer whitespace-nowrap"
                  >
                    Send {firstTransport.name}
                  </button>
                )}
              </div>
              {campaign.alerts.length > 1 && (
                <div className="text-[10px] font-mono-num text-slate-400 mt-1">
                  +{campaign.alerts.length - 1} other active sector alert{campaign.alerts.length > 2 ? 's' : ''} (click building on map)
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Contextual Selection Inspector (Top-Right over canvas edge) */}
        {(selectedBuilding || selectedVehicle || selectedVessel) && (
          <aside className="absolute top-3 right-3 z-10 w-72 noir-panel p-3.5 space-y-2.5">
            {selectedBuilding && (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display font-bold text-sm text-slate-100">
                      {selectedBuilding.name}
                    </h3>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {selectedBuilding.factionId === 'rift'
                        ? 'Rift Extradimensional Structure'
                        : `${campaign.factions[selectedBuilding.factionId]?.name} · ${
                            getRelationLabel(campaign.factions[selectedBuilding.factionId]?.relation ?? 0).label
                          }`}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Close Inspector"
                    onClick={() => setSelectedEntity(null)}
                    className="text-xs text-slate-400 hover:text-slate-100 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-mono-num">
                  <div className="p-2 bg-[#141B29]">
                    <div className="text-[10px] text-slate-400">INTEGRITY</div>
                    <div className="font-bold text-emerald-400">{selectedBuilding.integrity}%</div>
                  </div>
                  <div className="p-2 bg-[#141B29]">
                    <div className="text-[10px] text-slate-400">INFILTRATION</div>
                    <div className={`font-bold ${selectedBuilding.infiltration > 0 ? 'text-rose-400' : 'text-slate-200'}`}>
                      {selectedBuilding.infiltration}%
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {selectedBuilding.layer === 'rift' ? (
                    <button
                      type="button"
                      disabled={selectedBuilding.destroyed || (!hasRiftCraft && !campaign.research.res_rift_nav?.completed)}
                      onClick={() => openMissionForBuilding(selectedBuilding)}
                      className="w-full py-2 text-xs font-display font-bold bg-teal-400 text-[#071115] disabled:opacity-40 cursor-pointer"
                    >
                      {selectedBuilding.destroyed
                        ? 'Structure Destroyed'
                        : hasRiftCraft || campaign.research.res_rift_nav?.completed
                        ? 'Launch Rift Spire Assault'
                        : 'Need Rift-Gate Navigation'}
                    </button>
                  ) : (selectedBuilding.infiltration > 0 || selectedBuilding.factionId === 'order_veil') ? (
                    <button
                      type="button"
                      onClick={() => openMissionForBuilding(selectedBuilding)}
                      className="w-full py-2 text-xs font-display font-bold bg-[#F59E0B] text-[#090B10] cursor-pointer"
                    >
                      {selectedBuilding.factionId === 'order_veil' ? 'Raid Cult Building' : 'Deploy Ground Squad'}
                    </button>
                  ) : selectedBuilding.baseId ? (
                    <button
                      type="button"
                      onClick={() => onOpenTab('base')}
                      className="w-full py-2 text-xs font-display font-bold bg-[#1D283E] text-amber-300 border border-amber-500/40 cursor-pointer"
                    >
                      Manage Precinct Base
                    </button>
                  ) : (
                    <div className="text-xs text-slate-400">
                      Sector clear. No Rift bio-signatures detected.
                    </div>
                  )}
                </div>
              </>
            )}

            {selectedVehicle && (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display font-bold text-sm text-amber-400">
                      {selectedVehicle.name}
                    </h3>
                    <div className="text-xs text-slate-400">
                      {VEHICLE_HULLS[selectedVehicle.hullId]?.name} · {selectedVehicle.status.toUpperCase()}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Close Inspector"
                    onClick={() => setSelectedEntity(null)}
                    className="text-xs text-slate-400 hover:text-slate-100 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs font-mono-num">
                  <div className="p-2 bg-[#141B29]">
                    <div className="text-[10px] text-slate-400">HULL</div>
                    <div className="font-bold text-emerald-400">
                      {Math.round(selectedVehicle.hull)}/{selectedVehicle.maxHull}
                    </div>
                  </div>
                  <div className="p-2 bg-[#141B29]">
                    <div className="text-[10px] text-slate-400">SHIELD</div>
                    <div className="font-bold text-sky-400">
                      {Math.round(selectedVehicle.shield)}/{selectedVehicle.maxShield}
                    </div>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="text-[11px] text-slate-400">Combat Stance</div>
                  <div className="grid grid-cols-4 gap-1">
                    {(['aggressive', 'standard', 'defensive', 'evasive'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => {
                          const next = dispatchVehicle(simRef.current, selectedVehicle.id, { kind: 'stance', stance: st });
                          simRef.current = next;
                          onSyncCampaign(next);
                        }}
                        className={`py-1 text-[10px] font-display capitalize border cursor-pointer ${
                          selectedVehicle.stance === st
                            ? 'bg-[#F59E0B] text-[#090B10] border-[#FCD34D] font-bold'
                            : 'bg-[#141B29] text-slate-300 border-[#2A354D]'
                        }`}
                      >
                        {st.slice(0, 4)}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const next = dispatchVehicle(simRef.current, selectedVehicle.id, { kind: 'patrol' });
                      simRef.current = next;
                      onSyncCampaign(next);
                    }}
                    className="flex-1 py-1.5 text-xs font-display font-semibold bg-[#1A2438] text-amber-300 border border-amber-500/40 cursor-pointer"
                  >
                    Patrol
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const next = dispatchVehicle(simRef.current, selectedVehicle.id, { kind: 'return' });
                      simRef.current = next;
                      onSyncCampaign(next);
                    }}
                    className="flex-1 py-1.5 text-xs font-display font-semibold bg-[#141B29] text-slate-200 border border-[#334155] cursor-pointer"
                  >
                    Return Base
                  </button>
                </div>
              </>
            )}

            {selectedVessel && (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display font-bold text-sm text-rose-400">
                      {selectedVessel.name}
                    </h3>
                    <div className="text-xs text-slate-400">
                      Hostile Rift Craft · {selectedVessel.state.toUpperCase()}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Close Inspector"
                    onClick={() => setSelectedEntity(null)}
                    className="text-xs text-slate-400 hover:text-slate-100 cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
                <div className="text-xs font-mono-num text-slate-300">
                  Hull {Math.round(selectedVessel.hull)}/{selectedVessel.maxHull} · Shield {Math.round(selectedVessel.shield)}/{selectedVessel.maxShield}
                </div>
                {selectedVessel.state === 'crashed' ? (
                  <button
                    type="button"
                    onClick={() =>
                      setMissionPrompt({
                        id: `crash_${selectedVessel.id}`,
                        title: `Crash Recovery: ${selectedVessel.name}`,
                        kind: 'crash_site',
                        vesselId: selectedVessel.id,
                        layer: selectedVessel.layer,
                        threatLevel: 2,
                        description: `Secure the downed ${selectedVessel.name} and salvage Rift Alloy plating.`,
                        createdAtHours: campaign.day * 24 + campaign.hour,
                      })
                    }
                    className="w-full py-2 text-xs font-display font-bold bg-[#F59E0B] text-[#090B10] cursor-pointer"
                  >
                    Deploy Crash Recovery Squad
                  </button>
                ) : (
                  firstInterceptor && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = dispatchVehicle(simRef.current, firstInterceptor.id, {
                          kind: 'intercept',
                          vesselId: selectedVessel.id,
                        });
                        simRef.current = next;
                        onSyncCampaign(next);
                        if (simRef.current.timeSpeed === 0) setSpeed(2);
                      }}
                      className="w-full py-2 text-xs font-display font-bold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                    >
                      Intercept with {firstInterceptor.name}
                    </button>
                  )
                )}
              </>
            )}
          </aside>
        )}

        {/* Bottom-Right Live Incident Ticker (2 lines max, clean unobtrusive) */}
        <div className="hidden lg:block absolute bottom-3 right-3 z-10 w-80 noir-hud-bar px-3 py-2 pointer-events-none">
          {campaign.logs.slice(0, 2).map((log) => (
            <div key={log.id} className="text-[11px] truncate leading-snug text-slate-300">
              <span className="font-mono-num text-slate-500 mr-1.5">{log.timestamp.split('·')[1]}</span>
              <span
                className={
                  log.tone === 'danger'
                    ? 'text-rose-400'
                    : log.tone === 'success'
                    ? 'text-emerald-400'
                    : log.tone === 'warning'
                    ? 'text-amber-300'
                    : 'text-slate-300'
                }
              >
                {log.message}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* BOTTOM UNIFIED COMMAND DOCK (Management Tabs + Fleet Strip) */}
      <footer className="z-20 flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#0B0F18] border-t border-[#253047]">
        {/* Management Section Buttons */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'base', label: 'Base' },
              { id: 'squad', label: 'Squad' },
              { id: 'market', label: 'Market' },
              { id: 'research', label: 'Research' },
              { id: 'diplomacy', label: 'Factions' },
              { id: 'intel', label: 'Intel' },
            ] as const
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => {
                noirAudio.play('click');
                onOpenTab(activeTab === btn.id ? null : btn.id);
              }}
              className={`px-3 py-1.5 text-xs font-display font-semibold border cursor-pointer whitespace-nowrap ${
                activeTab === btn.id
                  ? 'bg-[#F59E0B] text-[#090B10] border-[#FCD34D]'
                  : 'bg-[#141B29] text-slate-200 border-[#2A354D] hover:border-amber-500/70'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        {/* Live Fleet Quick-Select Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {campaign.vehicles.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setSelectedEntity({ kind: 'vehicle', id: v.id })}
              className={`px-2.5 py-1.5 text-xs font-mono-num border cursor-pointer whitespace-nowrap ${
                selectedEntity?.id === v.id
                  ? 'bg-[#1E2B44] border-[#F59E0B] text-amber-300'
                  : 'bg-[#111622] border-[#263046] text-slate-300 hover:border-slate-500'
              }`}
            >
              {v.name} · {v.status === 'docked' ? 'Hangar' : v.status}
            </button>
          ))}

          {activeVessels.length === 0 && (
            <button
              type="button"
              onClick={() => {
                const clone = { ...simRef.current, rifts: [...simRef.current.rifts], voidVessels: [...simRef.current.voidVessels], logs: [...simRef.current.logs] };
                spawnVoidWave(clone);
                simRef.current = clone;
                onSyncCampaign(clone);
                noirAudio.play('alert');
              }}
              className="px-2.5 py-1.5 text-xs font-display font-semibold bg-[#152030] border border-teal-500/40 text-teal-300 hover:border-teal-300 cursor-pointer whitespace-nowrap"
            >
              Scan Next Rift
            </button>
          )}
        </div>
      </footer>

      {/* MISSION DEPLOYMENT BRIEF MODAL (DUAL MODE CHOICE: TURN-BASED OR REAL-TIME WITH PAUSE) */}
      {missionPrompt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mission Deployment Briefing"
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/80"
        >
          <div className="noir-panel w-full max-w-lg p-6 space-y-5">
            <div>
              <div className="text-xs font-mono-num text-amber-400">
                TACTICAL DEPLOYMENT · THREAT LEVEL {missionPrompt.threatLevel}
              </div>
              <h2 className="font-display font-bold text-xl text-slate-100 mt-1">
                {missionPrompt.title}
              </h2>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                {missionPrompt.description}
              </p>
            </div>

            <div className="p-3 bg-[#101622] border border-[#253047] text-xs font-mono-num text-slate-300 flex justify-between">
              <span>Ready Operatives: {campaign.operatives.filter((o) => o.status === 'ready').length}</span>
              <span>Mode Choice: Dual Doctrine</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  const m = missionPrompt;
                  setMissionPrompt(null);
                  onLaunchMission(m, 'turn_based');
                }}
                className="noir-btn px-4 py-3 text-left bg-[#F59E0B] hover:bg-[#FBBF24] text-[#090B10] border border-[#FCD34D] cursor-pointer"
              >
                <div className="font-display font-bold text-sm">Launch Turn-Based</div>
                <div className="text-[11px] opacity-85 mt-0.5">Classic Time-Unit tactical turns</div>
              </button>

              <button
                type="button"
                onClick={() => {
                  const m = missionPrompt;
                  setMissionPrompt(null);
                  onLaunchMission(m, 'real_time');
                }}
                className="noir-btn px-4 py-3 text-left bg-[#122636] hover:bg-[#19354B] text-sky-200 border border-sky-400/60 cursor-pointer"
              >
                <div className="font-display font-bold text-sm">Launch Real-Time (Pause)</div>
                <div className="text-[11px] text-sky-300/80 mt-0.5">Simultaneous RTWP · Space to pause</div>
              </button>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setMissionPrompt(null);
                  if (simRef.current.pendingMission) {
                    const next = { ...simRef.current, pendingMission: null };
                    simRef.current = next;
                    onSyncCampaign(next);
                  }
                }}
                className="px-4 py-1.5 text-xs font-display text-slate-300 hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
