import React, { useEffect, useRef } from 'react';
import { GameState, MAP_HEIGHT, MAP_WIDTH, wrapX } from '../engine/types';
import { Camera } from '../renderer/WorldCanvas';
import { t, useI18n } from '../i18n';

interface MiniMapProps {
  state: GameState;
  camera: Camera;
  viewportW: number;
  viewportH: number;
  onJump: (x: number, y: number) => void;
}

export const MiniMap: React.FC<MiniMapProps> = ({
  state,
  camera,
  viewportW,
  viewportH,
  onJump,
}) => {
  const { locale } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const w = 210;
  const h = 105;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = ctx.createImageData(MAP_WIDTH, MAP_HEIGHT);
    const data = img.data;
    for (let i = 0; i < state.tiles.length; i++) {
      const fog = state.fog[i];
      const off = i * 4;
      if (fog === 0) {
        data[off] = 214;
        data[off + 1] = 197;
        data[off + 2] = 160;
        data[off + 3] = 255;
        continue;
      }
      const t = state.tiles[i];
      let r = 165, g = 180, b = 122;
      if (t.terrain === 'deep_ocean') { r = 46; g = 82; b = 108; }
      else if (t.terrain === 'shallow_sea') { r = 82; g = 126; b = 148; }
      else if (t.terrain === 'desert') { r = 212; g = 184; b = 126; }
      else if (t.terrain === 'mountain') { r = 126; g = 114; b = 100; }
      else if (t.terrain === 'tundra') { r = 198; g = 205; b = 202; }
      else if (t.terrain === 'forest' || t.terrain === 'jungle') { r = 92; g = 132; b = 86; }
      if (fog === 1) {
        r = Math.round(r * 0.72);
        g = Math.round(g * 0.72);
        b = Math.round(b * 0.72);
      }
      data[off] = r;
      data[off + 1] = g;
      data[off + 2] = b;
      data[off + 3] = 255;
    }

    const offCanvas = document.createElement('canvas');
    offCanvas.width = MAP_WIDTH;
    offCanvas.height = MAP_HEIGHT;
    offCanvas.getContext('2d')!.putImageData(img, 0, 0);

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(offCanvas, 0, 0, w, h);

    // Draw visible/explored cities
    const sx = w / MAP_WIDTH;
    const sy = h / MAP_HEIGHT;
    for (const city of Object.values(state.cities)) {
      if (state.fog[city.y * MAP_WIDTH + city.x] === 0) continue;
      const fac = state.factions[city.factionId];
      ctx.fillStyle = fac.color;
      ctx.fillRect(city.x * sx - 2, city.y * sy - 2, 4, 4);
      ctx.strokeStyle = '#fff8dc';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(city.x * sx - 2, city.y * sy - 2, 4, 4);
    }

    // Draw viewport box
    const viewCols = viewportW / camera.zoom;
    const viewRows = viewportH / camera.zoom;
    const vx = wrapX(camera.x - viewCols / 2) * sx;
    const vy = (camera.y - viewRows / 2) * sy;
    ctx.strokeStyle = '#ffe58f';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(vx, vy, viewCols * sx, viewRows * sy);
  }, [state, state.turn, state.selectedCityId, state.selectedArmyId, camera, viewportW, viewportH]);

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const gx = Math.floor(((e.clientX - rect.left) / w) * MAP_WIDTH);
    const gy = Math.floor(((e.clientY - rect.top) / h) * MAP_HEIGHT);
    onJump(wrapX(gx), Math.max(0, Math.min(MAP_HEIGHT - 1, gy)));
  };

  return (
    <div className="minimap-box">
      <div style={{ fontSize: 11, color: '#d6a954', marginBottom: 4, display: 'flex', justifyContent: 'space-between' }}>
        <span className="serif">{t('minimapTitle', undefined, locale)}</span>
        <span style={{ color: '#9c8c72' }}>{t('minimapHint', undefined, locale)}</span>
      </div>
      <canvas
        ref={canvasRef}
        width={w}
        height={h}
        onClick={handleClick}
        style={{ display: 'block', borderRadius: 4, cursor: 'pointer', border: '1px solid #4d3b24' }}
      />
    </div>
  );
};
