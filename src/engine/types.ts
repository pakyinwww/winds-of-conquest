export const MAP_WIDTH = 200;
export const MAP_HEIGHT = 100;

export type TerrainType =
  | 'deep_ocean'
  | 'shallow_sea'
  | 'plains'
  | 'steppe'
  | 'forest'
  | 'desert'
  | 'mountain'
  | 'tundra'
  | 'jungle'
  | 'river';

export type BuildingType =
  | 'farm'
  | 'pasture'
  | 'market'
  | 'barracks'
  | 'university'
  | 'shipyard'
  | 'road';

export type Season = 0 | 1 | 2 | 3; // 0: 春, 1: 夏, 2: 秋, 3: 冬

export type FogState = 0 | 1 | 2; // 0: unexplored, 1: explored, 2: visible

export type CultureGroup =
  | 'nomad'
  | 'east_asia'
  | 'islam'
  | 'europe'
  | 'india_sea'
  | 'africa'
  | 'americas'
  | 'oceania';

export type UnitTypeId =
  | 'infantry'
  | 'mongol_horse_archer'
  | 'steppe_lancer'
  | 'song_crossbow'
  | 'samurai'
  | 'heavy_cavalry'
  | 'mamluk'
  | 'camel_raider'
  | 'war_elephant'
  | 'jaguar_warrior'
  | 'inca_slinger'
  | 'polynesian_canoe'
  | 'siege_trebuchet';

export type GeneralSkill =
  | 'charge'     // 突擊：騎兵攻擊 +25%
  | 'volley'     // 齊射：遠程攻擊 +25%
  | 'siege'      // 攻城：對城牆/城防傷害 +35%
  | 'logistics'  // 兵站：行軍耗糧 -30%、移動力 +1
  | 'navigator'  // 遠航：海上移動力 +2、解鎖深海
  | 'builder';   // 築城：建設費用 -25%、城防回復加快

export interface UnitDefinition {
  id: UnitTypeId;
  name: string;
  category: 'infantry' | 'cavalry' | 'ranged' | 'siege' | 'naval';
  attack: number;
  defense: number;
  range: number; // 1 = melee, 2-3 = ranged in tactical battle
  move: number;  // tactical & world speed weight
  costGold: number;
  costFood: number;
  siegeBonus: number;
  cultureGroups: CultureGroup[]; // empty = universal
  icon: string;
  description: string;
}

export interface BuildingDefinition {
  type: BuildingType;
  name: string;
  shortName: string;
  costGold: number;
  allowedTerrains: TerrainType[];
  goldYield: number;
  foodYield: number;
  troopYield: number;
  cultureTrack?: keyof CityCulture;
  cultureYield?: number;
  description: string;
}

export interface Tile {
  x: number;
  y: number;
  terrain: TerrainType;
  building: BuildingType | null;
  ownerFactionId: string | null;
  cityId: string | null; // if this tile IS a city center
  territoryCityId: string | null; // which city's territory covers this tile
  elevation: number; // 0..1 visual detail
}

export interface CityCulture {
  farming: number;      // 農耕
  herding: number;      // 牧畜
  tactics: number;      // 戰術
  navigation: number;   // 航海 (Lv.3+ 或有造船廠可橫渡深海)
  architecture: number; // 築城
}

export interface City {
  id: string;
  name: string;
  x: number;
  y: number;
  factionId: string;
  isCapital: boolean;
  population: number;
  defense: number;
  maxDefense: number;
  territoryRadius: number; // 2 => 5x5 square, 3 => 7x7 square
  culture: CityCulture;
  garrison: number; // abstract recruitable/garrison manpower
  specialty: string; // e.g. 絲綢, 良馬, 香料 (Phase 2 Silk Road ready)
  builtThisTurn: boolean;
}

export interface General {
  id: string;
  name: string;
  factionId: string;
  politics: number;  // 政 1-100
  combat: number;    // 戰 1-100
  intellect: number; // 智 1-100
  skill: GeneralSkill;
  age: number;
  cityId: string | null; // null if leading an army in the field
  armyId: string | null;
}

export interface Squad {
  id: string;
  unitType: UnitTypeId;
  count: number;
  maxCount: number;
  morale: number; // 0-100
}

export interface Army {
  id: string;
  factionId: string;
  generalId: string;
  x: number;
  y: number;
  squads: Squad[];
  mp: number;
  maxMp: number;
  food: number;
  isNaval: boolean; // currently on water
}

export interface Faction {
  id: string;
  name: string;
  shortName: string;
  rulerName: string;
  color: string;
  secondaryColor: string;
  region: string;
  cultureGroup: CultureGroup;
  gold: number;
  food: number;
  isPlayer: boolean;
  isEliminated: boolean;
  capitalCityId: string;
  navigationLevel: number; // >= 2 allows deep ocean crossing
  description: string;
}

export interface BattleLogEntry {
  id: string;
  turn: number;
  year: number;
  season: Season;
  message: string;
  type: 'info' | 'combat' | 'build' | 'discovery' | 'conquest';
}

// 15x15 Tactical Battle Types
export const TACTICAL_SIZE = 15;

export type TacticalTerrain =
  | 'plains'
  | 'forest'
  | 'hill'
  | 'water'
  | 'wall'
  | 'gate'
  | 'keep';

export interface TacticalUnit {
  id: string;
  squadId: string;
  side: 'attacker' | 'defender';
  unitType: UnitTypeId;
  name: string;
  x: number;
  y: number;
  count: number;
  maxCount: number;
  morale: number;
  mp: number;
  maxMp: number;
  hasAttacked: boolean;
  attack: number;
  defense: number;
  range: number;
  siegeBonus: number;
}

export interface TacticalBattleState {
  isSiege: boolean;
  worldX: number;
  worldY: number;
  attackerArmyId: string;
  attackerFactionId: string;
  attackerGeneralName: string;
  attackerCombat: number;
  defenderArmyId: string | null;
  defenderCityId: string | null;
  defenderFactionId: string;
  defenderGeneralName: string;
  defenderCombat: number;
  tiles: TacticalTerrain[][];
  gateHp: number;
  maxGateHp: number;
  units: TacticalUnit[];
  turn: number;
  maxTurns: number;
  activeSide: 'attacker' | 'defender';
  selectedUnitId: string | null;
  logs: string[];
  result: 'attacker_win' | 'defender_win' | 'retreat' | null;
}

export interface GameState {
  turn: number;
  year: number;
  season: Season;
  playerFactionId: string;
  tiles: Tile[]; // length MAP_WIDTH * MAP_HEIGHT, index = y * MAP_WIDTH + x
  fog: Uint8Array; // length MAP_WIDTH * MAP_HEIGHT, player's fog of war
  factions: Record<string, Faction>;
  cities: Record<string, City>;
  generals: Record<string, General>;
  armies: Record<string, Army>;
  logs: BattleLogEntry[];
  activeBattle: TacticalBattleState | null;
  selectedTile: { x: number; y: number } | null;
  selectedCityId: string | null;
  selectedArmyId: string | null;
  pendingBuildType: BuildingType | null;
}

export function wrapX(x: number): number {
  return ((x % MAP_WIDTH) + MAP_WIDTH) % MAP_WIDTH;
}

export function tileIndex(x: number, y: number): number {
  return y * MAP_WIDTH + wrapX(x);
}

export function seasonName(season: Season): string {
  return ['春', '夏', '秋', '冬'][season];
}

export const TERRAIN_INFO: Record<
  TerrainType,
  { name: string; moveCost: number; defenseBonus: number; passableLand: boolean; isWater: boolean }
> = {
  deep_ocean: { name: '深海', moveCost: 2, defenseBonus: 0, passableLand: false, isWater: true },
  shallow_sea: { name: '淺海', moveCost: 1.5, defenseBonus: 0, passableLand: false, isWater: true },
  plains: { name: '平原', moveCost: 1, defenseBonus: 0, passableLand: true, isWater: false },
  steppe: { name: '草原', moveCost: 1, defenseBonus: 0, passableLand: true, isWater: false },
  forest: { name: '森林', moveCost: 1.5, defenseBonus: 20, passableLand: true, isWater: false },
  desert: { name: '沙漠', moveCost: 2, defenseBonus: 5, passableLand: true, isWater: false },
  mountain: { name: '山脈', moveCost: 3, defenseBonus: 35, passableLand: true, isWater: false },
  tundra: { name: '雪原', moveCost: 2, defenseBonus: 10, passableLand: true, isWater: false },
  jungle: { name: '雨林', moveCost: 2, defenseBonus: 25, passableLand: true, isWater: false },
  river: { name: '大河流域', moveCost: 1.2, defenseBonus: 15, passableLand: true, isWater: false },
};

export const BUILDING_DEFS: Record<BuildingType, BuildingDefinition> = {
  farm: {
    type: 'farm',
    name: '農田',
    shortName: '農',
    costGold: 120,
    allowedTerrains: ['plains', 'river', 'steppe'],
    goldYield: 15,
    foodYield: 180,
    troopYield: 15,
    cultureTrack: 'farming',
    cultureYield: 1,
    description: '秋季豐收大幅增加糧草產出，平原與大河流域效益最佳。',
  },
  pasture: {
    type: 'pasture',
    name: '牧場',
    shortName: '牧',
    costGold: 130,
    allowedTerrains: ['steppe', 'plains', 'tundra'],
    goldYield: 35,
    foodYield: 110,
    troopYield: 45,
    cultureTrack: 'herding',
    cultureYield: 1,
    description: '培育戰馬與牛羊，提升騎兵徵募量與牧畜文化。',
  },
  market: {
    type: 'market',
    name: '市場',
    shortName: '市',
    costGold: 160,
    allowedTerrains: ['plains', 'steppe', 'river', 'desert', 'forest'],
    goldYield: 110,
    foodYield: 0,
    troopYield: 10,
    description: '繁榮商貿，每季穩定提供高額金錢稅收。',
  },
  barracks: {
    type: 'barracks',
    name: '兵營',
    shortName: '兵',
    costGold: 200,
    allowedTerrains: ['plains', 'steppe', 'forest', 'desert', 'river'],
    goldYield: -15,
    foodYield: 0,
    troopYield: 120,
    cultureTrack: 'tactics',
    cultureYield: 1,
    description: '訓練常備軍與文明特色兵種，每季補充城鎮兵員。',
  },
  university: {
    type: 'university',
    name: '學院',
    shortName: '學',
    costGold: 260,
    allowedTerrains: ['plains', 'steppe', 'river', 'forest', 'desert'],
    goldYield: 20,
    foodYield: 0,
    troopYield: 0,
    cultureTrack: 'navigation',
    cultureYield: 2,
    description: '傳播學術與航海技術，加速解鎖跨洋遠航能力。',
  },
  shipyard: {
    type: 'shipyard',
    name: '造船廠',
    shortName: '船',
    costGold: 240,
    allowedTerrains: ['shallow_sea', 'plains', 'river', 'steppe', 'forest', 'desert', 'jungle'],
    goldYield: 45,
    foodYield: 40,
    troopYield: 30,
    cultureTrack: 'navigation',
    cultureYield: 3,
    description: '建於沿海或港口格，大幅提升航海等級，解鎖橫渡深海遠征新大陸！',
  },
  road: {
    type: 'road',
    name: '驛道',
    shortName: '道',
    costGold: 60,
    allowedTerrains: ['plains', 'steppe', 'forest', 'desert', 'tundra', 'jungle', 'river', 'mountain'],
    goldYield: 10,
    foodYield: 0,
    troopYield: 0,
    description: '鋪設干道大幅降低部隊行軍移動消耗，串聯帝國命脈。',
  },
};

export const UNIT_DEFS: Record<UnitTypeId, UnitDefinition> = {
  infantry: {
    id: 'infantry',
    name: '步兵團',
    category: 'infantry',
    attack: 18,
    defense: 20,
    range: 1,
    move: 4,
    costGold: 80,
    costFood: 60,
    siegeBonus: 1.0,
    cultureGroups: [],
    icon: '🛡️',
    description: '泛用主力步兵，攻守均衡、造價實惠。',
  },
  mongol_horse_archer: {
    id: 'mongol_horse_archer',
    name: '蒙古騎射',
    category: 'cavalry',
    attack: 26,
    defense: 16,
    range: 2,
    move: 6,
    costGold: 130,
    costFood: 85,
    siegeBonus: 0.9,
    cultureGroups: ['nomad'],
    icon: '🏹',
    description: '草原霸主精銳，兼具高速機動力與二格遠程射擊。',
  },
  steppe_lancer: {
    id: 'steppe_lancer',
    name: '草原突騎',
    category: 'cavalry',
    attack: 28,
    defense: 18,
    range: 1,
    move: 6,
    costGold: 125,
    costFood: 80,
    siegeBonus: 1.0,
    cultureGroups: ['nomad', 'islam', 'east_asia'],
    icon: '🐎',
    description: '高速衝鋒騎兵，擅長包抄與長途奔襲。',
  },
  song_crossbow: {
    id: 'song_crossbow',
    name: '神臂弩手',
    category: 'ranged',
    attack: 25,
    defense: 15,
    range: 3,
    move: 4,
    costGold: 115,
    costFood: 70,
    siegeBonus: 1.1,
    cultureGroups: ['east_asia'],
    icon: '🎯',
    description: '大宋與東亞精銳強弩，擁有三格超遠射程與高破甲力。',
  },
  samurai: {
    id: 'samurai',
    name: '鎌倉武士',
    category: 'infantry',
    attack: 29,
    defense: 24,
    range: 1,
    move: 4,
    costGold: 145,
    costFood: 85,
    siegeBonus: 1.1,
    cultureGroups: ['east_asia'],
    icon: '⚔️',
    description: '精銳武士團，近戰殺傷與士氣極高。',
  },
  heavy_cavalry: {
    id: 'heavy_cavalry',
    name: '重裝騎士',
    category: 'cavalry',
    attack: 31,
    defense: 26,
    range: 1,
    move: 5,
    costGold: 165,
    costFood: 95,
    siegeBonus: 1.1,
    cultureGroups: ['europe'],
    icon: '⚜️',
    description: '歐洲鐵甲騎士，衝鋒爆發與防禦力冠絕戰場。',
  },
  mamluk: {
    id: 'mamluk',
    name: '馬穆魯克',
    category: 'cavalry',
    attack: 27,
    defense: 22,
    range: 2,
    move: 5,
    costGold: 150,
    costFood: 90,
    siegeBonus: 1.0,
    cultureGroups: ['islam', 'africa'],
    icon: '🌙',
    description: '伊斯蘭精銳騎兵，近戰與騎射兼修。',
  },
  camel_raider: {
    id: 'camel_raider',
    name: '沙漠駝騎',
    category: 'cavalry',
    attack: 22,
    defense: 19,
    range: 1,
    move: 5,
    costGold: 110,
    costFood: 65,
    siegeBonus: 0.9,
    cultureGroups: ['islam', 'africa'],
    icon: '🐪',
    description: '擅長沙漠與荒漠作戰，耐力極佳。',
  },
  war_elephant: {
    id: 'war_elephant',
    name: '南亞戰象',
    category: 'cavalry',
    attack: 34,
    defense: 28,
    range: 1,
    move: 4,
    costGold: 190,
    costFood: 130,
    siegeBonus: 1.5,
    cultureGroups: ['india_sea'],
    icon: '🐘',
    description: '震撼敵軍士氣的巨獸部隊，對城門與步陣極具破壞力。',
  },
  jaguar_warrior: {
    id: 'jaguar_warrior',
    name: '美洲豹戰士',
    category: 'infantry',
    attack: 27,
    defense: 18,
    range: 1,
    move: 5,
    costGold: 110,
    costFood: 75,
    siegeBonus: 1.0,
    cultureGroups: ['americas'],
    icon: '🐆',
    description: '中美洲精銳狂戰士，在雨林與山地行動迅捷。',
  },
  inca_slinger: {
    id: 'inca_slinger',
    name: '安地斯投石兵',
    category: 'ranged',
    attack: 23,
    defense: 16,
    range: 2,
    move: 5,
    costGold: 100,
    costFood: 65,
    siegeBonus: 1.1,
    cultureGroups: ['americas'],
    icon: '🪨',
    description: '高原精準遠程部隊，山地作戰優勢顯著。',
  },
  polynesian_canoe: {
    id: 'polynesian_canoe',
    name: '遠洋戰舟',
    category: 'naval',
    attack: 23,
    defense: 19,
    range: 2,
    move: 6,
    costGold: 120,
    costFood: 75,
    siegeBonus: 1.0,
    cultureGroups: ['oceania', 'east_asia', 'europe'],
    icon: '⛵',
    description: '擅長跨洋遠航與登陸突襲的精銳水師。',
  },
  siege_trebuchet: {
    id: 'siege_trebuchet',
    name: '回回砲',
    category: 'siege',
    attack: 22,
    defense: 10,
    range: 3,
    move: 3,
    costGold: 180,
    costFood: 90,
    siegeBonus: 2.6,
    cultureGroups: [],
    icon: '💣',
    description: '重型攻城投石機，攻城戰摧毀城門與城防的終極利器。',
  },
};

export const SKILL_INFO: Record<GeneralSkill, { name: string; desc: string }> = {
  charge: { name: '突擊', desc: '騎兵作戰攻擊力 +25%' },
  volley: { name: '齊射', desc: '遠程單位攻擊力 +25%' },
  siege: { name: '攻城', desc: '對城門與城防傷害 +35%' },
  logistics: { name: '兵站', desc: '部隊移動力 +1，行軍耗糧 -30%' },
  navigator: { name: '遠航', desc: '可直接橫渡深海且海上移動 +2' },
  builder: { name: '築城', desc: '所在城市建設花費 -25%' },
};
