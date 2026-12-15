import React from 'react';
import { Anchor, Coins, Compass, FastForward, Globe, Settings, Shield, Wheat } from 'lucide-react';
import { GameState } from '../engine/types';
import { canFactionCrossDeepOcean } from '../engine/pathfinding';
import { t, tFaction, tSeason, useI18n } from '../i18n';

interface TopBarProps {
  state: GameState;
  onEndTurn: () => void;
  onJumpCapital: () => void;
  onOpenSettings: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  state,
  onEndTurn,
  onJumpCapital,
  onOpenSettings,
}) => {
  const { locale, toggleLocale } = useI18n();
  const faction = state.factions[state.playerFactionId];
  const ft = tFaction(faction.id, locale);
  const cityCount = Object.values(state.cities).filter((c) => c.factionId === faction.id).length;
  const armyCount = Object.values(state.armies).filter((a) => a.factionId === faction.id).length;
  const deepOceanReady = canFactionCrossDeepOcean(state, faction.id);

  return (
    <div className="top-bar">
      <div className="top-group">
        <div className="faction-pill">
          <span
            style={{
              width: 12,
              height: 12,
              borderRadius: 3,
              background: faction.color,
              border: `1px solid ${faction.secondaryColor}`,
              display: 'inline-block',
            }}
          />
          <span className="serif" style={{ fontWeight: 700, fontSize: 15, color: '#f2cf7e' }}>
            {ft.name}
          </span>
        </div>

        <div className="stat-chip serif" style={{ color: '#f2cf7e', fontSize: 15 }}>
          {t('yearSeason', { year: state.year, season: tSeason(state.season, locale) }, locale)}
          <span className="stat-label" style={{ marginLeft: 4 }}>
            {t('turnBadge', { turn: state.turn }, locale)}
          </span>
        </div>

        <div className="stat-chip" title={t('goldTitle', undefined, locale)}>
          <Coins size={15} color="#f2cf7e" />
          <span>{faction.gold.toLocaleString()}</span>
        </div>

        <div className="stat-chip" title={t('foodTitle', undefined, locale)}>
          <Wheat size={15} color="#a7d479" />
          <span>{faction.food.toLocaleString()}</span>
        </div>

        <div className="stat-chip" title={t('citiesArmiesTitle', undefined, locale)}>
          <Shield size={15} color="#8ac4e8" />
          <span>{t('citiesArmiesValue', { cities: cityCount, armies: armyCount }, locale)}</span>
        </div>

        <div className="stat-chip" title={t('navTitle', undefined, locale)}>
          <Anchor size={15} color={deepOceanReady ? '#5eead4' : '#9ca3af'} />
          <span style={{ fontSize: 12, color: deepOceanReady ? '#5eead4' : '#b8a88a' }}>
            {deepOceanReady ? t('canCrossDeep', undefined, locale) : t('coastalOnly', undefined, locale)}
          </span>
        </div>
      </div>

      <div className="top-group">
        <button
          type="button"
          className="btn-secondary"
          onClick={toggleLocale}
          title="Switch Language / 切換語言"
          style={{ display: 'flex', alignItems: 'center', gap: 5 }}
        >
          <Globe size={14} />
          {locale === 'zh-Hant' ? 'EN' : '繁中'}
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={onJumpCapital}
          title={t('capitalTitle', undefined, locale)}
        >
          <Compass size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
          {t('capitalBtn', undefined, locale)}
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={onOpenSettings}
          title={t('settingsTitle', undefined, locale)}
          style={{ display: 'flex', alignItems: 'center', gap: 5 }}
        >
          <Settings size={14} />
          {t('settingsBtn', undefined, locale)}
        </button>
        <button
          type="button"
          className="btn-primary"
          onClick={onEndTurn}
          disabled={!!state.activeBattle}
          style={{ padding: '7px 18px', fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <FastForward size={15} />
          {t('endTurnBtn', undefined, locale)}
        </button>
      </div>
    </div>
  );
};
