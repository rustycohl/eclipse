export type AppScreen = 'title' | 'city' | 'tactical' | 'paused' | 'gameover';

export type ManagementTab =
  | null
  | 'base'
  | 'squad'
  | 'market'
  | 'research'
  | 'diplomacy'
  | 'intel';

export type CityLayer = 'dome' | 'rift';
export type TimeSpeed = 0 | 1 | 2 | 4 | 6;
export type CombatMode = 'turn_based' | 'real_time';

export type FactionId =
  | 'aegis'
  | 'civic_council'
  | 'constabulary'
  | 'helios_arms'
  | 'vespera_bio'
  | 'ironworks'
  | 'syndicate'
  | 'order_veil'
  | 'vanguard'
  | 'solstice_media';

export interface FactionState {
  id: FactionId;
  name: string;
  role: string;
  color: string;
  relation: number; // -100 to 100
  fundingContribution: number;
  hostileToPlayer: boolean;
  description: string;
}

export type BuildingKind =
  | 'hq'
  | 'senate'
  | 'police'
  | 'arms'
  | 'biolab'
  | 'foundry'
  | 'casino'
  | 'cathedral'
  | 'arcology'
  | 'hospital'
  | 'power'
  | 'spaceport'
  | 'tenements'
  | 'transit'
  | 'rift_spire'
  | 'rift_incubator'
  | 'rift_nexus';

export interface CityBuilding {
  id: string;
  name: string;
  kind: BuildingKind;
  layer: CityLayer;
  factionId: FactionId | 'rift';
  x: number; // City grid 0..32
  y: number; // City grid 0..20
  w: number;
  h: number;
  heightFloors: number; // visual tower height
  infiltration: number; // 0..100
  integrity: number; // 0..100
  destroyed: boolean;
  purchaseCost?: number;
  baseId?: string;
  accentColor: string;
}

export type FacilityTypeId =
  | 'access_lift'
  | 'living_quarters'
  | 'general_stores'
  | 'vehicle_hangar'
  | 'biochem_lab'
  | 'quantum_workshop'
  | 'manufacturing_bay'
  | 'medical_bay'
  | 'training_arena'
  | 'containment_vault'
  | 'security_station';

export interface FacilityDef {
  id: FacilityTypeId;
  name: string;
  shortName: string;
  cost: number;
  upkeep: number;
  buildHours: number;
  color: string;
  description: string;
  effectText: string;
}

export interface BaseFacility {
  id: string;
  type: FacilityTypeId;
  gx: number; // 0..7
  gy: number; // 0..7
  hoursRemaining: number; // 0 = complete
}

export interface PlayerBase {
  id: string;
  name: string;
  buildingId: string;
  facilities: BaseFacility[];
}

export type ItemCategory =
  | 'primary'
  | 'secondary'
  | 'grenade'
  | 'utility'
  | 'armor'
  | 'vehicle_weapon'
  | 'vehicle_engine'
  | 'vehicle_shield'
  | 'artifact';

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  price: number;
  sellPrice: number;
  damage?: number;
  stunDamage?: number;
  armorRating?: number;
  accuracy?: number; // 0..100
  range?: number; // tiles
  tuCost?: number;
  burstCount?: number;
  blastRadius?: number;
  clipSize?: number;
  healAmount?: number;
  smokeRadius?: number;
  firePower?: number; // vehicle weapon dps
  speedBonus?: number;
  shieldBonus?: number;
  requiresResearch?: string;
  manufacturerFaction?: FactionId;
  description: string;
  color: string;
}

export type VehicleStance = 'aggressive' | 'standard' | 'defensive' | 'evasive';
export type VehicleAltitude = 'low' | 'medium' | 'high';

export interface VehicleHullDef {
  id: string;
  name: string;
  role: 'interceptor' | 'transport' | 'gunship' | 'explorer';
  price: number;
  maxHull: number;
  maxShield: number;
  speed: number;
  passengerCapacity: number;
  riftCapable: boolean;
  defaultWeaponId: string;
  defaultEngineId: string;
  defaultShieldId: string;
  requiresResearch?: string;
  description: string;
  color: string;
}

export interface PlayerVehicle {
  id: string;
  name: string;
  hullId: string;
  baseId: string;
  layer: CityLayer;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hull: number;
  maxHull: number;
  shield: number;
  maxShield: number;
  speed: number;
  weaponId: string;
  engineId: string;
  shieldModuleId: string;
  stance: VehicleStance;
  altitude: VehicleAltitude;
  status: 'docked' | 'patrol' | 'intercepting' | 'deploying' | 'returning' | 'disabled';
  targetVesselId?: string;
  targetBuildingId?: string;
  targetX?: number;
  targetY?: number;
  fireCooldown: number;
  crewIds: string[];
}

export interface VoidVessel {
  id: string;
  classId: 'void_dart' | 'rift_harvester' | 'siege_saucer' | 'dreadnought';
  name: string;
  layer: CityLayer;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hull: number;
  maxHull: number;
  shield: number;
  maxShield: number;
  speed: number;
  firepower: number;
  fireCooldown: number;
  targetBuildingId?: string;
  infiltrationPayload: number;
  state: 'raiding' | 'escaping' | 'patrolling' | 'crashed';
  crashSiteTurns?: number;
  color: string;
}

export interface DimensionalRift {
  id: string;
  x: number;
  y: number;
  radius: number;
  ttlHours: number;
  pulsePhase: number;
}

export interface CityProjectile {
  id: string;
  layer: CityLayer;
  x: number;
  y: number;
  tx: number;
  ty: number;
  progress: number; // 0..1
  color: string;
  fromPlayer: boolean;
}

export interface AmbientTraffic {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: 'civilian' | 'police' | 'corporate';
  color: string;
}

export type StaffRole = 'operative' | 'scientist' | 'engineer';

export interface Operative {
  id: string;
  name: string;
  callsign: string;
  rank: 'Rookie' | 'Agent' | 'Detective' | 'Inspector' | 'Commander';
  portraitSeed: number;
  hp: number;
  maxHp: number;
  tu: number;
  maxTu: number;
  stamina: number;
  maxStamina: number;
  accuracy: number;
  reactions: number;
  psiDefense: number;
  bravery: number;
  kills: number;
  missions: number;
  salary: number;
  status: 'ready' | 'wounded' | 'mia' | 'kia';
  assignedVehicleId: string | null;
  primaryWeaponId: string;
  secondaryItemId: string;
  grenadeId: string;
  grenadeCount: number;
  armorId: string;
}

export interface SupportStaff {
  id: string;
  name: string;
  role: 'scientist' | 'engineer';
  skill: number; // 20..50
  salary: number;
  baseId: string;
}

export interface ResearchProjectDef {
  id: string;
  name: string;
  category: 'biochem' | 'quantum';
  hoursRequired: number;
  prereqs: string[];
  requiresArtifact?: string;
  unlocksText: string;
  description: string;
}

export interface ResearchProgress {
  projectId: string;
  hoursDone: number;
  completed: boolean;
  assignedScientists: number;
}

export interface ManufacturingBlueprint {
  id: string;
  itemId?: string;
  vehicleHullId?: string;
  name: string;
  cost: number;
  hoursRequired: number;
  requiresResearch?: string;
  description: string;
}

export interface ManufacturingOrder {
  id: string;
  blueprintId: string;
  quantity: number;
  hoursDone: number;
  assignedEngineers: number;
}

export interface MissionAlert {
  id: string;
  title: string;
  kind: 'infiltration' | 'crash_site' | 'cult_raid' | 'rift_assault';
  buildingId?: string;
  vesselId?: string;
  layer: CityLayer;
  threatLevel: 1 | 2 | 3 | 4 | 5;
  description: string;
  createdAtHours: number;
}

export interface CityLogEntry {
  id: string;
  timestamp: string;
  message: string;
  tone: 'info' | 'warning' | 'danger' | 'success';
}

export interface WeeklyReport {
  week: number;
  councilFunding: number;
  facilityUpkeep: number;
  staffSalaries: number;
  netChange: number;
  alienActivityScore: number;
  cityApproval: number;
}

export interface CampaignState {
  day: number;
  hour: number; // 0..23.99
  week: number;
  credits: number;
  score: number;
  timeSpeed: TimeSpeed;
  activeLayer: CityLayer;
  factions: Record<FactionId, FactionState>;
  buildings: CityBuilding[];
  bases: PlayerBase[];
  selectedBaseId: string;
  vehicles: PlayerVehicle[];
  voidVessels: VoidVessel[];
  rifts: DimensionalRift[];
  cityProjectiles: CityProjectile[];
  traffic: AmbientTraffic[];
  operatives: Operative[];
  supportStaff: SupportStaff[];
  recruitPool: {
    operatives: Operative[];
    scientists: SupportStaff[];
    engineers: SupportStaff[];
  };
  inventory: Record<string, number>; // itemId -> count
  research: Record<string, ResearchProgress>;
  manufacturing: ManufacturingOrder[];
  alerts: MissionAlert[];
  logs: CityLogEntry[];
  discoveredIntel: string[];
  lastWeeklyReport: WeeklyReport | null;
  pendingMission: MissionAlert | null;
  riftGatesDestroyed: number;
  missionsWon: number;
  vesselsDestroyed: number;
  campaignOutcome: 'ongoing' | 'victory' | 'defeat';
  defeatReason?: string;
}

// ============================================================
// TACTICAL GROUND COMBAT TYPES
// ============================================================

export type TileKind =
  | 'floor'
  | 'road'
  | 'wall'
  | 'window'
  | 'crate'
  | 'pillar'
  | 'terminal'
  | 'rift_floor'
  | 'rift_wall'
  | 'evac';

export interface TacticalTile {
  x: number;
  y: number;
  kind: TileKind;
  hp: number;
  maxHp: number;
  blocksMove: boolean;
  blocksSight: boolean;
  coverBonus: number; // 0..45
  smokeTurns: number;
  fireTurns: number;
  explored: boolean;
  visible: boolean;
}

export type Stance = 'walk' | 'run' | 'crouch';
export type FireMode = 'snap' | 'aimed' | 'auto';
export type AggressionMode = 'aggressive' | 'cautious' | 'defensive' | 'hold';

export type EnemyArchetypeId =
  | 'mind_leech'
  | 'bile_drifter'
  | 'rift_trooper'
  | 'obsidian_hulk'
  | 'nexus_overseer';

export interface TacticalUnit {
  id: string;
  sourceOperativeId?: string;
  team: 'player' | 'enemy';
  name: string;
  archetypeId?: EnemyArchetypeId;
  portraitSeed?: number;
  x: number; // continuous tile coords
  y: number;
  tx: number; // integer tile
  ty: number;
  facing: number; // radians
  hp: number;
  maxHp: number;
  stun: number;
  tu: number;
  maxTu: number;
  stamina: number;
  maxStamina: number;
  armor: number;
  accuracy: number;
  reactions: number;
  morale: number;
  stance: Stance;
  fireMode: FireMode;
  aggression: AggressionMode;
  primaryWeaponId: string;
  secondaryItemId: string;
  ammo: number;
  maxAmmo: number;
  grenadeId: string;
  grenadeCount: number;
  path: Array<{ x: number; y: number }>;
  fireCooldown: number;
  windupTimer: number; // telegraph timer for heavy enemy attacks
  windupTarget?: { x: number; y: number };
  hitFlashTimer: number;
  koTimer: number; // >0 while playing KO collapse
  alive: boolean;
  unconscious: boolean;
  evacuated: boolean;
  overwatch: boolean;
  walkPhase: number;
  killsThisMission: number;
}

export interface TacticalProjectile {
  id: string;
  fromUnitId: string;
  team: 'player' | 'enemy';
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX: number;
  targetY: number;
  damage: number;
  stunDamage: number;
  blastRadius: number;
  smokeRadius: number;
  color: string;
  isGrenade: boolean;
  distanceRemaining: number;
}

export interface FloatingText {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface TacticalDebrief {
  outcome: 'victory' | 'evacuated' | 'defeat';
  missionTitle: string;
  enemiesNeutralized: number;
  enemiesCaptured: number;
  operativesLost: number;
  operativesWounded: number;
  loot: Record<string, number>;
  creditsReward: number;
  scoreReward: number;
  factionDelta: number;
  factionName?: string;
}

export interface TacticalState {
  missionId: string;
  missionTitle: string;
  missionKind: MissionAlert['kind'];
  buildingId?: string;
  vesselId?: string;
  buildingFactionId?: FactionId;
  mode: CombatMode;
  paused: boolean;
  turn: number;
  phase: 'player' | 'enemy';
  elapsedSeconds: number;
  width: number;
  height: number;
  tiles: TacticalTile[][];
  units: TacticalUnit[];
  selectedUnitId: string | null;
  actionTool: 'move' | 'fire' | 'grenade' | 'medikit';
  projectiles: TacticalProjectile[];
  floatingTexts: FloatingText[];
  combatLog: string[];
  hitstopTimer: number;
  shakeTrauma: number;
  enemyTurnTimer: number;
  status: 'active' | 'victory' | 'evacuated' | 'defeat';
  debrief: TacticalDebrief | null;
}
