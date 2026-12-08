import React from 'react';
import { Compass, Shield, X } from 'lucide-react';
import { Army, GameState, UNIT_DEFS } from '../engine/types';
import { canFactionCrossDeepOcean } from '../engine/pathfinding';
import { t, tFaction, tGeneral, tSkill, tUnit, useI18n } from '../i18n';

interface ArmyPanelProps {
  state: GameState;
  army: Army;
  onClose: () => void;
}

export const ArmyPanel: React.FC<ArmyPanelProps> = ({ state, army, onClose }) => {
  const { locale } = useI18n();
  const ft = tFaction(army.factionId, locale);
  const general = state.generals[army.generalId];
  const genName = general ? tGeneral(general.id, general.name, locale) : t('defaultGeneral', undefined, locale);
  const isMine = army.factionId === state.playerFactionId;
  const totalTroops = army.squads.reduce((s, q) => s + q.count, 0);
  const canDeep = canFactionCrossDeepOcean(state, army.factionId, army.generalId);

  return (
    <div className="side-panel">
      <div className="panel-header">
        <div>
          <div className="serif" style={{ fontSize: 18, fontWeight: 700, color: '#f2cf7e' }}>
            {t('armyTitle', { name: genName }, locale)}
          </div>
          <div style={{ fontSize: 12, color: '#b8a88a' }}>
            {ft.name} ・ {t('totalTroops', { n: totalTroops.toLocaleString() }, locale)}
          </div>
        </div>
        <button type="button" className="btn-secondary" onClick={onClose} style={{ padding: '4px 7px' }}>
          <X size={15} />
        </button>
      </div>

      <div className="panel-body">
        {general && (
          <div className="stat-box">
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
              <span style={{ fontWeight: 700, color: '#f2cf7e' }}>{genName}</span>
              <span className="tag">{tSkill(general.skill, locale).name}</span>
            </div>
            <div style={{ fontSize: 12, color: '#dfd1b6', display: 'flex', gap: 12 }}>
              <span>{t('statPol', { v: general.politics }, locale)}</span>
              <span>{t('statCom', { v: general.combat }, locale)}</span>
              <span>{t('statInt', { v: general.intellect }, locale)}</span>
              <span>{t('statAge', { v: general.age }, locale)}</span>
            </div>
            <div style={{ fontSize: 11.5, color: '#b8a88a', marginTop: 4 }}>
              {t('skillDescPrefix', { desc: tSkill(general.skill, locale).desc }, locale)}
            </div>
          </div>
        )}

        <div className="stat-grid">
          <div className="stat-box">
            <div style={{ color: '#b8a88a', fontSize: 11 }}>{t('remainingMp', undefined, locale)}</div>
            <div style={{ fontWeight: 700, color: army.mp > 0 ? '#4ade80' : '#f87171' }}>
              {army.mp.toFixed(1)} / {army.maxMp}
            </div>
          </div>
          <div className="stat-box">
            <div style={{ color: '#b8a88a', fontSize: 11 }}>{t('navalCapability', undefined, locale)}</div>
            <div style={{ fontWeight: 700, color: canDeep ? '#5eead4' : '#e5c07b' }}>
              {canDeep ? t('canDeepShort', undefined, locale) : t('shallowOnlyShort', undefined, locale)}
            </div>
          </div>
        </div>

        <div>
          <h4 className="section-title">
            <Shield size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            {t('squadsHeader', { n: army.squads.length }, locale)}
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {army.squads.map((sq) => {
              const def = UNIT_DEFS[sq.unitType];
              return (
                <div key={sq.id} className="stat-box">
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                    <span>
                      {def.icon} {tUnit(sq.unitType, locale).name}
                    </span>
                    <span>
                      {sq.count} / {sq.maxCount}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: '#b8a88a', marginTop: 2 }}>
                    {t(
                      'squadStats',
                      { atk: def.attack, def: def.defense, rng: def.range, mor: sq.morale },
                      locale
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {isMine && (
          <div
            style={{
              background: 'rgba(66, 184, 131, 0.12)',
              border: '1px solid rgba(66, 184, 131, 0.35)',
              borderRadius: 6,
              padding: '8px 10px',
              fontSize: 12,
              lineHeight: 1.55,
              color: '#d8f3e5',
            }}
          >
            <Compass size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            <b>{t('marchHintTitle', undefined, locale)}</b>
            {t('marchHintBody', undefined, locale)}
          </div>
        )}
      </div>
    </div>
  );
};
