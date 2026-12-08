import React, { useState } from 'react';
import { Hammer, Swords, X } from 'lucide-react';
import {
  BUILDING_DEFS,
  BuildingType,
  City,
  GameState,
  UNIT_DEFS,
  UnitTypeId,
} from '../engine/types';
import { getAvailableUnitsForFaction, getCityBuildingCost } from '../engine/simulation';
import { t, tBuilding, tCity, tFaction, tGeneral, tSkill, tUnit, useI18n } from '../i18n';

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
  const { locale } = useI18n();
  const faction = state.factions[city.factionId];
  const ct = tCity(city.id, city.name, locale);
  const ft = tFaction(city.factionId, locale);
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
            {ct.name}
          </div>
          <div style={{ fontSize: 12, color: '#b8a88a' }}>
            {ft.name} ・ {t('specialtyLabel', { name: ct.specialty || city.specialty }, locale)}
          </div>
        </div>
        <button type="button" className="btn-secondary" onClick={onClose} style={{ padding: '4px 7px' }}>
          <X size={15} />
        </button>
      </div>

      <div className="panel-body">
        <div className="stat-grid">
          <div className="stat-box">
            <div style={{ color: '#b8a88a', fontSize: 11 }}>{t('population', undefined, locale)}</div>
            <div style={{ fontWeight: 700 }}>{city.population.toLocaleString()}</div>
          </div>
          <div className="stat-box">
            <div style={{ color: '#b8a88a', fontSize: 11 }}>{t('defenseGarrison', undefined, locale)}</div>
            <div style={{ fontWeight: 700 }}>
              {city.defense} / {city.garrison}
            </div>
          </div>
        </div>

        <div>
          <h4 className="section-title">{t('cultureHeader', undefined, locale)}</h4>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#e6d8bc' }}>
            <span>{t('cultureFarming', { v: city.culture.farming }, locale)}</span>
            <span>{t('cultureHerding', { v: city.culture.herding }, locale)}</span>
            <span>{t('cultureTactics', { v: city.culture.tactics }, locale)}</span>
            <span style={{ color: '#7dd3fc' }}>{t('cultureNavigation', { v: city.culture.navigation }, locale)}</span>
            <span>{t('cultureArchitecture', { v: city.culture.architecture }, locale)}</span>
          </div>
        </div>

        {isMine ? (
          <>
            <div>
              <h4 className="section-title">
                <Hammer size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                {t('civicHeader', undefined, locale)}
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
                  <span>{t('buildPrompt', { name: tBuilding(state.pendingBuildType, locale).name }, locale)}</span>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '2px 8px', fontSize: 11 }}
                    onClick={() => onSelectBuild(null)}
                  >
                    {t('cancel', undefined, locale)}
                  </button>
                </div>
              )}
              <div className="build-grid">
                {BUILD_ORDER.map((bt) => {
                  const def = BUILDING_DEFS[bt];
                  const bText = tBuilding(bt, locale);
                  const cost = getCityBuildingCost(state, city, bt);
                  const isActive = state.pendingBuildType === bt;
                  const gLbl = t('yieldGold', undefined, locale);
                  const fLbl = t('yieldFood', undefined, locale);
                  const trLbl = t('yieldTroop', undefined, locale);
                  return (
                    <button
                      key={bt}
                      type="button"
                      className={`build-btn ${isActive ? 'active' : ''}`}
                      onClick={() => onSelectBuild(isActive ? null : bt)}
                      title={bText.desc}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                        <span>{bText.name}</span>
                        <span style={{ color: '#f2cf7e' }}>{t('goldUnit', { n: cost }, locale)}</span>
                      </div>
                      <div style={{ fontSize: 10.5, color: '#b8a88a', marginTop: 2 }}>
                        {bt === 'shipyard'
                          ? t('shipyardHint', undefined, locale)
                          : bt === 'road'
                            ? t('roadHint', undefined, locale)
                            : `${def.goldYield ? `${gLbl}${def.goldYield > 0 ? '+' : ''}${def.goldYield} ` : ''}${
                                def.foodYield ? `${fLbl}+${def.foodYield} ` : ''
                              }${def.troopYield ? `${trLbl}+${def.troopYield}` : ''}`}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h4 className="section-title">
                <Swords size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                {t('deployHeader', undefined, locale)}
              </h4>
              {idleGenerals.length === 0 ? (
                <div style={{ fontSize: 12, color: '#a89a80' }}>{t('noIdleGenerals', undefined, locale)}</div>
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
                        {t(
                          'generalOption',
                          {
                            name: tGeneral(g.id, g.name, locale),
                            p: g.politics,
                            c: g.combat,
                            i: g.intellect,
                            skill: tSkill(g.skill, locale).name,
                          },
                          locale
                        )}
                      </option>
                    ))}
                  </select>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                    {availableUnits.map((ut) => {
                      const u = UNIT_DEFS[ut];
                      const uText = tUnit(ut, locale);
                      return (
                        <button
                          key={ut}
                          type="button"
                          className="btn-secondary"
                          style={{ fontSize: 11.5, padding: '4px 8px' }}
                          disabled={selectedSquads.length >= 4}
                          onClick={() => setSelectedSquads([...selectedSquads, ut])}
                          title={uText.desc}
                        >
                          +{u.icon} {uText.name}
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
                      {t('selectedSquads', { n: selectedSquads.length }, locale)}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                      {selectedSquads.map((ut, i) => (
                        <span
                          key={i}
                          className="tag"
                          style={{ cursor: 'pointer' }}
                          onClick={() => setSelectedSquads(selectedSquads.filter((_, idx) => idx !== i))}
                          title={t('clickToRemove', undefined, locale)}
                        >
                          {UNIT_DEFS[ut].icon} {tUnit(ut, locale).name} ×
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
                    {t('deployBtn', { gold: totalGold, food: totalFood }, locale)}
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div style={{ fontSize: 12.5, color: '#d4c4a8', lineHeight: 1.6 }}>
            {t('enemyCityHint', { faction: ft.name }, locale)}
          </div>
        )}
      </div>
    </div>
  );
};
