import React, { useState } from 'react';
import { Globe } from 'lucide-react';
import { SCENARIO_1206_FACTIONS } from '../engine/scenario1206';
import { UNIT_DEFS } from '../engine/types';
import { t, tFaction, tUnit, useI18n } from '../i18n';

interface StartScreenProps {
  onStart: (factionId: string) => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({ onStart }) => {
  const { locale, toggleLocale } = useI18n();
  const [selectedId, setSelectedId] = useState<string>('mongol');

  return (
    <div className="start-screen" style={{ position: 'relative' }}>
      <button
        type="button"
        className="btn-secondary"
        onClick={toggleLocale}
        style={{
          position: 'absolute',
          top: 20,
          right: 24,
          display: 'flex',
          alignItems: 'center',
          gap: 6,
        }}
      >
        <Globe size={14} />
        {locale === 'zh-Hant' ? 'English' : '繁體中文'}
      </button>

      <div className="start-header">
        <div style={{ color: '#d6a954', fontSize: 13, letterSpacing: 4, marginBottom: 6 }}>
          {t('startEyebrow', undefined, locale)}
        </div>
        <h1 className="start-title serif">{t('startTitle', undefined, locale)}</h1>
        <p className="start-subtitle">{t('startSubtitle', undefined, locale)}</p>
      </div>

      <div className="faction-grid">
        {SCENARIO_1206_FACTIONS.map((fac) => {
          const isSelected = fac.id === selectedId;
          const ft = tFaction(fac.id, locale);
          const leadUnit = fac.startingUnits[0];
          return (
            <button
              key={fac.id}
              type="button"
              className={`faction-card ${isSelected ? 'selected' : ''}`}
              onClick={() => setSelectedId(fac.id)}
            >
              <div className="faction-card-top">
                <div
                  className="faction-crest"
                  style={{ background: fac.color, border: `1px solid ${fac.secondaryColor}` }}
                />
                <div>
                  <div className="faction-name serif">{ft.name}</div>
                  <div className="faction-meta">
                    {t('rulerLabel', undefined, locale)}: {ft.rulerName} ・ {ft.region} ・{' '}
                    {t('citiesCount', { n: fac.cities.length }, locale)}
                  </div>
                </div>
              </div>
              <div className="faction-desc">{ft.description}</div>
              <div className="faction-tags">
                <span className="tag">
                  {t('specialtyUnit', undefined, locale)}: {UNIT_DEFS[leadUnit].icon}{' '}
                  {tUnit(leadUnit, locale).name}
                </span>
                <span className="tag">
                  {fac.navigationLevel >= 2
                    ? t('deepSeaReadyBadge', undefined, locale)
                    : t('coastalStartBadge', undefined, locale)}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        className="btn-primary serif"
        onClick={() => onStart(selectedId)}
        style={{ fontSize: 18, padding: '12px 42px' }}
      >
        {t('startButton', { faction: tFaction(selectedId, locale).name }, locale)}
      </button>
    </div>
  );
};
