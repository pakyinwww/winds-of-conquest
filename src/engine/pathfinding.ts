import {
  Army,
  GameState,
  MAP_HEIGHT,
  MAP_WIDTH,
  TERRAIN_INFO,
  Tile,
  tileIndex,
  wrapX,
} from './types';

export function wrapDistX(x1: number, x2: number): number {
  const raw = Math.abs(wrapX(x1) - wrapX(x2));
  return Math.min(raw, MAP_WIDTH - raw);
}

export function gridDistance(x1: number, y1: number, x2: number, y2: number): number {
  const dx = wrapDistX(x1, x2);
  const dy = Math.abs(y1 - y2);
  return Math.max(dx, dy);
}

export function canFactionCrossDeepOcean(state: GameState, factionId: string, generalId?: string): boolean {
  const faction = state.factions[factionId];
  if (!faction) return false;
  if (faction.navigationLevel >= 2) return true;
  if (generalId && state.generals[generalId]?.skill === 'navigator') return true;
  // Check if faction has any shipyard
  for (const t of state.tiles) {
    if (t.ownerFactionId === factionId && t.building === 'shipyard') return true;
  }
  return false;
}

export function getTileMoveCost(
  tile: Tile,
  canCrossDeep: boolean,
  isNavigator: boolean,
  isWinter: boolean
): number {
  if (tile.terrain === 'deep_ocean') {
    if (!canCrossDeep) return Infinity;
    return isNavigator ? 1.0 : 1.8;
  }
  if (tile.terrain === 'shallow_sea') {
    return isNavigator ? 0.8 : 1.3;
  }
  if (tile.building === 'road' || tile.cityId) {
    return isWinter ? 0.75 : 0.55;
  }
  const base = TERRAIN_INFO[tile.terrain].moveCost;
  return isWinter ? base * 1.25 : base;
}

export interface ReachableResult {
  costs: Map<number, number>; // tileIndex -> cost
  parents: Map<number, number>; // tileIndex -> parent tileIndex
}

const DIRS: [number, number, number][] = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, 1.35],
  [-1, 1, 1.35],
  [1, -1, 1.35],
  [-1, -1, 1.35],
];

export function computeReachableTiles(state: GameState, army: Army): ReachableResult {
  const costs = new Map<number, number>();
  const parents = new Map<number, number>();
  const startIdx = tileIndex(army.x, army.y);
  costs.set(startIdx, 0);

  const general = state.generals[army.generalId];
  const isNavigator = general?.skill === 'navigator';
  const canCrossDeep = canFactionCrossDeepOcean(state, army.factionId, army.generalId);
  const isWinter = state.season === 3;

  // Simple priority queue (binary heap unnecessary for <= ~150 reachable tiles)
  const queue: { x: number; y: number; cost: number }[] = [{ x: army.x, y: army.y, cost: 0 }];

  // Index enemy armies & cities so moving onto an enemy stops there
  const enemyBlocking = new Set<number>();
  for (const other of Object.values(state.armies)) {
    if (other.id !== army.id && other.factionId !== army.factionId) {
      enemyBlocking.add(tileIndex(other.x, other.y));
    }
  }
  for (const city of Object.values(state.cities)) {
    if (city.factionId !== army.factionId) {
      enemyBlocking.add(tileIndex(city.x, city.y));
    }
  }

  while (queue.length > 0) {
    // Pop lowest cost
    let minI = 0;
    for (let i = 1; i < queue.length; i++) {
      if (queue[i].cost < queue[minI].cost) minI = i;
    }
    const cur = queue.splice(minI, 1)[0];
    const curIdx = tileIndex(cur.x, cur.y);

    if (cur.cost > (costs.get(curIdx) ?? Infinity)) continue;
    // Cannot pass THROUGH an enemy army/city (can step onto it to attack)
    if (curIdx !== startIdx && enemyBlocking.has(curIdx)) continue;

    for (const [dx, dy, diagMul] of DIRS) {
      const ny = cur.y + dy;
      if (ny < 0 || ny >= MAP_HEIGHT) continue;
      const nx = wrapX(cur.x + dx);
      const nIdx = tileIndex(nx, ny);
      const nTile = state.tiles[nIdx];

      const stepCost = getTileMoveCost(nTile, canCrossDeep, isNavigator, isWinter) * diagMul;
      if (!Number.isFinite(stepCost)) continue;

      const nextCost = cur.cost + stepCost;
      if (nextCost <= army.mp + 0.01 && nextCost < (costs.get(nIdx) ?? Infinity)) {
        costs.set(nIdx, nextCost);
        parents.set(nIdx, curIdx);
        queue.push({ x: nx, y: ny, cost: nextCost });
      }
    }
  }

  return { costs, parents };
}

export function reconstructPath(
  reachable: ReachableResult,
  startX: number,
  startY: number,
  targetX: number,
  targetY: number
): { x: number; y: number }[] | null {
  const startIdx = tileIndex(startX, startY);
  const targetIdx = tileIndex(targetX, targetY);
  if (!reachable.costs.has(targetIdx)) return null;

  const path: { x: number; y: number }[] = [];
  let cur: number | undefined = targetIdx;
  while (cur !== undefined && cur !== startIdx) {
    const y = Math.floor(cur / MAP_WIDTH);
    const x = cur % MAP_WIDTH;
    path.push({ x, y });
    cur = reachable.parents.get(cur);
  }
  path.reverse();
  return path;
}
