import {
  Army,
  City,
  CultureGroup,
  Faction,
  GameState,
  General,
  GeneralSkill,
  MAP_HEIGHT,
  MAP_WIDTH,
  Squad,
  Tile,
  UnitTypeId,
  tileIndex,
  wrapX,
} from './types';
import { findNearestLandTile, generateWorldMap, geoToGrid } from './worldGen';
import { t, tFaction } from '../i18n';

export interface FactionSeed {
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
  navigationLevel: number;
  description: string;
  cities: {
    id: string;
    name: string;
    lat: number;
    lon: number;
    isCapital?: boolean;
    population: number;
    defense: number;
    specialty: string;
  }[];
  generals: {
    id: string;
    name: string;
    politics: number;
    combat: number;
    intellect: number;
    skill: GeneralSkill;
    age: number;
  }[];
  startingUnits: UnitTypeId[];
}

export const SCENARIO_1206_FACTIONS: FactionSeed[] = [
  {
    id: 'mongol',
    name: '大蒙古國',
    shortName: '蒙古',
    rulerName: '鐵木真',
    color: '#1f5c99',
    secondaryColor: '#d9a441',
    region: '東亞草原',
    cultureGroup: 'nomad',
    gold: 1100,
    food: 1600,
    navigationLevel: 1,
    description: '1206 年斡難河畔大忽里台，鐵木真受尊「成吉思汗」。以天下無雙的蒙古騎射席捲歐亞草原。',
    cities: [
      { id: 'karakorum', name: '哈拉和林', lat: 47.2, lon: 102.8, isCapital: true, population: 42000, defense: 140, specialty: '蒙古駿馬' },
      { id: 'onon', name: '斡難河營', lat: 49.0, lon: 111.0, population: 24000, defense: 100, specialty: '貂皮' },
    ],
    generals: [
      { id: 'temujin', name: '鐵木真', politics: 95, combat: 99, intellect: 96, skill: 'charge', age: 44 },
      { id: 'subutai', name: '速不台', politics: 82, combat: 98, intellect: 95, skill: 'logistics', age: 31 },
      { id: 'jebe', name: '哲別', politics: 70, combat: 96, intellect: 88, skill: 'volley', age: 34 },
      { id: 'muqali', name: '木華黎', politics: 88, combat: 92, intellect: 90, skill: 'siege', age: 36 },
    ],
    startingUnits: ['mongol_horse_archer', 'mongol_horse_archer', 'steppe_lancer'],
  },
  {
    id: 'jin',
    name: '大金帝國',
    shortName: '大金',
    rulerName: '完顏璟',
    color: '#c98a1c',
    secondaryColor: '#4a2b0a',
    region: '華北滿洲',
    cultureGroup: 'east_asia',
    gold: 1400,
    food: 1800,
    navigationLevel: 1,
    description: '據有華北與東北肥沃平原的女真帝國，鐵浮屠與中原農耕兼備，正面臨北方蒼狼崛起。',
    cities: [
      { id: 'zhongdu', name: '中都', lat: 39.9, lon: 116.4, isCapital: true, population: 95000, defense: 210, specialty: '鐵器' },
      { id: 'bianjing', name: '汴京', lat: 34.8, lon: 114.3, population: 82000, defense: 180, specialty: '錦緞' },
      { id: 'shangjing', name: '上京', lat: 45.5, lon: 126.9, population: 38000, defense: 130, specialty: '人蔘' },
    ],
    generals: [
      { id: 'wanyan_jing', name: '完顏璟', politics: 80, combat: 76, intellect: 82, skill: 'builder', age: 38 },
      { id: 'puxian', name: '完顏陳和尚', politics: 72, combat: 94, intellect: 84, skill: 'charge', age: 25 },
      { id: 'wanyan_gang', name: '完顏綱', politics: 75, combat: 83, intellect: 78, skill: 'siege', age: 40 },
    ],
    startingUnits: ['steppe_lancer', 'infantry', 'song_crossbow'],
  },
  {
    id: 'song',
    name: '南宋王朝',
    shortName: '南宋',
    rulerName: '趙擴',
    color: '#2e856e',
    secondaryColor: '#e8d7a8',
    region: '江南華南',
    cultureGroup: 'east_asia',
    gold: 2000,
    food: 2200,
    navigationLevel: 2,
    description: '富甲天下、工藝與遠洋航海極度發達的江南帝國，坐擁神臂弩與繁華港市。',
    cities: [
      { id: 'linan', name: '臨安', lat: 30.2, lon: 120.2, isCapital: true, population: 120000, defense: 200, specialty: '絲綢' },
      { id: 'xiangyang', name: '襄陽', lat: 32.0, lon: 112.1, population: 65000, defense: 230, specialty: '茶葉' },
      { id: 'quanzhou', name: '泉州', lat: 24.9, lon: 118.6, population: 78000, defense: 160, specialty: '青花瓷' },
    ],
    generals: [
      { id: 'meng_gong', name: '孟珙', politics: 84, combat: 93, intellect: 91, skill: 'builder', age: 26 },
      { id: 'bi_zaiyu', name: '畢再遇', politics: 74, combat: 89, intellect: 86, skill: 'volley', age: 42 },
      { id: 'yu_jie', name: '余玠', politics: 89, combat: 82, intellect: 90, skill: 'siege', age: 30 },
    ],
    startingUnits: ['song_crossbow', 'song_crossbow', 'infantry'],
  },
  {
    id: 'kamakura',
    name: '鎌倉幕府',
    shortName: '日本',
    rulerName: '北條義時',
    color: '#b83232',
    secondaryColor: '#f5efe0',
    region: '日本列島',
    cultureGroup: 'east_asia',
    gold: 1100,
    food: 1400,
    navigationLevel: 2,
    description: '雄踞東瀛列島的武家政權，精銳鎌倉武士近戰冠絕東亞，善於跨海作戰。',
    cities: [
      { id: 'kamakura', name: '鎌倉', lat: 35.3, lon: 139.5, isCapital: true, population: 62000, defense: 175, specialty: '日本刀' },
      { id: 'kyoto', name: '京都', lat: 35.0, lon: 135.7, population: 74000, defense: 160, specialty: '和紙' },
    ],
    generals: [
      { id: 'hojo_yoshitoki', name: '北條義時', politics: 91, combat: 84, intellect: 92, skill: 'builder', age: 43 },
      { id: 'wada_yoshimori', name: '和田義盛', politics: 68, combat: 91, intellect: 75, skill: 'charge', age: 59 },
      { id: 'kono_michinobu', name: '河野通信', politics: 74, combat: 85, intellect: 80, skill: 'navigator', age: 50 },
    ],
    startingUnits: ['samurai', 'samurai', 'polynesian_canoe'],
  },
  {
    id: 'khwarazm',
    name: '花剌子模',
    shortName: '花剌子模',
    rulerName: '摩訶末二世',
    color: '#6b3fa0',
    secondaryColor: '#e6c25b',
    region: '中亞波斯',
    cultureGroup: 'islam',
    gold: 1500,
    food: 1500,
    navigationLevel: 1,
    description: '掌控絲路十字路口撒馬爾罕的中亞強權，富庶繁榮、騎兵精銳。',
    cities: [
      { id: 'samarkand', name: '撒馬爾罕', lat: 39.6, lon: 66.9, isCapital: true, population: 88000, defense: 195, specialty: '寶石地毯' },
      { id: 'urgench', name: '玉龍傑赤', lat: 42.3, lon: 59.1, population: 64000, defense: 165, specialty: '良馬' },
      { id: 'nishapur', name: '內沙布爾', lat: 36.2, lon: 58.8, population: 58000, defense: 150, specialty: '綠松石' },
    ],
    generals: [
      { id: 'muhammad_ii', name: '摩訶末二世', politics: 78, combat: 84, intellect: 79, skill: 'charge', age: 37 },
      { id: 'jalal_ad_din', name: '札蘭丁', politics: 81, combat: 96, intellect: 88, skill: 'charge', age: 22 },
      { id: 'timur_malik', name: '帖木兒滅里', politics: 75, combat: 91, intellect: 85, skill: 'siege', age: 35 },
    ],
    startingUnits: ['mamluk', 'steppe_lancer', 'camel_raider'],
  },
  {
    id: 'abbasid',
    name: '阿拔斯王朝',
    shortName: '阿拔斯',
    rulerName: '納賽爾',
    color: '#1b6e44',
    secondaryColor: '#e8d078',
    region: '兩河流域',
    cultureGroup: 'islam',
    gold: 1600,
    food: 1500,
    navigationLevel: 2,
    description: '坐鎮智慧之都巴格達的哈里發政權，學術與商業文化領先世界。',
    cities: [
      { id: 'baghdad', name: '巴格達', lat: 33.3, lon: 44.4, isCapital: true, population: 110000, defense: 200, specialty: '典籍香料' },
      { id: 'basra', name: '巴斯拉', lat: 30.5, lon: 47.8, population: 56000, defense: 140, specialty: '椰棗珍珠' },
    ],
    generals: [
      { id: 'al_nasir', name: '納賽爾', politics: 90, combat: 76, intellect: 93, skill: 'builder', age: 48 },
      { id: 'ibn_al_qassab', name: '卡薩布', politics: 80, combat: 86, intellect: 84, skill: 'logistics', age: 42 },
    ],
    startingUnits: ['mamluk', 'camel_raider', 'siege_trebuchet'],
  },
  {
    id: 'ayyubid',
    name: '阿尤布王朝',
    shortName: '阿尤布',
    rulerName: '阿迪勒',
    color: '#c9a227',
    secondaryColor: '#1e352f',
    region: '埃及敘利亞',
    cultureGroup: 'islam',
    gold: 1550,
    food: 1700,
    navigationLevel: 2,
    description: '薩拉丁開創的尼羅河與黎凡特帝國，馬穆魯克精騎雄霸東地中海。',
    cities: [
      { id: 'cairo', name: '開羅', lat: 30.0, lon: 31.2, isCapital: true, population: 105000, defense: 195, specialty: '亞麻紙莎' },
      { id: 'damascus', name: '大馬士革', lat: 33.5, lon: 36.3, population: 72000, defense: 180, specialty: '大馬士革鋼' },
    ],
    generals: [
      { id: 'al_adil', name: '阿迪勒', politics: 91, combat: 85, intellect: 90, skill: 'logistics', age: 61 },
      { id: 'al_kamil', name: '卡米勒', politics: 88, combat: 84, intellect: 89, skill: 'builder', age: 29 },
      { id: 'baibars_anc', name: '拜巴爾斯', politics: 82, combat: 94, intellect: 88, skill: 'charge', age: 24 },
    ],
    startingUnits: ['mamluk', 'mamluk', 'camel_raider'],
  },
  {
    id: 'delhi',
    name: '德里蘇丹國',
    shortName: '德里',
    rulerName: '艾伯克',
    color: '#d96b27',
    secondaryColor: '#f5e6c8',
    region: '印度次大陸',
    cultureGroup: 'india_sea',
    gold: 1450,
    food: 1900,
    navigationLevel: 2,
    description: '1206 年於北印度建立的強大蘇丹國，擁有撼動大地的南亞戰象軍團。',
    cities: [
      { id: 'delhi', name: '德里', lat: 28.6, lon: 77.2, isCapital: true, population: 98000, defense: 190, specialty: '香料棉布' },
      { id: 'lahore', name: '拉合爾', lat: 31.5, lon: 74.3, population: 64000, defense: 165, specialty: '寶石' },
    ],
    generals: [
      { id: 'aibak', name: '庫特布丁·艾伯克', politics: 86, combat: 91, intellect: 85, skill: 'siege', age: 56 },
      { id: 'iltutmish', name: '伊勒圖特米什', politics: 90, combat: 88, intellect: 89, skill: 'builder', age: 32 },
    ],
    startingUnits: ['war_elephant', 'mamluk', 'infantry'],
  },
  {
    id: 'khmer',
    name: '高棉帝國',
    shortName: '高棉',
    rulerName: '闍耶跋摩七世',
    color: '#8f4f24',
    secondaryColor: '#f2cf66',
    region: '東南亞',
    cultureGroup: 'india_sea',
    gold: 1250,
    food: 1700,
    navigationLevel: 2,
    description: '吳哥王朝的巔峰盛世，精於雨林戰象與南洋群島海運貿易。',
    cities: [
      { id: 'angkor', name: '吳哥', lat: 13.4, lon: 103.8, isCapital: true, population: 86000, defense: 185, specialty: '檀香象牙' },
    ],
    generals: [
      { id: 'jayavarman', name: '闍耶跋摩七世', politics: 94, combat: 87, intellect: 91, skill: 'builder', age: 60 },
      { id: 'indravarman', name: '因陀羅跋摩', politics: 80, combat: 84, intellect: 82, skill: 'navigator', age: 35 },
    ],
    startingUnits: ['war_elephant', 'infantry', 'polynesian_canoe'],
  },
  {
    id: 'hre',
    name: '神聖羅馬帝國',
    shortName: '神羅',
    rulerName: '腓特烈二世',
    color: '#b8942e',
    secondaryColor: '#222222',
    region: '中歐',
    cultureGroup: 'europe',
    gold: 1600,
    food: 1650,
    navigationLevel: 2,
    description: '歐陸心臟的帝國聯盟，重裝鐵甲騎士與堅固石城是其核心底蘊。',
    cities: [
      { id: 'vienna', name: '維也納', lat: 48.2, lon: 16.4, isCapital: true, population: 78000, defense: 195, specialty: '精鋼盔甲' },
      { id: 'aachen', name: '亞琛', lat: 50.8, lon: 6.1, population: 66000, defense: 180, specialty: '葡萄酒' },
      { id: 'rome', name: '羅馬', lat: 41.9, lon: 12.5, population: 72000, defense: 185, specialty: '大理石' },
    ],
    generals: [
      { id: 'frederick_ii', name: '腓特烈二世', politics: 93, combat: 88, intellect: 96, skill: 'builder', age: 28 },
      { id: 'hermann_salza', name: '薩爾察', politics: 87, combat: 89, intellect: 88, skill: 'charge', age: 36 },
    ],
    startingUnits: ['heavy_cavalry', 'heavy_cavalry', 'infantry'],
  },
  {
    id: 'france',
    name: '法蘭西王國',
    shortName: '法蘭西',
    rulerName: '腓力二世',
    color: '#254a99',
    secondaryColor: '#f0d264',
    region: '西歐',
    cultureGroup: 'europe',
    gold: 1500,
    food: 1600,
    navigationLevel: 2,
    description: '卡佩王朝中興之主腓力奧古斯都治下的西歐強國，坐擁大西洋航向新大陸的前線港口。',
    cities: [
      { id: 'paris', name: '巴黎', lat: 48.8, lon: 2.3, isCapital: true, population: 84000, defense: 195, specialty: '葡萄酒' },
      { id: 'bordeaux', name: '波爾多', lat: 44.8, lon: -0.6, population: 54000, defense: 155, specialty: '呢絨' },
    ],
    generals: [
      { id: 'philip_ii', name: '腓力二世', politics: 92, combat: 89, intellect: 91, skill: 'siege', age: 41 },
      { id: 'william_roches', name: '羅什爵士', politics: 78, combat: 88, intellect: 82, skill: 'charge', age: 40 },
    ],
    startingUnits: ['heavy_cavalry', 'infantry', 'siege_trebuchet'],
  },
  {
    id: 'byzantium',
    name: '尼西亞／拜占庭',
    shortName: '拜占庭',
    rulerName: '狄奧多爾一世',
    color: '#7a224d',
    secondaryColor: '#e5be52',
    region: '巴爾幹安納托利亞',
    cultureGroup: 'europe',
    gold: 1350,
    food: 1400,
    navigationLevel: 2,
    description: '羅馬帝國正統繼承者，扼守博斯普魯斯海峽與歐亞交通咽喉。',
    cities: [
      { id: 'constantinople', name: '君士坦丁堡', lat: 41.0, lon: 28.9, isCapital: true, population: 105000, defense: 240, specialty: '紫錦玻璃' },
    ],
    generals: [
      { id: 'theodore_i', name: '狄奧多爾一世', politics: 86, combat: 87, intellect: 88, skill: 'builder', age: 32 },
      { id: 'john_vatatzes', name: '約翰三世', politics: 90, combat: 85, intellect: 89, skill: 'logistics', age: 28 },
    ],
    startingUnits: ['heavy_cavalry', 'infantry', 'polynesian_canoe'],
  },
  {
    id: 'mali',
    name: '馬利／加納王國',
    shortName: '馬利',
    rulerName: '松迪亞塔',
    color: '#c45b18',
    secondaryColor: '#f5d76e',
    region: '西非',
    cultureGroup: 'africa',
    gold: 1850,
    food: 1300,
    navigationLevel: 1,
    description: '掌控撒哈拉黃金與食鹽商路的西非富庶王國，金庫充盈，可沿大西洋探險。',
    cities: [
      { id: 'timbuktu', name: '廷巴克圖', lat: 16.7, lon: -3.0, isCapital: true, population: 64000, defense: 160, specialty: '黃金巖鹽' },
      { id: 'niani', name: '尼亞尼', lat: 11.4, lon: -8.4, population: 52000, defense: 145, specialty: '象牙黃金' },
    ],
    generals: [
      { id: 'sundiata', name: '松迪亞塔', politics: 92, combat: 91, intellect: 90, skill: 'logistics', age: 25 },
      { id: 'tiramakhan', name: '提拉馬漢', politics: 75, combat: 89, intellect: 80, skill: 'charge', age: 32 },
    ],
    startingUnits: ['camel_raider', 'mamluk', 'infantry'],
  },
  {
    id: 'maya',
    name: '瑪雅城邦聯盟',
    shortName: '瑪雅',
    rulerName: '胡納克·塞爾',
    color: '#1b8a78',
    secondaryColor: '#e8c547',
    region: '中美洲',
    cultureGroup: 'americas',
    gold: 1200,
    food: 1600,
    navigationLevel: 1,
    description: '雄踞猶加敦半島與中美洲雨林的古老文明，美洲豹戰士令敵膽寒。',
    cities: [
      { id: 'chichen_itza', name: '奇琴伊察', lat: 20.6, lon: -88.5, isCapital: true, population: 68000, defense: 175, specialty: '可可黑曜石' },
      { id: 'mayapan', name: '馬雅潘', lat: 20.0, lon: -99.1, population: 58000, defense: 160, specialty: '翡翠羽飾' },
    ],
    generals: [
      { id: 'hunac_ceel', name: '胡納克·塞爾', politics: 86, combat: 90, intellect: 88, skill: 'charge', age: 36 },
      { id: 'kukulkan_gen', name: '羽蛇祭司王', politics: 84, combat: 83, intellect: 92, skill: 'builder', age: 40 },
    ],
    startingUnits: ['jaguar_warrior', 'jaguar_warrior', 'inca_slinger'],
  },
  {
    id: 'inca',
    name: '庫斯科王國（印加）',
    shortName: '印加',
    rulerName: '辛奇·羅卡',
    color: '#c43b5c',
    secondaryColor: '#f5d04c',
    region: '南美安地斯',
    cultureGroup: 'americas',
    gold: 1350,
    food: 1650,
    navigationLevel: 1,
    description: '太陽神子民於安地斯高原崛起，擅長山地築城與高原遠程投石戰術。',
    cities: [
      { id: 'cusco', name: '庫斯科', lat: -13.5, lon: -71.9, isCapital: true, population: 66000, defense: 190, specialty: '黃金馬鈴薯' },
      { id: 'quito', name: '基多', lat: -0.2, lon: -78.5, population: 46000, defense: 150, specialty: '羊駝毛' },
    ],
    generals: [
      { id: 'sinchi_roca', name: '辛奇·羅卡', politics: 88, combat: 87, intellect: 86, skill: 'builder', age: 34 },
      { id: 'lloque_yupanqui', name: '尤潘基', politics: 82, combat: 89, intellect: 84, skill: 'volley', age: 29 },
    ],
    startingUnits: ['inca_slinger', 'jaguar_warrior', 'infantry'],
  },
  {
    id: 'polynesia',
    name: '玻里尼西亞航海聯盟',
    shortName: '玻里尼西亞',
    rulerName: '圖伊·湯加',
    color: '#0e87a8',
    secondaryColor: '#f7e097',
    region: '大洋洲太平洋',
    cultureGroup: 'oceania',
    gold: 1100,
    food: 1450,
    navigationLevel: 3, // Starts able to cross deep oceans!
    description: '生來便能觀星橫渡太平洋的遠洋傳奇民族，開局即可縱橫深海探索美洲與亞洲！',
    cities: [
      { id: 'tahiti', name: '大溪地', lat: -17.6, lon: -149.5, isCapital: true, population: 36000, defense: 135, specialty: '黑珍珠' },
      { id: 'aotearoa', name: '長白雲之鄉', lat: -36.8, lon: 174.7, population: 34000, defense: 135, specialty: '玉石魚乾' },
    ],
    generals: [
      { id: 'tui_tonga', name: '圖伊·湯加', politics: 84, combat: 86, intellect: 89, skill: 'navigator', age: 33 },
      { id: 'kupe', name: '庫佩船長', politics: 76, combat: 88, intellect: 90, skill: 'navigator', age: 38 },
    ],
    startingUnits: ['polynesian_canoe', 'polynesian_canoe', 'infantry'],
  },
];

let uidCounter = 1;
export function nextUid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${uidCounter}`;
}

export function claimCityTerritory(tiles: Tile[], city: City): void {
  const r = city.territoryRadius;
  for (let dy = -r; dy <= r; dy++) {
    const ty = city.y + dy;
    if (ty < 0 || ty >= MAP_HEIGHT) continue;
    for (let dx = -r; dx <= r; dx++) {
      const tx = wrapX(city.x + dx);
      const t = tiles[tileIndex(tx, ty)];
      if (t.cityId && t.cityId !== city.id) continue;
      if (!t.territoryCityId || t.territoryCityId === city.id) {
        t.territoryCityId = city.id;
        t.ownerFactionId = city.factionId;
      }
    }
  }
  const center = tiles[tileIndex(city.x, city.y)];
  center.cityId = city.id;
  center.territoryCityId = city.id;
  center.ownerFactionId = city.factionId;
  center.building = null;
}

export function updateFogOfWar(state: GameState): void {
  const { fog, playerFactionId, cities, armies } = state;
  // Downgrade currently visible (2) to explored (1)
  for (let i = 0; i < fog.length; i++) {
    if (fog[i] === 2) fog[i] = 1;
  }

  const revealCircle = (cx: number, cy: number, radius: number) => {
    for (let dy = -radius; dy <= radius; dy++) {
      const y = cy + dy;
      if (y < 0 || y >= MAP_HEIGHT) continue;
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy <= radius * radius + 1) {
          fog[tileIndex(cx + dx, y)] = 2;
        }
      }
    }
  };

  for (const city of Object.values(cities)) {
    if (city.factionId === playerFactionId) {
      revealCircle(city.x, city.y, city.territoryRadius + 4);
    }
  }
  for (const army of Object.values(armies)) {
    if (army.factionId === playerFactionId) {
      revealCircle(army.x, army.y, army.isNaval ? 5 : 4);
    }
  }
}

function seedInitialBuildings(tiles: Tile[], city: City, cultureGroup: CultureGroup) {
  const candidates: Tile[] = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const y = city.y + dy;
      if (y < 0 || y >= MAP_HEIGHT) continue;
      const t = tiles[tileIndex(city.x + dx, y)];
      if (t.terrain !== 'deep_ocean' && t.terrain !== 'shallow_sea' && t.terrain !== 'mountain' && !t.cityId) {
        candidates.push(t);
      }
    }
  }
  if (candidates[0]) {
    candidates[0].building = cultureGroup === 'nomad' ? 'pasture' : 'farm';
  }
  if (candidates[1]) {
    candidates[1].building = 'market';
  }
  if (candidates[2] && city.isCapital) {
    candidates[2].building = 'barracks';
  }
}

export function createScenario1206State(playerFactionId: string): GameState {
  const tiles = generateWorldMap();
  const fog = new Uint8Array(MAP_WIDTH * MAP_HEIGHT); // 0 = unexplored parchment

  const factions: Record<string, Faction> = {};
  const cities: Record<string, City> = {};
  const generals: Record<string, General> = {};
  const armies: Record<string, Army> = {};

  for (const seed of SCENARIO_1206_FACTIONS) {
    const capitalSeed = seed.cities.find((c) => c.isCapital) || seed.cities[0];

    factions[seed.id] = {
      id: seed.id,
      name: seed.name,
      shortName: seed.shortName,
      rulerName: seed.rulerName,
      color: seed.color,
      secondaryColor: seed.secondaryColor,
      region: seed.region,
      cultureGroup: seed.cultureGroup,
      gold: seed.gold,
      food: seed.food,
      isPlayer: seed.id === playerFactionId,
      isEliminated: false,
      capitalCityId: capitalSeed.id,
      navigationLevel: seed.navigationLevel,
      description: seed.description,
    };

    const createdCities: City[] = [];
    for (const cSeed of seed.cities) {
      const raw = geoToGrid(cSeed.lat, cSeed.lon);
      const pos = findNearestLandTile(tiles, raw.x, raw.y);
      const city: City = {
        id: cSeed.id,
        name: cSeed.name,
        x: pos.x,
        y: pos.y,
        factionId: seed.id,
        isCapital: !!cSeed.isCapital,
        population: cSeed.population,
        defense: cSeed.defense,
        maxDefense: cSeed.defense + 40,
        territoryRadius: 2,
        culture: {
          farming: seed.cultureGroup === 'east_asia' ? 3 : 2,
          herding: seed.cultureGroup === 'nomad' ? 4 : 2,
          tactics: seed.id === 'mongol' ? 4 : 2,
          navigation: seed.navigationLevel,
          architecture: seed.cultureGroup === 'europe' || seed.cultureGroup === 'east_asia' ? 3 : 2,
        },
        garrison: cSeed.isCapital ? 900 : 500,
        specialty: cSeed.specialty,
        builtThisTurn: false,
      };
      cities[city.id] = city;
      createdCities.push(city);
      claimCityTerritory(tiles, city);
      seedInitialBuildings(tiles, city, seed.cultureGroup);
    }

    // Create generals
    const capital = cities[capitalSeed.id];
    seed.generals.forEach((gSeed, idx) => {
      const assignedCity = createdCities[idx % createdCities.length];
      generals[gSeed.id] = {
        id: gSeed.id,
        name: gSeed.name,
        factionId: seed.id,
        politics: gSeed.politics,
        combat: gSeed.combat,
        intellect: gSeed.intellect,
        skill: gSeed.skill,
        age: gSeed.age,
        cityId: assignedCity.id,
        armyId: null,
      };
    });

    // Spawn 1 starting field army near capital led by the first general!
    const leadGen = generals[seed.generals[0].id];
    if (leadGen && capital) {
      // Find adjacent passable tile for the starting army
      let ax = capital.x;
      let ay = capital.y;
      const offsets = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1]];
      for (const [dx, dy] of offsets) {
        const nx = wrapX(capital.x + dx);
        const ny = capital.y + dy;
        if (ny >= 0 && ny < MAP_HEIGHT) {
          const t = tiles[tileIndex(nx, ny)];
          if (t.terrain !== 'deep_ocean' && t.terrain !== 'shallow_sea' && !t.cityId) {
            ax = nx;
            ay = ny;
            break;
          }
        }
      }

      const squads: Squad[] = seed.startingUnits.map((ut) => ({
        id: nextUid('sq'),
        unitType: ut,
        count: 500,
        maxCount: 500,
        morale: 90,
      }));

      const armyId = nextUid('army');
      const maxMp = leadGen.skill === 'logistics' ? 7 : 6;
      armies[armyId] = {
        id: armyId,
        factionId: seed.id,
        generalId: leadGen.id,
        x: ax,
        y: ay,
        squads,
        mp: maxMp,
        maxMp,
        food: 500,
        isNaval: false,
      };
      leadGen.cityId = null;
      leadGen.armyId = armyId;
    }
  }

  const state: GameState = {
    turn: 1,
    year: 1206,
    season: 0,
    playerFactionId,
    tiles,
    fog,
    factions,
    cities,
    generals,
    armies,
    logs: [
      {
        id: nextUid('log'),
        turn: 1,
        year: 1206,
        season: 0,
        type: 'info',
        message: t('logStart', {
          faction: tFaction(playerFactionId).name,
          ruler: tFaction(playerFactionId).rulerName,
        }),
      },
    ],
    activeBattle: null,
    selectedTile: null,
    selectedCityId: factions[playerFactionId].capitalCityId,
    selectedArmyId: null,
    pendingBuildType: null,
  };

  updateFogOfWar(state);
  return state;
}
