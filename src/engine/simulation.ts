import {
  Army,
  BUILDING_DEFS,
  BuildingType,
  City,
  GameState,
  MAP_HEIGHT,
  MAP_WIDTH,
  Squad,
  UNIT_DEFS,
  UnitTypeId,
  seasonName,
  tileIndex,
  wrapX,
} from './types';
import { computeReachableTiles, gridDistance, reconstructPath } from './pathfinding';
import { claimCityTerritory, nextUid, updateFogOfWar } from './scenario1206';
import { createTacticalBattle } from './tacticalBattle';
import { t, tBuilding, tCity, tFaction, tGeneral, tSeason } from '../i18n';

export function addLog(
  state: GameState,
  message: string,
  type: 'info' | 'combat' | 'build' | 'discovery' | 'conquest' = 'info'
) {
  state.logs.unshift({
    id: nextUid('log'),
    turn: state.turn,
    year: state.year,
    season: state.season,
    message,
    type,
  });
  if (state.logs.length > 60) state.logs.pop();
}

export function getAvailableUnitsForFaction(state: GameState, factionId: string): UnitTypeId[] {
  const faction = state.factions[factionId];
  if (!faction) return ['infantry'];
  return (Object.keys(UNIT_DEFS) as UnitTypeId[]).filter((id) => {
    const u = UNIT_DEFS[id];
    return u.cultureGroups.length === 0 || u.cultureGroups.includes(faction.cultureGroup);
  });
}

export function getCityBuildingCost(state: GameState, city: City, bType: BuildingType): number {
  const base = BUILDING_DEFS[bType].costGold;
  const hasBuilder = Object.values(state.generals).some(
    (g) => g.cityId === city.id && g.skill === 'builder'
  );
  return hasBuilder ? Math.round(base * 0.75) : base;
}

export function canBuildOnTile(
  state: GameState,
  cityId: string,
  x: number,
  y: number,
  bType: BuildingType
): { ok: boolean; reason?: string } {
  const city = state.cities[cityId];
  if (!city) return { ok: false, reason: t('errNoCity') };
  const faction = state.factions[city.factionId];
  const tile = state.tiles[tileIndex(x, y)];
  if (!tile) return { ok: false, reason: t('errInvalidCoord') };
  if (tile.cityId) return { ok: false, reason: t('errNoCityCenter') };
  if (tile.territoryCityId !== cityId) return { ok: false, reason: t('errOutOfTerritory') };
  if (tile.building === bType) return { ok: false, reason: t('errSameBuilding') };

  const def = BUILDING_DEFS[bType];
  if (!def.allowedTerrains.includes(tile.terrain)) {
    return { ok: false, reason: t('errBadTerrain', { name: tBuilding(bType).name }) };
  }
  if (bType === 'shipyard' && tile.terrain !== 'shallow_sea') {
    // Must be adjacent to water
    let nearWater = false;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const ny = y + dy;
        if (ny < 0 || ny >= MAP_HEIGHT) continue;
        const nt = state.tiles[tileIndex(x + dx, ny)];
        if (nt.terrain === 'shallow_sea' || nt.terrain === 'deep_ocean') nearWater = true;
      }
    }
    if (!nearWater) return { ok: false, reason: t('errShipyardCoast') };
  }

  const cost = getCityBuildingCost(state, city, bType);
  if (faction.gold < cost) return { ok: false, reason: t('errNeedGold', { cost }) };
  return { ok: true };
}

export function buildOnTile(
  state: GameState,
  cityId: string,
  x: number,
  y: number,
  bType: BuildingType
): { ok: boolean; reason?: string } {
  const check = canBuildOnTile(state, cityId, x, y, bType);
  if (!check.ok) return check;

  const city = state.cities[cityId];
  const faction = state.factions[city.factionId];
  const tile = state.tiles[tileIndex(x, y)];
  const def = BUILDING_DEFS[bType];
  const cost = getCityBuildingCost(state, city, bType);

  faction.gold -= cost;
  tile.building = bType;

  if (def.cultureTrack && def.cultureYield) {
    city.culture[def.cultureTrack] += def.cultureYield;
    if (def.cultureTrack === 'navigation') {
      faction.navigationLevel = Math.max(faction.navigationLevel, Math.floor(city.culture.navigation / 2));
    }
  }

  if (faction.isPlayer) {
    addLog(
      state,
      t('logBuild', {
        city: tCity(city.id, city.name).name,
        building: tBuilding(bType).name,
        cost,
        extra: bType === 'shipyard' ? t('logBuildShipyardExtra') : '',
      }),
      'build'
    );
  }
  return { ok: true };
}

export function recruitAndDeployArmy(
  state: GameState,
  cityId: string,
  generalId: string,
  unitTypes: UnitTypeId[]
): { ok: boolean; reason?: string; armyId?: string } {
  const city = state.cities[cityId];
  const general = state.generals[generalId];
  if (!city || !general) return { ok: false, reason: t('errBadGeneral') };
  if (general.cityId !== cityId || general.armyId) return { ok: false, reason: t('errGeneralBusy') };
  if (unitTypes.length === 0 || unitTypes.length > 4) return { ok: false, reason: t('errSquadRange') };

  const faction = state.factions[city.factionId];
  let totalGold = 0;
  let totalFood = 0;
  for (const ut of unitTypes) {
    totalGold += UNIT_DEFS[ut].costGold;
    totalFood += UNIT_DEFS[ut].costFood;
  }
  if (faction.gold < totalGold) return { ok: false, reason: t('errNeedGold', { cost: totalGold }) };
  if (faction.food < totalFood) return { ok: false, reason: t('errNeedFood', { cost: totalFood }) };

  // Find empty adjacent tile around city
  let sx = city.x;
  let sy = city.y;
  let found = false;
  for (let r = 1; r <= 2 && !found; r++) {
    for (let dy = -r; dy <= r && !found; dy++) {
      for (let dx = -r; dx <= r && !found; dx++) {
        if (dx === 0 && dy === 0) continue;
        const ny = city.y + dy;
        if (ny < 0 || ny >= MAP_HEIGHT) continue;
        const nx = wrapX(city.x + dx);
        const t = state.tiles[tileIndex(nx, ny)];
        if (t.terrain === 'deep_ocean' || t.cityId) continue;
        const occupied = Object.values(state.armies).some((a) => a.x === nx && a.y === ny);
        if (!occupied) {
          sx = nx;
          sy = ny;
          found = true;
        }
      }
    }
  }
  if (!found) return { ok: false, reason: t('errNoSpawnTile') };

  faction.gold -= totalGold;
  faction.food -= totalFood;

  const squads: Squad[] = unitTypes.map((ut) => ({
    id: nextUid('sq'),
    unitType: ut,
    count: 500,
    maxCount: 500,
    morale: 90,
  }));

  const armyId = nextUid('army');
  const maxMp = general.skill === 'logistics' ? 7 : 6;
  const tile = state.tiles[tileIndex(sx, sy)];
  state.armies[armyId] = {
    id: armyId,
    factionId: city.factionId,
    generalId: general.id,
    x: sx,
    y: sy,
    squads,
    mp: maxMp,
    maxMp,
    food: 450,
    isNaval: tile.terrain === 'shallow_sea',
  };
  general.cityId = null;
  general.armyId = armyId;

  if (faction.isPlayer) {
    addLog(
      state,
      t('logDeploy', {
        general: tGeneral(general.id, general.name),
        troops: unitTypes.length * 500,
        city: tCity(city.id, city.name).name,
      }),
      'info'
    );
    updateFogOfWar(state);
  }
  return { ok: true, armyId };
}

function resolveQuickFieldSkirmish(state: GameState, attacker: Army, defender: Army) {
  const atkGen = state.generals[attacker.generalId];
  const defGen = state.generals[defender.generalId];
  const atkPower =
    attacker.squads.reduce((s, q) => s + q.count * (UNIT_DEFS[q.unitType].attack + UNIT_DEFS[q.unitType].defense), 0) *
    (0.8 + (atkGen?.combat ?? 75) / 200);
  const defTile = state.tiles[tileIndex(defender.x, defender.y)];
  const terrainMul = defTile.terrain === 'mountain' ? 1.3 : defTile.terrain === 'forest' ? 1.15 : 1.0;
  const defPower =
    defender.squads.reduce((s, q) => s + q.count * (UNIT_DEFS[q.unitType].attack + UNIT_DEFS[q.unitType].defense), 0) *
    (0.8 + (defGen?.combat ?? 75) / 200) *
    terrainMul;

  const ratio = atkPower / Math.max(1, atkPower + defPower);
  if (ratio >= 0.48) {
    const loss = Math.min(0.55, Math.max(0.1, (1 - ratio) * 0.9));
    attacker.squads.forEach((sq) => {
      sq.count = Math.max(40, Math.round(sq.count * (1 - loss)));
    });
    const tx = defender.x;
    const ty = defender.y;
    // Remove defeated army & return general to capital
    const defFac = state.factions[defender.factionId];
    if (defGen) {
      defGen.armyId = null;
      defGen.cityId = defFac.capitalCityId;
    }
    delete state.armies[defender.id];
    attacker.x = tx;
    attacker.y = ty;
    attacker.mp = 0;

    if (attacker.factionId === state.playerFactionId || defender.factionId === state.playerFactionId) {
      addLog(
        state,
        t('logSkirmishWin', {
          atkGen: atkGen ? tGeneral(atkGen.id, atkGen.name) : t('defaultGeneral'),
          defFac: tFaction(defender.factionId).shortName,
          defGen: defGen ? tGeneral(defGen.id, defGen.name) : t('defaultDefender'),
        }),
        'combat'
      );
    }
  } else {
    const loss = Math.min(0.5, Math.max(0.12, ratio * 0.9));
    defender.squads.forEach((sq) => {
      sq.count = Math.max(40, Math.round(sq.count * (1 - loss)));
    });
    const atkFac = state.factions[attacker.factionId];
    if (atkGen) {
      atkGen.armyId = null;
      atkGen.cityId = atkFac.capitalCityId;
    }
    delete state.armies[attacker.id];

    if (attacker.factionId === state.playerFactionId || defender.factionId === state.playerFactionId) {
      addLog(
        state,
        t('logSkirmishLose', {
          atkGen: atkGen ? tGeneral(atkGen.id, atkGen.name) : t('defaultGeneral'),
          defFac: tFaction(defender.factionId).shortName,
        }),
        'combat'
      );
    }
  }
}

export function moveArmy(
  state: GameState,
  armyId: string,
  targetX: number,
  targetY: number
): { ok: boolean; reason?: string; startedBattle?: boolean } {
  const army = state.armies[armyId];
  if (!army) return { ok: false, reason: t('errNoArmy') };
  const tx = wrapX(targetX);
  const ty = targetY;

  const reachable = computeReachableTiles(state, army);
  const path = reconstructPath(reachable, army.x, army.y, tx, ty);
  if (!path || path.length === 0) return { ok: false, reason: t('errUnreachable') };

  const totalCost = reachable.costs.get(tileIndex(tx, ty)) ?? army.mp;
  const general = state.generals[army.generalId];
  const faction = state.factions[army.factionId];

  // Check destination for enemy city or enemy army
  const destTile = state.tiles[tileIndex(tx, ty)];
  const enemyCity = destTile.cityId && state.cities[destTile.cityId].factionId !== army.factionId
    ? state.cities[destTile.cityId]
    : null;
  const enemyArmy = Object.values(state.armies).find(
    (a) => a.id !== army.id && a.factionId !== army.factionId && a.x === tx && a.y === ty
  ) || null;

  // Move to the step right before combat, or straight to destination if peaceful
  const foodMul = (state.season === 3 ? 1.5 : 1.0) * (general?.skill === 'logistics' ? 0.7 : 1.0);
  const foodSpent = Math.round(totalCost * 14 * foodMul);
  faction.food = Math.max(0, faction.food - foodSpent);

  if (enemyCity) {
    // Move adjacent to the city and launch 15x15 Siege Battle!
    if (path.length >= 2) {
      const prev = path[path.length - 2];
      army.x = prev.x;
      army.y = prev.y;
    }
    army.mp = 0;
    if (army.factionId === state.playerFactionId) {
      state.activeBattle = createTacticalBattle(state, army, enemyCity, enemyArmy);
      updateFogOfWar(state);
      return { ok: true, startedBattle: true };
    } else {
      // AI siege auto-resolution
      const battle = createTacticalBattle(state, army, enemyCity, enemyArmy);
      // Simple AI auto-resolve
      const atkTotal = army.squads.reduce((s, q) => s + q.count, 0);
      if (atkTotal > enemyCity.garrison + 200) {
        captureCity(state, enemyCity.id, army.factionId);
      } else {
        army.squads.forEach((sq) => (sq.count = Math.round(sq.count * 0.6)));
      }
      return { ok: true };
    }
  }

  if (enemyArmy) {
    if (path.length >= 2) {
      const prev = path[path.length - 2];
      army.x = prev.x;
      army.y = prev.y;
    }
    const combinedTroops =
      army.squads.reduce((s, q) => s + q.count, 0) + enemyArmy.squads.reduce((s, q) => s + q.count, 0);

    // Hybrid Combat: major battles (>= 2400 troops) open 15x15 tactical battlefield for player; smaller skirmishes resolve on world map!
    if (army.factionId === state.playerFactionId && combinedTroops >= 2400) {
      army.mp = 0;
      state.activeBattle = createTacticalBattle(state, army, null, enemyArmy);
      updateFogOfWar(state);
      return { ok: true, startedBattle: true };
    } else {
      resolveQuickFieldSkirmish(state, army, enemyArmy);
      if (army.factionId === state.playerFactionId) updateFogOfWar(state);
      return { ok: true };
    }
  }

  // Peaceful move
  army.x = tx;
  army.y = ty;
  army.mp = Math.max(0, Number((army.mp - totalCost).toFixed(2)));
  army.isNaval = destTile.terrain === 'shallow_sea' || destTile.terrain === 'deep_ocean';

  if (army.factionId === state.playerFactionId) {
    updateFogOfWar(state);
  }
  return { ok: true };
}

export function captureCity(state: GameState, cityId: string, newFactionId: string) {
  const city = state.cities[cityId];
  if (!city) return;
  const oldFactionId = city.factionId;
  city.factionId = newFactionId;
  city.defense = Math.max(60, Math.round(city.maxDefense * 0.5));
  city.garrison = 300;
  claimCityTerritory(state.tiles, city);

  // Reassign generals sitting in that city to old faction's remaining city
  const remainingOldCities = Object.values(state.cities).filter((c) => c.factionId === oldFactionId);
  if (remainingOldCities.length === 0) {
    state.factions[oldFactionId].isEliminated = true;
    addLog(
      state,
      t('logEliminated', {
        winner: tFaction(newFactionId).name,
        city: tCity(city.id, city.name).name,
        loser: tFaction(oldFactionId).name,
      }),
      'conquest'
    );
  } else {
    if (state.factions[oldFactionId].capitalCityId === cityId) {
      state.factions[oldFactionId].capitalCityId = remainingOldCities[0].id;
    }
    for (const g of Object.values(state.generals)) {
      if (g.cityId === cityId && g.factionId === oldFactionId) {
        g.cityId = remainingOldCities[0].id;
      }
    }
    addLog(
      state,
      t('logCaptured', {
        winner: tFaction(newFactionId).name,
        city: tCity(city.id, city.name).name,
      }),
      'conquest'
    );
  }
}

export function applyActiveBattleResult(state: GameState): void {
  const battle = state.activeBattle;
  if (!battle || !battle.result) return;

  const atkArmy = state.armies[battle.attackerArmyId];
  const defArmy = battle.defenderArmyId ? state.armies[battle.defenderArmyId] : null;
  const defCity = battle.defenderCityId ? state.cities[battle.defenderCityId] : null;

  if (atkArmy) {
    for (const sq of atkArmy.squads) {
      const tu = battle.units.find((u) => u.squadId === sq.id);
      if (tu) {
        sq.count = tu.count;
        sq.morale = Math.max(30, tu.morale);
      }
    }
    atkArmy.squads = atkArmy.squads.filter((sq) => sq.count > 0);
  }

  if (defArmy) {
    for (const sq of defArmy.squads) {
      const tu = battle.units.find((u) => u.squadId === sq.id);
      if (tu) sq.count = tu.count;
    }
    defArmy.squads = defArmy.squads.filter((sq) => sq.count > 0);
    if (defArmy.squads.length === 0) {
      const g = state.generals[defArmy.generalId];
      if (g) {
        g.armyId = null;
        g.cityId = state.factions[defArmy.factionId].capitalCityId;
      }
      delete state.armies[defArmy.id];
    }
  }

  if (battle.result === 'attacker_win') {
    if (defCity) {
      captureCity(state, defCity.id, battle.attackerFactionId);
    }
    if (atkArmy && atkArmy.squads.length > 0) {
      atkArmy.x = battle.worldX;
      atkArmy.y = battle.worldY;
    }
  } else if (atkArmy && atkArmy.squads.length === 0) {
    const g = state.generals[atkArmy.generalId];
    if (g) {
      g.armyId = null;
      g.cityId = state.factions[atkArmy.factionId].capitalCityId;
    }
    delete state.armies[atkArmy.id];
    if (state.selectedArmyId === atkArmy.id) state.selectedArmyId = null;
  }

  state.activeBattle = null;
  updateFogOfWar(state);
}

function runAiTurn(state: GameState) {
  for (const faction of Object.values(state.factions)) {
    if (faction.isPlayer || faction.isEliminated) continue;

    const myCities = Object.values(state.cities).filter((c) => c.factionId === faction.id);
    if (myCities.length === 0) {
      faction.isEliminated = true;
      continue;
    }

    // 1. AI builds 1 useful tile if rich
    if (faction.gold >= 300) {
      const city = myCities[state.turn % myCities.length];
      const candidates: BuildingType[] = ['farm', 'market', 'pasture', 'barracks', 'shipyard'];
      const chosen = candidates[(state.turn + city.x) % candidates.length];
      let built = false;
      for (let dy = -city.territoryRadius; dy <= city.territoryRadius && !built; dy++) {
        for (let dx = -city.territoryRadius; dx <= city.territoryRadius && !built; dx++) {
          const ny = city.y + dy;
          if (ny < 0 || ny >= MAP_HEIGHT) continue;
          const nx = wrapX(city.x + dx);
          if (state.tiles[tileIndex(nx, ny)].building) continue;
          if (buildOnTile(state, city.id, nx, ny, chosen).ok) {
            built = true;
          }
        }
      }
    }

    // 2. AI deploys an army if idle general & gold/food available
    const myArmies = Object.values(state.armies).filter((a) => a.factionId === faction.id);
    if (myArmies.length < Math.min(3, myCities.length + 1) && faction.gold >= 500 && faction.food >= 400) {
      const idleGen = Object.values(state.generals).find(
        (g) => g.factionId === faction.id && g.cityId && !g.armyId
      );
      if (idleGen && idleGen.cityId) {
        const pool = getAvailableUnitsForFaction(state, faction.id);
        const picks: UnitTypeId[] = [pool[0] || 'infantry', pool[1 % pool.length] || 'infantry'];
        recruitAndDeployArmy(state, idleGen.cityId, idleGen.id, picks);
      }
    }

    // 3. AI moves armies toward nearest enemy city (within 22 squares)
    for (const army of Object.values(state.armies)) {
      if (army.factionId !== faction.id || army.mp <= 0) continue;
      const enemyCities = Object.values(state.cities)
        .filter((c) => c.factionId !== faction.id)
        .sort((a, b) => gridDistance(army.x, army.y, a.x, a.y) - gridDistance(army.x, army.y, b.x, b.y));
      const target = enemyCities[0];
      if (!target || gridDistance(army.x, army.y, target.x, target.y) > 25) continue;

      const reachable = computeReachableTiles(state, army);
      let bestX = army.x;
      let bestY = army.y;
      let bestDist = gridDistance(army.x, army.y, target.x, target.y);

      for (const idx of reachable.costs.keys()) {
        const y = Math.floor(idx / MAP_WIDTH);
        const x = idx % MAP_WIDTH;
        const d = gridDistance(x, y, target.x, target.y);
        if (d < bestDist) {
          bestDist = d;
          bestX = x;
          bestY = y;
        }
      }
      if (bestX !== army.x || bestY !== army.y) {
        moveArmy(state, army.id, bestX, bestY);
      }
    }
  }
}

export function endTurn(state: GameState): void {
  if (state.activeBattle) return;

  // 1. Run AI Factions
  runAiTurn(state);

  // 2. Advance Season & Year
  state.turn += 1;
  if (state.season === 3) {
    state.season = 0;
    state.year += 1;
    // Age generals every Spring
    for (const g of Object.values(state.generals)) {
      g.age += 1;
    }
  } else {
    state.season = (state.season + 1) as 0 | 1 | 2 | 3;
  }

  // 3. Seasonal Economy & City Yields
  const isAutumn = state.season === 2;
  let playerGoldDelta = 0;
  let playerFoodDelta = 0;

  for (const city of Object.values(state.cities)) {
    const faction = state.factions[city.factionId];
    if (!faction || faction.isEliminated) continue;

    let goldIncome = Math.round(city.population / 750) + 45;
    let foodIncome = isAutumn ? Math.round(city.population / 500) + 120 : 30;
    let troopGain = 35;

    // Scan buildings in city territory
    const r = city.territoryRadius;
    for (let dy = -r; dy <= r; dy++) {
      const ty = city.y + dy;
      if (ty < 0 || ty >= MAP_HEIGHT) continue;
      for (let dx = -r; dx <= r; dx++) {
        const t = state.tiles[tileIndex(city.x + dx, ty)];
        if (t.territoryCityId !== city.id || !t.building) continue;
        const def = BUILDING_DEFS[t.building];
        goldIncome += def.goldYield;
        foodIncome += isAutumn ? Math.round(def.foodYield * 1.6) : Math.round(def.foodYield * 0.35);
        troopGain += def.troopYield;
      }
    }

    faction.gold = Math.max(0, faction.gold + goldIncome);
    faction.food = Math.max(0, faction.food + foodIncome);
    city.garrison = Math.min(2000, city.garrison + troopGain);
    city.population += Math.round(city.population * 0.008);
    city.defense = Math.min(city.maxDefense, city.defense + 6);
    city.builtThisTurn = false;

    if (faction.isPlayer) {
      playerGoldDelta += goldIncome;
      playerFoodDelta += foodIncome;
    }
  }

  // 4. Refresh Armies MP
  for (const army of Object.values(state.armies)) {
    army.mp = army.maxMp;
  }

  addLog(
    state,
    t('logSeasonStart', {
      year: state.year,
      season: tSeason(state.season),
      gold: playerGoldDelta,
      food: playerFoodDelta,
      autumn: isAutumn ? t('logAutumnBonus') : '',
    }),
    'info'
  );
  updateFogOfWar(state);
}
