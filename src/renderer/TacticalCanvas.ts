import {
  TACTICAL_SIZE,
  TacticalBattleState,
  TacticalTerrain,
  UNIT_DEFS,
} from '../engine/types';
import { isTacticalTilePassable, tacticalDist } from '../engine/tacticalBattle';
import { t as tr } from '../i18n';

const TAC_COLORS: Record<TacticalTerrain, string> = {
  plains: '#b6c588',
  forest: '#6b8e5e',
  hill: '#a8966b',
  water: '#5a8ca3',
  wall: '#6e6862',
  gate: '#8f5d32',
  keep: '#d9a441',
};

export function renderTacticalCanvas(
  ctx: CanvasRenderingContext2D,
  sizePx: number,
  battle: TacticalBattleState,
  attackerColor: string,
  defenderColor: string
) {
  const cell = sizePx / TACTICAL_SIZE;
  ctx.clearRect(0, 0, sizePx, sizePx);

  const selected = battle.units.find((u) => u.id === battle.selectedUnitId && u.count > 0) || null;

  // 1. Draw 15x15 square terrain
  for (let y = 0; y < TACTICAL_SIZE; y++) {
    for (let x = 0; x < TACTICAL_SIZE; x++) {
      const t = battle.tiles[y][x];
      const px = x * cell;
      const py = y * cell;

      ctx.fillStyle = t === 'gate' && battle.gateHp <= 0 ? '#9c8b70' : TAC_COLORS[t];
      ctx.fillRect(px, py, cell, cell);

      // Terrain details
      if (t === 'wall') {
        ctx.fillStyle = '#4e4944';
        ctx.fillRect(px + 2, py + 2, cell - 4, cell - 4);
        ctx.strokeStyle = '#9e978e';
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 3, py + 3, cell - 6, cell - 6);
      } else if (t === 'gate') {
        ctx.fillStyle = battle.gateHp > 0 ? '#5c3618' : '#7a6f5e';
        ctx.fillRect(px + 3, py + 3, cell - 6, cell - 6);
        ctx.fillStyle = '#f8e9c8';
        ctx.font = `700 ${Math.round(cell * 0.42)}px "Noto Serif TC", serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(battle.gateHp > 0 ? tr('canvasGateIntact') : tr('canvasGateBroken'), px + cell / 2, py + cell / 2);
      } else if (t === 'keep') {
        ctx.fillStyle = '#fff4cc';
        ctx.font = `700 ${Math.round(cell * 0.48)}px "Noto Serif TC", serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tr('canvasKeepGlyph'), px + cell / 2, py + cell / 2);
      } else if (t === 'forest') {
        ctx.fillStyle = '#486b3e';
        ctx.beginPath();
        ctx.arc(px + cell * 0.35, py + cell * 0.4, cell * 0.16, 0, Math.PI * 2);
        ctx.arc(px + cell * 0.65, py + cell * 0.6, cell * 0.18, 0, Math.PI * 2);
        ctx.fill();
      } else if (t === 'hill') {
        ctx.strokeStyle = '#756442';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px + cell / 2, py + cell * 0.68, cell * 0.28, Math.PI, 0);
        ctx.stroke();
      }

      // Square grid lines
      ctx.strokeStyle = 'rgba(30, 22, 12, 0.22)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px, py, cell, cell);

      // Selected unit movement & attack highlights
      if (selected && selected.side === 'attacker' && !battle.result) {
        const dist = tacticalDist(selected.x, selected.y, x, y);
        if (dist > 0 && dist <= selected.mp && isTacticalTilePassable(battle, x, y, 'attacker')) {
          ctx.fillStyle = 'rgba(59, 179, 232, 0.32)';
          ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
        }
        if (!selected.hasAttacked && dist >= 1 && dist <= selected.range) {
          const isEnemy = battle.units.some((u) => u.side === 'defender' && u.count > 0 && u.x === x && u.y === y);
          const isGate = t === 'gate' && battle.gateHp > 0;
          if (isEnemy || isGate) {
            ctx.fillStyle = 'rgba(220, 48, 48, 0.45)';
            ctx.fillRect(px + 1, py + 1, cell - 2, cell - 2);
            ctx.strokeStyle = '#ff6b6b';
            ctx.lineWidth = 2;
            ctx.strokeRect(px + 2, py + 2, cell - 4, cell - 4);
          }
        }
      }
    }
  }

  // 2. Draw units
  for (const u of battle.units) {
    if (u.count <= 0) continue;
    const cx = (u.x + 0.5) * cell;
    const cy = (u.y + 0.5) * cell;
    const isSel = battle.selectedUnitId === u.id;
    const rad = cell * 0.38;

    ctx.save();
    if (isSel) {
      ctx.strokeStyle = '#ffe46b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, rad + 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = u.side === 'attacker' ? attackerColor : defenderColor;
    ctx.strokeStyle = u.hasAttacked && u.side === 'attacker' ? '#9e9e9e' : '#fff6de';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.font = `${Math.round(cell * 0.4)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(UNIT_DEFS[u.unitType].icon, cx, cy - 1);

    // HP bar below unit
    const barW = cell * 0.78;
    const barH = 4;
    const bx = cx - barW / 2;
    const by = cy + rad - 1;
    ctx.fillStyle = '#1f1912';
    ctx.fillRect(bx, by, barW, barH);
    ctx.fillStyle = u.side === 'attacker' ? '#4ade80' : '#f87171';
    ctx.fillRect(bx, by, barW * (u.count / u.maxCount), barH);

    ctx.restore();
  }
}
