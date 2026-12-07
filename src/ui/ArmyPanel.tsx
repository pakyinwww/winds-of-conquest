import React from 'react';
import { Compass, Shield, X } from 'lucide-react';
import { Army, GameState, SKILL_INFO, UNIT_DEFS } from '../engine/types';
import { canFactionCrossDeepOcean } from '../engine/pathfinding';

interface ArmyPanelProps {
  state: GameState;
  army: Army;
  onClose: () => void;
}

export const ArmyPanel: React.FC<ArmyPanelProps> = ({ state, army, onClose }) => {
  const faction = state.factions[army.factionId];
  const general = state.generals[army.generalId];
  const isMine = army.factionId === state.playerFactionId;
  const totalTroops = army.squads.reduce((s, q) => s + q.count, 0);
  const canDeep = canFactionCrossDeepOcean(state, army.factionId, army.generalId);

  return (
    <div className="side-panel">
      <div className="panel-header">
        <div>
          <div className="serif" style={{ fontSize: 18, fontWeight: 700, color: '#f2cf7e' }}>
            {general?.name ?? '主將'} 軍團
          </div>
          <div style={{ fontSize: 12, color: '#b8a88a' }}>
            {faction.name} ・ 總兵力 {totalTroops.toLocaleString()}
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
              <span style={{ fontWeight: 700, color: '#f2cf7e' }}>{general.name}</span>
              <span className="tag">{SKILL_INFO[general.skill].name}</span>
            </div>
            <div style={{ fontSize: 12, color: '#dfd1b6', display: 'flex', gap: 12 }}>
              <span>政 {general.politics}</span>
              <span>戰 {general.combat}</span>
              <span>智 {general.intellect}</span>
              <span>{general.age} 歲</span>
            </div>
            <div style={{ fontSize: 11.5, color: '#b8a88a', marginTop: 4 }}>
              特技：{SKILL_INFO[general.skill].desc}
            </div>
          </div>
        )}

        <div className="stat-grid">
          <div className="stat-box">
            <div style={{ color: '#b8a88a', fontSize: 11 }}>剩餘行動力 (MP)</div>
            <div style={{ fontWeight: 700, color: army.mp > 0 ? '#4ade80' : '#f87171' }}>
              {army.mp.toFixed(1)} / {army.maxMp}
            </div>
          </div>
          <div className="stat-box">
            <div style={{ color: '#b8a88a', fontSize: 11 }}>遠洋能力</div>
            <div style={{ fontWeight: 700, color: canDeep ? '#5eead4' : '#e5c07b' }}>
              {canDeep ? '可跨深海' : '僅限淺海'}
            </div>
          </div>
        </div>

        <div>
          <h4 className="section-title">
            <Shield size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            轄下編制 ({army.squads.length} 隊)
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {army.squads.map((sq) => {
              const def = UNIT_DEFS[sq.unitType];
              return (
                <div key={sq.id} className="stat-box">
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                    <span>
                      {def.icon} {def.name}
                    </span>
                    <span>
                      {sq.count} / {sq.maxCount}
                    </span>
                  </div>
                  <div style={{ fontSize: 11, color: '#b8a88a', marginTop: 2 }}>
                    攻 {def.attack}・防 {def.defense}・射程 {def.range}・士氣 {sq.morale}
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
            <b>行軍指令：</b>直接點擊大地圖上<span style={{ color: '#4ade80' }}>綠色方格</span>移動探索迷霧，或點擊
            <span style={{ color: '#f87171' }}>紅色方格</span>發動野戰／<b>15×15 攻城戰</b>！
          </div>
        )}
      </div>
    </div>
  );
};
