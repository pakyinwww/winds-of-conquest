import { describe, expect, it } from 'vitest';
import { createScenario1206State } from './scenario1206';
import { MAP_HEIGHT, MAP_WIDTH, tileIndex } from './types';
import { computeReachableTiles, wrapDistX } from './pathfinding';
import { applyActiveBattleResult, buildOnTile, endTurn } from './simulation';
import { autoResolveTacticalBattle, createTacticalBattle } from './tacticalBattle';
import { getDict, setGlobalLocale, t } from '../i18n';

describe('Winds of Conquest Core Engine', () => {
  it('generates a 200x100 world map with 16 factions and land cities', () => {
    const state = createScenario1206State('mongol');
    expect(state.tiles.length).toBe(MAP_WIDTH * MAP_HEIGHT);
    expect(Object.keys(state.factions).length).toBe(16);

    for (const city of Object.values(state.cities)) {
      const tile = state.tiles[tileIndex(city.x, city.y)];
      expect(tile.terrain).not.toBe('deep_ocean');
      expect(tile.terrain).not.toBe('shallow_sea');
      expect(tile.cityId).toBe(city.id);
    }
  });

  it('computes east-west cylindrical wrap-around distance correctly', () => {
    expect(wrapDistX(2, 198)).toBe(4);
    expect(wrapDistX(0, 199)).toBe(1);
    expect(wrapDistX(10, 25)).toBe(15);
  });

  it('allows building on valid city territory tiles and updates gold', () => {
    const state = createScenario1206State('mongol');
    const capital = state.cities.karakorum;
    const initialGold = state.factions.mongol.gold;

    // Find an empty tile in Karakorum's territory that accepts a road
    let targetX = -1;
    let targetY = -1;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        if (dx === 0 && dy === 0) continue;
        const tx = capital.x + dx;
        const ty = capital.y + dy;
        const t = state.tiles[tileIndex(tx, ty)];
        if (t.territoryCityId === capital.id && !t.building && !t.cityId && t.terrain !== 'deep_ocean' && t.terrain !== 'shallow_sea') {
          targetX = tx;
          targetY = ty;
          break;
        }
      }
      if (targetX >= 0) break;
    }

    expect(targetX).toBeGreaterThanOrEqual(0);
    const res = buildOnTile(state, capital.id, targetX, targetY, 'road');
    expect(res.ok).toBe(true);
    expect(state.tiles[tileIndex(targetX, targetY)].building).toBe('road');
    expect(state.factions.mongol.gold).toBeLessThan(initialGold);
  });

  it('advances 4 seasons per year and ages generals in Spring', () => {
    const state = createScenario1206State('mongol');
    const initialAge = state.generals.temujin.age;
    expect(state.year).toBe(1206);
    expect(state.season).toBe(0);

    endTurn(state); // Summer
    endTurn(state); // Autumn
    endTurn(state); // Winter
    expect(state.year).toBe(1206);
    expect(state.season).toBe(3);

    endTurn(state); // Next Spring 1207
    expect(state.year).toBe(1207);
    expect(state.season).toBe(0);
    expect(state.generals.temujin.age).toBe(initialAge + 1);
  });

  it('computes reachable tiles and resolves a 15x15 siege battle', () => {
    const state = createScenario1206State('mongol');
    const mongolArmy = Object.values(state.armies).find((a) => a.factionId === 'mongol')!;
    const reachable = computeReachableTiles(state, mongolArmy);
    expect(reachable.costs.size).toBeGreaterThan(5);

    // Trigger a 15x15 siege against Zhongdu
    const zhongdu = state.cities.zhongdu;
    // Boost mongol army slightly to guarantee win on auto-resolve test
    mongolArmy.squads.forEach((sq) => (sq.count = 1500));
    const battle = createTacticalBattle(state, mongolArmy, zhongdu, null);
    expect(battle.isSiege).toBe(true);
    expect(battle.tiles.length).toBe(15);
    expect(battle.tiles[0].length).toBe(15);
    expect(battle.gateHp).toBeGreaterThan(0);

    state.activeBattle = battle;
    autoResolveTacticalBattle(battle);
    expect(battle.result).toBe('attacker_win');
    applyActiveBattleResult(state);
    expect(state.cities.zhongdu.factionId).toBe('mongol');
    expect(state.activeBattle).toBeNull();
  });

  it('has complete zh-Hant and en i18n dictionaries for all factions, cities, and generals', () => {
    const state = createScenario1206State('mongol');
    const zh = getDict('zh-Hant');
    const en = getDict('en');

    for (const fid of Object.keys(state.factions)) {
      expect(zh.factions[fid]?.name).toBeTruthy();
      expect(en.factions[fid]?.name).toBeTruthy();
    }
    for (const cid of Object.keys(state.cities)) {
      expect(zh.cities[cid]?.name).toBeTruthy();
      expect(en.cities[cid]?.name).toBeTruthy();
    }
    for (const gid of Object.keys(state.generals)) {
      expect(zh.generals[gid]).toBeTruthy();
      expect(en.generals[gid]).toBeTruthy();
    }

    setGlobalLocale('en');
    expect(t('startTitle')).toBe('Winds of Conquest');
    setGlobalLocale('zh-Hant');
    expect(t('startTitle')).toBe('蒼狼征途');
  });
});
