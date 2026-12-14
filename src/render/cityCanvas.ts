import { CampaignState, CityBuilding, PlayerVehicle, VoidVessel } from '../game/types';

export interface CityViewportTransform {
  scale: number;
  offsetX: number;
  offsetY: number;
  tileSize: number;
}

const GRID_W = 32;
const GRID_H = 20;

export function getCityTransform(canvasW: number, canvasH: number): CityViewportTransform {
  const padX = 24;
  const padY = 20;
  const usableW = Math.max(320, canvasW - padX * 2);
  const usableH = Math.max(200, canvasH - padY * 2);
  const tileSize = Math.floor(Math.min(usableW / GRID_W, usableH / GRID_H));
  const mapW = tileSize * GRID_W;
  const mapH = tileSize * GRID_H;
  return {
    scale: tileSize,
    offsetX: Math.floor((canvasW - mapW) / 2),
    offsetY: Math.floor((canvasH - mapH) / 2),
    tileSize,
  };
}

export function screenToCityGrid(
  clientX: number,
  clientY: number,
  rect: DOMRect
): { gx: number; gy: number } {
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  const t = getCityTransform(rect.width, rect.height);
  return {
    gx: (x - t.offsetX) / t.tileSize,
    gy: (y - t.offsetY) / t.tileSize,
  };
}

export function hitTestCityEntity(
  state: CampaignState,
  gx: number,
  gy: number
):
  | { kind: 'vehicle'; entity: PlayerVehicle }
  | { kind: 'vessel'; entity: VoidVessel }
  | { kind: 'building'; entity: CityBuilding }
  | null {
  for (const v of state.vehicles) {
    if (v.layer !== state.activeLayer || v.status === 'docked') continue;
    if (Math.hypot(v.x - gx, v.y - gy) < 0.9) {
      return { kind: 'vehicle', entity: v };
    }
  }
  for (const vv of state.voidVessels) {
    if (vv.layer !== state.activeLayer) continue;
    if (Math.hypot(vv.x - gx, vv.y - gy) < 1.0) {
      return { kind: 'vessel', entity: vv };
    }
  }
  for (const b of state.buildings) {
    if (b.layer !== state.activeLayer) continue;
    if (gx >= b.x && gx <= b.x + b.w && gy >= b.y && gy <= b.y + b.h) {
      return { kind: 'building', entity: b };
    }
  }
  return null;
}

// Pre-allocated deterministic rain drops for zero-GC noir rain overlay
const RAIN_DROPS = Array.from({ length: 64 }, (_, i) => ({
  x: (i * 173.3) % 1,
  y: (i * 91.7) % 1,
  len: 10 + (i % 5) * 4,
  speed: 0.45 + (i % 4) * 0.14,
}));

const labelWidthCache = new Map<string, number>();

export function renderCityscape(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: CampaignState,
  timeSec: number,
  selectedId: string | null,
  hoveredId: string | null
): void {
  ctx.imageSmoothingEnabled = false;
  const isRift = state.activeLayer === 'rift';
  const t = getCityTransform(width, height);
  const ts = t.tileSize;

  // 1. Deep Noir Obsidian / Rift Twilight Backdrop
  ctx.fillStyle = isRift ? '#070E14' : '#080A10';
  ctx.fillRect(0, 0, width, height);

  const mapW = GRID_W * ts;
  const mapH = GRID_H * ts;

  // Map frame baseplate
  ctx.fillStyle = isRift ? '#0B1720' : '#0E131D';
  ctx.fillRect(t.offsetX, t.offsetY, mapW, mapH);

  // Subtle pixel architectural grid (single batched path)
  ctx.strokeStyle = isRift ? 'rgba(45, 212, 191, 0.08)' : 'rgba(148, 163, 184, 0.06)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = 0; gx <= GRID_W; gx++) {
    const px = t.offsetX + gx * ts + 0.5;
    ctx.moveTo(px, t.offsetY);
    ctx.lineTo(px, t.offsetY + mapH);
  }
  for (let gy = 0; gy <= GRID_H; gy++) {
    const py = t.offsetY + gy * ts + 0.5;
    ctx.moveTo(t.offsetX, py);
    ctx.lineTo(t.offsetX + mapW, py);
  }
  ctx.stroke();

  // 2. Dome Nine Wet Boulevards & Elevated Skyways (or Rift Energy Veins)
  if (!isRift) {
    const roadsY = [2, 8, 14, 19];
    const roadsX = [2, 8, 13, 19, 23, 30];

    ctx.fillStyle = '#141B29';
    for (const ry of roadsY) {
      ctx.fillRect(t.offsetX, t.offsetY + (ry - 0.5) * ts, mapW, ts);
    }
    for (const rx of roadsX) {
      ctx.fillRect(t.offsetX + (rx - 0.5) * ts, t.offsetY, ts, mapH);
    }

    // Sodium amber lane dashes & wet reflection glints
    ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
    for (const ry of roadsY) {
      for (let gx = 0; gx < GRID_W; gx += 2) {
        ctx.fillRect(t.offsetX + gx * ts + 4, t.offsetY + ry * ts - 1, Math.max(4, ts * 0.45), 2);
      }
    }
    for (const rx of roadsX) {
      for (let gy = 0; gy < GRID_H; gy += 2) {
        ctx.fillRect(t.offsetX + rx * ts - 1, t.offsetY + gy * ts + 4, 2, Math.max(4, ts * 0.45));
      }
    }

    // Subtle Geodesic Dome Rib Arcs across the corners
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.1)';
    ctx.lineWidth = 2;
    ctx.strokeRect(t.offsetX + 1, t.offsetY + 1, mapW - 2, mapH - 2);
  } else {
    // Rift Realm organic misty energy tendrils connecting spires
    const spires = state.buildings.filter((b) => b.layer === 'rift' && !b.destroyed);
    ctx.strokeStyle = 'rgba(45, 212, 191, 0.22)';
    ctx.lineWidth = 2;
    for (let i = 0; i < spires.length; i++) {
      for (let j = i + 1; j < spires.length; j++) {
        ctx.beginPath();
        ctx.moveTo(t.offsetX + (spires[i].x + spires[i].w / 2) * ts, t.offsetY + (spires[i].y + spires[i].h / 2) * ts);
        ctx.lineTo(t.offsetX + (spires[j].x + spires[j].w / 2) * ts, t.offsetY + (spires[j].y + spires[j].h / 2) * ts);
        ctx.stroke();
      }
    }
  }

  // 3. Ambient Civilian / Police Traffic (Dome Nine only)
  if (!isRift) {
    for (const tr of state.traffic) {
      const px = Math.floor(t.offsetX + tr.x * ts);
      const py = Math.floor(t.offsetY + tr.y * ts);
      ctx.fillStyle = tr.color;
      ctx.fillRect(px - 2, py - 2, 5, 3);
      // Tiny headlight cone
      ctx.fillStyle = tr.kind === 'police' ? 'rgba(96, 165, 250, 0.45)' : 'rgba(245, 158, 11, 0.35)';
      const hx = Math.sign(tr.vx) * 5;
      const hy = Math.sign(tr.vy) * 5;
      ctx.fillRect(px + hx - 2, py + hy - 2, 4, 4);
    }
  }

  // 4. Buildings (2.5D Pixel Art-Deco Towers with Roof Elevation, Lit Windows, Helipads & Infiltration Pulse)
  const layerBuildings = state.buildings.filter((b) => b.layer === state.activeLayer);
  for (const b of layerBuildings) {
    const bx = Math.floor(t.offsetX + b.x * ts);
    const by = Math.floor(t.offsetY + b.y * ts);
    const bw = Math.floor(b.w * ts);
    const bh = Math.floor(b.h * ts);
    const lift = b.destroyed ? 2 : Math.min(20, b.heightFloors * 2);

    // Drop shadow onto wet street
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(bx + 6, by + 6, bw, bh);

    if (b.destroyed) {
      ctx.fillStyle = '#1A1418';
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeStyle = '#475569';
      ctx.strokeRect(bx + 1, by + 1, bw - 2, bh - 2);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(bx + bw / 2 - 4, by + bh / 2 - 4, 8, 8);
      continue;
    }

    // Tower front facade (2.5D vertical drop)
    ctx.fillStyle = isRift ? '#10222E' : '#182030';
    ctx.fillRect(bx, by - lift + bh, bw, lift);

    // Warm sodium-amber pixel windows on facade
    const winStep = Math.max(6, Math.floor(ts * 0.28));
    for (let wy = by - lift + bh + 3; wy < by + bh - 3; wy += 4) {
      for (let wx = bx + 4; wx < bx + bw - 5; wx += winStep) {
        const lit = ((wx * 13 + wy * 7 + b.name.length) % 5) !== 0;
        if (!lit) continue;
        ctx.fillStyle = isRift
          ? (wx % 2 === 0 ? '#2DD4BF' : '#F59E0B')
          : b.infiltration > 20
          ? '#EF4444'
          : '#F59E0B';
        ctx.fillRect(wx, wy, 3, 2);
      }
    }

    // Rooftop Deck (elevated by -lift)
    const ry = by - lift;
    ctx.fillStyle = isRift ? '#142B38' : b.factionId === 'aegis' ? '#232C3F' : '#1E2738';
    ctx.fillRect(bx, ry, bw, bh);

    // Art-Deco recessed roof trim
    ctx.fillStyle = isRift ? '#0D1E28' : '#131926';
    ctx.fillRect(bx + 4, ry + 4, bw - 8, bh - 8);

    // Accent strip along roof edge
    ctx.fillStyle = b.accentColor;
    ctx.fillRect(bx + 2, ry + 2, bw - 4, 2);

    // Art-Deco Rooftop Pixel Details (HVAC, Skylights, Broadcast Masts)
    if (!isRift && b.kind !== 'hq' && b.kind !== 'spaceport' && b.kind !== 'police') {
      ctx.fillStyle = '#243047';
      ctx.fillRect(bx + 8, ry + 8, Math.max(10, Math.floor(bw * 0.3)), 8);
      ctx.fillStyle = '#192234';
      ctx.fillRect(bx + bw - 18, ry + 8, 10, 10);
      // Warm skylight glass strip
      ctx.fillStyle = b.infiltration > 0 ? 'rgba(239, 68, 68, 0.45)' : 'rgba(245, 158, 11, 0.32)';
      ctx.fillRect(bx + 10, ry + Math.floor(bh * 0.46), Math.max(12, bw - 20), 4);
      // Spire antenna on tall towers
      if (b.heightFloors >= 7) {
        const ax = Math.floor(bx + bw / 2);
        const ay = Math.floor(ry + bh * 0.3);
        ctx.fillStyle = '#94A3B8';
        ctx.fillRect(ax - 1, ay - 8, 2, 12);
        ctx.fillStyle = b.accentColor;
        ctx.fillRect(ax - 2, ay - 10, 4, 3);
      }
    }

    // Helipad "H" on HQ / Spaceport / Police
    if (b.kind === 'hq' || b.kind === 'spaceport' || b.kind === 'police') {
      ctx.strokeStyle = b.accentColor;
      ctx.lineWidth = 1;
      const cx = bx + bw / 2;
      const cy = ry + bh / 2;
      ctx.strokeRect(cx - 8, cy - 8, 16, 16);
      ctx.fillStyle = b.accentColor;
      ctx.fillRect(cx - 4, cy - 5, 2, 10);
      ctx.fillRect(cx + 2, cy - 5, 2, 10);
      ctx.fillRect(cx - 4, cy - 1, 8, 2);
    }

    // Rift Nexus pulsing core crystal
    if (b.kind === 'rift_nexus' || b.kind === 'rift_incubator' || b.kind === 'rift_spire') {
      const pulse = 0.55 + Math.sin(timeSec * 3.5 + b.x) * 0.35;
      ctx.fillStyle = `rgba(45, 212, 191, ${pulse.toFixed(2)})`;
      ctx.fillRect(bx + bw / 2 - 6, ry + bh / 2 - 6, 12, 12);
      ctx.fillStyle = '#FEF08A';
      ctx.fillRect(bx + bw / 2 - 2, ry + bh / 2 - 2, 4, 4);
    }

    // Infiltration warning border & beacon
    if (!isRift && b.infiltration > 0) {
      const pulse = 0.5 + Math.sin(timeSec * 5) * 0.5;
      ctx.strokeStyle = `rgba(239, 68, 68, ${(0.55 + pulse * 0.45).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.strokeRect(bx - 1, ry - 1, bw + 2, bh + 2);
      // Compact alert diamond on corner
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(bx + bw - 9, ry + 3, 6, 6);
    }

    // Selection / Hover highlight bracket
    if (b.id === selectedId || b.id === hoveredId) {
      ctx.strokeStyle = b.id === selectedId ? '#F59E0B' : 'rgba(241, 245, 249, 0.7)';
      ctx.lineWidth = b.id === selectedId ? 2 : 1;
      ctx.strokeRect(bx - 3, ry - 3, bw + 6, bh + 6);
    }

    // Crisp Building Label underneath or on roof (cached width)
    ctx.font = '600 10px "Chakra Petch", sans-serif';
    ctx.textAlign = 'center';
    const label = b.name.length > 18 ? b.name.slice(0, 17) + '…' : b.name;
    let labelW = labelWidthCache.get(label);
    if (labelW === undefined) {
      labelW = ctx.measureText(label).width + 8;
      labelWidthCache.set(label, labelW);
    }
    const lx = bx + bw / 2;
    const ly = ry + bh - 4;
    ctx.fillStyle = 'rgba(9, 11, 16, 0.85)';
    ctx.fillRect(Math.floor(lx - labelW / 2), ly - 10, Math.ceil(labelW), 13);
    ctx.fillStyle = b.infiltration > 0 && !isRift ? '#FCA5A5' : '#E2E8F0';
    ctx.fillText(label, lx, ly);
  }

  // 5. Dimensional Rifts (Animated teal/violet pixel-lightning cracks)
  if (!isRift) {
    for (const r of state.rifts) {
      const rx = t.offsetX + r.x * ts;
      const ry = t.offsetY + r.y * ts;
      const rad = r.radius * ts * (0.92 + Math.sin(timeSec * 4 + r.pulsePhase) * 0.12);

      // Outer ring
      ctx.strokeStyle = 'rgba(45, 212, 191, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(rx, ry, rad, 0, Math.PI * 2);
      ctx.stroke();

      // Inner swirling diamond
      ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.beginPath();
      ctx.moveTo(rx, ry - rad * 0.8);
      ctx.lineTo(rx + rad * 0.65, ry);
      ctx.lineTo(rx, ry + rad * 0.8);
      ctx.lineTo(rx - rad * 0.65, ry);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(Math.floor(rx - 3), Math.floor(ry - 3), 6, 6);
    }
  }

  // 6. Void Vessels (Hostile Alien Craft & Crash Sites)
  for (const vv of state.voidVessels) {
    if (vv.layer !== state.activeLayer) continue;
    const vx = Math.floor(t.offsetX + vv.x * ts);
    const vy = Math.floor(t.offsetY + vv.y * ts);

    if (vv.state === 'crashed') {
      // Smoking crash site beacon
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(vx - 7, vy - 5, 14, 10);
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(vx - 3, vy - 3, 6, 6);
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#FCA5A5';
      ctx.fillText('CRASH', vx, vy - 9);
      continue;
    }

    // Alien saucer/dart pixel silhouette
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(vx - 8, vy + 7, 16, 4);

    ctx.fillStyle = '#0B131E';
    ctx.fillRect(vx - 10, vy - 6, 20, 12);
    ctx.fillStyle = vv.color;
    ctx.fillRect(vx - 8, vy - 4, 16, 8);
    ctx.fillStyle = '#FEF08A';
    ctx.fillRect(vx - 3, vy - 2, 6, 4);

    // Health & shield bar above Void Vessel
    const hpRatio = Math.max(0, vv.hull / vv.maxHull);
    ctx.fillStyle = '#090B10';
    ctx.fillRect(vx - 11, vy - 12, 22, 4);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(vx - 10, vy - 11, Math.round(20 * hpRatio), 2);

    if (vv.id === selectedId) {
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 2;
      ctx.strokeRect(vx - 13, vy - 10, 26, 20);
    }
  }

  // 7. Player Vehicles (Interceptors, APCs, Gunships, Rift-Piercers)
  for (const veh of state.vehicles) {
    if (veh.layer !== state.activeLayer || veh.status === 'docked') continue;
    const vx = Math.floor(t.offsetX + veh.x * ts);
    const vy = Math.floor(t.offsetY + veh.y * ts);

    // Target line if deploying or intercepting
    if (veh.status === 'deploying' && veh.targetBuildingId) {
      const tb = state.buildings.find((b) => b.id === veh.targetBuildingId);
      if (tb) {
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        ctx.lineTo(t.offsetX + (tb.x + tb.w / 2) * ts, t.offsetY + (tb.y + tb.h / 2) * ts);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(vx - 7, vy + 7, 14, 4);

    // Crisp pixel craft sprite
    const angle = Math.atan2(veh.vy || 0, veh.vx || 1);
    ctx.save();
    ctx.translate(vx, vy);
    ctx.rotate(angle);
    ctx.fillStyle = '#090B10';
    ctx.fillRect(-10, -7, 20, 14);
    ctx.fillStyle = veh.hullId === 'armored_apc' ? '#38BDF8' : veh.hullId === 'rift_explorer' ? '#2DD4BF' : '#F59E0B';
    ctx.fillRect(-8, -5, 15, 10);
    // Cockpit canopy
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(2, -3, 5, 6);
    // Thruster flame
    ctx.fillStyle = '#F97316';
    ctx.fillRect(-12, -3, 4, 6);
    ctx.restore();

    // Hull & Shield bars
    const hpRatio = Math.max(0, veh.hull / veh.maxHull);
    const shRatio = Math.max(0, veh.shield / Math.max(1, veh.maxShield));
    ctx.fillStyle = '#090B10';
    ctx.fillRect(vx - 11, vy - 14, 22, 5);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(vx - 10, vy - 13, Math.round(20 * shRatio), 1);
    ctx.fillStyle = '#10B981';
    ctx.fillRect(vx - 10, vy - 11, Math.round(20 * hpRatio), 2);

    if (veh.id === selectedId) {
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2;
      ctx.strokeRect(vx - 13, vy - 11, 26, 22);
    }
  }

  // 8. Air-to-Air Dogfight Projectiles
  for (const p of state.cityProjectiles) {
    if (p.layer !== state.activeLayer) continue;
    const sx = t.offsetX + p.x * ts;
    const sy = t.offsetY + p.y * ts;
    const ex = t.offsetX + p.tx * ts;
    const ey = t.offsetY + p.ty * ts;
    const cx = sx + (ex - sx) * p.progress;
    const cy = sy + (ey - sy) * p.progress;
    const tail = Math.max(0, p.progress - 0.25);
    const tx = sx + (ex - sx) * tail;
    const ty = sy + (ey - sy) * tail;

    ctx.strokeStyle = p.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.lineTo(cx, cy);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(Math.floor(cx - 2), Math.floor(cy - 2), 4, 4);
  }

  // 9. Atmospheric Noir Pixel Rain Streaks (Dome Nine only)
  if (!isRift) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const drop of RAIN_DROPS) {
      const rx = ((drop.x * width - timeSec * 40) % width + width) % width;
      const ry = ((drop.y * height + timeSec * drop.speed * 320) % height);
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + drop.len);
    }
    ctx.stroke();
  }
}
