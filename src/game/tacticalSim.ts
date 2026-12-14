import { ENEMY_ARCHETYPES, ITEMS } from './catalog';
import { adjustFactionRelation, appendLog, checkCampaignOutcome } from './citySim';
import {
  AggressionMode,
  CampaignState,
  CombatMode,
  EnemyArchetypeId,
  FireMode,
  MissionAlert,
  Stance,
  TacticalDebrief,
  TacticalState,
  TacticalTile,
  TacticalUnit,
  TileKind,
} from './types';

let tacId = 5000;
function nextTacId(prefix: string): string {
  tacId += 1;
  return `${prefix}_${tacId}`;
}

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeTile(x: number, y: number, kind: TileKind): TacticalTile {
  const specs: Record<
    TileKind,
    { hp: number; blocksMove: boolean; blocksSight: boolean; cover: number }
  > = {
    floor: { hp: 999, blocksMove: false, blocksSight: false, cover: 0 },
    road: { hp: 999, blocksMove: false, blocksSight: false, cover: 0 },
    rift_floor: { hp: 999, blocksMove: false, blocksSight: false, cover: 0 },
    evac: { hp: 999, blocksMove: false, blocksSight: false, cover: 0 },
    wall: { hp: 65, blocksMove: true, blocksSight: true, cover: 45 },
    rift_wall: { hp: 85, blocksMove: true, blocksSight: true, cover: 45 },
    window: { hp: 20, blocksMove: true, blocksSight: false, cover: 25 },
    crate: { hp: 32, blocksMove: true, blocksSight: false, cover: 32 },
    pillar: { hp: 90, blocksMove: true, blocksSight: true, cover: 40 },
    terminal: { hp: 24, blocksMove: true, blocksSight: false, cover: 24 },
  };
  const sp = specs[kind];
  return {
    x,
    y,
    kind,
    hp: sp.hp,
    maxHp: sp.hp,
    blocksMove: sp.blocksMove,
    blocksSight: sp.blocksSight,
    coverBonus: sp.cover,
    smokeTurns: 0,
    fireTurns: 0,
    explored: false,
    visible: false,
  };
}

function generateMap(width: number, height: number, isRift: boolean, seed: number): TacticalTile[][] {
  const rand = seededRand(seed);
  const floorKind: TileKind = isRift ? 'rift_floor' : 'floor';
  const wallKind: TileKind = isRift ? 'rift_wall' : 'wall';

  const tiles: TacticalTile[][] = [];
  for (let y = 0; y < height; y++) {
    const row: TacticalTile[] = [];
    for (let x = 0; x < width; x++) {
      const border = x === 0 || y === 0 || x === width - 1 || y === height - 1;
      if (border) {
        row.push(makeTile(x, y, wallKind));
      } else if (!isRift && (x <= 3 || y === Math.floor(height / 2))) {
        row.push(makeTile(x, y, x <= 2 && y >= 5 && y <= 10 ? 'evac' : 'road'));
      } else {
        row.push(makeTile(x, y, x <= 2 && y >= 5 && y <= 10 ? 'evac' : floorKind));
      }
    }
    tiles.push(row);
  }

  // Sculpt architectural rooms & cover corridors with guaranteed open lanes (>= 2 tiles wide)
  const roomDefs = [
    { x: 6, y: 2, w: 5, h: 4 },
    { x: 13, y: 2, w: 6, h: 5 },
    { x: 6, y: 10, w: 5, h: 4 },
    { x: 14, y: 10, w: 6, h: 4 },
  ];

  for (const r of roomDefs) {
    for (let x = r.x; x < r.x + r.w; x++) {
      for (let y = r.y; y < r.y + r.h; y++) {
        const isEdge = x === r.x || x === r.x + r.w - 1 || y === r.y || y === r.y + r.h - 1;
        if (!isEdge) continue;
        // Leave generous doorways on west/south/north walls
        const isDoor =
          (x === r.x && y === r.y + Math.floor(r.h / 2)) ||
          (x === r.x + r.w - 1 && y === r.y + Math.floor(r.h / 2)) ||
          (y === r.y + r.h - 1 && x === r.x + Math.floor(r.w / 2)) ||
          (y === r.y && x === r.x + Math.floor(r.w / 2));
        if (isDoor) continue;
        const isWin = !isRift && (x === r.x + 1 || y === r.y + 1) && rand() > 0.45;
        tiles[y][x] = makeTile(x, y, isWin ? 'window' : wallKind);
      }
    }
  }

  // Scatter tactical crates, pillars, and noir data terminals in open areas (keeping spawn clear)
  const coverSpots = [
    { x: 4, y: 5, k: 'crate' as TileKind },
    { x: 4, y: 10, k: 'crate' as TileKind },
    { x: 11, y: 7, k: 'pillar' as TileKind },
    { x: 12, y: 8, k: 'crate' as TileKind },
    { x: 9, y: 8, k: 'terminal' as TileKind },
    { x: 15, y: 8, k: 'crate' as TileKind },
    { x: 18, y: 7, k: 'pillar' as TileKind },
    { x: 8, y: 4, k: 'terminal' as TileKind },
    { x: 16, y: 4, k: 'crate' as TileKind },
    { x: 16, y: 12, k: 'terminal' as TileKind },
  ];
  for (const c of coverSpots) {
    if (c.y > 0 && c.y < height - 1 && c.x > 3 && c.x < width - 1) {
      tiles[c.y][c.x] = makeTile(c.x, c.y, c.k);
    }
  }

  return tiles;
}

export function hasLineOfSight(
  tiles: TacticalTile[][],
  x0: number,
  y0: number,
  x1: number,
  y1: number
): boolean {
  const height = tiles.length;
  const width = tiles[0].length;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 3));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const gx = Math.floor(x0 + dx * t);
    const gy = Math.floor(y0 + dy * t);
    if (gx < 0 || gy < 0 || gx >= width || gy >= height) return false;
    if (gx === Math.floor(x1) && gy === Math.floor(y1)) return true;
    const tile = tiles[gy][gx];
    if (tile.blocksSight || tile.smokeTurns > 0) return false;
  }
  return true;
}

export function recomputeVisibility(state: TacticalState): void {
  for (let y = 0; y < state.height; y++) {
    for (let x = 0; x < state.width; x++) {
      state.tiles[y][x].visible = false;
    }
  }
  const visionRadius = 11.5;
  for (const u of state.units) {
    if (u.team !== 'player' || !u.alive || u.evacuated) continue;
    const ux = Math.floor(u.x);
    const uy = Math.floor(u.y);
    for (let y = Math.max(0, uy - 12); y <= Math.min(state.height - 1, uy + 12); y++) {
      for (let x = Math.max(0, ux - 12); x <= Math.min(state.width - 1, ux + 12); x++) {
        if (Math.hypot(x - ux, y - uy) > visionRadius) continue;
        if (hasLineOfSight(state.tiles, ux + 0.5, uy + 0.5, x + 0.5, y + 0.5)) {
          state.tiles[y][x].visible = true;
          state.tiles[y][x].explored = true;
        }
      }
    }
  }
}

export function findPath(
  tiles: TacticalTile[][],
  units: TacticalUnit[],
  startX: number,
  startY: number,
  goalX: number,
  goalY: number,
  ignoreUnitId?: string
): Array<{ x: number; y: number }> {
  const height = tiles.length;
  const width = tiles[0].length;
  if (goalX < 0 || goalY < 0 || goalX >= width || goalY >= height) return [];
  if (tiles[goalY][goalX].blocksMove) return [];
  if (startX === goalX && startY === goalY) return [];

  const occupied = new Set<string>();
  for (const u of units) {
    if (!u.alive || u.evacuated || u.id === ignoreUnitId) continue;
    occupied.add(`${u.tx},${u.ty}`);
  }
  if (occupied.has(`${goalX},${goalY}`)) return [];

  const key = (x: number, y: number) => `${x},${y}`;
  const open: Array<{ x: number; y: number; g: number; f: number }> = [
    { x: startX, y: startY, g: 0, f: Math.abs(goalX - startX) + Math.abs(goalY - startY) },
  ];
  const cameFrom = new Map<string, { x: number; y: number }>();
  const gScore = new Map<string, number>([[key(startX, startY), 0]]);

  const dirs = [
    { dx: 1, dy: 0, cost: 1 },
    { dx: -1, dy: 0, cost: 1 },
    { dx: 0, dy: 1, cost: 1 },
    { dx: 0, dy: -1, cost: 1 },
    { dx: 1, dy: 1, cost: 1.4 },
    { dx: -1, dy: 1, cost: 1.4 },
    { dx: 1, dy: -1, cost: 1.4 },
    { dx: -1, dy: -1, cost: 1.4 },
  ];

  while (open.length > 0) {
    open.sort((a, b) => a.f - b.f);
    const current = open.shift()!;
    if (current.x === goalX && current.y === goalY) {
      const path: Array<{ x: number; y: number }> = [];
      let curKey = key(goalX, goalY);
      let cx = goalX;
      let cy = goalY;
      while (cameFrom.has(curKey)) {
        path.unshift({ x: cx, y: cy });
        const prev = cameFrom.get(curKey)!;
        cx = prev.x;
        cy = prev.y;
        curKey = key(cx, cy);
      }
      return path;
    }

    for (const d of dirs) {
      const nx = current.x + d.dx;
      const ny = current.y + d.dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      if (tiles[ny][nx].blocksMove) continue;
      // Avoid corner-clipping diagonals
      if (d.dx !== 0 && d.dy !== 0) {
        if (tiles[current.y][nx].blocksMove || tiles[ny][current.x].blocksMove) continue;
      }
      const nKey = key(nx, ny);
      if (occupied.has(nKey)) continue;

      const tentativeG = current.g + d.cost;
      if (tentativeG < (gScore.get(nKey) ?? Infinity)) {
        cameFrom.set(nKey, { x: current.x, y: current.y });
        gScore.set(nKey, tentativeG);
        const h = Math.hypot(goalX - nx, goalY - ny);
        const existing = open.find((o) => o.x === nx && o.y === ny);
        if (existing) {
          existing.g = tentativeG;
          existing.f = tentativeG + h;
        } else {
          open.push({ x: nx, y: ny, g: tentativeG, f: tentativeG + h });
        }
      }
    }
  }
  return [];
}

export function createTacticalMission(
  campaign: CampaignState,
  mission: MissionAlert,
  mode: CombatMode
): TacticalState {
  const width = 22;
  const height = 16;
  const isRift = mission.layer === 'rift' || mission.kind === 'rift_assault';
  const seed = campaign.day * 97 + mission.title.length * 13 + mission.threatLevel * 31;
  const tiles = generateMap(width, height, isRift, seed);

  // Deploy ready operatives (up to 6)
  const readyOps = campaign.operatives.filter((o) => o.status === 'ready').slice(0, 6);
  const spawnCoords = [
    { x: 2, y: 6 },
    { x: 2, y: 7 },
    { x: 2, y: 8 },
    { x: 2, y: 9 },
    { x: 3, y: 7 },
    { x: 3, y: 8 },
  ];

  const units: TacticalUnit[] = readyOps.map((op, i) => {
    const sp = spawnCoords[i % spawnCoords.length];
    const weapon = ITEMS[op.primaryWeaponId] ?? ITEMS.m40_pulse;
    const armor = ITEMS[op.armorId] ?? ITEMS.trench_kevlar;
    return {
      id: nextTacId('tu'),
      sourceOperativeId: op.id,
      team: 'player',
      name: `${op.name} (${op.callsign})`,
      portraitSeed: op.portraitSeed,
      x: sp.x + 0.5,
      y: sp.y + 0.5,
      tx: sp.x,
      ty: sp.y,
      facing: 0,
      hp: op.hp,
      maxHp: op.maxHp,
      stun: 0,
      tu: op.maxTu,
      maxTu: op.maxTu,
      stamina: op.maxStamina,
      maxStamina: op.maxStamina,
      armor: armor.armorRating ?? 10,
      accuracy: op.accuracy,
      reactions: op.reactions,
      morale: 100,
      stance: 'walk',
      fireMode: 'snap',
      aggression: 'cautious',
      primaryWeaponId: weapon.id,
      secondaryItemId: op.secondaryItemId,
      ammo: weapon.clipSize ?? 16,
      maxAmmo: weapon.clipSize ?? 16,
      grenadeId: op.grenadeId,
      grenadeCount: op.grenadeCount,
      path: [],
      fireCooldown: 0,
      windupTimer: 0,
      hitFlashTimer: 0,
      koTimer: 0,
      alive: true,
      unconscious: false,
      evacuated: false,
      overwatch: false,
      walkPhase: 0,
      killsThisMission: 0,
    };
  });

  // Spawn varied Rift enemy squad based on threat level
  const enemyRoster: EnemyArchetypeId[] =
    mission.kind === 'rift_assault'
      ? ['nexus_overseer', 'obsidian_hulk', 'rift_trooper', 'rift_trooper', 'bile_drifter', 'mind_leech']
      : mission.threatLevel >= 3
      ? ['obsidian_hulk', 'rift_trooper', 'rift_trooper', 'bile_drifter', 'mind_leech']
      : mission.threatLevel === 2
      ? ['rift_trooper', 'rift_trooper', 'bile_drifter', 'mind_leech', 'mind_leech']
      : ['mind_leech', 'bile_drifter', 'rift_trooper', 'mind_leech'];

  const enemySpawns = [
    { x: 10, y: 7 }, // First contact right across central corridor for snappy engagement!
    { x: 14, y: 4 },
    { x: 16, y: 8 },
    { x: 15, y: 12 },
    { x: 19, y: 6 },
    { x: 19, y: 11 },
  ];

  enemyRoster.forEach((archId, idx) => {
    const def = ENEMY_ARCHETYPES[archId];
    const sp = enemySpawns[idx % enemySpawns.length];
    units.push({
      id: nextTacId('eu'),
      team: 'enemy',
      name: def.name,
      archetypeId: archId,
      x: sp.x + 0.5,
      y: sp.y + 0.5,
      tx: sp.x,
      ty: sp.y,
      facing: Math.PI,
      hp: def.hp,
      maxHp: def.hp,
      stun: 0,
      tu: def.tu,
      maxTu: def.tu,
      stamina: 80,
      maxStamina: 80,
      armor: def.armor,
      accuracy: def.accuracy,
      reactions: 55,
      morale: 100,
      stance: 'walk',
      fireMode: 'snap',
      aggression: 'aggressive',
      primaryWeaponId: 'rift_disruptor',
      secondaryItemId: '',
      ammo: 99,
      maxAmmo: 99,
      grenadeId: '',
      grenadeCount: 0,
      path: [],
      fireCooldown: 0.6 + idx * 0.25,
      windupTimer: 0,
      hitFlashTimer: 0,
      koTimer: 0,
      alive: true,
      unconscious: false,
      evacuated: false,
      overwatch: false,
      walkPhase: 0,
      killsThisMission: 0,
    });
  });

  const bld = mission.buildingId
    ? campaign.buildings.find((b) => b.id === mission.buildingId)
    : undefined;

  const state: TacticalState = {
    missionId: mission.id,
    missionTitle: mission.title,
    missionKind: mission.kind,
    buildingId: mission.buildingId,
    vesselId: mission.vesselId,
    buildingFactionId: bld && bld.factionId !== 'rift' ? bld.factionId : undefined,
    mode,
    paused: mode === 'real_time' ? false : true,
    turn: 1,
    phase: 'player',
    elapsedSeconds: 0,
    width,
    height,
    tiles,
    units,
    selectedUnitId: units[0]?.id ?? null,
    actionTool: 'move',
    projectiles: [],
    floatingTexts: [],
    combatLog: [
      `Squad deployed to ${mission.title} (${mode === 'turn_based' ? 'Turn-Based' : 'Real-Time with Pause'}).`,
    ],
    hitstopTimer: 0,
    shakeTrauma: 0,
    enemyTurnTimer: 0,
    status: 'active',
    debrief: null,
  };

  recomputeVisibility(state);
  return state;
}

export function calculateHitChance(
  state: TacticalState,
  shooter: TacticalUnit,
  targetX: number,
  targetY: number
): number {
  const weapon = ITEMS[shooter.primaryWeaponId] ?? ITEMS.m40_pulse;
  const dist = Math.hypot(targetX - shooter.x, targetY - shooter.y);
  let chance = shooter.team === 'player'
    ? ((shooter.accuracy + (weapon.accuracy ?? 70)) / 2)
    : shooter.accuracy;

  if (shooter.stance === 'crouch') chance += 12;
  if (shooter.stance === 'run') chance -= 12;
  if (shooter.fireMode === 'aimed') chance += 18;
  if (shooter.fireMode === 'auto') chance -= 12;

  // Distance falloff
  const maxRange = weapon.range ?? 14;
  if (dist > maxRange * 0.65) {
    chance -= (dist - maxRange * 0.65) * 4.5;
  }

  // Adjacent cover penalty around target
  const gx = Math.floor(targetX);
  const gy = Math.floor(targetY);
  let bestCover = 0;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = gx + dx;
    const ny = gy + dy;
    if (nx >= 0 && ny >= 0 && nx < state.width && ny < state.height) {
      bestCover = Math.max(bestCover, state.tiles[ny][nx].coverBonus);
    }
  }
  if (bestCover > 0 && dist > 2.2) {
    chance -= Math.round(bestCover * 0.45);
  }
  if (gx >= 0 && gy >= 0 && gx < state.width && gy < state.height && state.tiles[gy][gx].smokeTurns > 0) {
    chance -= 25;
  }

  return Math.max(12, Math.min(96, Math.round(chance)));
}

function addFloatingText(state: TacticalState, x: number, y: number, text: string, color: string) {
  state.floatingTexts.push({
    id: nextTacId('ft'),
    x,
    y,
    text,
    color,
    life: 1.15,
    maxLife: 1.15,
  });
}

function addCombatLog(state: TacticalState, msg: string) {
  state.combatLog.unshift(msg);
  if (state.combatLog.length > 24) state.combatLog.length = 24;
}

export function applyExplosion(
  state: TacticalState,
  cx: number,
  cy: number,
  radius: number,
  damage: number,
  stunDamage: number,
  smokeRadius: number,
  attackerId?: string
): void {
  if (smokeRadius > 0) {
    for (let y = 0; y < state.height; y++) {
      for (let x = 0; x < state.width; x++) {
        if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= smokeRadius) {
          state.tiles[y][x].smokeTurns = 4;
        }
      }
    }
    addCombatLog(state, 'Obscura smoke cloud deployed.');
    recomputeVisibility(state);
    return;
  }

  state.hitstopTimer = Math.max(state.hitstopTimer, 0.055);
  state.shakeTrauma = Math.min(1, state.shakeTrauma + 0.65);

  // Damage destructible cover tiles
  for (let y = 1; y < state.height - 1; y++) {
    for (let x = 1; x < state.width - 1; x++) {
      const dist = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      if (dist <= radius) {
        const tile = state.tiles[y][x];
        if (tile.blocksMove && tile.hp < 900) {
          tile.hp -= damage * (1 - dist / (radius + 1));
          if (tile.hp <= 0) {
            tile.kind = tile.kind === 'rift_wall' ? 'rift_floor' : 'floor';
            tile.blocksMove = false;
            tile.blocksSight = false;
            tile.coverBonus = 0;
          }
        }
      }
    }
  }

  // Damage units in blast radius
  const attacker = state.units.find((u) => u.id === attackerId);
  for (const u of state.units) {
    if (!u.alive || u.evacuated) continue;
    const dist = Math.hypot(u.x - cx, u.y - cy);
    if (dist <= radius) {
      const falloff = Math.max(0.35, 1 - dist / (radius + 0.8));
      const dmg = Math.max(0, Math.round(damage * falloff - u.armor * 0.3));
      const stn = Math.round(stunDamage * falloff);
      applyUnitDamage(state, u, dmg, stn, attacker);
    }
  }
  recomputeVisibility(state);
}

export function applyUnitDamage(
  state: TacticalState,
  target: TacticalUnit,
  damage: number,
  stunDamage: number,
  attacker?: TacticalUnit
): void {
  if (!target.alive) return;
  target.hitFlashTimer = 0.09;

  if (damage > 0) {
    target.hp = Math.max(0, target.hp - damage);
    addFloatingText(state, target.x, target.y - 0.35, `-${damage}`, '#EF4444');
    state.shakeTrauma = Math.min(1, state.shakeTrauma + (damage >= 28 ? 0.32 : 0.14));
  }
  if (stunDamage > 0) {
    target.stun += stunDamage;
    addFloatingText(state, target.x, target.y - 0.65, `STUN +${stunDamage}`, '#38BDF8');
  }

  if (target.hp <= 0) {
    target.alive = false;
    target.koTimer = 0.45;
    target.path = [];
    state.hitstopTimer = Math.max(state.hitstopTimer, 0.05);
    if (attacker) attacker.killsThisMission += 1;
    addCombatLog(state, `${target.name} neutralized!`);
  } else if (target.stun >= target.hp) {
    target.alive = false;
    target.unconscious = true;
    target.koTimer = 0.45;
    target.path = [];
    if (attacker) attacker.killsThisMission += 1;
    addCombatLog(state, `${target.name} stunned and subdued for containment!`);
  }
}

export function issueTacticalMove(
  state: TacticalState,
  unitId: string,
  goalX: number,
  goalY: number
): boolean {
  if (state.status !== 'active') return false;
  if (state.mode === 'turn_based' && state.phase !== 'player') return false;
  const u = state.units.find((unit) => unit.id === unitId && unit.alive && unit.team === 'player');
  if (!u) return false;

  const path = findPath(state.tiles, state.units, u.tx, u.ty, goalX, goalY, u.id);
  if (path.length === 0) return false;

  if (state.mode === 'turn_based') {
    const tuPerTile = u.stance === 'run' ? 3 : u.stance === 'crouch' ? 6 : 4;
    const maxSteps = Math.floor(u.tu / tuPerTile);
    if (maxSteps <= 0) {
      addFloatingText(state, u.x, u.y - 0.4, 'NO TU', '#F59E0B');
      return false;
    }
    const trimmed = path.slice(0, maxSteps);
    u.tu -= trimmed.length * tuPerTile;
    u.stamina = Math.max(0, u.stamina - (u.stance === 'run' ? trimmed.length * 3 : trimmed.length));
    const dest = trimmed[trimmed.length - 1];
    u.facing = Math.atan2(dest.y - u.ty, dest.x - u.tx);
    u.tx = dest.x;
    u.ty = dest.y;
    u.x = dest.x + 0.5;
    u.y = dest.y + 0.5;
    u.path = [];
    u.overwatch = false;
    recomputeVisibility(state);
    return true;
  } else {
    u.path = path;
    u.overwatch = false;
    return true;
  }
}

export function issueTacticalFire(
  state: TacticalState,
  shooterId: string,
  targetX: number,
  targetY: number,
  useSecondary = false
): boolean {
  if (state.status !== 'active') return false;
  const shooter = state.units.find((u) => u.id === shooterId && u.alive);
  if (!shooter) return false;
  if (shooter.team === 'player' && state.mode === 'turn_based' && state.phase !== 'player') return false;

  const weaponId = useSecondary && shooter.secondaryItemId ? shooter.secondaryItemId : shooter.primaryWeaponId;
  const weapon = ITEMS[weaponId] ?? ITEMS.m40_pulse;

  const fireMult = shooter.fireMode === 'aimed' ? 1.35 : shooter.fireMode === 'auto' ? 1.5 : 1.0;
  const tuCost = Math.round((weapon.tuCost ?? 14) * fireMult);

  if (state.mode === 'turn_based' && shooter.tu < tuCost) {
    if (shooter.team === 'player') addFloatingText(state, shooter.x, shooter.y - 0.4, `NEED ${tuCost} TU`, '#F59E0B');
    return false;
  }
  if (shooter.team === 'player' && !useSecondary && shooter.ammo <= 0) {
    addFloatingText(state, shooter.x, shooter.y - 0.4, 'RELOAD', '#EF4444');
    return false;
  }

  const shots = shooter.fireMode === 'auto' ? Math.max(2, weapon.burstCount ?? 2) : 1;
  if (state.mode === 'turn_based') shooter.tu = Math.max(0, shooter.tu - tuCost);
  if (shooter.team === 'player' && !useSecondary) shooter.ammo = Math.max(0, shooter.ammo - shots);
  shooter.facing = Math.atan2(targetY - shooter.y, targetX - shooter.x);
  shooter.fireCooldown = shooter.fireMode === 'auto' ? 1.15 : shooter.fireMode === 'aimed' ? 1.1 : 0.75;

  const hitChance = calculateHitChance(state, shooter, targetX, targetY);
  const baseDmg =
    shooter.team === 'enemy' && shooter.archetypeId
      ? ENEMY_ARCHETYPES[shooter.archetypeId].damage
      : weapon.damage ?? 22;
  const baseStun =
    shooter.team === 'enemy' && shooter.archetypeId
      ? ENEMY_ARCHETYPES[shooter.archetypeId].stunDamage
      : weapon.stunDamage ?? 0;

  for (let s = 0; s < shots; s++) {
    const roll = Math.random() * 100;
    const hit = roll <= hitChance;
    const spread = hit ? (Math.random() - 0.5) * 0.18 : (Math.random() > 0.5 ? 1 : -1) * (0.6 + Math.random() * 0.7);
    const tx = targetX + spread;
    const ty = targetY + (hit ? (Math.random() - 0.5) * 0.18 : (Math.random() - 0.5) * 0.9);
    const dx = tx - shooter.x;
    const dy = ty - shooter.y;
    const dist = Math.max(0.2, Math.hypot(dx, dy));
    const speed = 22;

    state.projectiles.push({
      id: nextTacId('proj'),
      fromUnitId: shooter.id,
      team: shooter.team,
      x: shooter.x,
      y: shooter.y,
      vx: (dx / dist) * speed,
      vy: (dy / dist) * speed,
      targetX: tx,
      targetY: ty,
      damage: baseDmg,
      stunDamage: baseStun,
      blastRadius: shooter.archetypeId === 'obsidian_hulk' ? 1.6 : 0,
      smokeRadius: 0,
      color: shooter.team === 'enemy' ? '#2DD4BF' : weapon.color ?? '#F59E0B',
      isGrenade: false,
      distanceRemaining: dist,
    });
  }

  return true;
}

export function issueTacticalGrenade(
  state: TacticalState,
  throwerId: string,
  targetX: number,
  targetY: number
): boolean {
  if (state.status !== 'active') return false;
  const u = state.units.find((unit) => unit.id === throwerId && unit.alive && unit.team === 'player');
  if (!u || u.grenadeCount <= 0) return false;
  const gren = ITEMS[u.grenadeId] ?? ITEMS.frag_grenade;
  const tuCost = gren.tuCost ?? 16;
  if (state.mode === 'turn_based' && u.tu < tuCost) {
    addFloatingText(state, u.x, u.y - 0.4, `NEED ${tuCost} TU`, '#F59E0B');
    return false;
  }
  const dist = Math.hypot(targetX - u.x, targetY - u.y);
  if (dist > (gren.range ?? 9) + 1) {
    addFloatingText(state, u.x, u.y - 0.4, 'OUT OF RANGE', '#F59E0B');
    return false;
  }

  if (state.mode === 'turn_based') u.tu -= tuCost;
  u.grenadeCount -= 1;
  u.facing = Math.atan2(targetY - u.y, targetX - u.x);

  const dx = targetX - u.x;
  const dy = targetY - u.y;
  const speed = 11;
  state.projectiles.push({
    id: nextTacId('gren'),
    fromUnitId: u.id,
    team: 'player',
    x: u.x,
    y: u.y,
    vx: (dx / Math.max(0.1, dist)) * speed,
    vy: (dy / Math.max(0.1, dist)) * speed,
    targetX,
    targetY,
    damage: gren.damage ?? 44,
    stunDamage: gren.stunDamage ?? 0,
    blastRadius: gren.blastRadius ?? 2.5,
    smokeRadius: gren.smokeRadius ?? 0,
    color: gren.color,
    isGrenade: true,
    distanceRemaining: dist,
  });

  addCombatLog(state, `${u.name} threw ${gren.name}!`);
  return true;
}

export function useMedikit(state: TacticalState, unitId: string): boolean {
  const u = state.units.find((unit) => unit.id === unitId && unit.alive && unit.team === 'player');
  if (!u || u.hp >= u.maxHp) return false;
  if (state.mode === 'turn_based' && u.tu < 12) {
    addFloatingText(state, u.x, u.y - 0.4, 'NEED 12 TU', '#F59E0B');
    return false;
  }
  if (state.mode === 'turn_based') u.tu -= 12;
  const heal = Math.min(u.maxHp - u.hp, 38);
  u.hp += heal;
  u.stun = Math.max(0, u.stun - 25);
  addFloatingText(state, u.x, u.y - 0.4, `+${heal} HP`, '#10B981');
  addCombatLog(state, `${u.name} used Field Medikit (+${heal} HP).`);
  return true;
}

export function reloadWeapon(state: TacticalState, unitId: string): boolean {
  const u = state.units.find((unit) => unit.id === unitId && unit.alive && unit.team === 'player');
  if (!u || u.ammo >= u.maxAmmo) return false;
  if (state.mode === 'turn_based' && u.tu < 10) return false;
  if (state.mode === 'turn_based') u.tu -= 10;
  u.ammo = u.maxAmmo;
  addFloatingText(state, u.x, u.y - 0.4, 'RELOADED', '#38BDF8');
  return true;
}

export function setOperativeOptions(
  state: TacticalState,
  unitId: string,
  opts: { stance?: Stance; fireMode?: FireMode; aggression?: AggressionMode; overwatch?: boolean }
): void {
  const u = state.units.find((unit) => unit.id === unitId);
  if (!u) return;
  if (opts.stance) u.stance = opts.stance;
  if (opts.fireMode) u.fireMode = opts.fireMode;
  if (opts.aggression) u.aggression = opts.aggression;
  if (opts.overwatch !== undefined) u.overwatch = opts.overwatch;
}

export function buildTacticalDebrief(
  state: TacticalState,
  outcome: 'victory' | 'evacuated' | 'defeat'
): TacticalDebrief {
  const enemiesNeutralized = state.units.filter((u) => u.team === 'enemy' && !u.alive).length;
  const enemiesCaptured = state.units.filter((u) => u.team === 'enemy' && u.unconscious).length;
  const operativesLost = state.units.filter((u) => u.team === 'player' && !u.alive && !u.evacuated).length;
  const operativesWounded = state.units.filter(
    (u) => u.team === 'player' && u.alive && u.hp < u.maxHp
  ).length;

  const loot: Record<string, number> = {};
  if (outcome === 'victory') {
    if (enemiesNeutralized > 0) loot.rift_specimen = Math.max(1, Math.floor(enemiesNeutralized / 2));
    if (enemiesCaptured > 0) loot.live_captive = enemiesCaptured;
    if (state.missionKind === 'crash_site' || state.missionKind === 'rift_assault') {
      loot.rift_alloy = 2;
    } else if (state.missionKind === 'cult_raid') {
      loot.frag_grenade = 3;
      loot.m40_pulse = 1;
    } else {
      loot.rift_alloy = 1;
    }
  }

  const creditsReward =
    outcome === 'victory'
      ? state.missionKind === 'rift_assault'
        ? 22000
        : state.missionKind === 'cult_raid'
        ? 14000
        : 9500
      : 0;
  const scoreReward = outcome === 'victory' ? 220 + enemiesNeutralized * 35 : outcome === 'evacuated' ? 20 : -80;
  const factionDelta = outcome === 'victory' ? 12 : outcome === 'defeat' ? -10 : -2;

  return {
    outcome,
    missionTitle: state.missionTitle,
    enemiesNeutralized,
    enemiesCaptured,
    operativesLost,
    operativesWounded,
    loot,
    creditsReward,
    scoreReward,
    factionDelta,
  };
}

export function checkTacticalOutcome(state: TacticalState): void {
  if (state.status !== 'active') return;
  const alivePlayers = state.units.filter((u) => u.team === 'player' && u.alive && !u.evacuated);
  const evacuatedPlayers = state.units.filter((u) => u.team === 'player' && u.evacuated);
  const aliveEnemies = state.units.filter((u) => u.team === 'enemy' && u.alive);

  if (aliveEnemies.length === 0) {
    state.status = 'victory';
    state.debrief = buildTacticalDebrief(state, 'victory');
    addCombatLog(state, 'All Rift hostiles neutralized. Sector secured!');
  } else if (alivePlayers.length === 0) {
    const outcome = evacuatedPlayers.length > 0 ? 'evacuated' : 'defeat';
    state.status = outcome;
    state.debrief = buildTacticalDebrief(state, outcome);
    addCombatLog(state, outcome === 'evacuated' ? 'Squad extracted safely.' : 'Squad lost in action.');
  }
}

export function evacuateMission(state: TacticalState): void {
  for (const u of state.units) {
    if (u.team === 'player' && u.alive) {
      u.evacuated = true;
    }
  }
  state.status = 'evacuated';
  state.debrief = buildTacticalDebrief(state, 'evacuated');
  addCombatLog(state, 'Emergency extraction executed.');
}

function runEnemyActionForUnit(state: TacticalState, enemy: TacticalUnit): void {
  const arch = enemy.archetypeId ? ENEMY_ARCHETYPES[enemy.archetypeId] : ENEMY_ARCHETYPES.rift_trooper;
  const players = state.units.filter((u) => u.team === 'player' && u.alive && !u.evacuated);
  if (players.length === 0) return;

  // Find closest player
  players.sort((a, b) => Math.hypot(a.x - enemy.x, a.y - enemy.y) - Math.hypot(b.x - enemy.x, b.y - enemy.y));
  const target = players[0];
  const dist = Math.hypot(target.x - enemy.x, target.y - enemy.y);
  const canSee = dist <= arch.range && hasLineOfSight(state.tiles, enemy.x, enemy.y, target.x, target.y);

  // Distinct movement policies per archetype
  if (arch.policy === 'rusher') {
    // Mind-Leech sprints directly toward target
    const path = findPath(state.tiles, state.units, enemy.tx, enemy.ty, target.tx, target.ty, enemy.id);
    const step = path.slice(0, Math.min(6, Math.max(0, path.length - 1)));
    if (step.length > 0) {
      const dest = step[step.length - 1];
      enemy.tx = dest.x;
      enemy.ty = dest.y;
      enemy.x = dest.x + 0.5;
      enemy.y = dest.y + 0.5;
    }
    if (Math.hypot(target.x - enemy.x, target.y - enemy.y) <= 2.4) {
      issueTacticalFire(state, enemy.id, target.x, target.y);
    }
  } else if (arch.policy === 'kiter') {
    // Bile-Drifter backs up if too close, then spits acid
    if (dist < 4.5) {
      const awayX = Math.max(1, Math.min(state.width - 2, enemy.tx + Math.sign(enemy.tx - target.tx) * 2));
      const awayY = Math.max(1, Math.min(state.height - 2, enemy.ty + Math.sign(enemy.ty - target.ty) * 2));
      const path = findPath(state.tiles, state.units, enemy.tx, enemy.ty, awayX, awayY, enemy.id);
      if (path.length > 0) {
        const dest = path[Math.min(2, path.length - 1)];
        enemy.tx = dest.x;
        enemy.ty = dest.y;
        enemy.x = dest.x + 0.5;
        enemy.y = dest.y + 0.5;
      }
    }
    if (hasLineOfSight(state.tiles, enemy.x, enemy.y, target.x, target.y) && dist <= arch.range) {
      issueTacticalFire(state, enemy.id, target.x, target.y);
    }
  } else {
    // Tactical / Juggernaut / Overseer: advance into range & fire
    if (!canSee || dist > arch.range * 0.75) {
      const path = findPath(state.tiles, state.units, enemy.tx, enemy.ty, target.tx, target.ty, enemy.id);
      const maxMove = arch.policy === 'juggernaut' ? 3 : 4;
      const step = path.slice(0, Math.min(maxMove, Math.max(0, path.length - 2)));
      if (step.length > 0) {
        const dest = step[step.length - 1];
        enemy.tx = dest.x;
        enemy.ty = dest.y;
        enemy.x = dest.x + 0.5;
        enemy.y = dest.y + 0.5;
      }
    }
    if (
      Math.hypot(target.x - enemy.x, target.y - enemy.y) <= arch.range &&
      hasLineOfSight(state.tiles, enemy.x, enemy.y, target.x, target.y)
    ) {
      issueTacticalFire(state, enemy.id, target.x, target.y);
    }
  }
}

export function endPlayerTurn(state: TacticalState): void {
  if (state.status !== 'active' || state.mode !== 'turn_based' || state.phase !== 'player') return;
  state.phase = 'enemy';
  state.enemyTurnTimer = 0.75;

  // Execute enemy actions
  for (const enemy of state.units) {
    if (enemy.team !== 'enemy' || !enemy.alive) continue;
    runEnemyActionForUnit(state, enemy);
  }

  // Tick down smoke & fire
  for (let y = 0; y < state.height; y++) {
    for (let x = 0; x < state.width; x++) {
      if (state.tiles[y][x].smokeTurns > 0) state.tiles[y][x].smokeTurns -= 1;
      if (state.tiles[y][x].fireTurns > 0) state.tiles[y][x].fireTurns -= 1;
    }
  }
}

/**
 * Steps tactical simulation every animation frame (handles projectiles, hitstop, shake, KO timers,
 * Turn-Based enemy turn completion, and full Real-Time with Pause continuous gameplay).
 */
export function stepTacticalFrame(
  state: TacticalState,
  rawDt: number
): { events: string[] } {
  const events: string[] = [];
  const dt = Math.min(rawDt, 0.05);

  // Decay visual feedback in real dt even during hitstop
  state.shakeTrauma = Math.max(0, state.shakeTrauma - dt * 2.1);
  for (const u of state.units) {
    if (u.hitFlashTimer > 0) u.hitFlashTimer = Math.max(0, u.hitFlashTimer - dt);
    if (u.koTimer > 0) u.koTimer = Math.max(0, u.koTimer - dt);
  }
  for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
    const ft = state.floatingTexts[i];
    ft.life -= dt;
    ft.y -= dt * 0.7;
    if (ft.life <= 0) state.floatingTexts.splice(i, 1);
  }

  if (state.hitstopTimer > 0) {
    state.hitstopTimer = Math.max(0, state.hitstopTimer - dt);
    return { events };
  }

  // Always animate active projectiles so turn-based shots finish flying smoothly!
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const p = state.projectiles[i];
    const stepX = p.vx * dt;
    const stepY = p.vy * dt;
    const stepDist = Math.hypot(stepX, stepY);
    p.x += stepX;
    p.y += stepY;
    p.distanceRemaining -= stepDist;

    const gx = Math.floor(p.x);
    const gy = Math.floor(p.y);
    let collided = p.distanceRemaining <= 0;
    let hitUnit: TacticalUnit | undefined;

    if (!p.isGrenade) {
      if (gx < 0 || gy < 0 || gx >= state.width || gy >= state.height) {
        collided = true;
      } else if (state.tiles[gy][gx].blocksSight) {
        // Bullet hit solid wall
        const wall = state.tiles[gy][gx];
        if (wall.hp < 900) {
          wall.hp -= p.damage * 0.75;
          if (wall.hp <= 0) {
            wall.kind = wall.kind === 'rift_wall' ? 'rift_floor' : 'floor';
            wall.blocksMove = false;
            wall.blocksSight = false;
            wall.coverBonus = 0;
            recomputeVisibility(state);
          }
        }
        collided = true;
      } else {
        hitUnit = state.units.find(
          (u) =>
            u.alive &&
            !u.evacuated &&
            u.id !== p.fromUnitId &&
            Math.hypot(u.x - p.x, u.y - p.y) < 0.42
        );
        if (hitUnit) collided = true;
      }
    }

    if (collided) {
      const attacker = state.units.find((u) => u.id === p.fromUnitId);
      if (p.isGrenade || p.blastRadius > 0 || p.smokeRadius > 0) {
        applyExplosion(
          state,
          p.x,
          p.y,
          p.blastRadius,
          p.damage,
          p.stunDamage,
          p.smokeRadius,
          p.fromUnitId
        );
        events.push(p.smokeRadius > 0 ? 'smoke' : 'explosion');
      } else if (hitUnit) {
        const netDmg = Math.max(2, Math.round(p.damage - hitUnit.armor * 0.42));
        applyUnitDamage(state, hitUnit, netDmg, p.stunDamage, attacker);
        events.push(hitUnit.alive ? 'hit' : 'kill');
      }
      state.projectiles.splice(i, 1);
      checkTacticalOutcome(state);
    }
  }

  // Turn-based enemy phase finish
  if (state.mode === 'turn_based' && state.phase === 'enemy' && state.status === 'active') {
    state.enemyTurnTimer -= dt;
    if (state.enemyTurnTimer <= 0 && state.projectiles.length === 0) {
      state.phase = 'player';
      state.turn += 1;
      for (const u of state.units) {
        if (!u.alive) continue;
        u.tu = u.maxTu;
        u.stamina = Math.min(u.maxStamina, u.stamina + 18);
      }
      recomputeVisibility(state);
    }
    return { events };
  }

  // Real-Time with Pause simulation loop!
  if (state.mode === 'real_time' && !state.paused && state.status === 'active') {
    state.elapsedSeconds += dt;

    // 1. Move units along their paths
    for (const u of state.units) {
      if (!u.alive || u.evacuated) continue;
      u.fireCooldown = Math.max(0, u.fireCooldown - dt);
      u.tu = Math.min(u.maxTu, u.tu + dt * 14);
      u.stamina = Math.min(u.maxStamina, u.stamina + dt * 5);

      if (u.path.length > 0) {
        const nextTile = u.path[0];
        const targetX = nextTile.x + 0.5;
        const targetY = nextTile.y + 0.5;
        const dx = targetX - u.x;
        const dy = targetY - u.y;
        const dist = Math.hypot(dx, dy);
        const baseSpeed =
          u.team === 'enemy' && u.archetypeId
            ? ENEMY_ARCHETYPES[u.archetypeId].speed
            : u.stance === 'run'
            ? 3.8
            : u.stance === 'crouch'
            ? 1.7
            : 2.7;

        u.facing = Math.atan2(dy, dx);
        const step = baseSpeed * dt;
        u.walkPhase += step * 5;
        if (dist <= step) {
          u.x = targetX;
          u.y = targetY;
          u.tx = nextTile.x;
          u.ty = nextTile.y;
          u.path.shift();
          if (u.team === 'player') recomputeVisibility(state);
        } else {
          u.x += (dx / dist) * step;
          u.y += (dy / dist) * step;
          u.tx = Math.floor(u.x);
          u.ty = Math.floor(u.y);
        }
      }
    }

    // 2. Player auto-fire based on aggression stance when stationary & enemies visible
    const aliveEnemies = state.units.filter((u) => u.team === 'enemy' && u.alive);
    const alivePlayers = state.units.filter((u) => u.team === 'player' && u.alive && !u.evacuated);

    for (const p of alivePlayers) {
      if (p.aggression === 'hold' || p.fireCooldown > 0 || p.ammo <= 0) continue;
      if (p.path.length > 0 && p.aggression !== 'aggressive') continue;
      const weapon = ITEMS[p.primaryWeaponId] ?? ITEMS.m40_pulse;
      const target = aliveEnemies
        .filter((e) => Math.hypot(e.x - p.x, e.y - p.y) <= (weapon.range ?? 14))
        .find((e) => hasLineOfSight(state.tiles, p.x, p.y, e.x, e.y));
      if (target) {
        issueTacticalFire(state, p.id, target.x, target.y);
        events.push('shoot');
      }
    }

    // 3. Real-Time Enemy AI with distinct archetype policies & windup telegraphs
    let activeAttackers = 0;
    for (const e of aliveEnemies) {
      const arch = e.archetypeId ? ENEMY_ARCHETYPES[e.archetypeId] : ENEMY_ARCHETYPES.rift_trooper;

      // Finish telegraphed heavy windup attack
      if (e.windupTimer > 0) {
        e.windupTimer -= dt;
        if (e.windupTimer <= 0 && e.windupTarget) {
          issueTacticalFire(state, e.id, e.windupTarget.x, e.windupTarget.y);
          e.windupTarget = undefined;
          events.push('enemy_shoot');
        }
        continue;
      }

      if (alivePlayers.length === 0) continue;
      const sorted = [...alivePlayers].sort(
        (a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y)
      );
      const target = sorted[0];
      const dist = Math.hypot(target.x - e.x, target.y - e.y);
      const los = dist <= arch.range && hasLineOfSight(state.tiles, e.x, e.y, target.x, target.y);

      if (e.path.length === 0) {
        if (arch.policy === 'rusher' && dist > 1.8) {
          e.path = findPath(state.tiles, state.units, e.tx, e.ty, target.tx, target.ty, e.id).slice(0, 4);
        } else if (arch.policy === 'kiter' && dist < 4.5) {
          const ax = Math.max(1, Math.min(state.width - 2, e.tx + Math.sign(e.tx - target.tx) * 2));
          const ay = Math.max(1, Math.min(state.height - 2, e.ty + Math.sign(e.ty - target.ty) * 2));
          e.path = findPath(state.tiles, state.units, e.tx, e.ty, ax, ay, e.id).slice(0, 3);
        } else if (!los && dist < 16) {
          e.path = findPath(state.tiles, state.units, e.tx, e.ty, target.tx, target.ty, e.id).slice(0, 3);
        }
      }

      if (los && e.fireCooldown <= 0 && activeAttackers < 3) {
        activeAttackers += 1;
        if (arch.policy === 'juggernaut' || arch.policy === 'overseer') {
          // Visible 0.65s windup telegraph before heavy blast!
          e.windupTimer = 0.65;
          e.windupTarget = { x: target.x, y: target.y };
          e.facing = Math.atan2(target.y - e.y, target.x - e.x);
          e.fireCooldown = 2.4;
          events.push('telegraph');
        } else {
          issueTacticalFire(state, e.id, target.x, target.y);
          e.fireCooldown = arch.policy === 'rusher' ? 1.1 : 1.75;
          events.push('enemy_shoot');
        }
      }
    }
  }

  return { events };
}

export function applyMissionDebriefToCampaign(
  campaign: CampaignState,
  tactical: TacticalState
): CampaignState {
  const debrief = tactical.debrief;
  if (!debrief) return campaign;

  const next: CampaignState = {
    ...campaign,
    credits: campaign.credits + debrief.creditsReward,
    score: campaign.score + debrief.scoreReward,
    missionsWon: campaign.missionsWon + (debrief.outcome === 'victory' ? 1 : 0),
    inventory: { ...campaign.inventory },
    buildings: campaign.buildings.map((b) => ({ ...b })),
    voidVessels: campaign.voidVessels.filter((vv) => vv.id !== tactical.vesselId),
    alerts: campaign.alerts.filter((a) => a.id !== tactical.missionId && a.buildingId !== tactical.buildingId),
    operatives: campaign.operatives.map((op) => {
      const tu = tactical.units.find((u) => u.sourceOperativeId === op.id);
      if (!tu) return { ...op };
      const kills = op.kills + tu.killsThisMission;
      const missions = op.missions + 1;
      const rank: typeof op.rank =
        kills >= 8
          ? 'Commander'
          : kills >= 5
          ? 'Inspector'
          : kills >= 3
          ? 'Detective'
          : missions >= 1
          ? 'Agent'
          : op.rank;
      if (!tu.alive && !tu.evacuated) {
        return { ...op, hp: 0, status: 'kia', assignedVehicleId: null, kills, missions };
      }
      return {
        ...op,
        hp: Math.max(1, Math.round(tu.hp)),
        status: tu.hp < op.maxHp ? 'wounded' : 'ready',
        kills,
        missions,
        rank,
        accuracy: Math.min(95, op.accuracy + (tu.killsThisMission > 0 ? 2 : 1)),
        grenadeCount: tu.grenadeCount,
      };
    }),
    factions: Object.fromEntries(
      Object.entries(campaign.factions).map(([k, v]) => [k, { ...v }])
    ) as CampaignState['factions'],
    logs: [...campaign.logs],
    pendingMission: null,
  };

  // Add recovered loot
  for (const [itemId, count] of Object.entries(debrief.loot)) {
    next.inventory[itemId] = (next.inventory[itemId] ?? 0) + count;
  }

  // Clear building infiltration or mark Rift Spire destroyed
  if (tactical.buildingId && debrief.outcome === 'victory') {
    const b = next.buildings.find((bld) => bld.id === tactical.buildingId);
    if (b) {
      if (b.layer === 'rift') {
        b.destroyed = true;
        b.integrity = 0;
        next.riftGatesDestroyed += 1;
        appendLog(next, `Rift Structure obliterated: ${b.name}!`, 'success');
      } else {
        b.infiltration = 0;
        if (b.factionId === 'order_veil') {
          adjustFactionRelation(next, 'order_veil', -15);
          adjustFactionRelation(next, 'civic_council', 8);
        } else if (b.factionId !== 'rift') {
          adjustFactionRelation(next, b.factionId, debrief.factionDelta);
        }
        appendLog(next, `${b.name} cleared of all Rift organisms.`, 'success');
      }
    }
  } else if (debrief.outcome === 'victory') {
    adjustFactionRelation(next, 'civic_council', 8);
  }

  checkCampaignOutcome(next);
  return next;
}
