import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { ITEMS } from '../game/catalog';
import { noirAudio } from '../game/audio';
import {
  endPlayerTurn,
  evacuateMission,
  issueTacticalFire,
  issueTacticalGrenade,
  issueTacticalMove,
  reloadWeapon,
  setOperativeOptions,
  stepTacticalFrame,
  useMedikit,
} from '../game/tacticalSim';
import { TacticalState } from '../game/types';
import { getOperativePortraitUrl } from '../render/pixelSprites';
import {
  renderTacticalCanvas,
  screenToTacticalTile,
  spawnTacticalBurst,
  stepTacticalParticles,
} from '../render/tacticalCanvas';

interface TacticalViewProps {
  initialState: TacticalState;
  onFinishMission: (finalState: TacticalState) => void;
  onOpenPause: () => void;
  muted: boolean;
  onToggleMute: () => void;
  isSystemPaused: boolean;
}

export const TacticalView: React.FC<TacticalViewProps> = ({
  initialState,
  onFinishMission,
  onOpenPause,
  muted,
  onToggleMute,
  isSystemPaused,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<TacticalState>(initialState);
  const hoverTileRef = useRef<{ gx: number; gy: number } | null>(null);
  const sysPausedRef = useRef<boolean>(isSystemPaused);

  const [, setHudTick] = useState(0);
  const forceHudSync = () => setHudTick((t) => t + 1);

  useEffect(() => {
    sysPausedRef.current = isSystemPaused;
  }, [isSystemPaused]);

  // Isolated 60 FPS Tactical Loop (decoupled from React)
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
    let elapsed = 0;
    let syncAccum = 0;

    const loop = (now: number) => {
      rafId = requestAnimationFrame(loop);
      if (now - lastDraw < 42) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      lastDraw = now;
      elapsed += dt;

      if (!sysPausedRef.current) {
        const res = stepTacticalFrame(stateRef.current, dt);
        stepTacticalParticles(dt);

        if (res.events.length > 0) {
          for (const ev of res.events) {
            if (ev === 'shoot') noirAudio.play('shoot');
            if (ev === 'enemy_shoot') noirAudio.play('enemy_shoot');
            if (ev === 'hit') noirAudio.play('hit');
            if (ev === 'kill') noirAudio.play('kill');
            if (ev === 'explosion') noirAudio.play('explosion');
            if (ev === 'telegraph') noirAudio.play('telegraph');
          }
          forceHudSync();
        }

        syncAccum += dt;
        if (syncAccum >= 0.35) {
          syncAccum = 0;
          forceHudSync();
        }
      }

      renderTacticalCanvas(
        ctx,
        canvas.width,
        canvas.height,
        stateRef.current,
        elapsed,
        hoverTileRef.current
      );
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  // Keyboard shortcuts for Tactical Ground Combat
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (isSystemPaused || stateRef.current.status !== 'active') return;
      const st = stateRef.current;
      const players = st.units.filter((u) => u.team === 'player');

      if (e.key >= '1' && e.key <= '6') {
        const idx = Number(e.key) - 1;
        if (players[idx]?.alive) {
          st.selectedUnitId = players[idx].id;
          noirAudio.play('click');
          forceHudSync();
        }
      } else if (e.key === ' ') {
        e.preventDefault();
        if (st.mode === 'real_time') {
          st.paused = !st.paused;
          noirAudio.play('click');
        } else if (st.phase === 'player') {
          endPlayerTurn(st);
          noirAudio.play('click');
        }
        forceHudSync();
      } else if (e.key.toLowerCase() === 'q') {
        st.actionTool = 'move';
        forceHudSync();
      } else if (e.key.toLowerCase() === 'f') {
        st.actionTool = 'fire';
        forceHudSync();
      } else if (e.key.toLowerCase() === 'g') {
        st.actionTool = 'grenade';
        forceHudSync();
      } else if (e.key.toLowerCase() === 'r' && st.selectedUnitId) {
        if (reloadWeapon(st, st.selectedUnitId)) {
          noirAudio.play('click');
          forceHudSync();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isSystemPaused]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const st = stateRef.current;
    if (!canvas || st.status !== 'active') return;

    const { gx, gy } = screenToTacticalTile(
      e.clientX,
      e.clientY,
      canvas.getBoundingClientRect(),
      st.width,
      st.height
    );
    if (gx < 0 || gy < 0 || gx >= st.width || gy >= st.height) return;

    // Clicking a friendly operative selects them
    const clickedFriendly = st.units.find(
      (u) => u.team === 'player' && u.alive && !u.evacuated && u.tx === gx && u.ty === gy
    );
    if (clickedFriendly && st.actionTool === 'move') {
      st.selectedUnitId = clickedFriendly.id;
      noirAudio.play('click');
      forceHudSync();
      return;
    }

    const active = st.units.find((u) => u.id === st.selectedUnitId && u.alive);
    if (!active) return;

    // Clicking a visible enemy automatically fires even while in Move tool!
    const clickedEnemy = st.units.find(
      (u) => u.team === 'enemy' && u.alive && u.tx === gx && u.ty === gy && st.tiles[gy][gx].visible
    );

    if (st.actionTool === 'grenade') {
      if (issueTacticalGrenade(st, active.id, gx + 0.5, gy + 0.5)) {
        noirAudio.play('shoot');
        st.actionTool = 'move';
        forceHudSync();
      }
      return;
    }

    if (st.actionTool === 'fire' || clickedEnemy) {
      if (issueTacticalFire(st, active.id, gx + 0.5, gy + 0.5)) {
        spawnTacticalBurst(active.x, active.y, 6, '#F59E0B', 2.4);
        noirAudio.play('shoot');
        forceHudSync();
      }
      return;
    }

    if (issueTacticalMove(st, active.id, gx, gy)) {
      noirAudio.play('click');
      forceHudSync();
    }
  };

  const handleCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    hoverTileRef.current = screenToTacticalTile(
      e.clientX,
      e.clientY,
      canvas.getBoundingClientRect(),
      stateRef.current.width,
      stateRef.current.height
    );
  };

  const st = stateRef.current;
  const players = st.units.filter((u) => u.team === 'player');
  const alivePlayers = players.filter((u) => u.alive && !u.evacuated).length;
  const aliveEnemies = st.units.filter((u) => u.team === 'enemy' && u.alive).length;
  const selectedUnit = players.find((u) => u.id === st.selectedUnitId) ?? players.find((u) => u.alive);
  const selectedWeapon = selectedUnit ? ITEMS[selectedUnit.primaryWeaponId] : null;
  const selectedGrenade = selectedUnit ? ITEMS[selectedUnit.grenadeId] : null;

  return (
    <div className="relative w-screen h-screen flex flex-col bg-[#07090F] overflow-hidden">
      {/* TOP TACTICAL STRIP */}
      <header className="z-20 flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-[#0B0F18] border-b border-[#253047]">
        <div className="flex items-center gap-3">
          <span className="font-display font-bold text-sm text-slate-100 whitespace-nowrap">
            {st.missionTitle}
          </span>
          <span className="text-xs font-mono-num text-sky-400 whitespace-nowrap">
            {st.mode === 'turn_based'
              ? `Turn ${st.turn} · ${st.phase === 'player' ? 'Aegis Phase' : 'Rift Phase'}`
              : `Real-Time · ${Math.floor(st.elapsedSeconds)}s ${st.paused ? '(Paused)' : '(Live)'}`}
          </span>
          <button
            type="button"
            onClick={() => {
              st.mode = st.mode === 'turn_based' ? 'real_time' : 'turn_based';
              st.paused = st.mode === 'turn_based';
              noirAudio.play('click');
              forceHudSync();
            }}
            className="px-2.5 py-1 text-[11px] font-display font-semibold bg-[#141C2B] hover:bg-[#1E2B42] border border-[#334155] text-amber-300 cursor-pointer whitespace-nowrap"
          >
            Switch to {st.mode === 'turn_based' ? 'Real-Time' : 'Turn-Based'}
          </button>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono-num">
          <span>
            <span className="text-slate-400 mr-1">SQUAD</span>
            <span className="text-emerald-400 font-bold">{alivePlayers}/{players.length}</span>
          </span>
          <span>
            <span className="text-slate-400 mr-1">HOSTILES</span>
            <span className="text-rose-400 font-bold">{aliveEnemies}</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {st.mode === 'turn_based' ? (
            <button
              type="button"
              disabled={st.phase !== 'player' || st.status !== 'active'}
              onClick={() => {
                endPlayerTurn(st);
                noirAudio.play('click');
                forceHudSync();
              }}
              className="px-3.5 py-1.5 text-xs font-display font-bold bg-[#F59E0B] hover:bg-[#FBBF24] text-[#090B10] disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              End Turn [Space]
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                st.paused = !st.paused;
                noirAudio.play('click');
                forceHudSync();
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-display font-bold cursor-pointer whitespace-nowrap ${
                st.paused
                  ? 'bg-emerald-500 text-[#07110E]'
                  : 'bg-[#F59E0B] text-[#090B10]'
              }`}
            >
              {st.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{st.paused ? 'Resume [Space]' : 'Pause [Space]'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              evacuateMission(st);
              noirAudio.play('alert');
              forceHudSync();
            }}
            className="px-2.5 py-1.5 text-xs font-display font-semibold bg-[#182132] hover:bg-rose-900/60 border border-rose-500/40 text-rose-300 cursor-pointer whitespace-nowrap"
          >
            Evacuate
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="p-1.5 bg-[#141B29] border border-[#2C374F] text-slate-200 cursor-pointer"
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
            className="p-1.5 bg-[#141B29] border border-[#2C374F] text-slate-200 cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* FULL-BLEED TACTICAL PIXEL-ART CANVAS */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <canvas
          ref={canvasRef}
          data-testid="tactical-canvas"
          onClick={handleCanvasClick}
          onMouseMove={handleCanvasMove}
          className="absolute inset-0 w-full h-full block pixel-canvas cursor-crosshair"
        />

        {/* Compact Top-Left Combat Feed */}
        <div className="hidden md:block absolute top-2.5 left-2.5 z-10 w-80 noir-hud-bar px-3 py-1.5 pointer-events-none">
          {st.combatLog.slice(0, 2).map((line, i) => (
            <div key={i} className="text-[11px] text-slate-300 truncate leading-snug">
              {line}
            </div>
          ))}
        </div>
      </div>

      {/* BOTTOM X-COM APOCALYPSE INSPIRED TACTICAL COMMAND DECK */}
      <footer className="z-20 bg-[#0B0F18] border-t border-[#253047] px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Squad Portrait Selector Strip (1-6) */}
          <div className="flex items-center gap-1.5 overflow-x-auto">
            {players.map((u, idx) => {
              const active = u.id === selectedUnit?.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  disabled={!u.alive}
                  onClick={() => {
                    st.selectedUnitId = u.id;
                    noirAudio.play('click');
                    forceHudSync();
                  }}
                  className={`flex items-center gap-2 p-1.5 pr-2.5 border text-left cursor-pointer disabled:opacity-35 shrink-0 ${
                    active
                      ? 'bg-[#1A253B] border-[#F59E0B]'
                      : 'bg-[#111622] border-[#253047] hover:border-slate-500'
                  }`}
                >
                  <img
                    src={getOperativePortraitUrl(u.portraitSeed ?? idx + 10)}
                    alt={u.name}
                    className="w-9 h-9 pixel-canvas border border-[#334155]"
                  />
                  <div className="w-20">
                    <div className="text-[11px] font-display font-semibold text-slate-100 truncate">
                      {idx + 1}. {u.name.split(' ')[0]}
                    </div>
                    <div className="h-1.5 bg-[#090B10] mt-1">
                      <div
                        className="h-full bg-emerald-400"
                        style={{ width: `${Math.max(0, (u.hp / u.maxHp) * 100)}%` }}
                      />
                    </div>
                    <div className="h-1 bg-[#090B10] mt-0.5">
                      <div
                        className="h-full bg-amber-400"
                        style={{ width: `${Math.max(0, (u.tu / u.maxTu) * 100)}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Operative Controls (Tools, Stance, Fire Mode, Medikit, Reload) */}
          {selectedUnit && selectedUnit.alive && (
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Primary Action Tools */}
              <div className="flex items-center gap-1" role="group" aria-label="Tactical Tools">
                <button
                  type="button"
                  onClick={() => {
                    st.actionTool = 'move';
                    forceHudSync();
                  }}
                  className={`px-2.5 py-1.5 text-xs font-display font-semibold border cursor-pointer whitespace-nowrap ${
                    st.actionTool === 'move'
                      ? 'bg-[#F59E0B] text-[#090B10] border-[#FCD34D]'
                      : 'bg-[#141B29] text-slate-200 border-[#2B364E]'
                  }`}
                >
                  Move [Q]
                </button>
                <button
                  type="button"
                  onClick={() => {
                    st.actionTool = 'fire';
                    forceHudSync();
                  }}
                  className={`px-2.5 py-1.5 text-xs font-display font-semibold border cursor-pointer whitespace-nowrap ${
                    st.actionTool === 'fire'
                      ? 'bg-rose-600 text-white border-rose-400'
                      : 'bg-[#141B29] text-slate-200 border-[#2B364E]'
                  }`}
                >
                  Fire [F] ({selectedUnit.ammo}/{selectedUnit.maxAmmo})
                </button>
                <button
                  type="button"
                  disabled={selectedUnit.grenadeCount <= 0}
                  onClick={() => {
                    st.actionTool = 'grenade';
                    forceHudSync();
                  }}
                  className={`px-2.5 py-1.5 text-xs font-display font-semibold border cursor-pointer disabled:opacity-35 whitespace-nowrap ${
                    st.actionTool === 'grenade'
                      ? 'bg-amber-500 text-[#090B10] border-amber-300'
                      : 'bg-[#141B29] text-slate-200 border-[#2B364E]'
                  }`}
                >
                  {selectedGrenade?.name.split(' ')[1] ?? 'Grenade'} [G] ({selectedUnit.grenadeCount})
                </button>
                <button
                  type="button"
                  disabled={selectedUnit.hp >= selectedUnit.maxHp}
                  onClick={() => {
                    if (useMedikit(st, selectedUnit.id)) {
                      noirAudio.play('success');
                      forceHudSync();
                    }
                  }}
                  className="px-2.5 py-1.5 text-xs font-display font-semibold bg-[#102420] hover:bg-[#163630] text-emerald-300 border border-emerald-500/40 disabled:opacity-35 cursor-pointer whitespace-nowrap"
                >
                  Medikit
                </button>
                <button
                  type="button"
                  disabled={selectedUnit.ammo >= selectedUnit.maxAmmo}
                  onClick={() => {
                    if (reloadWeapon(st, selectedUnit.id)) {
                      noirAudio.play('click');
                      forceHudSync();
                    }
                  }}
                  className="px-2.5 py-1.5 text-xs font-display font-semibold bg-[#141B29] hover:bg-[#1E293B] text-sky-300 border border-[#2B364E] disabled:opacity-35 cursor-pointer whitespace-nowrap"
                >
                  Reload [R]
                </button>
              </div>

              {/* Stance & Fire Mode Selector */}
              <div className="flex items-center gap-1 border-l border-[#253047] pl-2.5">
                {(['walk', 'run', 'crouch'] as const).map((stance) => (
                  <button
                    key={stance}
                    type="button"
                    onClick={() => {
                      setOperativeOptions(st, selectedUnit.id, { stance });
                      forceHudSync();
                    }}
                    className={`px-2 py-1 text-[11px] font-display capitalize border cursor-pointer ${
                      selectedUnit.stance === stance
                        ? 'bg-sky-500 text-[#071119] border-sky-300 font-bold'
                        : 'bg-[#121824] text-slate-300 border-[#263046]'
                    }`}
                  >
                    {stance}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1">
                {(['snap', 'aimed', 'auto'] as const).map((fm) => (
                  <button
                    key={fm}
                    type="button"
                    onClick={() => {
                      setOperativeOptions(st, selectedUnit.id, { fireMode: fm });
                      forceHudSync();
                    }}
                    className={`px-2 py-1 text-[11px] font-display capitalize border cursor-pointer ${
                      selectedUnit.fireMode === fm
                        ? 'bg-[#F59E0B] text-[#090B10] border-[#FCD34D] font-bold'
                        : 'bg-[#121824] text-slate-300 border-[#263046]'
                    }`}
                  >
                    {fm}
                  </button>
                ))}
              </div>

              <div className="hidden xl:block text-xs font-mono-num text-slate-300 pl-2 border-l border-[#253047]">
                <span className="text-amber-400 font-bold">TU {Math.round(selectedUnit.tu)}</span>
                <span className="mx-1.5 text-slate-600">·</span>
                <span>{selectedWeapon?.name}</span>
              </div>
            </div>
          )}
        </div>
      </footer>

      {/* POST-MISSION DEBRIEF MODAL */}
      {st.debrief && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mission Debriefing"
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/80"
        >
          <div className="noir-panel w-full max-w-lg p-6 space-y-5">
            <div>
              <div
                className={`text-xs font-mono-num font-bold ${
                  st.debrief.outcome === 'victory'
                    ? 'text-emerald-400'
                    : st.debrief.outcome === 'evacuated'
                    ? 'text-amber-400'
                    : 'text-rose-400'
                }`}
              >
                {st.debrief.outcome === 'victory'
                  ? 'SECTOR SECURED'
                  : st.debrief.outcome === 'evacuated'
                  ? 'SQUAD EXTRACTED'
                  : 'MISSION FAILED'}
              </div>
              <h2 className="font-display font-bold text-2xl text-slate-100 mt-1">
                {st.debrief.missionTitle}
              </h2>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center font-mono-num">
              <div className="p-3 bg-[#101622] border border-[#253047]">
                <div className="text-[10px] text-slate-400">HOSTILES DOWN</div>
                <div className="text-lg font-bold text-emerald-400">
                  {st.debrief.enemiesNeutralized}
                </div>
              </div>
              <div className="p-3 bg-[#101622] border border-[#253047]">
                <div className="text-[10px] text-slate-400">CREDITS</div>
                <div className="text-lg font-bold text-amber-400">
                  +${st.debrief.creditsReward.toLocaleString()}
                </div>
              </div>
              <div className="p-3 bg-[#101622] border border-[#253047]">
                <div className="text-[10px] text-slate-400">SCORE</div>
                <div className="text-lg font-bold text-sky-400">
                  {st.debrief.scoreReward >= 0 ? `+${st.debrief.scoreReward}` : st.debrief.scoreReward}
                </div>
              </div>
            </div>

            {Object.keys(st.debrief.loot).length > 0 && (
              <div className="p-3 bg-[#101622] border border-[#253047] text-xs space-y-1">
                <div className="font-display font-semibold text-amber-300">Recovered Salvage</div>
                <div className="flex flex-wrap gap-3 text-slate-300 font-mono-num">
                  {Object.entries(st.debrief.loot).map(([id, qty]) => (
                    <span key={id}>
                      {qty}x {ITEMS[id]?.name ?? id}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => onFinishMission(st)}
              className="w-full py-3 font-display font-bold text-sm bg-[#F59E0B] hover:bg-[#FBBF24] text-[#090B10] cursor-pointer"
            >
              Return to Dome Nine Cityscape
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
