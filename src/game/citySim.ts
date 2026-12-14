import {
  FACILITIES,
  INITIAL_BUILDINGS,
  INITIAL_FACTIONS,
  ITEMS,
  MANUFACTURING_BLUEPRINTS,
  RESEARCH_TREE,
  VEHICLE_HULLS,
} from './catalog';
import {
  AmbientTraffic,
  CampaignState,
  CityBuilding,
  CityLogEntry,
  FacilityTypeId,
  FactionId,
  FactionState,
  MissionAlert,
  Operative,
  PlayerVehicle,
  ResearchProgress,
  SupportStaff,
  VehicleAltitude,
  VehicleStance,
  VoidVessel,
} from './types';

let uidCounter = 1000;
function nextId(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${uidCounter}`;
}

export function formatGameClock(day: number, hour: number): string {
  const hh = Math.floor(hour) % 24;
  const mm = Math.floor((hour - Math.floor(hour)) * 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `Day ${day} · ${pad(hh)}:${pad(mm)}`;
}

export function getRelationLabel(rel: number): { label: string; color: string } {
  if (rel >= 60) return { label: 'Allied', color: '#10B981' };
  if (rel >= 20) return { label: 'Friendly', color: '#38BDF8' };
  if (rel >= -19) return { label: 'Neutral', color: '#94A3B8' };
  if (rel >= -59) return { label: 'Unfriendly', color: '#F59E0B' };
  return { label: 'Hostile', color: '#EF4444' };
}

function makeStartingOperatives(): Operative[] {
  const presets: Array<{
    id: string;
    name: string;
    callsign: string;
    rank: Operative['rank'];
    seed: number;
    weapon: string;
    secondary: string;
    grenade: string;
    armor: string;
    acc: number;
    tu: number;
    hp: number;
    rea: number;
  }> = [
    {
      id: 'op_1',
      name: 'Mara Vance',
      callsign: 'Wraith',
      rank: 'Inspector',
      seed: 11,
      weapon: 'm40_pulse',
      secondary: 'medikit',
      grenade: 'frag_grenade',
      armor: 'riot_carapace',
      acc: 76,
      tu: 64,
      hp: 72,
      rea: 68,
    },
    {
      id: 'op_2',
      name: 'Cole Garrick',
      callsign: 'Cinder',
      rank: 'Detective',
      seed: 23,
      weapon: 'autocannon',
      secondary: 'heavy_revolver',
      grenade: 'frag_grenade',
      armor: 'riot_carapace',
      acc: 68,
      tu: 58,
      hp: 82,
      rea: 60,
    },
    {
      id: 'op_3',
      name: 'Sora Sato',
      callsign: 'Glass',
      rank: 'Detective',
      seed: 37,
      weapon: 'gauss_sniper',
      secondary: 'stun_pistol',
      grenade: 'smoke_grenade',
      armor: 'trench_kevlar',
      acc: 86,
      tu: 66,
      hp: 64,
      rea: 74,
    },
    {
      id: 'op_4',
      name: 'Devon Mercer',
      callsign: 'Hound',
      rank: 'Agent',
      seed: 49,
      weapon: 'm40_pulse',
      secondary: 'stun_pistol',
      grenade: 'stun_grenade',
      armor: 'trench_kevlar',
      acc: 72,
      tu: 64,
      hp: 68,
      rea: 65,
    },
    {
      id: 'op_5',
      name: 'Elena Kuros',
      callsign: 'Sable',
      rank: 'Agent',
      seed: 61,
      weapon: 'm40_pulse',
      secondary: 'medikit',
      grenade: 'frag_grenade',
      armor: 'trench_kevlar',
      acc: 74,
      tu: 62,
      hp: 66,
      rea: 70,
    },
    {
      id: 'op_6',
      name: 'Jules Orlov',
      callsign: 'Rook',
      rank: 'Rookie',
      seed: 73,
      weapon: 'm40_pulse',
      secondary: 'heavy_revolver',
      grenade: 'smoke_grenade',
      armor: 'trench_kevlar',
      acc: 66,
      tu: 60,
      hp: 70,
      rea: 62,
    },
  ];

  return presets.map((p) => ({
    id: p.id,
    name: p.name,
    callsign: p.callsign,
    rank: p.rank,
    portraitSeed: p.seed,
    hp: p.hp,
    maxHp: p.hp,
    tu: p.tu,
    maxTu: p.tu,
    stamina: 80,
    maxStamina: 80,
    accuracy: p.acc,
    reactions: p.rea,
    psiDefense: 55 + (p.seed % 25),
    bravery: 65 + (p.seed % 20),
    kills: 0,
    missions: 0,
    salary: 2200,
    status: 'ready',
    assignedVehicleId: 'veh_apc_1',
    primaryWeaponId: p.weapon,
    secondaryItemId: p.secondary,
    grenadeId: p.grenade,
    grenadeCount: 2,
    armorId: p.armor,
  }));
}

function makeRecruitPool(): CampaignState['recruitPool'] {
  return {
    operatives: [
      {
        id: 'rec_op_1',
        name: 'Tessa Ward',
        callsign: 'Vesper',
        rank: 'Rookie',
        portraitSeed: 88,
        hp: 68,
        maxHp: 68,
        tu: 64,
        maxTu: 64,
        stamina: 82,
        maxStamina: 82,
        accuracy: 73,
        reactions: 67,
        psiDefense: 62,
        bravery: 70,
        kills: 0,
        missions: 0,
        salary: 2000,
        status: 'ready',
        assignedVehicleId: null,
        primaryWeaponId: 'm40_pulse',
        secondaryItemId: 'heavy_revolver',
        grenadeId: 'frag_grenade',
        grenadeCount: 1,
        armorId: 'trench_kevlar',
      },
      {
        id: 'rec_op_2',
        name: 'Kaelen Thorne',
        callsign: 'Cobalt',
        rank: 'Agent',
        portraitSeed: 95,
        hp: 76,
        maxHp: 76,
        tu: 60,
        maxTu: 60,
        stamina: 84,
        maxStamina: 84,
        accuracy: 78,
        reactions: 63,
        psiDefense: 58,
        bravery: 75,
        kills: 0,
        missions: 0,
        salary: 2400,
        status: 'ready',
        assignedVehicleId: null,
        primaryWeaponId: 'm40_pulse',
        secondaryItemId: 'medikit',
        grenadeId: 'smoke_grenade',
        grenadeCount: 1,
        armorId: 'trench_kevlar',
      },
      {
        id: 'rec_op_3',
        name: 'Nadia Chen',
        callsign: 'Noctis',
        rank: 'Agent',
        portraitSeed: 109,
        hp: 65,
        maxHp: 65,
        tu: 68,
        maxTu: 68,
        stamina: 80,
        maxStamina: 80,
        accuracy: 81,
        reactions: 75,
        psiDefense: 72,
        bravery: 68,
        kills: 0,
        missions: 0,
        salary: 2500,
        status: 'ready',
        assignedVehicleId: null,
        primaryWeaponId: 'm40_pulse',
        secondaryItemId: 'stun_pistol',
        grenadeId: 'stun_grenade',
        grenadeCount: 1,
        armorId: 'trench_kevlar',
      },
    ],
    scientists: [
      { id: 'rec_sci_1', name: 'Dr. Aris Halvorsen', role: 'scientist', skill: 36, salary: 2600, baseId: 'base_1' },
      { id: 'rec_sci_2', name: 'Dr. Mei-Ling Zhou', role: 'scientist', skill: 42, salary: 3000, baseId: 'base_1' },
    ],
    engineers: [
      { id: 'rec_eng_1', name: 'Henrik Solberg', role: 'engineer', skill: 38, salary: 2500, baseId: 'base_1' },
      { id: 'rec_eng_2', name: 'Priya Nayar', role: 'engineer', skill: 41, salary: 2800, baseId: 'base_1' },
    ],
  };
}

function makeInitialTraffic(): AmbientTraffic[] {
  const traffic: AmbientTraffic[] = [];
  const roadsY = [2, 8, 14, 19];
  const roadsX = [2, 8, 13, 19, 23, 30];
  for (let i = 0; i < 18; i++) {
    const horizontal = i % 2 === 0;
    const kind: AmbientTraffic['kind'] =
      i % 6 === 0 ? 'police' : i % 4 === 0 ? 'corporate' : 'civilian';
    const color =
      kind === 'police' ? '#60A5FA' : kind === 'corporate' ? '#38BDF8' : '#F59E0B';
    if (horizontal) {
      const y = roadsY[i % roadsY.length] + (i % 3 === 0 ? -0.25 : 0.25);
      const dir = i % 4 === 0 ? 1 : -1;
      traffic.push({
        id: `tr_${i}`,
        x: (i * 3.7) % 31,
        y,
        vx: dir * (1.2 + (i % 3) * 0.45),
        vy: 0,
        kind,
        color,
      });
    } else {
      const x = roadsX[i % roadsX.length] + (i % 3 === 0 ? -0.25 : 0.25);
      const dir = i % 3 === 0 ? 1 : -1;
      traffic.push({
        id: `tr_${i}`,
        x,
        y: (i * 2.9) % 19,
        vx: 0,
        vy: dir * (1.1 + (i % 3) * 0.4),
        kind,
        color,
      });
    }
  }
  return traffic;
}

export function createInitialCampaign(): CampaignState {
  const factions = Object.fromEntries(
    Object.entries(INITIAL_FACTIONS).map(([k, v]) => [k, { ...v }])
  ) as Record<FactionId, FactionState>;

  const buildings = INITIAL_BUILDINGS.map((b) => ({ ...b }));
  const operatives = makeStartingOperatives();

  const research: Record<string, ResearchProgress> = {};
  for (const proj of RESEARCH_TREE) {
    research[proj.id] = {
      projectId: proj.id,
      hoursDone: 0,
      completed: false,
      assignedScientists: proj.id === 'res_bio_autopsy' ? 2 : proj.id === 'res_alloy' ? 2 : 0,
    };
  }

  const hq = buildings.find((b) => b.id === 'b_hq')!;
  const hqCenterX = hq.x + hq.w / 2;
  const hqCenterY = hq.y + hq.h / 2;

  const initialVehicles: PlayerVehicle[] = [
    {
      id: 'veh_int_1',
      name: 'Valkyr-01',
      hullId: 'aegis_interceptor',
      baseId: 'base_1',
      layer: 'dome',
      x: hqCenterX + 3.5,
      y: hqCenterY + 1.2,
      vx: 1.5,
      vy: 0.4,
      hull: 110,
      maxHull: 110,
      shield: 60,
      maxShield: 60,
      speed: 4.4,
      weaponId: 'v_vulcan',
      engineId: 'v_turbine_std',
      shieldModuleId: 'v_shield_std',
      stance: 'standard',
      altitude: 'medium',
      status: 'patrol',
      targetX: 16,
      targetY: 7,
      fireCooldown: 0,
      crewIds: [],
    },
    {
      id: 'veh_apc_1',
      name: 'Brimstone-01',
      hullId: 'armored_apc',
      baseId: 'base_1',
      layer: 'dome',
      x: hqCenterX,
      y: hqCenterY,
      vx: 0,
      vy: 0,
      hull: 160,
      maxHull: 160,
      shield: 50,
      maxShield: 50,
      speed: 2.7,
      weaponId: 'v_vulcan',
      engineId: 'v_turbine_std',
      shieldModuleId: 'v_shield_std',
      stance: 'defensive',
      altitude: 'low',
      status: 'docked',
      fireCooldown: 0,
      crewIds: operatives.map((o) => o.id),
    },
  ];

  // Start with one active Void Dart scout and one open Rift so the city feels immediately alive
  const initialRifts = [
    {
      id: 'rift_init_1',
      x: 26.5,
      y: 6.2,
      radius: 1.4,
      ttlHours: 14,
      pulsePhase: 0,
    },
  ];

  const initialVessels: VoidVessel[] = [
    {
      id: 'vv_init_1',
      classId: 'void_dart',
      name: 'Void Dart Alpha',
      layer: 'dome',
      x: 25.2,
      y: 6.8,
      vx: -0.9,
      vy: 0.6,
      hull: 75,
      maxHull: 75,
      shield: 35,
      maxShield: 35,
      speed: 2.6,
      firepower: 10,
      fireCooldown: 1.0,
      targetBuildingId: 'b_tenements',
      infiltrationPayload: 18,
      state: 'raiding',
      color: '#2DD4BF',
    },
  ];

  const initialAlerts: MissionAlert[] = [
    {
      id: 'alert_tenements',
      title: 'Breach Signature: Sector 4 Rain Tenements',
      kind: 'infiltration',
      buildingId: 'b_tenements',
      layer: 'dome',
      threatLevel: 1,
      description: 'Thermal scans detect Mind-Leeches and Rift Troopers inside the Sector 4 tenements. Dispatch Brimstone-01 or deploy immediately.',
      createdAtHours: 19,
    },
    {
      id: 'alert_cathedral',
      title: 'Cult Activity: Cathedral of the Veil',
      kind: 'cult_raid',
      buildingId: 'b_cathedral',
      layer: 'dome',
      threatLevel: 2,
      description: 'Order of the Veil fanatics are harboring Rift organisms beneath their nave. Raid to disrupt infiltration and seize funds.',
      createdAtHours: 19,
    },
  ];

  return {
    day: 1,
    hour: 21.0, // Rainy neo-noir night opening!
    week: 1,
    credits: 85000,
    score: 120,
    timeSpeed: 1,
    activeLayer: 'dome',
    factions,
    buildings,
    bases: [
      {
        id: 'base_1',
        name: 'Precinct Zero',
        buildingId: 'b_hq',
        facilities: [
          { id: 'fac_1', type: 'access_lift', gx: 3, gy: 3, hoursRemaining: 0 },
          { id: 'fac_2', type: 'living_quarters', gx: 2, gy: 3, hoursRemaining: 0 },
          { id: 'fac_3', type: 'living_quarters', gx: 4, gy: 3, hoursRemaining: 0 },
          { id: 'fac_4', type: 'vehicle_hangar', gx: 3, gy: 2, hoursRemaining: 0 },
          { id: 'fac_5', type: 'general_stores', gx: 2, gy: 2, hoursRemaining: 0 },
          { id: 'fac_6', type: 'biochem_lab', gx: 4, gy: 2, hoursRemaining: 0 },
          { id: 'fac_7', type: 'quantum_workshop', gx: 3, gy: 4, hoursRemaining: 0 },
          { id: 'fac_8', type: 'manufacturing_bay', gx: 2, gy: 4, hoursRemaining: 0 },
          { id: 'fac_9', type: 'medical_bay', gx: 4, gy: 4, hoursRemaining: 0 },
        ],
      },
    ],
    selectedBaseId: 'base_1',
    vehicles: initialVehicles,
    voidVessels: initialVessels,
    rifts: initialRifts,
    cityProjectiles: [],
    traffic: makeInitialTraffic(),
    operatives,
    supportStaff: [
      { id: 'sci_1', name: 'Dr. Clara Vance', role: 'scientist', skill: 34, salary: 2400, baseId: 'base_1' },
      { id: 'sci_2', name: 'Dr. Julian Reyes', role: 'scientist', skill: 32, salary: 2400, baseId: 'base_1' },
      { id: 'sci_3', name: 'Dr. Olena Novak', role: 'scientist', skill: 35, salary: 2500, baseId: 'base_1' },
      { id: 'sci_4', name: 'Dr. Idris Bello', role: 'scientist', skill: 31, salary: 2300, baseId: 'base_1' },
      { id: 'eng_1', name: 'Marek Kowalski', role: 'engineer', skill: 35, salary: 2300, baseId: 'base_1' },
      { id: 'eng_2', name: 'Sienna Park', role: 'engineer', skill: 34, salary: 2300, baseId: 'base_1' },
      { id: 'eng_3', name: 'Gideon Ross', role: 'engineer', skill: 32, salary: 2200, baseId: 'base_1' },
      { id: 'eng_4', name: 'Amina Farouk', role: 'engineer', skill: 36, salary: 2400, baseId: 'base_1' },
    ],
    recruitPool: makeRecruitPool(),
    inventory: {
      m40_pulse: 4,
      autocannon: 1,
      gauss_sniper: 1,
      heavy_revolver: 4,
      stun_pistol: 2,
      medikit: 3,
      frag_grenade: 8,
      smoke_grenade: 6,
      stun_grenade: 4,
      trench_kevlar: 3,
      riot_carapace: 1,
      rift_alloy: 2,
      rift_specimen: 1,
    },
    research,
    manufacturing: [],
    alerts: initialAlerts,
    logs: [
      {
        id: 'log_1',
        timestamp: 'Day 1 · 21:00',
        message: 'Aegis Bureau active in Precinct Zero. Dimensional Rift detected over East Dome.',
        tone: 'warning',
      },
      {
        id: 'log_2',
        timestamp: 'Day 1 · 21:00',
        message: 'Infiltration alert in Sector 4 Rain Tenements. Brimstone-01 squad ready for deployment.',
        tone: 'info',
      },
    ],
    discoveredIntel: ['intel_dome_nine', 'intel_rifts', 'intel_mind_leech', 'intel_order_veil', 'intel_tactical_modes'],
    lastWeeklyReport: null,
    pendingMission: null,
    riftGatesDestroyed: 0,
    missionsWon: 0,
    vesselsDestroyed: 0,
    campaignOutcome: 'ongoing',
  };
}

export function appendLog(
  state: CampaignState,
  message: string,
  tone: CityLogEntry['tone'] = 'info'
): void {
  state.logs.unshift({
    id: nextId('log'),
    timestamp: formatGameClock(state.day, state.hour),
    message,
    tone,
  });
  if (state.logs.length > 40) {
    state.logs.length = 40;
  }
}

export function getFactionPriceMultiplier(state: CampaignState, factionId?: FactionId): number {
  if (!factionId || !state.factions[factionId]) return 1;
  const rel = state.factions[factionId].relation;
  if (rel >= 60) return 0.85;
  if (rel >= 20) return 0.95;
  if (rel <= -40) return 1.35;
  if (rel < 0) return 1.15;
  return 1.0;
}

export function computeBaseCapacities(state: CampaignState, baseId: string) {
  const base = state.bases.find((b) => b.id === baseId);
  if (!base) {
    return {
      staffCap: 0,
      hangarCap: 0,
      bioLabs: 0,
      techLabs: 0,
      workshopSeats: 0,
      medBays: 0,
      trainingCount: 0,
      containmentCount: 0,
      securityScore: 0,
    };
  }
  let staffCap = 0;
  let hangarCap = 0;
  let bioLabs = 0;
  let techLabs = 0;
  let workshopSeats = 0;
  let medBays = 0;
  let trainingCount = 0;
  let containmentCount = 0;
  let securityScore = 0;

  for (const f of base.facilities) {
    if (f.hoursRemaining > 0) continue;
    switch (f.type) {
      case 'living_quarters':
        staffCap += 10;
        break;
      case 'vehicle_hangar':
        hangarCap += 2;
        break;
      case 'biochem_lab':
        bioLabs += 6;
        break;
      case 'quantum_workshop':
        techLabs += 6;
        break;
      case 'manufacturing_bay':
        workshopSeats += 6;
        break;
      case 'medical_bay':
        medBays += 1;
        break;
      case 'training_arena':
        trainingCount += 1;
        break;
      case 'containment_vault':
        containmentCount += 1;
        break;
      case 'security_station':
        securityScore += 25;
        break;
      default:
        break;
    }
  }
  return {
    staffCap,
    hangarCap,
    bioLabs,
    techLabs,
    workshopSeats,
    medBays,
    trainingCount,
    containmentCount,
    securityScore,
  };
}

export function getTotalStaffCapacity(state: CampaignState): number {
  return state.bases.reduce((sum, b) => sum + computeBaseCapacities(state, b.id).staffCap, 0);
}

export function getTotalHangarCapacity(state: CampaignState): number {
  return state.bases.reduce((sum, b) => sum + computeBaseCapacities(state, b.id).hangarCap, 0);
}

export function computeWeeklyProjection(state: CampaignState) {
  let councilFunding = 0;
  for (const fac of Object.values(state.factions)) {
    if (fac.fundingContribution <= 0) continue;
    const mult = Math.max(0.25, 1 + fac.relation / 140);
    councilFunding += Math.round(fac.fundingContribution * mult);
  }
  const facilityUpkeep = state.bases.reduce(
    (sum, b) =>
      sum + b.facilities.reduce((fSum, f) => fSum + (FACILITIES[f.type]?.upkeep ?? 0), 0),
    0
  );
  const staffSalaries =
    state.operatives
      .filter((o) => o.status !== 'kia')
      .reduce((sum, o) => sum + o.salary, 0) +
    state.supportStaff.reduce((sum, s) => sum + s.salary, 0);
  return {
    councilFunding,
    facilityUpkeep,
    staffSalaries,
    netChange: councilFunding - facilityUpkeep - staffSalaries,
  };
}

export function checkCampaignOutcome(state: CampaignState): void {
  if (state.campaignOutcome !== 'ongoing') return;
  const nexus = state.buildings.find((b) => b.id === 'r_nexus');
  const destroyedRiftStructures = state.buildings.filter(
    (b) => b.layer === 'rift' && b.destroyed
  ).length;
  if ((nexus && nexus.destroyed) || destroyedRiftStructures >= 3) {
    state.campaignOutcome = 'victory';
    appendLog(state, 'The Rift Nexus has collapsed! Dome Nine is saved.', 'success');
    return;
  }

  const council = state.factions.civic_council;
  const livingOperatives = state.operatives.filter((o) => o.status !== 'kia').length;
  const cityDestroyedCount = state.buildings.filter(
    (b) => b.layer === 'dome' && b.destroyed
  ).length;
  if (council.relation <= -90 || state.credits < -40000 || cityDestroyedCount >= 6 || (livingOperatives === 0 && state.credits < 2000)) {
    state.campaignOutcome = 'defeat';
    state.defeatReason =
      council.relation <= -90
        ? 'The Civic Council dissolved the Aegis Bureau due to catastrophic disapproval.'
        : state.credits < -40000
        ? 'Aegis Bureau collapsed into insolvency.'
        : cityDestroyedCount >= 6
        ? 'Dome Nine suffered irreversible structural collapse under Rift bombardment.'
        : 'All Aegis field personnel were lost with insufficient funds to recruit replacements.';
    appendLog(state, `Campaign Lost: ${state.defeatReason}`, 'danger');
  }
}

export function adjustFactionRelation(state: CampaignState, factionId: FactionId, delta: number): void {
  const f = state.factions[factionId];
  if (!f || factionId === 'aegis') return;
  f.relation = Math.max(-100, Math.min(100, f.relation + delta));
  f.hostileToPlayer = f.relation <= -60;
}

export function spawnVoidWave(state: CampaignState): void {
  const riftX = 5 + ((state.day * 7 + Math.floor(state.hour * 3)) % 22);
  const riftY = 3 + ((state.day * 5 + Math.floor(state.hour * 2)) % 14);
  const riftId = nextId('rift');
  state.rifts.push({
    id: riftId,
    x: riftX,
    y: riftY,
    radius: 1.5,
    ttlHours: 10,
    pulsePhase: 0,
  });

  const domeTargets = state.buildings.filter(
    (b) => b.layer === 'dome' && !b.destroyed && b.id !== 'b_hq'
  );
  const target = domeTargets[(state.day + state.voidVessels.length) % domeTargets.length];

  const tier = state.week;
  const classId: VoidVessel['classId'] =
    tier >= 3 && state.voidVessels.length % 2 === 0
      ? 'siege_saucer'
      : tier >= 2
      ? 'rift_harvester'
      : 'void_dart';

  const specs: Record<
    VoidVessel['classId'],
    { name: string; hull: number; shield: number; speed: number; fire: number; payload: number; color: string }
  > = {
    void_dart: { name: 'Void Dart', hull: 75, shield: 35, speed: 2.7, fire: 10, payload: 20, color: '#2DD4BF' },
    rift_harvester: { name: 'Rift Harvester', hull: 120, shield: 65, speed: 2.1, fire: 16, payload: 35, color: '#38BDF8' },
    siege_saucer: { name: 'Siege Saucer', hull: 190, shield: 110, speed: 1.8, fire: 24, payload: 45, color: '#F97316' },
    dreadnought: { name: 'Void Dreadnought', hull: 290, shield: 170, speed: 1.4, fire: 34, payload: 60, color: '#EF4444' },
  };
  const sp = specs[classId];

  state.voidVessels.push({
    id: nextId('vv'),
    classId,
    name: `${sp.name} #${state.vesselsDestroyed + state.voidVessels.length + 1}`,
    layer: 'dome',
    x: riftX,
    y: riftY,
    vx: 0,
    vy: 0,
    hull: sp.hull,
    maxHull: sp.hull,
    shield: sp.shield,
    maxShield: sp.shield,
    speed: sp.speed,
    firepower: sp.fire,
    fireCooldown: 1.0,
    targetBuildingId: target?.id,
    infiltrationPayload: sp.payload,
    state: 'raiding',
    color: sp.color,
  });

  appendLog(
    state,
    `Dimensional Rift opened! ${sp.name} heading toward ${target?.name ?? 'Central Dome'}.`,
    'danger'
  );
}

/**
 * Pure simulation tick for Dome Nine cityscape.
 * Advances clock, traffic, vehicles, Void Vessels, dogfights, research, construction, healing & funding.
 */
export function tickCitySimulation(
  prevState: CampaignState,
  realDtSeconds: number
): { state: CampaignState; events: string[] } {
  const events: string[] = [];
  if (prevState.timeSpeed === 0 || prevState.campaignOutcome !== 'ongoing') {
    return { state: prevState, events };
  }

  const clampedDt = Math.min(realDtSeconds, 0.05);
  const simSpeedMult = prevState.timeSpeed === 1 ? 1 : prevState.timeSpeed === 2 ? 2.2 : prevState.timeSpeed === 4 ? 4.5 : 8.5;
  const simDt = clampedDt * simSpeedMult;
  // 1 sim second = 0.06 in-game hours (so at 1x, 1 hour takes ~16s; at 6x, 1 hour takes ~2s)
  const deltaHours = simDt * 0.06;

  // Clone top-level mutable arrays/objects cleanly
  const state: CampaignState = {
    ...prevState,
    factions: Object.fromEntries(
      Object.entries(prevState.factions).map(([k, v]) => [k, { ...v }])
    ) as Record<FactionId, FactionState>,
    buildings: prevState.buildings.map((b) => ({ ...b })),
    bases: prevState.bases.map((b) => ({
      ...b,
      facilities: b.facilities.map((f) => ({ ...f })),
    })),
    vehicles: prevState.vehicles.map((v) => ({ ...v, crewIds: [...v.crewIds] })),
    voidVessels: prevState.voidVessels.map((vv) => ({ ...vv })),
    rifts: prevState.rifts.map((r) => ({ ...r })),
    cityProjectiles: prevState.cityProjectiles.map((p) => ({ ...p })),
    traffic: prevState.traffic.map((t) => ({ ...t })),
    operatives: prevState.operatives.map((o) => ({ ...o })),
    research: Object.fromEntries(
      Object.entries(prevState.research).map(([k, v]) => [k, { ...v }])
    ),
    manufacturing: prevState.manufacturing.map((m) => ({ ...m })),
    inventory: { ...prevState.inventory },
    alerts: prevState.alerts.map((a) => ({ ...a })),
    logs: [...prevState.logs],
    discoveredIntel: [...prevState.discoveredIntel],
  };

  // 1. Advance Game Clock
  const prevDay = state.day;
  const prevHourFloor = Math.floor(state.hour);
  state.hour += deltaHours;
  if (state.hour >= 24) {
    state.hour -= 24;
    state.day += 1;
  }
  const newHourFloor = Math.floor(state.hour);
  const hourPassed = newHourFloor !== prevHourFloor || state.day !== prevDay;

  // Weekly funding report every 7 days
  if (state.day !== prevDay && state.day % 7 === 1) {
    state.week += 1;
    const proj = computeWeeklyProjection(state);
    state.credits += proj.netChange;
    const avgApproval = Math.round(
      Object.values(state.factions)
        .filter((f) => f.id !== 'aegis' && f.id !== 'order_veil')
        .reduce((s, f) => s + f.relation, 0) / 8
    );
    state.lastWeeklyReport = {
      week: state.week - 1,
      councilFunding: proj.councilFunding,
      facilityUpkeep: proj.facilityUpkeep,
      staffSalaries: proj.staffSalaries,
      netChange: proj.netChange,
      alienActivityScore: state.voidVessels.length * 15 + state.alerts.length * 10,
      cityApproval: avgApproval,
    };
    appendLog(
      state,
      `Week ${state.week - 1} Treasury Report: Net ${proj.netChange >= 0 ? '+' : ''}$${proj.netChange.toLocaleString()}.`,
      proj.netChange >= 0 ? 'success' : 'warning'
    );
    events.push('weekly_report');
  }

  // Periodic Rift Spawn every ~18 in-game hours if fewer than 3 active Void Vessels
  if (hourPassed && (state.day * 24 + newHourFloor) % 14 === 0) {
    const activeAir = state.voidVessels.filter((v) => v.state !== 'crashed');
    if (activeAir.length < 3) {
      spawnVoidWave(state);
      events.push('rift_spawn');
    }
  }

  // 2. Ambient City Traffic
  for (const t of state.traffic) {
    t.x += t.vx * simDt * 0.45;
    t.y += t.vy * simDt * 0.45;
    if (t.x < 0.5) t.x = 31.5;
    if (t.x > 31.5) t.x = 0.5;
    if (t.y < 0.5) t.y = 19.5;
    if (t.y > 19.5) t.y = 0.5;
  }

  // 3. Dimensional Rifts animation & TTL
  for (let i = state.rifts.length - 1; i >= 0; i--) {
    const r = state.rifts[i];
    r.pulsePhase += clampedDt * 3.5;
    r.ttlHours -= deltaHours;
    if (r.ttlHours <= 0) {
      state.rifts.splice(i, 1);
    }
  }

  // 4. Advance City Projectiles
  for (let i = state.cityProjectiles.length - 1; i >= 0; i--) {
    const p = state.cityProjectiles[i];
    p.progress += clampedDt * 4.2;
    if (p.progress >= 1) {
      state.cityProjectiles.splice(i, 1);
    }
  }

  // 5. Move & Update Void Vessels
  for (let i = state.voidVessels.length - 1; i >= 0; i--) {
    const vv = state.voidVessels[i];
    if (vv.state === 'crashed') continue;

    vv.fireCooldown = Math.max(0, vv.fireCooldown - simDt);
    // Slight shield regen
    vv.shield = Math.min(vv.maxShield, vv.shield + simDt * 0.8);

    if (vv.state === 'raiding' && vv.targetBuildingId) {
      const b = state.buildings.find((bld) => bld.id === vv.targetBuildingId);
      if (b && !b.destroyed) {
        const tx = b.x + b.w / 2;
        const ty = b.y + b.h / 2;
        const dx = tx - vv.x;
        const dy = ty - vv.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.7) {
          vv.vx = (dx / dist) * vv.speed;
          vv.vy = (dy / dist) * vv.speed;
          vv.x += vv.vx * simDt * 0.5;
          vv.y += vv.vy * simDt * 0.5;
        } else {
          // Drop infiltration payload!
          b.infiltration = Math.min(100, b.infiltration + vv.infiltrationPayload);
          b.integrity = Math.max(15, b.integrity - 8);
          if (b.factionId !== 'rift' && b.factionId !== 'aegis') {
            adjustFactionRelation(state, b.factionId, -4);
          }
          // Create alert if not already present
          if (!state.alerts.some((a) => a.buildingId === b.id)) {
            state.alerts.unshift({
              id: nextId('alert'),
              title: `Infiltration: ${b.name}`,
              kind: 'infiltration',
              buildingId: b.id,
              layer: 'dome',
              threatLevel: Math.min(5, Math.max(1, Math.ceil(b.infiltration / 22))) as 1 | 2 | 3 | 4 | 5,
              description: `${vv.name} dropped breach organisms into ${b.name}. Deploy a squad to clear the sector.`,
              createdAtHours: state.day * 24 + state.hour,
            });
          }
          appendLog(state, `${vv.name} infiltrated ${b.name}!`, 'danger');
          vv.state = 'escaping';
        }
      } else {
        vv.state = 'escaping';
      }
    } else if (vv.state === 'escaping') {
      // Head toward nearest open rift or edge of map
      const tx = state.rifts[0]?.x ?? 30;
      const ty = state.rifts[0]?.y ?? 2;
      const dx = tx - vv.x;
      const dy = ty - vv.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.8) {
        vv.vx = (dx / dist) * vv.speed * 1.1;
        vv.vy = (dy / dist) * vv.speed * 1.1;
        vv.x += vv.vx * simDt * 0.5;
        vv.y += vv.vy * simDt * 0.5;
      } else {
        state.voidVessels.splice(i, 1);
        continue;
      }
    }
  }

  // 6. Move Player Vehicles & Resolve Real-Time City Interception Combat
  for (const veh of state.vehicles) {
    veh.fireCooldown = Math.max(0, veh.fireCooldown - simDt);

    const homeBase = state.bases.find((b) => b.id === veh.baseId) ?? state.bases[0];
    const homeBuilding = state.buildings.find((b) => b.id === homeBase?.buildingId) ?? state.buildings[0];
    const homeX = homeBuilding.x + homeBuilding.w / 2;
    const homeY = homeBuilding.y + homeBuilding.h / 2;

    if (veh.status === 'docked') {
      // Repair & recharge shields in Hangar
      veh.hull = Math.min(veh.maxHull, veh.hull + deltaHours * 16);
      veh.shield = Math.min(veh.maxShield, veh.shield + deltaHours * 30);
      veh.x = homeX;
      veh.y = homeY;
      continue;
    }

    // Passive shield recharge in flight
    veh.shield = Math.min(veh.maxShield, veh.shield + simDt * 1.4);

    // Auto-acquire hostile Void Vessels if patrolling & stance is not evasive
    if (veh.status === 'patrol' && veh.stance !== 'evasive') {
      const nearbyHostile = state.voidVessels.find(
        (vv) => vv.layer === veh.layer && vv.state !== 'crashed' && Math.hypot(vv.x - veh.x, vv.y - veh.y) < 10
      );
      if (nearbyHostile) {
        veh.status = 'intercepting';
        veh.targetVesselId = nearbyHostile.id;
      }
    }

    // Intercepting a Void Vessel
    if (veh.status === 'intercepting') {
      const target = state.voidVessels.find(
        (vv) => vv.id === veh.targetVesselId && vv.state !== 'crashed' && vv.layer === veh.layer
      );
      if (!target) {
        veh.status = 'patrol';
        veh.targetVesselId = undefined;
      } else {
        const dx = target.x - veh.x;
        const dy = target.y - veh.y;
        const dist = Math.hypot(dx, dy);
        const preferredRange = veh.stance === 'aggressive' ? 1.8 : veh.stance === 'defensive' ? 4.2 : 3.0;
        if (dist > preferredRange) {
          veh.vx = (dx / dist) * veh.speed;
          veh.vy = (dy / dist) * veh.speed;
          veh.x += veh.vx * simDt * 0.55;
          veh.y += veh.vy * simDt * 0.55;
        } else {
          // Orbit target during dogfight
          const perpX = -dy / Math.max(0.1, dist);
          const perpY = dx / Math.max(0.1, dist);
          veh.vx = perpX * veh.speed * 0.7;
          veh.vy = perpY * veh.speed * 0.7;
          veh.x = Math.max(1, Math.min(31, veh.x + veh.vx * simDt * 0.45));
          veh.y = Math.max(1, Math.min(19, veh.y + veh.vy * simDt * 0.45));
        }

        // Fire weapons if in engagement range
        if (dist < 6.0 && veh.fireCooldown <= 0) {
          const weapon = ITEMS[veh.weaponId];
          const dmg = (weapon?.firePower ?? 16) * (veh.stance === 'aggressive' ? 1.2 : 1.0);
          veh.fireCooldown = veh.stance === 'aggressive' ? 0.85 : 1.2;

          state.cityProjectiles.push({
            id: nextId('cp'),
            layer: veh.layer,
            x: veh.x,
            y: veh.y,
            tx: target.x,
            ty: target.y,
            progress: 0,
            color: weapon?.color ?? '#F59E0B',
            fromPlayer: true,
          });
          events.push('air_laser');

          // Apply damage to Void Vessel
          if (target.shield > 0) {
            const absorbed = Math.min(target.shield, dmg);
            target.shield -= absorbed;
            target.hull -= dmg - absorbed;
          } else {
            target.hull -= dmg;
          }

          if (target.hull <= 0) {
            target.hull = 0;
            target.state = 'crashed';
            state.vesselsDestroyed += 1;
            state.score += 180;
            state.credits += 4500;
            state.inventory.rift_alloy = (state.inventory.rift_alloy ?? 0) + 1;
            adjustFactionRelation(state, 'civic_council', 5);
            adjustFactionRelation(state, 'solstice_media', 4);
            appendLog(
              state,
              `${veh.name} shot down ${target.name}! Crash site marked for squad recovery.`,
              'success'
            );
            state.alerts.unshift({
              id: nextId('alert'),
              title: `Crash Site: ${target.name}`,
              kind: 'crash_site',
              vesselId: target.id,
              layer: target.layer,
              threatLevel: target.classId === 'siege_saucer' ? 3 : 2,
              description: `Downed ${target.name} smoking in the rain. Deploy an armored squad to secure Rift Alloy and specimens.`,
              createdAtHours: state.day * 24 + state.hour,
            });
            events.push('vessel_down');
            veh.status = 'patrol';
            veh.targetVesselId = undefined;
          }
        }

        // Void Vessel fires back!
        if (target.state !== 'crashed' && dist < 5.5 && target.fireCooldown <= 0) {
          target.fireCooldown = 1.6;
          const enemyDmg = target.firepower * (veh.stance === 'evasive' ? 0.55 : 1.0);
          state.cityProjectiles.push({
            id: nextId('cp'),
            layer: veh.layer,
            x: target.x,
            y: target.y,
            tx: veh.x,
            ty: veh.y,
            progress: 0,
            color: '#2DD4BF',
            fromPlayer: false,
          });

          if (veh.shield > 0) {
            const absorbed = Math.min(veh.shield, enemyDmg);
            veh.shield -= absorbed;
            veh.hull -= enemyDmg - absorbed;
          } else {
            veh.hull -= enemyDmg;
          }

          if (veh.hull <= veh.maxHull * 0.28) {
            veh.status = 'returning';
            veh.targetVesselId = undefined;
            appendLog(state, `${veh.name} took heavy fire and is returning to Precinct hangar.`, 'warning');
          }
        }
      }
    } else if (veh.status === 'deploying' && veh.targetBuildingId) {
      const b = state.buildings.find((bld) => bld.id === veh.targetBuildingId);
      if (!b) {
        veh.status = 'returning';
      } else {
        const tx = b.x + b.w / 2;
        const ty = b.y + b.h / 2;
        const dx = tx - veh.x;
        const dy = ty - veh.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.65) {
          veh.vx = (dx / dist) * veh.speed;
          veh.vy = (dy / dist) * veh.speed;
          veh.x += veh.vx * simDt * 0.55;
          veh.y += veh.vy * simDt * 0.55;
        } else {
          // Arrived at target building! Trigger tactical mission alert if not already pending
          veh.status = 'returning';
          const existingAlert = state.alerts.find((a) => a.buildingId === b.id);
          const mission: MissionAlert = existingAlert ?? {
            id: nextId('mission'),
            title: `${b.layer === 'rift' ? 'Rift Assault' : 'Sector Sweep'}: ${b.name}`,
            kind: b.layer === 'rift' ? 'rift_assault' : b.factionId === 'order_veil' ? 'cult_raid' : 'infiltration',
            buildingId: b.id,
            layer: b.layer,
            threatLevel: b.layer === 'rift' ? 4 : Math.max(1, Math.min(4, Math.ceil(b.infiltration / 25))) as 1 | 2 | 3 | 4 | 5,
            description: `${veh.name} has reached ${b.name}. Ready to deploy squad.`,
            createdAtHours: state.day * 24 + state.hour,
          };
          state.pendingMission = mission;
          state.timeSpeed = 0; // Auto-pause on mission arrival!
          events.push('mission_arrived');
        }
      }
    } else if (veh.status === 'returning') {
      const dx = homeX - veh.x;
      const dy = homeY - veh.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.5) {
        veh.vx = (dx / dist) * veh.speed;
        veh.vy = (dy / dist) * veh.speed;
        veh.x += veh.vx * simDt * 0.55;
        veh.y += veh.vy * simDt * 0.55;
      } else {
        veh.status = 'docked';
        veh.layer = 'dome';
        veh.x = homeX;
        veh.y = homeY;
      }
    } else if (veh.status === 'patrol') {
      const tx = veh.targetX ?? 16;
      const ty = veh.targetY ?? 10;
      const dx = tx - veh.x;
      const dy = ty - veh.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.7) {
        veh.vx = (dx / dist) * veh.speed * 0.75;
        veh.vy = (dy / dist) * veh.speed * 0.75;
        veh.x += veh.vx * simDt * 0.5;
        veh.y += veh.vy * simDt * 0.5;
      } else {
        // Pick next city patrol waypoint
        const waypoints = [
          { x: 6, y: 6 },
          { x: 24, y: 5 },
          { x: 25, y: 15 },
          { x: 7, y: 15 },
          { x: 16, y: 10 },
        ];
        const nextWp = waypoints[(Math.floor(state.hour * 2) + veh.id.length) % waypoints.length];
        veh.targetX = nextWp.x;
        veh.targetY = nextWp.y;
      }
    }
  }

  // 7. Facility Construction, Healing, Training
  for (const base of state.bases) {
    const caps = computeBaseCapacities(state, base.id);
    for (const fac of base.facilities) {
      if (fac.hoursRemaining > 0) {
        fac.hoursRemaining = Math.max(0, fac.hoursRemaining - deltaHours);
        if (fac.hoursRemaining === 0) {
          appendLog(
            state,
            `${FACILITIES[fac.type].name} completed at ${base.name}.`,
            'success'
          );
        }
      }
    }
    // Heal wounded operatives
    const healRate = (caps.medBays > 0 ? 2.4 : 0.9) * deltaHours;
    for (const op of state.operatives) {
      if (op.status === 'wounded') {
        op.hp = Math.min(op.maxHp, op.hp + healRate);
        if (op.hp >= op.maxHp) {
          op.hp = op.maxHp;
          op.status = 'ready';
          appendLog(state, `${op.name} (${op.callsign}) cleared for active duty.`, 'info');
        }
      } else if (op.status === 'ready' && caps.trainingCount > 0 && hourPassed && newHourFloor % 8 === 0) {
        op.accuracy = Math.min(95, op.accuracy + 1);
        op.reactions = Math.min(95, op.reactions + 1);
      }
    }
  }

  // 8. Research Progression
  for (const def of RESEARCH_TREE) {
    const prog = state.research[def.id];
    if (!prog || prog.completed || prog.assignedScientists <= 0) continue;
    const prereqsMet = def.prereqs.every((p) => state.research[p]?.completed);
    if (!prereqsMet) continue;
    const speedBonus = prog.assignedScientists * 1.15;
    prog.hoursDone += deltaHours * speedBonus;
    if (prog.hoursDone >= def.hoursRequired) {
      prog.hoursDone = def.hoursRequired;
      prog.completed = true;
      prog.assignedScientists = 0;
      state.score += 250;
      appendLog(state, `Research Complete: ${def.name} — ${def.unlocksText}`, 'success');
      events.push('research_done');
    }
  }

  // 9. Manufacturing Progression
  for (let i = state.manufacturing.length - 1; i >= 0; i--) {
    const order = state.manufacturing[i];
    if (order.assignedEngineers <= 0) continue;
    const bp = MANUFACTURING_BLUEPRINTS.find((b) => b.id === order.blueprintId);
    if (!bp) continue;
    order.hoursDone += deltaHours * order.assignedEngineers * 1.1;
    if (order.hoursDone >= bp.hoursRequired) {
      order.hoursDone -= bp.hoursRequired;
      order.quantity -= 1;
      if (bp.itemId) {
        state.inventory[bp.itemId] = (state.inventory[bp.itemId] ?? 0) + 1;
      } else if (bp.vehicleHullId) {
        const hull = VEHICLE_HULLS[bp.vehicleHullId];
        const base = state.bases[0];
        const bld = state.buildings.find((b) => b.id === base.buildingId)!;
        state.vehicles.push({
          id: nextId('veh'),
          name: `${hull.name.split(' ')[0]}-${state.vehicles.length + 1}`,
          hullId: hull.id,
          baseId: base.id,
          layer: 'dome',
          x: bld.x + bld.w / 2,
          y: bld.y + bld.h / 2,
          vx: 0,
          vy: 0,
          hull: hull.maxHull,
          maxHull: hull.maxHull,
          shield: hull.maxShield,
          maxShield: hull.maxShield,
          speed: hull.speed,
          weaponId: hull.defaultWeaponId,
          engineId: hull.defaultEngineId,
          shieldModuleId: hull.defaultShieldId,
          stance: 'standard',
          altitude: 'high',
          status: 'docked',
          fireCooldown: 0,
          crewIds: [],
        });
      }
      appendLog(state, `Manufacturing finished: ${bp.name} delivered to Precinct Zero.`, 'success');
      if (order.quantity <= 0) {
        state.manufacturing.splice(i, 1);
      }
    }
  }

  checkCampaignOutcome(state);
  return { state, events };
}

// ============================================================
// MANAGEMENT ACTIONS (PURE IMMUTABLE UPDATES)
// ============================================================

export function buildFacility(
  state: CampaignState,
  baseId: string,
  gx: number,
  gy: number,
  type: FacilityTypeId
): { state: CampaignState; error?: string } {
  const def = FACILITIES[type];
  if (!def) return { state, error: 'Unknown facility type.' };
  if (state.credits < def.cost) return { state, error: 'Insufficient credits.' };
  const baseIdx = state.bases.findIndex((b) => b.id === baseId);
  if (baseIdx === -1) return { state, error: 'Base not found.' };
  const base = state.bases[baseIdx];
  if (base.facilities.some((f) => f.gx === gx && f.gy === gy)) {
    return { state, error: 'Grid slot is already occupied.' };
  }
  const nextBases = state.bases.map((b, idx) =>
    idx === baseIdx
      ? {
          ...b,
          facilities: [
            ...b.facilities,
            { id: nextId('fac'), type, gx, gy, hoursRemaining: def.buildHours },
          ],
        }
      : b
  );
  const next: CampaignState = {
    ...state,
    credits: state.credits - def.cost,
    bases: nextBases,
    logs: [...state.logs],
  };
  appendLog(next, `Started construction: ${def.name} at ${base.name} (-$${def.cost.toLocaleString()}).`, 'info');
  return { state: next };
}

export function demolishFacility(
  state: CampaignState,
  baseId: string,
  facilityId: string
): { state: CampaignState; error?: string } {
  const baseIdx = state.bases.findIndex((b) => b.id === baseId);
  if (baseIdx === -1) return { state, error: 'Base not found.' };
  const base = state.bases[baseIdx];
  const target = base.facilities.find((f) => f.id === facilityId);
  if (!target) return { state, error: 'Facility not found.' };
  if (target.type === 'access_lift') {
    return { state, error: 'Cannot demolish the Access Lift.' };
  }
  const refund = Math.round(FACILITIES[target.type].cost * 0.35);
  const nextBases = state.bases.map((b, idx) =>
    idx === baseIdx
      ? { ...b, facilities: b.facilities.filter((f) => f.id !== facilityId) }
      : b
  );
  const next: CampaignState = {
    ...state,
    credits: state.credits + refund,
    bases: nextBases,
    logs: [...state.logs],
  };
  appendLog(next, `Demolished ${FACILITIES[target.type].name} (+$${refund.toLocaleString()} salvage).`, 'info');
  return { state: next };
}

export function purchaseBase(
  state: CampaignState,
  buildingId: string
): { state: CampaignState; error?: string } {
  const b = state.buildings.find((bld) => bld.id === buildingId);
  if (!b || !b.purchaseCost || b.baseId) return { state, error: 'Building cannot be purchased.' };
  if (state.credits < b.purchaseCost) return { state, error: 'Insufficient credits.' };
  const newBaseId = nextId('base');
  const next: CampaignState = {
    ...state,
    credits: state.credits - b.purchaseCost,
    buildings: state.buildings.map((bld) =>
      bld.id === buildingId ? { ...bld, factionId: 'aegis', baseId: newBaseId } : bld
    ),
    bases: [
      ...state.bases,
      {
        id: newBaseId,
        name: `Precinct ${state.bases.length + 1} (${b.name.split(' ')[0]})`,
        buildingId: b.id,
        facilities: [
          { id: nextId('fac'), type: 'access_lift', gx: 3, gy: 3, hoursRemaining: 0 },
          { id: nextId('fac'), type: 'living_quarters', gx: 2, gy: 3, hoursRemaining: 0 },
        ],
      },
    ],
    selectedBaseId: newBaseId,
    logs: [...state.logs],
  };
  appendLog(next, `Established new Aegis precinct inside ${b.name}!`, 'success');
  return { state: next };
}

export function buyMarketItem(
  state: CampaignState,
  itemId: string,
  qty = 1
): { state: CampaignState; error?: string } {
  const def = ITEMS[itemId];
  if (!def || def.price <= 0) return { state, error: 'Item unavailable for purchase.' };
  if (def.requiresResearch && !state.research[def.requiresResearch]?.completed) {
    return { state, error: 'Requires completed research first.' };
  }
  const unitPrice = Math.round(def.price * getFactionPriceMultiplier(state, def.manufacturerFaction));
  const totalCost = unitPrice * qty;
  if (state.credits < totalCost) return { state, error: 'Insufficient credits.' };
  const next: CampaignState = {
    ...state,
    credits: state.credits - totalCost,
    inventory: {
      ...state.inventory,
      [itemId]: (state.inventory[itemId] ?? 0) + qty,
    },
    logs: [...state.logs],
  };
  appendLog(next, `Purchased ${qty}x ${def.name} for $${totalCost.toLocaleString()}.`, 'info');
  return { state: next };
}

export function sellMarketItem(
  state: CampaignState,
  itemId: string,
  qty = 1
): { state: CampaignState; error?: string } {
  const def = ITEMS[itemId];
  const owned = state.inventory[itemId] ?? 0;
  if (!def || owned < qty) return { state, error: 'Not enough stock in armory.' };
  const gain = def.sellPrice * qty;
  const next: CampaignState = {
    ...state,
    credits: state.credits + gain,
    inventory: {
      ...state.inventory,
      [itemId]: owned - qty,
    },
    logs: [...state.logs],
  };
  appendLog(next, `Sold ${qty}x ${def.name} for +$${gain.toLocaleString()}.`, 'success');
  return { state: next };
}

export function buyVehicle(
  state: CampaignState,
  hullId: string
): { state: CampaignState; error?: string } {
  const hull = VEHICLE_HULLS[hullId];
  if (!hull) return { state, error: 'Unknown craft.' };
  if (hull.requiresResearch && !state.research[hull.requiresResearch]?.completed) {
    return { state, error: 'Research required before acquiring this hull.' };
  }
  if (state.credits < hull.price) return { state, error: 'Insufficient credits.' };
  if (state.vehicles.length >= getTotalHangarCapacity(state)) {
    return { state, error: 'No free Hangar slots. Build another Vehicle Hangar.' };
  }
  const base = state.bases[0];
  const bld = state.buildings.find((b) => b.id === base.buildingId)!;
  const newVehicle: PlayerVehicle = {
    id: nextId('veh'),
    name: `${hull.name.split(' ')[0]}-0${state.vehicles.length + 1}`,
    hullId: hull.id,
    baseId: base.id,
    layer: 'dome',
    x: bld.x + bld.w / 2,
    y: bld.y + bld.h / 2,
    vx: 0,
    vy: 0,
    hull: hull.maxHull,
    maxHull: hull.maxHull,
    shield: hull.maxShield,
    maxShield: hull.maxShield,
    speed: hull.speed,
    weaponId: hull.defaultWeaponId,
    engineId: hull.defaultEngineId,
    shieldModuleId: hull.defaultShieldId,
    stance: 'standard',
    altitude: hull.role === 'transport' ? 'low' : 'medium',
    status: 'docked',
    fireCooldown: 0,
    crewIds: [],
  };
  const next: CampaignState = {
    ...state,
    credits: state.credits - hull.price,
    vehicles: [...state.vehicles, newVehicle],
    logs: [...state.logs],
  };
  appendLog(next, `Commissioned ${newVehicle.name} (${hull.name}) into hangar.`, 'success');
  return { state: next };
}

export function refitVehicle(
  state: CampaignState,
  vehicleId: string,
  slot: 'weapon' | 'engine' | 'shield',
  moduleId: string
): { state: CampaignState; error?: string } {
  const item = ITEMS[moduleId];
  if (!item) return { state, error: 'Unknown module.' };
  if ((state.inventory[moduleId] ?? 0) <= 0) return { state, error: 'Module not in storage. Buy it in Market first.' };
  const vehIdx = state.vehicles.findIndex((v) => v.id === vehicleId);
  if (vehIdx === -1) return { state, error: 'Vehicle not found.' };
  const veh = state.vehicles[vehIdx];
  const hull = VEHICLE_HULLS[veh.hullId];

  const oldModuleId =
    slot === 'weapon' ? veh.weaponId : slot === 'engine' ? veh.engineId : veh.shieldModuleId;
  if (oldModuleId === moduleId) return { state };

  const nextInv = {
    ...state.inventory,
    [moduleId]: (state.inventory[moduleId] ?? 1) - 1,
    [oldModuleId]: (state.inventory[oldModuleId] ?? 0) + 1,
  };

  const updated: PlayerVehicle = { ...veh };
  if (slot === 'weapon') updated.weaponId = moduleId;
  if (slot === 'engine') {
    updated.engineId = moduleId;
    updated.speed = hull.speed + (item.speedBonus ?? 0);
  }
  if (slot === 'shield') {
    updated.shieldModuleId = moduleId;
    updated.maxShield = hull.maxShield + (item.shieldBonus ?? 0);
    updated.shield = Math.min(updated.shield, updated.maxShield);
  }

  const next: CampaignState = {
    ...state,
    inventory: nextInv,
    vehicles: state.vehicles.map((v, i) => (i === vehIdx ? updated : v)),
    logs: [...state.logs],
  };
  appendLog(next, `Refitted ${veh.name} with ${item.name}.`, 'info');
  return { state: next };
}

export function hirePersonnel(
  state: CampaignState,
  role: 'operative' | 'scientist' | 'engineer',
  recruitId: string
): { state: CampaignState; error?: string } {
  const currentStaff =
    state.operatives.filter((o) => o.status !== 'kia').length + state.supportStaff.length;
  if (currentStaff >= getTotalStaffCapacity(state)) {
    return { state, error: 'Living Quarters full. Build more Living Quarters first.' };
  }
  const signOnFee = role === 'operative' ? 4000 : 3500;
  if (state.credits < signOnFee) return { state, error: `Insufficient credits ($${signOnFee.toLocaleString()} required).` };

  if (role === 'operative') {
    const rec = state.recruitPool.operatives.find((o) => o.id === recruitId);
    if (!rec) return { state, error: 'Recruit no longer available.' };
    const next: CampaignState = {
      ...state,
      credits: state.credits - signOnFee,
      operatives: [...state.operatives, { ...rec, id: nextId('op') }],
      recruitPool: {
        ...state.recruitPool,
        operatives: state.recruitPool.operatives.filter((o) => o.id !== recruitId),
      },
      logs: [...state.logs],
    };
    appendLog(next, `Recruited field operative ${rec.name} (${rec.callsign}).`, 'success');
    return { state: next };
  } else {
    const listKey = role === 'scientist' ? 'scientists' : 'engineers';
    const rec = state.recruitPool[listKey].find((s) => s.id === recruitId);
    if (!rec) return { state, error: 'Candidate unavailable.' };
    const next: CampaignState = {
      ...state,
      credits: state.credits - signOnFee,
      supportStaff: [...state.supportStaff, { ...rec, id: nextId(role === 'scientist' ? 'sci' : 'eng') }],
      recruitPool: {
        ...state.recruitPool,
        [listKey]: state.recruitPool[listKey].filter((s) => s.id !== recruitId),
      },
      logs: [...state.logs],
    };
    appendLog(next, `Hired ${rec.name} (${role}).`, 'success');
    return { state: next };
  }
}

export function equipOperative(
  state: CampaignState,
  operativeId: string,
  slot: 'primary' | 'secondary' | 'grenade' | 'armor',
  itemId: string
): { state: CampaignState; error?: string } {
  const opIdx = state.operatives.findIndex((o) => o.id === operativeId);
  if (opIdx === -1) return { state, error: 'Operative not found.' };
  if ((state.inventory[itemId] ?? 0) <= 0) return { state, error: 'No spare units in armory.' };

  const op = state.operatives[opIdx];
  const oldId =
    slot === 'primary'
      ? op.primaryWeaponId
      : slot === 'secondary'
      ? op.secondaryItemId
      : slot === 'grenade'
      ? op.grenadeId
      : op.armorId;

  if (oldId === itemId && slot !== 'grenade') return { state };

  const nextInv = { ...state.inventory };
  nextInv[itemId] = (nextInv[itemId] ?? 1) - 1;
  if (oldId && slot !== 'grenade') {
    nextInv[oldId] = (nextInv[oldId] ?? 0) + 1;
  }

  const updated: Operative = { ...op };
  if (slot === 'primary') updated.primaryWeaponId = itemId;
  if (slot === 'secondary') updated.secondaryItemId = itemId;
  if (slot === 'armor') updated.armorId = itemId;
  if (slot === 'grenade') {
    if (op.grenadeId === itemId) {
      updated.grenadeCount = Math.min(4, op.grenadeCount + 1);
    } else {
      if (op.grenadeId && op.grenadeCount > 0) {
        nextInv[op.grenadeId] = (nextInv[op.grenadeId] ?? 0) + op.grenadeCount;
      }
      updated.grenadeId = itemId;
      updated.grenadeCount = 1;
    }
  }

  return {
    state: {
      ...state,
      inventory: nextInv,
      operatives: state.operatives.map((o, i) => (i === opIdx ? updated : o)),
    },
  };
}

export function assignOperativeToVehicle(
  state: CampaignState,
  operativeId: string,
  vehicleId: string | null
): CampaignState {
  const nextVehicles = state.vehicles.map((v) => {
    const filtered = v.crewIds.filter((id) => id !== operativeId);
    if (v.id === vehicleId) {
      const cap = VEHICLE_HULLS[v.hullId]?.passengerCapacity ?? 0;
      if (filtered.length < cap) {
        return { ...v, crewIds: [...filtered, operativeId] };
      }
    }
    return { ...v, crewIds: filtered };
  });
  const actuallyAssigned = nextVehicles.find((v) => v.crewIds.includes(operativeId))?.id ?? null;
  return {
    ...state,
    vehicles: nextVehicles,
    operatives: state.operatives.map((o) =>
      o.id === operativeId ? { ...o, assignedVehicleId: actuallyAssigned } : o
    ),
  };
}

export function assignScientistsToResearch(
  state: CampaignState,
  projectId: string,
  delta: number
): CampaignState {
  const totalScientists = state.supportStaff.filter((s) => s.role === 'scientist').length;
  const currentlyAssigned = Object.values(state.research).reduce(
    (sum, r) => sum + (r.completed ? 0 : r.assignedScientists),
    0
  );
  const currentProj = state.research[projectId];
  if (!currentProj || currentProj.completed) return state;

  let nextCount = currentProj.assignedScientists + delta;
  if (delta > 0) {
    const free = Math.max(0, totalScientists - currentlyAssigned);
    nextCount = currentProj.assignedScientists + Math.min(delta, free);
  }
  nextCount = Math.max(0, nextCount);

  return {
    ...state,
    research: {
      ...state.research,
      [projectId]: { ...currentProj, assignedScientists: nextCount },
    },
  };
}

export function queueManufacturing(
  state: CampaignState,
  blueprintId: string,
  quantity = 1
): { state: CampaignState; error?: string } {
  const bp = MANUFACTURING_BLUEPRINTS.find((b) => b.id === blueprintId);
  if (!bp) return { state, error: 'Unknown blueprint.' };
  if (bp.requiresResearch && !state.research[bp.requiresResearch]?.completed) {
    return { state, error: 'Prerequisite research not completed.' };
  }
  const totalCost = bp.cost * quantity;
  if (state.credits < totalCost) return { state, error: 'Insufficient credits.' };
  const totalEng = state.supportStaff.filter((s) => s.role === 'engineer').length;
  const usedEng = state.manufacturing.reduce((s, m) => s + m.assignedEngineers, 0);
  const autoAssign = Math.max(0, totalEng - usedEng);

  const next: CampaignState = {
    ...state,
    credits: state.credits - totalCost,
    manufacturing: [
      ...state.manufacturing,
      {
        id: nextId('mfg'),
        blueprintId,
        quantity,
        hoursDone: 0,
        assignedEngineers: autoAssign,
      },
    ],
    logs: [...state.logs],
  };
  appendLog(next, `Queued manufacturing: ${quantity}x ${bp.name}.`, 'info');
  return { state: next };
}

export function dispatchVehicle(
  state: CampaignState,
  vehicleId: string,
  order:
    | { kind: 'patrol'; x?: number; y?: number }
    | { kind: 'intercept'; vesselId: string }
    | { kind: 'deploy'; buildingId: string }
    | { kind: 'return' }
    | { kind: 'stance'; stance: VehicleStance }
    | { kind: 'altitude'; altitude: VehicleAltitude }
): CampaignState {
  return {
    ...state,
    vehicles: state.vehicles.map((v) => {
      if (v.id !== vehicleId) return v;
      if (order.kind === 'stance') return { ...v, stance: order.stance };
      if (order.kind === 'altitude') return { ...v, altitude: order.altitude };
      if (order.kind === 'return') {
        return { ...v, status: 'returning', targetVesselId: undefined, targetBuildingId: undefined };
      }
      if (order.kind === 'patrol') {
        return {
          ...v,
          status: 'patrol',
          targetX: order.x ?? 16,
          targetY: order.y ?? 10,
          targetVesselId: undefined,
          targetBuildingId: undefined,
        };
      }
      if (order.kind === 'intercept') {
        return {
          ...v,
          status: 'intercepting',
          targetVesselId: order.vesselId,
          targetBuildingId: undefined,
        };
      }
      if (order.kind === 'deploy') {
        const b = state.buildings.find((bld) => bld.id === order.buildingId);
        return {
          ...v,
          layer: b?.layer ?? v.layer,
          status: 'deploying',
          targetBuildingId: order.buildingId,
          targetVesselId: undefined,
        };
      }
      return v;
    }),
  };
}

export function bribeFaction(
  state: CampaignState,
  factionId: FactionId
): { state: CampaignState; error?: string } {
  const cost = 8000;
  if (state.credits < cost) return { state, error: 'Insufficient credits ($8,000 needed).' };
  const next: CampaignState = {
    ...state,
    credits: state.credits - cost,
    factions: {
      ...state.factions,
      [factionId]: {
        ...state.factions[factionId],
        relation: Math.min(100, state.factions[factionId].relation + 18),
        hostileToPlayer: state.factions[factionId].relation + 18 <= -60,
      },
    },
    logs: [...state.logs],
  };
  appendLog(next, `Sent diplomatic grant to ${state.factions[factionId].name} (+18 standing).`, 'success');
  return { state: next };
}
