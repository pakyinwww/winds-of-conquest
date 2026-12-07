import React, { useState } from 'react';
import { Hammer, Swords, X } from 'lucide-react';
import {
  BUILDING_DEFS,
  BuildingType,
  City,
  GameState,
  SKILL_INFO,
  UNIT_DEFS,
  UnitTypeId,
} from '../engine/types';
import { getAvailableUnitsForFaction, getCityBuildingCost } from '../engine/simulation';

interface CityPanelProps {
  state: GameState;
  city: City;
  onClose: () => void;
  onSelectBuild: (bType: BuildingType | null) => void;
  onDeployArmy: (generalId: string, unitTypes: UnitTypeId[]) => void;
}

const BUILD_ORDER: BuildingType[] = [
  'farm',
  'pasture',
  'market',
  'barracks',
  'university',
  'shipyard',
  'road',
];

export const CityPanel: React.FC<CityPanelProps> = ({
  state,
  city,
  onClose,
  onSelectBuild,
  onDeployArmy,
}) => {
  const faction = state.factions[city.factionId];
  const isMine = city.factionId === state.playerFactionId;
  const idleGenerals = Object.values(state.generals).filter(
    (g) => g.cityId === city.id && !g.armyId
  );
  const availableUnits = getAvailableUnitsForFaction(state, city.factionId);

  const [selectedGenId, setSelectedGenId] = useState<string>(idleGenerals[0]?.id ?? '');
  const [selectedSquads, setSelectedSquads] = useState<UnitTypeId[]>([
    availableUnits[0] || 'infantry',
    availableUnits[0] || 'infantry',
  ]);

  const activeGenId = idleGenerals.some((g) => g.id === selectedGenId)
    ? selectedGenId
    : idleGenerals[0]?.id ?? '';

  const totalGold = selectedSquads.reduce((s, u) => s + UNIT_DEFS[u].costGold, 0);
  const totalFood = selectedSquads.reduce((s, u) => s + UNIT_DEFS[u].costFood, 0);

  return (
    <div className="side-panel">
      <div className="panel-header">
        <div>
          <div className="serif" style={{ fontSize: 18, fontWeight: 700, color: '#f2cf7e' }}>
            {city.isCapital ? '★ ' : ''}
            {city.name}
          </div>
          <div style={{ fontSize: 12, color: '#b8a88a' }}>
            {faction.name} ・ 特產：{city.specialty}
          </div>
        </div>
        <button type="button" className="btn-secondary" onClick={onClose} style={{ padding: '4px 7px' }}>
          <X size={15} />
        </button>
      </div>

      <div className="panel-body">
        <div className="stat-grid">
          <div className="stat-box">
            <div style={{ color: '#b8a88a', fontSize: 11 }}>人口</div>
            <div style={{ fontWeight: 700 }}>{city.population.toLocaleString()}</div>
          </div>
          <div className="stat-box">
            <div style={{ color: '#b8a88a', fontSize: 11 }}>城防 / 守軍</div>
            <div style={{ fontWeight: 700 }}>
              {city.defense} / {city.garrison}
            </div>
          </div>
        </div>

        <div>
          <h4 className="section-title">文化水準（成吉思汗4 體系）</h4>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#e6d8bc' }}>
            <span>農耕 {city.culture.farming}</span>
            <span>牧畜 {city.culture.herding}</span>
            <span>戰術 {city.culture.tactics}</span>
            <span style={{ color: '#7dd3fc' }}>航海 {city.culture.navigation}</span>
            <span>築城 {city.culture.architecture}</span>
          </div>
        </div>

        {isMine ? (
          <>
            <div>
              <h4 className="section-title">
                <Hammer size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                箱庭內政：點擊設施後於領地方格建造
              </h4>
              {state.pendingBuildType && (
                <div
                  style={{
                    fontSize: 12,
                    color: '#fde047',
                    marginBottom: 6,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span>請點擊地圖金色方格建造「{BUILDING_DEFS[state.pendingBuildType].name}」</span>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '2px 8px', fontSize: 11 }}
                    onClick={() => onSelectBuild(null)}
                  >
                    取消
                  </button>
                </div>
              )}
              <div className="build-grid">
                {BUILD_ORDER.map((bt) => {
                  const def = BUILDING_DEFS[bt];
                  const cost = getCityBuildingCost(state, city, bt);
                  const isActive = state.pendingBuildType === bt;
                  return (
                    <button
                      key={bt}
                      type="button"
                      className={`build-btn ${isActive ? 'active' : ''}`}
                      onClick={() => onSelectBuild(isActive ? null : bt)}
                      title={def.description}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                        <span>{def.name}</span>
                        <span style={{ color: '#f2cf7e' }}>{cost}金</span>
                      </div>
                      <div style={{ fontSize: 10.5, color: '#b8a88a', marginTop: 2 }}>
                        {bt === 'shipyard'
                          ? '沿海・解鎖遠洋'
                          : bt === 'road'
                            ? '大幅加速行軍'
                            : `${def.goldYield ? `金${def.goldYield > 0 ? '+' : ''}${def.goldYield} ` : ''}${
                                def.foodYield ? `糧+${def.foodYield} ` : ''
                              }${def.troopYield ? `兵+${def.troopYield}` : ''}`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h4 className="section-title">
                <Swords size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                編組出征（將領率隊）
              </h4>
              {idleGenerals.length === 0 ? (
                <div style={{ fontSize: 12, color: '#a89a80' }}>
                  目前城內無待命武將（所有武將均已出征在外）。
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <select
                    value={activeGenId}
                    onChange={(e) => setSelectedGenId(e.target.value)}
                    style={{
                      background: '#2a2016',
                      color: '#f5ebd6',
                      border: '1px solid #7d6130',
                      borderRadius: 5,
                      padding: '6px 8px',
                      fontSize: 13,
                    }}
                  >
                    {idleGenerals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}（政{g.politics}/戰{g.combat}/智{g.intellect}・{SKILL_INFO[g.skill].name}）
                      </option>
                    ))}
                  </select>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    {availableUnits.map((ut) => {
                      const u = UNIT_DEFS[ut];
                      return (
                        <button
                          key={ut}
                          type="button"
                          className="btn-secondary"
                          style={{ fontSize: 11.5, padding: '4px 8px' }}
                          disabled={selectedSquads.length >= 4}
                          onClick={() => setSelectedSquads([...selectedSquads, ut])}
                          title={u.description}
                        >
                          +{u.icon} {u.name}
                        </button>
                      );
                    })}
                  </div>

                  <div
                    style={{
                      background: 'rgba(0,0,0,0.28)',
                      border: '1px solid rgba(214,169,84,0.2)',
                      borderRadius: 6,
                      padding: '6px 8px',
                      fontSize: 12,
                    }}
                  >
                    <div style={{ color: '#b8a88a', marginBottom: 4 }}>
                      已編組 ({selectedSquads.length}/4 隊)：
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {selectedSquads.map((ut, i) => (
                        <span
                          key={i}
                          className="tag"
                          style={{ cursor: 'pointer' }}
                          onClick={() => setSelectedSquads(selectedSquads.filter((_, idx) => idx !== i))}
                          title="點擊移除"
                        >
                          {UNIT_DEFS[ut].icon} {UNIT_DEFS[ut].name} ×
                        </span>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn-primary"
                    style={{ width: '100%', padding: '8px 12px', fontSize: 14 }}
                    disabled={
                      !activeGenId ||
                      selectedSquads.length === 0 ||
                      faction.gold < totalGold ||
                      faction.food < totalFood
                    }
                    onClick={() => onDeployArmy(activeGenId, selectedSquads)}
                  >
                    出征（{totalGold} 金 / {totalFood} 糧）
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div style={{ fontSize: 12.5, color: '#d4c4a8', lineHeight: 1.6 }}>
            此城隸屬【{faction.name}】。派遣我方軍團移動至該城座標即可發動 <b>15×15 攻城戰</b>！
          </div>
        )}
      </div>
    </div>
  );
};
