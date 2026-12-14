import { ITEMS } from '../game/catalog';
import { calculateHitChance, findPath, hasLineOfSight } from '../game/tacticalSim';
import { TacticalState } from '../game/types';
import { getEnemySprite, getOperativeSprite } from './pixelSprites';

export interface TacticalViewport {
  tileSize: number;
  offsetX: number;
  offsetY: number;
}

export function getTacticalViewport(
  canvasW: number,
  canvasH: number,
  gridW: number,
  gridH: number
): TacticalViewport {
  const padX = 24;
  const padY = 18;
  const tileSize = Math.max(
    18,
    Math.floor(Math.min((canvasW - padX * 2) / gridW, (canvasH - padY * 2) / gridH))
  );
  return {
    tileSize,
    offsetX: Math.floor((canvasW - tileSize * gridW) / 2),
    offsetY: Math.floor((canvasH - tileSize * gridH) / 2),
  };
}

export function screenToTacticalTile(
  clientX: number,
  clientY: number,
  rect: DOMRect,
  gridW: number,
  gridH: number
): { gx: number; gy: number } {
  const vp = getTacticalViewport(rect.width, rect.height, gridW, gridH);
  return {
    gx: Math.floor((clientX - rect.left - vp.offsetX) / vp.tileSize),
    gy: Math.floor((clientY - rect.top - vp.offsetY) / vp.tileSize),
  };
}

// Zero-GC pooled particle ring buffer for tactical muzzle flashes, sparks, and blasts
interface PooledParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

const MAX_PARTICLES = 160;
const particlePool: PooledParticle[] = Array.from({ length: MAX_PARTICLES }, () => ({
  active: false,
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  life: 0,
  maxLife: 1,
  size: 3,
  color: '#F59E0B',
}));
let poolCursor = 0;

export function spawnTacticalBurst(
  tx: number,
  ty: number,
  count: number,
  color: string,
  speedScale = 3.2
): void {
  for (let i = 0; i < count; i++) {
    const p = particlePool[poolCursor];
    poolCursor = (poolCursor + 1) % MAX_PARTICLES;
    const angle = Math.random() * Math.PI * 2;
    const spd = (0.4 + Math.random()) * speedScale;
    p.active = true;
    p.x = tx;
    p.y = ty;
    p.vx = Math.cos(angle) * spd;
    p.vy = Math.sin(angle) * spd;
    p.life = 0.25 + Math.random() * 0.35;
    p.maxLife = p.life;
    p.size = 2 + Math.floor(Math.random() * 3);
    p.color = color;
  }
}

export function stepTacticalParticles(dt: number): void {
  for (let i = 0; i < MAX_PARTICLES; i++) {
    const p = particlePool[i];
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.92;
    p.vy *= 0.92;
  }
}

export function renderTacticalCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: TacticalState,
  timeSec: number,
  hoverTile: { gx: number; gy: number } | null
): void {
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#07090F';
  ctx.fillRect(0, 0, width, height);

  const vp = getTacticalViewport(width, height, state.width, state.height);
  const ts = vp.tileSize;

  // Camera trauma shake
  const shakeMag = state.shakeTrauma * state.shakeTrauma * 9;
  const shakeX = shakeMag > 0.2 ? (Math.random() - 0.5) * shakeMag : 0;
  const shakeY = shakeMag > 0.2 ? (Math.random() - 0.5) * shakeMag : 0;

  ctx.save();
  ctx.translate(Math.round(vp.offsetX + shakeX), Math.round(vp.offsetY + shakeY));

  const isRift = state.missionKind === 'rift_assault';

  // 1. Render Tiles & Architectural Cover
  for (let y = 0; y < state.height; y++) {
    for (let x = 0; x < state.width; x++) {
      const tile = state.tiles[y][x];
      const px = x * ts;
      const py = y * ts;

      if (!tile.explored) {
        ctx.fillStyle = '#080A10';
        ctx.fillRect(px, py, ts, ts);
        continue;
      }

      // Base floor
      if (tile.kind === 'evac') {
        ctx.fillStyle = '#122229';
      } else if (tile.kind === 'road') {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#121723' : '#141A28';
      } else if (tile.kind === 'rift_floor') {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#0F202B' : '#132633';
      } else {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#182030' : '#1B2436';
      }
      ctx.fillRect(px, py, ts, ts);

      // Subtle floor seam
      ctx.strokeStyle = 'rgba(255,255,255,0.035)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, ts - 1, ts - 1);

      if (tile.kind === 'evac') {
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
        ctx.strokeRect(px + 3, py + 3, ts - 6, ts - 6);
      }

      // Solid & Destructible Cover Objects
      if (tile.kind === 'wall' || tile.kind === 'rift_wall') {
        ctx.fillStyle = tile.kind === 'rift_wall' ? '#133140' : '#263147';
        ctx.fillRect(px, py, ts, ts);
        ctx.fillStyle = tile.kind === 'rift_wall' ? '#0C202B' : '#1A2233';
        ctx.fillRect(px + 2, py + 2, ts - 4, ts - 6);
        ctx.fillStyle = tile.kind === 'rift_wall' ? '#2DD4BF' : '#475569';
        ctx.fillRect(px, py, ts, 2);
      } else if (tile.kind === 'window') {
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(px, py + Math.floor(ts * 0.35), ts, Math.floor(ts * 0.3));
        ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.fillRect(px + 2, py + Math.floor(ts * 0.4), ts - 4, Math.max(3, Math.floor(ts * 0.2)));
      } else if (tile.kind === 'crate') {
        ctx.fillStyle = '#0A0D14';
        ctx.fillRect(px + 3, py + 3, ts - 6, ts - 6);
        ctx.fillStyle = '#92400E';
        ctx.fillRect(px + 4, py + 4, ts - 8, ts - 8);
        ctx.fillStyle = '#D97706';
        ctx.fillRect(px + 4, py + 4, ts - 8, 3);
        ctx.fillRect(px + 6, py + Math.floor(ts / 2) - 1, ts - 12, 2);
      } else if (tile.kind === 'pillar') {
        ctx.fillStyle = '#334155';
        ctx.fillRect(px + 4, py + 2, ts - 8, ts - 4);
        ctx.fillStyle = '#64748B';
        ctx.fillRect(px + 4, py + 2, ts - 8, 3);
      } else if (tile.kind === 'terminal') {
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(px + 4, py + 5, ts - 8, ts - 8);
        ctx.fillStyle = isRift ? '#2DD4BF' : '#38BDF8';
        ctx.fillRect(px + 6, py + 7, ts - 12, Math.max(4, Math.floor(ts * 0.26)));
      }

      // Smoke clouds
      if (tile.smokeTurns > 0) {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.55)';
        ctx.fillRect(px + 1, py + 1, ts - 2, ts - 2);
      }

      // Fog of War (explored but currently out of LOS)
      if (!tile.visible) {
        ctx.fillStyle = 'rgba(7, 9, 15, 0.58)';
        ctx.fillRect(px, py, ts, ts);
      }
    }
  }

  // 2. Active Selection Path Preview & Targeting Overlay
  const selected = state.units.find((u) => u.id === state.selectedUnitId && u.alive && u.team === 'player');
  if (selected && hoverTile && hoverTile.gx >= 0 && hoverTile.gx < state.width && hoverTile.gy >= 0 && hoverTile.gy < state.height) {
    const hpx = hoverTile.gx * ts;
    const hpy = hoverTile.gy * ts;

    if (state.actionTool === 'move') {
      const preview = findPath(
        state.tiles,
        state.units,
        selected.tx,
        selected.ty,
        hoverTile.gx,
        hoverTile.gy,
        selected.id
      );
      if (preview.length > 0) {
        const tuPerTile = selected.stance === 'run' ? 3 : selected.stance === 'crouch' ? 6 : 4;
        preview.forEach((step, idx) => {
          const affordable = state.mode === 'real_time' || (idx + 1) * tuPerTile <= selected.tu;
          ctx.fillStyle = affordable ? 'rgba(245, 158, 11, 0.35)' : 'rgba(239, 68, 68, 0.28)';
          ctx.fillRect(step.x * ts + ts * 0.32, step.y * ts + ts * 0.32, ts * 0.36, ts * 0.36);
        });
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2;
        ctx.strokeRect(hpx + 2, hpy + 2, ts - 4, ts - 4);
      }
    } else if (state.actionTool === 'fire') {
      const tx = hoverTile.gx + 0.5;
      const ty = hoverTile.gy + 0.5;
      const los = hasLineOfSight(state.tiles, selected.x, selected.y, tx, ty);
      const hitPct = calculateHitChance(state, selected, tx, ty);
      ctx.strokeStyle = los ? '#EF4444' : 'rgba(239, 68, 68, 0.35)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(selected.x * ts, selected.y * ts);
      ctx.lineTo(tx * ts, ty * ts);
      ctx.stroke();
      ctx.setLineDash([]);

      // Reticle & hit chance badge
      ctx.strokeStyle = los ? '#F59E0B' : '#94A3B8';
      ctx.strokeRect(hpx + 2, hpy + 2, ts - 4, ts - 4);
      ctx.fillStyle = 'rgba(9, 11, 16, 0.9)';
      ctx.fillRect(hpx - 6, hpy - 18, 42, 15);
      ctx.font = '700 10px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = los ? '#F59E0B' : '#EF4444';
      ctx.fillText(los ? `${hitPct}%` : 'NO LOS', hpx + 15, hpy - 7);
    } else if (state.actionTool === 'grenade') {
      const gren = ITEMS[selected.grenadeId] ?? ITEMS.frag_grenade;
      const rad = (gren.blastRadius ?? gren.smokeRadius ?? 2.6) * ts;
      ctx.strokeStyle = gren.color;
      ctx.fillStyle = 'rgba(239, 68, 68, 0.16)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc((hoverTile.gx + 0.5) * ts, (hoverTile.gy + 0.5) * ts, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }

  // 3. Draw Units (Operatives & Rift Hostiles) with KO transitions & Heavy Windup Telegraphs
  for (const u of state.units) {
    if (u.evacuated) continue;
    if (!u.alive && u.koTimer <= 0) continue;

    // Hide enemies outside visible tiles
    if (u.team === 'enemy' && !state.tiles[u.ty]?.[u.tx]?.visible) continue;

    const ux = u.x * ts;
    const uy = u.y * ts;

    // Windup telegraph sightline & ground warning ring (Obsidian Hulk / Overseer)
    if (u.alive && u.windupTimer > 0 && u.windupTarget) {
      const pulse = 0.5 + Math.sin(timeSec * 18) * 0.5;
      ctx.strokeStyle = `rgba(249, 115, 22, ${(0.55 + pulse * 0.45).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(ux, uy);
      ctx.lineTo(u.windupTarget.x * ts, u.windupTarget.y * ts);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(u.windupTarget.x * ts, u.windupTarget.y * ts, ts * 1.4, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Active RTWP path dots for player units
    if (u.team === 'player' && u.path.length > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      for (const step of u.path) {
        ctx.fillRect(step.x * ts + ts * 0.4, step.y * ts + ts * 0.4, ts * 0.2, ts * 0.2);
      }
    }

    // Selection ring
    if (u.id === state.selectedUnitId) {
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2;
      ctx.strokeRect(ux - ts * 0.46, uy - ts * 0.46, ts * 0.92, ts * 0.92);
    }

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(Math.floor(ux - ts * 0.34), Math.floor(uy + ts * 0.22), Math.floor(ts * 0.68), 5);

    const spriteSize = Math.floor(ts * 0.96);
    const bob = u.path.length > 0 ? Math.sin(u.walkPhase) * 2 : 0;
    const crouchOffset = u.stance === 'crouch' ? 3 : 0;

    ctx.save();
    ctx.translate(ux, uy + bob + crouchOffset);
    if (!u.alive) {
      // Smooth KO collapse animation
      ctx.globalAlpha = Math.max(0.15, u.koTimer / 0.45);
      ctx.rotate((1 - u.koTimer / 0.45) * 1.4);
    }

    const flash = u.hitFlashTimer > 0;
    const sprite =
      u.team === 'player'
        ? getOperativeSprite(
            u.armor >= 30 ? '#2DD4BF' : u.armor >= 18 ? '#F59E0B' : '#64748B',
            u.id === state.selectedUnitId ? '#F59E0B' : '#38BDF8',
            flash
          )
        : getEnemySprite(u.archetypeId ?? 'rift_trooper', flash);

    ctx.drawImage(sprite, -spriteSize / 2, -spriteSize / 2, spriteSize, spriteSize);
    ctx.restore();

    if (u.alive) {
      // Compact HP & TU micro-bars above unit
      const barW = Math.max(20, Math.floor(ts * 0.78));
      const bx = Math.floor(ux - barW / 2);
      const by = Math.floor(uy - ts * 0.56);
      ctx.fillStyle = '#090B10';
      ctx.fillRect(bx - 1, by - 1, barW + 2, u.team === 'player' ? 6 : 4);
      ctx.fillStyle = u.team === 'player' ? '#10B981' : '#EF4444';
      ctx.fillRect(bx, by, Math.round(barW * Math.max(0, u.hp / u.maxHp)), 2);
      if (u.team === 'player') {
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(bx, by + 3, Math.round(barW * Math.max(0, u.tu / u.maxTu)), 1);
      }
    }
  }

  // 4. Projectiles & Grenades
  for (const p of state.projectiles) {
    const px = p.x * ts;
    const py = p.y * ts;
    if (p.isGrenade) {
      ctx.fillStyle = '#090B10';
      ctx.fillRect(px - 4, py - 4, 8, 8);
      ctx.fillStyle = p.color;
      ctx.fillRect(px - 3, py - 3, 6, 6);
    } else {
      const tx = px - p.vx * 0.03 * ts;
      const ty = py - p.vy * 0.03 * ts;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(px - 2, py - 2, 4, 4);
    }
  }

  // 5. Pooled Particles
  for (let i = 0; i < MAX_PARTICLES; i++) {
    const p = particlePool[i];
    if (!p.active) continue;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(Math.floor(p.x * ts), Math.floor(p.y * ts), p.size, p.size);
  }
  ctx.globalAlpha = 1;

  // 6. Floating Damage / Status Readouts
  ctx.font = '700 11px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  for (const ft of state.floatingTexts) {
    ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
    ctx.fillStyle = '#090B10';
    ctx.fillText(ft.text, ft.x * ts + 1, ft.y * ts + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x * ts, ft.y * ts);
  }
  ctx.globalAlpha = 1;

  ctx.restore();
}
