import React from 'react';
import { Anchor, Coins, Compass, FastForward, Shield, Wheat } from 'lucide-react';
import { GameState, seasonName } from '../engine/types';
import { canFactionCrossDeepOcean } from '../engine/pathfinding';

interface TopBarProps {
  state: GameState;
  onEndTurn: () => void;
  onJumpCapital: () => void;
  onReturnTitle: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  state,
  onEndTurn,
  onJumpCapital,
  onReturnTitle,
}) => {
  const faction = state.factions[state.playerFactionId];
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
            {faction.name}
          </span>
        </div>

        <div className="stat-chip serif" style={{ color: '#f2cf7e', fontSize: 15 }}>
          {state.year} 年・{seasonName(state.season)}
          <span className="stat-label" style={{ marginLeft: 4 }}>
            (第 {state.turn} 季)
          </span>
        </div>

        <div className="stat-chip" title="國庫金錢">
          <Coins size={15} color="#f2cf7e" />
          <span>{faction.gold.toLocaleString()}</span>
        </div>

        <div className="stat-chip" title="糧草儲備">
          <Wheat size={15} color="#a7d479" />
          <span>{faction.food.toLocaleString()}</span>
        </div>

        <div className="stat-chip" title="直轄城市 / 野戰軍團">
          <Shield size={15} color="#8ac4e8" />
          <span>
            {cityCount} 城 / {armyCount} 軍
          </span>
        </div>

        <div className="stat-chip" title="航海科技門檻：建造船廠或學院達 Lv.2 可橫渡深海探索美洲與大洋洲">
          <Anchor size={15} color={deepOceanReady ? '#5eead4' : '#9ca3af'} />
          <span style={{ fontSize: 12, color: deepOceanReady ? '#5eead4' : '#b8a88a' }}>
            {deepOceanReady ? '可橫渡深海' : '僅限近海（需造船廠）'}
          </span>
        </div>
      </div>

      <div className="top-group">
        <button type="button" className="btn-secondary" onClick={onJumpCapital} title="鏡頭回到首都">
          <Compass size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />
          首都
        </button>
        <button type="button" className="btn-secondary" onClick={onReturnTitle}>
          重選勢力
        </button>
        <button
          type="button"
          className="btn-primary"
          onClick={onEndTurn}
          disabled={!!state.activeBattle}
          style={{ padding: '7px 18px', fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <FastForward size={15} />
          結束本季
        </button>
      </div>
    </div>
  );
};
