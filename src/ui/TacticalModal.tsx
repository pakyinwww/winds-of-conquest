import React, { useEffect, useRef } from 'react';
import { TACTICAL_SIZE, TacticalBattleState, UNIT_DEFS } from '../engine/types';
import { renderTacticalCanvas } from '../renderer/TacticalCanvas';

interface TacticalModalProps {
  battle: TacticalBattleState;
  attackerColor: string;
  defenderColor: string;
  attackerFactionName: string;
  defenderFactionName: string;
  onCellClick: (x: number, y: number) => void;
  onEndPhase: () => void;
  onAutoResolve: () => void;
  onFinish: () => void;
}

const CANVAS_PX = 480;

export const TacticalModal: React.FC<TacticalModalProps> = ({
  battle,
  attackerColor,
  defenderColor,
  attackerFactionName,
  defenderFactionName,
  onCellClick,
  onEndPhase,
  onAutoResolve,
  onFinish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    renderTacticalCanvas(ctx, CANVAS_PX, battle, attackerColor, defenderColor);
  }, [battle, battle.turn, battle.selectedUnitId, battle.gateHp, battle.logs.length, attackerColor, defenderColor]);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / CANVAS_PX) * TACTICAL_SIZE);
    const y = Math.floor(((e.clientY - rect.top) / CANVAS_PX) * TACTICAL_SIZE);
    if (x >= 0 && x < TACTICAL_SIZE && y >= 0 && y < TACTICAL_SIZE) {
      onCellClick(x, y);
    }
  };

  const selected = battle.units.find((u) => u.id === battle.selectedUnitId && u.count > 0);

  return (
    <div className="modal-backdrop">
      <div className="tactical-modal">
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, alignItems: 'center' }}>
            <span className="serif" style={{ fontSize: 19, fontWeight: 700, color: '#f2cf7e' }}>
              {battle.isSiege ? '🏰 15×15 攻城戰場' : '⚔️ 15×15 主力野戰'}
            </span>
            <span style={{ fontSize: 13, color: '#d4c4a8' }}>
              第 {battle.turn} / {battle.maxTurns} 回合
            </span>
          </div>
          <canvas
            ref={canvasRef}
            width={CANVAS_PX}
            height={CANVAS_PX}
            onClick={handleCanvasClick}
            style={{
              display: 'block',
              borderRadius: 6,
              border: '2px solid #7d6130',
              cursor: 'pointer',
            }}
          />
          <div style={{ fontSize: 11.5, color: '#b8a88a', marginTop: 6 }}>
            操作：點選我方圓形部隊 → 點<span style={{ color: '#60a5fa' }}>藍色格</span>移動、點
            <span style={{ color: '#f87171' }}>紅色格</span>攻擊敵軍或城門（門）。
          </div>
        </div>

        <div className="tactical-sidebar">
          <div className="stat-box">
            <div style={{ fontSize: 12, color: '#4ade80', fontWeight: 700 }}>
              攻方：{attackerFactionName}（{battle.attackerGeneralName}）
            </div>
            <div style={{ fontSize: 12, color: '#f87171', fontWeight: 700, marginTop: 4 }}>
              守方：{defenderFactionName}（{battle.defenderGeneralName}）
            </div>
          </div>

          {battle.isSiege && (
            <div className="stat-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span>南城門耐久</span>
                <span style={{ color: battle.gateHp > 0 ? '#f2cf7e' : '#4ade80', fontWeight: 700 }}>
                  {battle.gateHp > 0 ? `${battle.gateHp} / ${battle.maxGateHp}` : '已攻破！'}
                </span>
              </div>
              <div style={{ height: 6, background: '#2b2218', borderRadius: 3, marginTop: 5, overflow: 'hidden' }}>
                <div
                  style={{
                    width: `${(battle.gateHp / Math.max(1, battle.maxGateHp)) * 100}%`,
                    height: '100%',
                    background: '#d6a954',
                  }}
                />
              </div>
            </div>
          )}

          {selected && (
            <div className="stat-box">
              <div style={{ fontWeight: 700, color: '#f2cf7e', fontSize: 13 }}>
                {UNIT_DEFS[selected.unitType].icon} {selected.name}
              </div>
              <div style={{ fontSize: 12, color: '#ddd0b6', marginTop: 3 }}>
                兵力 {selected.count}/{selected.maxCount}・移動 {selected.mp}/{selected.maxMp}・射程 {selected.range}
              </div>
              <div style={{ fontSize: 11.5, color: selected.hasAttacked ? '#9ca3af' : '#4ade80', marginTop: 2 }}>
                {selected.hasAttacked ? '本回合已攻擊' : '可發動攻擊'}
              </div>
            </div>
          )}

          <div className="tactical-log">
            {battle.logs.slice(-12).map((line, idx) => (
              <div key={idx} style={{ marginBottom: 4 }}>
                {line}
              </div>
            ))}
          </div>

          {battle.result ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div
                className="serif"
                style={{
                  textAlign: 'center',
                  fontSize: 17,
                  fontWeight: 700,
                  color: battle.result === 'attacker_win' ? '#4ade80' : '#f87171',
                  padding: '6px 0',
                }}
              >
                {battle.result === 'attacker_win' ? '🏆 攻方勝利！' : '🛡️ 守方擊退來敵'}
              </div>
              <button type="button" className="btn-primary" onClick={onFinish}>
                確認戰果並返回世界地圖
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <button type="button" className="btn-primary" onClick={onEndPhase}>
                結束我方階段（敵軍行動）
              </button>
              <button type="button" className="btn-secondary" onClick={onAutoResolve}>
                ⚡ 一鍵自動結算
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
