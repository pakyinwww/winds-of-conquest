import { MAP_HEIGHT, MAP_WIDTH, TerrainType, Tile, wrapX } from './types';

// Equirectangular projection tuned for playable world (lat 76N .. 58S, lon -180 .. 180)
export const MIN_LAT = -58;
export const MAX_LAT = 76;
export const MIN_LON = -180;
export const MAX_LON = 180;

export function geoToGrid(lat: number, lon: number): { x: number; y: number } {
  const x = wrapX(Math.round(((lon - MIN_LON) / (MAX_LON - MIN_LON)) * (MAP_WIDTH - 1)));
  const yNorm = (MAX_LAT - lat) / (MAX_LAT - MIN_LAT);
  const y = Math.max(0, Math.min(MAP_HEIGHT - 1, Math.round(yNorm * (MAP_HEIGHT - 1))));
  return { x, y };
}

export function gridToGeo(x: number, y: number): { lat: number; lon: number } {
  const lon = MIN_LON + (x / (MAP_WIDTH - 1)) * (MAX_LON - MIN_LON);
  const lat = MAX_LAT - (y / (MAP_HEIGHT - 1)) * (MAX_LAT - MIN_LAT);
  return { lat, lon };
}

type Poly = [number, number][]; // [lon, lat]

function pointInPoly(lon: number, lat: number, poly: Poly): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    const intersect =
      yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function hashNoise(x: number, y: number, seed = 1337): number {
  let n = Math.imul(x + 374761393, 668265263) ^ Math.imul(y + 1274126177, 2246822519) ^ seed;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothNoise(x: number, y: number, scale: number, seed: number): number {
  const sx = x / scale;
  const sy = y / scale;
  const x0 = Math.floor(sx);
  const y0 = Math.floor(sy);
  const fx = sx - x0;
  const fy = sy - y0;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hashNoise(x0, y0, seed);
  const b = hashNoise(x0 + 1, y0, seed);
  const c = hashNoise(x0, y0 + 1, seed);
  const d = hashNoise(x0 + 1, y0 + 1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

// Major Landmass Polygons [lon, lat]
const LAND_POLYGONS: Poly[] = [
  // Eurasia (Mainland)
  [
    [-9, 37], [-9, 43], [-2, 43], [-5, 48], [2, 51], [8, 54], [10, 58], [14, 55],
    [20, 55], [24, 60], [29, 60], [22, 65], [16, 69], [28, 71], [40, 68], [58, 70],
    [72, 72], [102, 74], [135, 72], [165, 69], [178, 66], [166, 60], [160, 52],
    [156, 58], [142, 54], [136, 44], [130, 42], [129, 35], [126, 35], [125, 40],
    [120, 40], [122, 37], [119, 35], [122, 31], [120, 25], [114, 22], [108, 21],
    [109, 12], [104, 10], [101, 13], [103, 2], [100, 6], [97, 16], [91, 22],
    [87, 21], [80, 10], [77, 8], [72, 20], [67, 24], [60, 25], [56, 26], [51, 29],
    [48, 30], [50, 26], [56, 24], [59, 22], [53, 16], [44, 13], [39, 21], [35, 29],
    [32, 31], [35, 34], [36, 37], [27, 37], [26, 40], [23, 38], [20, 40], [14, 45],
    [12, 44], [16, 40], [15, 38], [12, 41], [8, 44], [3, 43], [0, 38], [-5, 36],
  ],
  // Scandinavia Peninsula (Norway/Sweden)
  [
    [5, 59], [5, 62], [10, 65], [16, 69], [25, 71], [30, 70], [24, 66],
    [20, 63], [18, 59], [16, 56], [12, 56], [10, 59],
  ],
  // British Isles
  [[-6, 50], [-5, 55], [-5, 58], [-2, 58], [1, 53], [1, 51], [-3, 50]],
  [[-10, 52], [-10, 55], [-6, 55], [-6, 52]],
  // Iceland
  [[-24, 64], [-22, 66], [-14, 66], [-14, 64]],
  // Greenland
  [
    [-46, 60], [-54, 67], [-60, 74], [-40, 76], [-20, 75], [-18, 70],
    [-34, 65], [-42, 60],
  ],
  // Japan (Kyushu + Honshu + Hokkaido)
  [[130, 31], [130, 34], [136, 35], [141, 36], [142, 41], [145, 44], [141, 45], [139, 40], [134, 36], [131, 33]],
  // Taiwan
  [[120, 22], [122, 22], [122, 25], [120, 25]],
  // Philippines
  [[120, 14], [123, 18], [126, 12], [125, 6], [121, 7], [120, 12]],
  // Sumatra
  [[95, 5], [99, 3], [105, -5], [103, -6], [98, 0]],
  // Java
  [[105, -6], [114, -7], [114, -9], [105, -8]],
  // Borneo
  [[109, 2], [117, 7], [119, 1], [115, -4], [110, -3]],
  // Sri Lanka
  [[79.5, 6], [82, 6], [81.5, 9.5], [79.5, 9.5]],
  // Africa
  [
    [-17, 15], [-16, 21], [-10, 30], [-6, 35], [10, 37], [11, 33], [20, 32],
    [25, 32], [32, 31], [35, 25], [39, 18], [43, 12], [51, 11], [48, 5],
    [41, -2], [40, -11], [35, -20], [33, -26], [28, -33], [19, -35],
    [15, -26], [12, -16], [12, -6], [9, 4], [2, 6], [-8, 5], [-15, 11],
  ],
  // Madagascar
  [[44, -25], [47, -25], [50, -13], [48, -12], [44, -18]],
  // North America
  [
    [-166, 60], [-162, 66], [-156, 71], [-134, 70], [-110, 69], [-92, 68],
    [-82, 63], [-78, 54], [-64, 59], [-55, 52], [-60, 46], [-70, 42],
    [-75, 35], [-81, 25], [-83, 29], [-90, 29], [-97, 26], [-96, 19],
    [-87, 21], [-88, 16], [-83, 10], [-78, 8], [-82, 8], [-92, 14],
    [-105, 20], [-110, 24], [-114, 31], [-121, 34], [-124, 41], [-125, 49],
    [-136, 58], [-152, 60],
  ],
  // Cuba & Caribbean
  [[-84, 22], [-75, 20], [-74, 22], [-83, 23]],
  [[-74, 18], [-68, 18], [-69, 20], [-73, 20]],
  // South America
  [
    [-78, 9], [-72, 12], [-62, 10], [-50, 1], [-35, -6], [-38, -13],
    [-40, -22], [-48, -26], [-54, -35], [-64, -41], [-68, -54], [-74, -52],
    [-73, -40], [-71, -30], [-70, -18], [-81, -5], [-79, 2],
  ],
  // Australia
  [
    [114, -22], [122, -18], [130, -12], [136, -12], [142, -11], [146, -18],
    [153, -27], [150, -37], [141, -38], [135, -35], [124, -34], [115, -34],
    [113, -26],
  ],
  // Tasmania
  [[144.5, -41], [148.5, -41], [148, -43.5], [145, -43.5]],
  // New Guinea
  [[132, -2], [141, -3], [150, -10], [147, -10], [137, -5], [132, -4]],
  // New Zealand
  [[172, -35], [178, -38], [175, -41], [172, -42], [167, -46], [170, -46], [174, -42], [175, -37]],
  // Polynesia / Pacific Islands (Hawaii, Tahiti, Samoa, Fiji — makes Pacific exploration rewarding!)
  [[-158, 19], [-154, 19], [-154, 22], [-158, 22]],
  [[-152, -19], [-148, -19], [-148, -16], [-152, -16]],
  [[-174, -15], [-170, -15], [-170, -13], [-174, -13]],
  [[176, -19], [180, -19], [180, -16], [176, -16]],
];

// Inland Seas / Water Cutouts [lon, lat]
const WATER_CUTOUTS: Poly[] = [
  // Mediterranean Sea
  [
    [-5, 36], [5, 37], [10, 38], [16, 38], [23, 36], [30, 36], [35, 36],
    [35, 32], [25, 32], [15, 32], [11, 34], [10, 37], [-4, 36],
  ],
  // Black Sea
  [[28, 41], [41, 41], [41, 45], [33, 46], [28, 45]],
  // Caspian Sea
  [[48, 37], [54, 37], [53, 46], [47, 46]],
  // Red Sea
  [[33, 29], [35, 29], [43, 13], [41, 13]],
  // Persian Gulf
  [[48, 30], [56, 26], [54, 24], [48, 28]],
  // Baltic Sea
  [[15, 55], [22, 55], [24, 60], [21, 64], [18, 60], [16, 56]],
  // Hudson Bay
  [[-94, 55], [-79, 53], [-79, 63], [-92, 64]],
];

// Biome regions [lon, lat]
const MOUNTAIN_POLYGONS: Poly[] = [
  // Himalayas & Tibetan Plateau
  [[72, 36], [82, 37], [98, 36], [103, 29], [96, 27], [84, 28], [75, 32]],
  // Alps & Carpathians
  [[5, 45], [16, 47], [25, 46], [23, 44], [13, 45], [6, 44]],
  // Caucasus
  [[39, 43], [48, 42], [47, 40], [40, 41]],
  // Urals
  [[58, 66], [62, 66], [61, 52], [57, 52]],
  // Zagros / Iranian mountains
  [[44, 37], [56, 30], [54, 28], [43, 35]],
  // Rockies
  [[-126, 56], [-115, 54], [-105, 39], [-108, 32], [-115, 36], [-122, 48]],
  // Andes
  [[-77, 5], [-70, -14], [-67, -28], [-70, -48], [-73, -46], [-72, -20], [-80, -4]],
  // Ethiopian Highlands
  [[36, 13], [41, 12], [40, 6], [35, 7]],
  // Atlas Mountains
  [[-8, 32], [6, 35], [5, 33], [-7, 30]],
];

const DESERT_POLYGONS: Poly[] = [
  // Sahara
  [[-16, 27], [10, 31], [32, 30], [34, 18], [18, 15], [-15, 16]],
  // Arabia & Syria
  [[36, 32], [48, 30], [58, 22], [45, 14], [38, 22]],
  // Gobi & Taklamakan
  [[76, 41], [95, 43], [112, 43], [108, 38], [88, 38], [76, 38]],
  // Central Asia Karakum / Kyzylkum
  [[54, 43], [67, 44], [66, 38], [54, 38]],
  // Australian Outback
  [[116, -22], [139, -21], [140, -31], [120, -31]],
  // Kalahari
  [[15, -20], [24, -20], [23, -29], [15, -28]],
  // Sonoran / SW North America
  [[-117, 35], [-104, 34], [-102, 24], [-112, 24]],
];

const STEPPE_POLYGONS: Poly[] = [
  // Great Eurasian Steppe (Mongolia -> Kazakhstan -> Ukraine)
  [[30, 49], [52, 52], [85, 52], [120, 49], [122, 42], [102, 43], [70, 44], [48, 46], [30, 46]],
  // Great Plains (North America)
  [[-110, 51], [-96, 50], [-96, 32], [-106, 32]],
  // Pampas (South America)
  [[-66, -30], [-56, -32], [-60, -41], [-68, -40]],
];

const JUNGLE_POLYGONS: Poly[] = [
  // Amazon
  [[-76, 3], [-50, 0], [-48, -12], [-70, -14]],
  // Congo Basin
  [[10, 4], [29, 4], [28, -8], [12, -8]],
  // Southeast Asia & Indonesia
  [[95, 20], [109, 18], [126, 8], [120, -9], [95, -6]],
  // Central America & Yucatan
  [[-96, 20], [-83, 21], [-77, 8], [-92, 14]],
];

// Major river polylines [lon, lat]
const RIVERS: Poly[] = [
  // Yellow River (黃河)
  [[97, 35], [103, 36], [107, 40], [111, 39], [111, 35], [116, 35], [119, 37]],
  // Yangtze River (長江)
  [[98, 30], [104, 29], [108, 30], [114, 30], [119, 32], [121, 31]],
  // Nile (尼羅河)
  [[32, 2], [32, 10], [33, 16], [32, 23], [31, 31]],
  // Euphrates / Tigris (兩河流域)
  [[39, 37], [43, 35], [45, 32], [48, 30]],
  // Indus (印度河)
  [[74, 34], [71, 30], [68, 25]],
  // Ganges (恆河)
  [[78, 30], [83, 26], [88, 23]],
  // Danube (多瑙河)
  [[10, 48], [16, 48], [20, 45], [29, 45]],
  // Volga (伏爾加河)
  [[38, 57], [45, 56], [48, 51], [48, 46]],
  // Mississippi (密西西比河)
  [[-94, 46], [-91, 41], [-90, 35], [-90, 29]],
  // Amazon (亞馬遜河)
  [[-74, -4], [-64, -3], [-55, -2], [-50, 0]],
];

function paintRiver(tiles: Tile[], polyline: Poly) {
  for (let i = 0; i < polyline.length - 1; i++) {
    const p0 = geoToGrid(polyline[i][1], polyline[i][0]);
    const p1 = geoToGrid(polyline[i + 1][1], polyline[i + 1][0]);
    const steps = Math.max(Math.abs(p1.x - p0.x), Math.abs(p1.y - p0.y), 1) * 2;
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const gx = wrapX(Math.round(p0.x + (p1.x - p0.x) * t));
      const gy = Math.max(0, Math.min(MAP_HEIGHT - 1, Math.round(p0.y + (p1.y - p0.y) * t)));
      const tile = tiles[gy * MAP_WIDTH + gx];
      if (tile.terrain !== 'deep_ocean' && tile.terrain !== 'shallow_sea' && tile.terrain !== 'mountain') {
        tile.terrain = 'river';
      }
    }
  }
}

export function generateWorldMap(): Tile[] {
  const tiles: Tile[] = new Array(MAP_WIDTH * MAP_HEIGHT);

  // Pass 1: Land vs Deep Ocean
  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      const { lat, lon } = gridToGeo(x, y);
      // Slight organic coastline jitter using deterministic noise
      const jitterLon = (smoothNoise(x, y, 3.5, 101) - 0.5) * 1.4;
      const jitterLat = (smoothNoise(x, y, 3.5, 202) - 0.5) * 1.1;
      const jLon = lon + jitterLon;
      const jLat = lat + jitterLat;

      let isLand = false;
      for (const poly of LAND_POLYGONS) {
        if (pointInPoly(jLon, jLat, poly)) {
          isLand = true;
          break;
        }
      }
      if (isLand) {
        for (const cut of WATER_CUTOUTS) {
          if (pointInPoly(lon, lat, cut)) {
            isLand = false;
            break;
          }
        }
      }

      const elev = smoothNoise(x, y, 6, 303);
      let terrain: TerrainType = 'deep_ocean';

      if (isLand) {
        terrain = 'plains';
        if (lat > 59 || lat < -50) {
          terrain = 'tundra';
        } else if (MOUNTAIN_POLYGONS.some((p) => pointInPoly(lon, lat, p))) {
          terrain = elev > 0.3 ? 'mountain' : 'steppe';
        } else if (DESERT_POLYGONS.some((p) => pointInPoly(lon, lat, p))) {
          terrain = 'desert';
        } else if (JUNGLE_POLYGONS.some((p) => pointInPoly(lon, lat, p))) {
          terrain = 'jungle';
        } else if (STEPPE_POLYGONS.some((p) => pointInPoly(lon, lat, p))) {
          terrain = 'steppe';
        } else {
          const forestNoise = smoothNoise(x, y, 5, 404);
          if ((lat > 44 && forestNoise > 0.42) || (lat > 20 && forestNoise > 0.62) || (lat < -25 && forestNoise > 0.58)) {
            terrain = 'forest';
          }
        }
      }

      tiles[y * MAP_WIDTH + x] = {
        x,
        y,
        terrain,
        building: null,
        ownerFactionId: null,
        cityId: null,
        territoryCityId: null,
        elevation: elev,
      };
    }
  }

  // Pass 2: Rivers
  for (const r of RIVERS) {
    paintRiver(tiles, r);
  }

  // Pass 3: Shallow coastal seas (within 2 squares of land)
  const isLandTile = (x: number, y: number): boolean => {
    if (y < 0 || y >= MAP_HEIGHT) return false;
    const t = tiles[y * MAP_WIDTH + wrapX(x)].terrain;
    return t !== 'deep_ocean' && t !== 'shallow_sea';
  };

  for (let y = 0; y < MAP_HEIGHT; y++) {
    for (let x = 0; x < MAP_WIDTH; x++) {
      const tile = tiles[y * MAP_WIDTH + x];
      if (tile.terrain !== 'deep_ocean') continue;
      let nearLand = false;
      for (let dy = -2; dy <= 2 && !nearLand; dy++) {
        for (let dx = -2; dx <= 2 && !nearLand; dx++) {
          if (Math.abs(dx) + Math.abs(dy) <= 3 && isLandTile(x + dx, y + dy)) {
            nearLand = true;
          }
        }
      }
      if (nearLand) {
        tile.terrain = 'shallow_sea';
      }
    }
  }

  return tiles;
}

export function findNearestLandTile(tiles: Tile[], gx: number, gy: number): { x: number; y: number } {
  const isGood = (x: number, y: number) => {
    if (y < 1 || y >= MAP_HEIGHT - 1) return false;
    const t = tiles[y * MAP_WIDTH + wrapX(x)].terrain;
    return t !== 'deep_ocean' && t !== 'shallow_sea' && t !== 'mountain';
  };
  if (isGood(gx, gy)) return { x: wrapX(gx), y: gy };
  for (let r = 1; r <= 8; r++) {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
        if (isGood(gx + dx, gy + dy)) {
          return { x: wrapX(gx + dx), y: gy + dy };
        }
      }
    }
  }
  return { x: wrapX(gx), y: gy };
}
