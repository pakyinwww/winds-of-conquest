import {
  Army,
  City,
  GameState,
  TACTICAL_SIZE,
  TacticalBattleState,
  TacticalTerrain,
  TacticalUnit,
  UNIT_DEFS,
} from './types';
import { t, tCity, tGeneral, tUnit } from '../i18n';

function createTacticalMap(isSiege: boolean): TacticalTerrain[][] {
  const grid: TacticalTerrain[][] = [];
  for (let y = 0; y < TACTICAL_SIZE; y++) {
    const row: TacticalTerrain[] = [];
    for (let x = 0; x < TACTICAL_SIZE; x++) {
      row.push('plains');
    }
    grid.push(row);
  }

  if (isSiege) {
    // Classic Genghis Khan IV castle layout in upper half (y=2..6, x=4..10)
    for (let x = 4; x <= 10; x++) {
      grid[2][x] = 'wall';
      grid[6][x] = 'wall';
    }
    for (let y = 2; y <= 6; y++) {
      grid[y][4] = 'wall';
      grid[y][10] = 'wall';
    }
    grid[6][7] = 'gate'; // Main South Gate
    grid[4][7] = 'keep'; // Castle Keep (capture point!)
    // Flanking woods and hills outside the castle
    grid[9][2] = 'forest';
    grid[9][3] = 'forest';
    grid[10][2] = 'forest';
    grid[9][11] = 'hill';
    grid[9][12] = 'hill';
    grid[10][12] = 'forest';
    grid[7][2] = 'water';
    grid[7][3] = 'water';
    grid[7][11] = 'water';
    grid[7][12] = 'water';
  } else {
    // Field battle with central hills and flank forests
    grid[6][6] = 'hill';
    grid[6][7] = 'hill';
    grid[7][7] = 'hill';
    grid[7][8] = 'hill';
    grid[5][2] = 'forest';
    grid[6][2] = 'forest';
    grid[6][3] = 'forest';
    grid[8][11] = 'forest';
    grid[8][12] = 'forest';
    grid[9][12] = 'forest';
    grid[4][11] = 'hill';
    grid[10][3] = 'hill';
  }

  return grid;
}

export function createTacticalBattle(
  state: GameState,
  attackerArmy: Army,
  defenderCity: City | null,
  defenderArmy: Army | null
): TacticalBattleState {
  const isSiege = !!defenderCity;
  const attackerGen = state.generals[attackerArmy.generalId];
  const defenderFactionId = defenderCity ? defenderCity.factionId : defenderArmy!.factionId;
  const defenderGen = defenderArmy ? state.generals[defenderArmy.generalId] : null;

  const tiles = createTacticalMap(isSiege);
  const units: TacticalUnit[] = [];

  // Deploy attacker squads at bottom (y = 11..12)
  const atkPositions = [
    [7, 11],
    [5, 11],
    [9, 11],
    [7, 12],
    [4, 12],
    [10, 12],
  ];
  attackerArmy.squads.forEach((sq, idx) => {
    if (sq.count <= 0) return;
    const def = UNIT_DEFS[sq.unitType];
    const [ux, uy] = atkPositions[idx % atkPositions.length];
    let atkBonus = 1;
    if (attackerGen?.skill === 'charge' && def.category === 'cavalry') atkBonus = 1.25;
    if (attackerGen?.skill === 'volley' && def.range >= 2) atkBonus = 1.25;
    const siegeMul = attackerGen?.skill === 'siege' ? 1.35 : 1;

    units.push({
      id: `tu_atk_${idx}`,
      squadId: sq.id,
      side: 'attacker',
      unitType: sq.unitType,
      name: tUnit(sq.unitType).name,
      x: ux,
      y: uy,
      count: sq.count,
      maxCount: sq.maxCount,
      morale: sq.morale,
      mp: def.move,
      maxMp: def.move,
      hasAttacked: false,
      attack: Math.round(def.attack * atkBonus * (0.75 + (attackerGen?.combat ?? 75) / 200)),
      defense: Math.round(def.defense * (0.8 + (attackerGen?.combat ?? 75) / 250)),
      range: def.range,
      siegeBonus: def.siegeBonus * siegeMul,
    });
  });

  // Deploy defender squads (from defenderArmy and/or city garrison)
  const defPositions = isSiege
    ? [
        [7, 5],
        [6, 4],
        [8, 4],
        [5, 5],
        [9, 5],
        [7, 3],
      ]
    : [
        [7, 3],
        [5, 3],
        [9, 3],
        [7, 2],
        [4, 2],
        [10, 2],
      ];

  let defIdx = 0;
  if (defenderArmy) {
    for (const sq of defenderArmy.squads) {
      if (sq.count <= 0) continue;
      const def = UNIT_DEFS[sq.unitType];
      const [ux, uy] = defPositions[defIdx % defPositions.length];
      units.push({
        id: `tu_def_${defIdx}`,
        squadId: sq.id,
        side: 'defender',
        unitType: sq.unitType,
        name: def.name,
        x: ux,
        y: uy,
        count: sq.count,
        maxCount: sq.maxCount,
        morale: sq.morale,
        mp: def.move,
        maxMp: def.move,
        hasAttacked: false,
        attack: Math.round(def.attack * (0.75 + (defenderGen?.combat ?? 72) / 200)),
        defense: Math.round(def.defense * (0.8 + (defenderGen?.combat ?? 72) / 250)),
        range: def.range,
        siegeBonus: def.siegeBonus,
      });
      defIdx++;
    }
  }

  if (defenderCity && (defenderCity.garrison > 0 || defIdx === 0)) {
    const garrisonCount = Math.max(250, Math.min(800, defenderCity.garrison));
    const squadsToSpawn = garrisonCount > 450 ? 2 : 1;
    for (let s = 0; s < squadsToSpawn; s++) {
      const def = s === 0 ? UNIT_DEFS.infantry : UNIT_DEFS.song_crossbow;
      const [ux, uy] = defPositions[defIdx % defPositions.length];
      units.push({
        id: `tu_gar_${s}`,
        squadId: `garrison_${s}`,
        side: 'defender',
        unitType: def.id,
        name: t('garrisonSuffix', { city: tCity(defenderCity.id, defenderCity.name).name }),
        x: ux,
        y: uy,
        count: Math.round(garrisonCount / squadsToSpawn),
        maxCount: Math.round(garrisonCount / squadsToSpawn),
        morale: 85,
        mp: def.move,
        maxMp: def.move,
        hasAttacked: false,
        attack: Math.round(def.attack * 0.95),
        defense: Math.round(def.defense * 1.1),
        range: def.range,
        siegeBonus: 1,
      });
      defIdx++;
    }
  }

  const maxGateHp = defenderCity ? Math.max(120, defenderCity.defense * 2) : 0;
  const atkGenDisplay = attackerGen ? tGeneral(attackerGen.id, attackerGen.name) : t('defaultGeneral');
  const defCityDisplay = defenderCity ? tCity(defenderCity.id, defenderCity.name).name : '';
  const defGenDisplay = defenderGen
    ? tGeneral(defenderGen.id, defenderGen.name)
    : defenderCity
      ? t('castellanSuffix', { city: defCityDisplay })
      : t('defaultDefender');

  return {
    isSiege,
    worldX: defenderCity ? defenderCity.x : defenderArmy!.x,
    worldY: defenderCity ? defenderCity.y : defenderArmy!.y,
    attackerArmyId: attackerArmy.id,
    attackerFactionId: attackerArmy.factionId,
    attackerGeneralName: atkGenDisplay,
    attackerCombat: attackerGen?.combat ?? 75,
    defenderArmyId: defenderArmy?.id ?? null,
    defenderCityId: defenderCity?.id ?? null,
    defenderFactionId,
    defenderGeneralName: defGenDisplay,
    defenderCombat: defenderGen?.combat ?? 70,
    tiles,
    gateHp: maxGateHp,
    maxGateHp,
    units,
    turn: 1,
    maxTurns: 15,
    activeSide: 'attacker',
    selectedUnitId: units.find((u) => u.side === 'attacker')?.id ?? null,
    logs: [
      isSiege
        ? t('tacLogSiegeStart', { gen: atkGenDisplay, city: defCityDisplay, hp: maxGateHp })
        : t('tacLogFieldStart'),
    ],
    result: null,
  };
}

export function tacticalDist(x1: number, y1: number, x2: number, y2: number): number {
  return Math.abs(x1 - x2) + Math.abs(y1 - y2);
}

export function isTacticalTilePassable(
  battle: TacticalBattleState,
  x: number,
  y: number,
  side: 'attacker' | 'defender'
): boolean {
  if (x < 0 || x >= TACTICAL_SIZE || y < 0 || y >= TACTICAL_SIZE) return false;
  const t = battle.tiles[y][x];
  if (t === 'wall' || t === 'water') return false;
  if (t === 'gate' && battle.gateHp > 0 && side === 'attacker') return false;
  if (battle.units.some((u) => u.count > 0 && u.x === x && u.y === y)) return false;
  return true;
}

function checkTacticalOutcome(battle: TacticalBattleState): void {
  if (battle.result) return;
  const aliveAtk = battle.units.filter((u) => u.side === 'attacker' && u.count > 0);
  const aliveDef = battle.units.filter((u) => u.side === 'defender' && u.count > 0);

  if (battle.isSiege && aliveAtk.some((u) => battle.tiles[u.y][u.x] === 'keep')) {
    battle.result = 'attacker_win';
    battle.logs.push(t('tacLogCaptureKeep'));
    return;
  }
  if (aliveDef.length === 0) {
    battle.result = 'attacker_win';
    battle.logs.push(t('tacLogDefElim'));
    return;
  }
  if (aliveAtk.length === 0) {
    battle.result = 'defender_win';
    battle.logs.push(t('tacLogAtkElim'));
    return;
  }
  if (battle.turn > battle.maxTurns) {
    battle.result = 'defender_win';
    battle.logs.push(t('tacLogTimeout'));
  }
}

export function moveTacticalUnit(
  battle: TacticalBattleState,
  unitId: string,
  tx: number,
  ty: number
): boolean {
  if (battle.result) return false;
  const unit = battle.units.find((u) => u.id === unitId && u.count > 0);
  if (!unit || unit.side !== battle.activeSide) return false;

  const dist = tacticalDist(unit.x, unit.y, tx, ty);
  if (dist <= 0 || dist > unit.mp) return false;
  if (!isTacticalTilePassable(battle, tx, ty, unit.side)) return false;

  unit.x = tx;
  unit.y = ty;
  unit.mp -= dist;
  checkTacticalOutcome(battle);
  return true;
}

export function attackTacticalTarget(
  battle: TacticalBattleState,
  attackerId: string,
  tx: number,
  ty: number
): boolean {
  if (battle.result) return false;
  const atk = battle.units.find((u) => u.id === attackerId && u.count > 0);
  if (!atk || atk.side !== battle.activeSide || atk.hasAttacked) return false;

  const dist = tacticalDist(atk.x, atk.y, tx, ty);
  if (dist < 1 || dist > atk.range) return false;

  // Case 1: Attack the unbroken castle gate
  if (battle.isSiege && battle.tiles[ty]?.[tx] === 'gate' && battle.gateHp > 0 && atk.side === 'attacker') {
    const dmg = Math.max(25, Math.round((atk.attack * atk.siegeBonus * (0.5 + atk.count / 600))));
    battle.gateHp = Math.max(0, battle.gateHp - dmg);
    atk.hasAttacked = true;
    atk.mp = 0;
    battle.logs.push(
      battle.gateHp === 0
        ? t('tacLogGateBroken', { unit: atk.name, dmg })
        : t('tacLogGateHit', { unit: atk.name, dmg, hp: battle.gateHp })
    );
    return true;
  }

  // Case 2: Attack an enemy unit
  const def = battle.units.find((u) => u.x === tx && u.y === ty && u.count > 0 && u.side !== atk.side);
  if (!def) return false;

  const defTerrain = battle.tiles[ty][tx];
  const terrainMul = defTerrain === 'hill' ? 1.25 : defTerrain === 'forest' ? 1.2 : defTerrain === 'keep' ? 1.3 : 1.0;

  const atkPower = atk.attack * (0.45 + atk.count / 500) * (0.7 + atk.morale / 200);
  const defArmor = Math.max(8, def.defense * terrainMul);
  const damage = Math.max(30, Math.round((atkPower / defArmor) * 145));

  def.count = Math.max(0, def.count - damage);
  def.morale = Math.max(0, def.morale - Math.round(damage / 22));
  atk.hasAttacked = true;
  atk.mp = 0;

  let msg = t('tacLogAttack', { atk: atk.name, def: def.name, dmg: damage });
  if (def.count <= 0) {
    msg += t('tacLogRout', { def: def.name });
  } else if (dist === 1 && def.range === 1) {
    // Melee counter-attack
    const counter = Math.max(15, Math.round(((def.attack * (0.4 + def.count / 600)) / Math.max(10, atk.defense)) * 75));
    atk.count = Math.max(0, atk.count - counter);
    msg += t('tacLogCounter', { dmg: counter });
  }
  battle.logs.push(msg);
  checkTacticalOutcome(battle);
  return true;
}

export function endTacticalPlayerPhase(battle: TacticalBattleState): void {
  if (battle.result) return;

  // Run Defender AI phase
  battle.activeSide = 'defender';
  const defenders = battle.units.filter((u) => u.side === 'defender' && u.count > 0);
  for (const def of defenders) {
    def.mp = def.maxMp;
    def.hasAttacked = false;
  }

  for (const def of defenders) {
    if (battle.result) break;
    const targets = battle.units.filter((u) => u.side === 'attacker' && u.count > 0);
    if (targets.length === 0) break;

    // Pick closest attacker
    targets.sort((a, b) => tacticalDist(def.x, def.y, a.x, a.y) - tacticalDist(def.x, def.y, b.x, b.y));
    const nearest = targets[0];
    const dist = tacticalDist(def.x, def.y, nearest.x, nearest.y);

    if (dist <= def.range) {
      attackTacticalTarget(battle, def.id, nearest.x, nearest.y);
      continue;
    }

    // Move toward attacker (if siege and gate intact, stay inside castle unless ranged)
    let bestX = def.x;
    let bestY = def.y;
    let bestScore = dist;
    for (let dy = -def.mp; dy <= def.mp; dy++) {
      for (let dx = -def.mp; dx <= def.mp; dx++) {
        if (Math.abs(dx) + Math.abs(dy) > def.mp) continue;
        const nx = def.x + dx;
        const ny = def.y + dy;
        if (battle.isSiege && battle.gateHp > 0 && ny >= 6) continue; // hold inside walls
        if (!isTacticalTilePassable(battle, nx, ny, 'defender')) continue;
        const nd = tacticalDist(nx, ny, nearest.x, nearest.y);
        if (nd < bestScore) {
          bestScore = nd;
          bestX = nx;
          bestY = ny;
        }
      }
    }
    if (bestX !== def.x || bestY !== def.y) {
      moveTacticalUnit(battle, def.id, bestX, bestY);
    }
    if (!battle.result && tacticalDist(def.x, def.y, nearest.x, nearest.y) <= def.range) {
      attackTacticalTarget(battle, def.id, nearest.x, nearest.y);
    }
  }

  // Next Turn -> Attacker phase
  battle.turn += 1;
  battle.activeSide = 'attacker';
  for (const u of battle.units) {
    if (u.side === 'attacker' && u.count > 0) {
      u.mp = u.maxMp;
      u.hasAttacked = false;
    }
  }
  checkTacticalOutcome(battle);
}

export function autoResolveTacticalBattle(battle: TacticalBattleState): void {
  if (battle.result) return;
  let atkPower = battle.units
    .filter((u) => u.side === 'attacker' && u.count > 0)
    .reduce((sum, u) => sum + u.count * (u.attack + u.defense) * (battle.isSiege ? 0.9 + u.siegeBonus * 0.12 : 1), 0);
  let defPower = battle.units
    .filter((u) => u.side === 'defender' && u.count > 0)
    .reduce((sum, u) => sum + u.count * (u.attack + u.defense), 0);

  if (battle.isSiege) {
    defPower += battle.gateHp * 60;
  }

  const ratio = atkPower / Math.max(1, atkPower + defPower);
  if (ratio >= 0.5) {
    const lossRate = Math.min(0.65, Math.max(0.12, (1 - ratio) * 1.1));
    for (const u of battle.units) {
      if (u.side === 'attacker') {
        u.count = Math.max(30, Math.round(u.count * (1 - lossRate)));
      } else {
        u.count = 0;
      }
    }
    battle.gateHp = 0;
    battle.result = 'attacker_win';
    battle.logs.push(t('tacLogAutoWin'));
  } else {
    const lossRate = Math.min(0.6, Math.max(0.15, ratio * 1.1));
    for (const u of battle.units) {
      if (u.side === 'defender') {
        u.count = Math.max(30, Math.round(u.count * (1 - lossRate)));
      } else {
        u.count = 0;
      }
    }
    battle.result = 'defender_win';
    battle.logs.push(t('tacLogAutoLose'));
  }
}
