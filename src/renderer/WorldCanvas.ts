import {
  GameState,
  MAP_HEIGHT,
  MAP_WIDTH,
  TerrainType,
  UNIT_DEFS,
  tileIndex,
  wrapX,
} from '../engine/types';
import { t, tBuilding, tCity, tGeneral } from '../i18n';
import { ReachableResult } from '../engine/pathfinding';
import { canBuildOnTile } from '../engine/simulation';

export interface Camera {
  x: number; // world tile coordinate at center of viewport (float, wraps 0..MAP_WIDTH)
  y: number; // world tile coordinate at center of viewport (float, 0..MAP_HEIGHT)
  zoom: number; // pixels per square tile (10 .. 64)
}

const TERRAIN_PALETTE: Record<TerrainType, [string, string]> = {
  deep_ocean: ['#3b637d', '#32566e'],
  shallow_sea: ['#5f8fa6', '#528096'],
  plains: ['#b9c78c', '#adc07e'],
  steppe: ['#c8bf82', '#bdb374'],
  forest: ['#769668', '#68875b'],
  desert: ['#dec38d', '#d3b67c'],
  mountain: ['#8f8376', '#7d7265'],
  tundra: ['#cfd5d2', '#c0c9c6'],
  jungle: ['#507d57', '#446e4b'],
  river: ['#75a3a8', '#8eb69e'],
};

const CACHE_TILE = 16;

export class WorldMapRenderer {
  private terrainCache: HTMLCanvasElement | null = null;
  private cachedTilesRef: unknown = null;

  private ensureTerrainCache(state: GameState) {
    if (this.terrainCache && this.cachedTilesRef === state.tiles) return;
    const canvas = document.createElement('canvas');
    canvas.width = MAP_WIDTH * CACHE_TILE;
    canvas.height = MAP_HEIGHT * CACHE_TILE;
    const ctx = canvas.getContext('2d')!;

    for (let y = 0; y < MAP_HEIGHT; y++) {
      for (let x = 0; x < MAP_WIDTH; x++) {
        const tile = state.tiles[y * MAP_WIDTH + x];
        const [c1, c2] = TERRAIN_PALETTE[tile.terrain];
        ctx.fillStyle = tile.elevation > 0.5 ? c1 : c2;
        const px = x * CACHE_TILE;
        const py = y * CACHE_TILE;
        ctx.fillRect(px, py, CACHE_TILE, CACHE_TILE);

        // Watercolor texture accents
        if (tile.terrain === 'mountain') {
          ctx.fillStyle = '#5e5347';
          ctx.beginPath();
          ctx.moveTo(px + 2, py + 13);
          ctx.lineTo(px + 8, py + 3);
          ctx.lineTo(px + 14, py + 13);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#ece6db';
          ctx.beginPath();
          ctx.moveTo(px + 6, py + 6);
          ctx.lineTo(px + 8, py + 3);
          ctx.lineTo(px + 10, py + 6);
          ctx.closePath();
          ctx.fill();
        } else if (tile.terrain === 'forest' || tile.terrain === 'jungle') {
          ctx.fillStyle = tile.terrain === 'jungle' ? '#2e5936' : '#4a6b42';
          ctx.beginPath();
          ctx.arc(px + 5, py + 6, 3, 0, Math.PI * 2);
          ctx.arc(px + 11, py + 10, 3.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (tile.terrain === 'desert') {
          ctx.strokeStyle = 'rgba(166, 126, 63, 0.35)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(px + 2, py + 10);
          ctx.quadraticCurveTo(px + 8, py + 6, px + 14, py + 10);
          ctx.stroke();
        } else if (tile.terrain === 'deep_ocean' && (x + y) % 5 === 0) {
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(px + 3, py + 8);
          ctx.quadraticCurveTo(px + 8, py + 6, px + 13, py + 8);
          ctx.stroke();
        } else if (tile.terrain === 'river') {
          ctx.fillStyle = '#5f96ab';
          ctx.fillRect(px + 4, py, 8, CACHE_TILE);
        }
      }
    }

    this.terrainCache = canvas;
    this.cachedTilesRef = state.tiles;
  }

  public screenToTile(
    screenX: number,
    screenY: number,
    canvasW: number,
    canvasH: number,
    camera: Camera
  ): { x: number; y: number } | null {
    const worldX = camera.x + (screenX - canvasW / 2) / camera.zoom;
    const worldY = camera.y + (screenY - canvasH / 2) / camera.zoom;
    const ty = Math.floor(worldY);
    if (ty < 0 || ty >= MAP_HEIGHT) return null;
    const tx = wrapX(Math.floor(worldX));
    return { x: tx, y: ty };
  }

  public render(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    state: GameState,
    camera: Camera,
    reachable: ReachableResult | null,
    hoverTile: { x: number; y: number } | null
  ) {
    this.ensureTerrainCache(state);
    const zoom = camera.zoom;

    // Background parchment sea border
    ctx.fillStyle = '#243c4d';
    ctx.fillRect(0, 0, width, height);

    const halfCols = Math.ceil(width / (2 * zoom)) + 2;
    const halfRows = Math.ceil(height / (2 * zoom)) + 2;
    const startCol = Math.floor(camera.x) - halfCols;
    const endCol = Math.floor(camera.x) + halfCols;
    const startRow = Math.max(0, Math.floor(camera.y) - halfRows);
    const endRow = Math.min(MAP_HEIGHT - 1, Math.floor(camera.y) + halfRows);

    const toScreenX = (col: number) => width / 2 + (col - camera.x) * zoom;
    const toScreenY = (row: number) => height / 2 + (row - camera.y) * zoom;

    // 1. Draw cached terrain (supports seamless X wrap by drawing up to 3 world copies)
    if (this.terrainCache) {
      const worldPxW = MAP_WIDTH * zoom;
      const worldPxH = MAP_HEIGHT * zoom;
      const baseScreenY = toScreenY(0);
      const minWrap = Math.floor(startCol / MAP_WIDTH);
      const maxWrap = Math.floor(endCol / MAP_WIDTH);
      for (let w = minWrap; w <= maxWrap; w++) {
        const sx = toScreenX(w * MAP_WIDTH);
        ctx.drawImage(this.terrainCache, sx, baseScreenY, worldPxW, worldPxH);
      }
    }

    // 2. Per-tile overlays: territory tint, buildings, square grid, reachable, build preview, fog
    const showGrid = zoom >= 18;
    const showBuildingLabels = zoom >= 20;

    for (let row = startRow; row <= endRow; row++) {
      const sy = toScreenY(row);
      for (let col = startCol; col <= endCol; col++) {
        const tx = wrapX(col);
        const idx = tileIndex(tx, row);
        const fogVal = state.fog[idx];
        const sx = toScreenX(col);

        if (fogVal === 0) {
          // Antique parchment unexplored fog
          ctx.fillStyle = (tx + row) % 2 === 0 ? '#e3d3b1' : '#dfd0ad';
          ctx.fillRect(sx, sy, zoom + 0.6, zoom + 0.6);
          if (tx % 10 === 0 || row % 10 === 0) {
            ctx.strokeStyle = 'rgba(120, 92, 54, 0.18)';
            ctx.lineWidth = 1;
            ctx.strokeRect(sx, sy, zoom, zoom);
          }
          continue;
        }

        const tile = state.tiles[idx];

        // Territory color wash & border
        if (tile.ownerFactionId) {
          const fac = state.factions[tile.ownerFactionId];
          if (fac) {
            ctx.fillStyle = fac.color + '28';
            ctx.fillRect(sx, sy, zoom, zoom);
            // Draw crisp outer border on edges where neighbor has different owner
            ctx.strokeStyle = fac.color;
            ctx.lineWidth = Math.max(1.5, zoom * 0.08);
            if (row > 0 && state.tiles[tileIndex(tx, row - 1)].ownerFactionId !== tile.ownerFactionId) {
              ctx.beginPath();
              ctx.moveTo(sx, sy);
              ctx.lineTo(sx + zoom, sy);
              ctx.stroke();
            }
            if (row < MAP_HEIGHT - 1 && state.tiles[tileIndex(tx, row + 1)].ownerFactionId !== tile.ownerFactionId) {
              ctx.beginPath();
              ctx.moveTo(sx, sy + zoom);
              ctx.lineTo(sx + zoom, sy + zoom);
              ctx.stroke();
            }
            if (state.tiles[tileIndex(tx - 1, row)].ownerFactionId !== tile.ownerFactionId) {
              ctx.beginPath();
              ctx.moveTo(sx, sy);
              ctx.lineTo(sx, sy + zoom);
              ctx.stroke();
            }
            if (state.tiles[tileIndex(tx + 1, row)].ownerFactionId !== tile.ownerFactionId) {
              ctx.beginPath();
              ctx.moveTo(sx + zoom, sy);
              ctx.lineTo(sx + zoom, sy + zoom);
              ctx.stroke();
            }
          }
        }

        // Subtle square grid
        if (showGrid) {
          ctx.strokeStyle = 'rgba(42, 30, 18, 0.14)';
          ctx.lineWidth = 0.75;
          ctx.strokeRect(sx, sy, zoom, zoom);
        }

        // Buildings on world square tiles
        if (tile.building) {
          if (tile.building === 'road') {
            ctx.fillStyle = '#c9b48d';
            ctx.fillRect(sx + zoom * 0.32, sy + zoom * 0.32, zoom * 0.36, zoom * 0.36);
            ctx.strokeStyle = '#806947';
            ctx.lineWidth = Math.max(1.5, zoom * 0.1);
            ctx.beginPath();
            ctx.moveTo(sx + zoom * 0.15, sy + zoom * 0.5);
            ctx.lineTo(sx + zoom * 0.85, sy + zoom * 0.5);
            ctx.moveTo(sx + zoom * 0.5, sy + zoom * 0.15);
            ctx.lineTo(sx + zoom * 0.5, sy + zoom * 0.85);
            ctx.stroke();
          } else {
            ctx.fillStyle = 'rgba(250, 240, 215, 0.88)';
            ctx.strokeStyle = '#5c4022';
            ctx.lineWidth = 1.2;
            const pad = zoom * 0.16;
            ctx.fillRect(sx + pad, sy + pad, zoom - pad * 2, zoom - pad * 2);
            ctx.strokeRect(sx + pad, sy + pad, zoom - pad * 2, zoom - pad * 2);
            if (showBuildingLabels) {
              ctx.fillStyle = '#3a2410';
              ctx.font = `700 ${Math.round(zoom * 0.44)}px "Noto Serif TC", serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(tBuilding(tile.building).shortName, sx + zoom / 2, sy + zoom / 2 + 0.5);
            }
          }
        }

        // Pending build highlight
        if (state.pendingBuildType && state.selectedCityId) {
          const check = canBuildOnTile(state, state.selectedCityId, tx, row, state.pendingBuildType);
          if (check.ok) {
            ctx.fillStyle = 'rgba(232, 185, 52, 0.38)';
            ctx.fillRect(sx + 1, sy + 1, zoom - 2, zoom - 2);
            ctx.strokeStyle = '#f5c542';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(sx + 1, sy + 1, zoom - 2, zoom - 2);
          }
        }

        // Reachable army movement highlight
        if (reachable && reachable.costs.has(idx) && (reachable.costs.get(idx) ?? 0) > 0) {
          const hasEnemy =
            (tile.cityId && state.cities[tile.cityId].factionId !== state.playerFactionId) ||
            Object.values(state.armies).some(
              (a) => a.factionId !== state.playerFactionId && a.x === tx && a.y === row
            );
          ctx.fillStyle = hasEnemy ? 'rgba(214, 52, 52, 0.42)' : 'rgba(56, 189, 132, 0.32)';
          ctx.fillRect(sx + 1, sy + 1, zoom - 2, zoom - 2);
          ctx.strokeStyle = hasEnemy ? '#ff5959' : '#34d399';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(sx + 1, sy + 1, zoom - 2, zoom - 2);
        }

        // Explored-but-not-visible sepia fog veil
        if (fogVal === 1) {
          ctx.fillStyle = 'rgba(42, 31, 18, 0.34)';
          ctx.fillRect(sx, sy, zoom + 0.5, zoom + 0.5);
        }

        // Winter frost tint
        if (state.season === 3 && fogVal === 2 && tile.terrain !== 'deep_ocean' && tile.terrain !== 'shallow_sea') {
          ctx.fillStyle = 'rgba(230, 244, 255, 0.14)';
          ctx.fillRect(sx, sy, zoom, zoom);
        }
      }
    }

    // 3. Draw Cities (visible or explored)
    const minWrap = Math.floor(startCol / MAP_WIDTH);
    const maxWrap = Math.floor(endCol / MAP_WIDTH);
    for (const city of Object.values(state.cities)) {
      if (city.y < startRow - 2 || city.y > endRow + 2) continue;
      const fogVal = state.fog[tileIndex(city.x, city.y)];
      if (fogVal === 0) continue;

      const fac = state.factions[city.factionId];
      for (let w = minWrap; w <= maxWrap; w++) {
        const col = city.x + w * MAP_WIDTH;
        if (col < startCol - 2 || col > endCol + 2) continue;
        const cx = toScreenX(col) + zoom / 2;
        const cy = toScreenY(city.y) + zoom / 2;

        const isSelected = state.selectedCityId === city.id;
        const r = Math.max(5, zoom * 0.44);

        // Castle medallion
        ctx.save();
        ctx.fillStyle = fac.color;
        ctx.strokeStyle = isSelected ? '#ffe57f' : '#f7edd4';
        ctx.lineWidth = isSelected ? 3 : 2;
        ctx.beginPath();
        ctx.rect(cx - r, cy - r, r * 2, r * 2);
        ctx.fill();
        ctx.stroke();

        // Inner citadel icon
        ctx.fillStyle = '#fff8e6';
        ctx.font = `700 ${Math.max(9, Math.round(zoom * 0.48))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(city.isCapital ? '★' : t('canvasCityGlyph'), cx, cy + 0.5);

        // City nameplate
        if (zoom >= 12) {
          const label = tCity(city.id, city.name).name;
          ctx.font = `700 ${Math.max(10, Math.min(14, Math.round(zoom * 0.44)))}px "Noto Serif TC", serif`;
          const tw = ctx.measureText(label).width + 10;
          const th = Math.max(15, Math.round(zoom * 0.56));
          const ly = cy + r + 3;
          ctx.fillStyle = 'rgba(28, 20, 12, 0.84)';
          ctx.fillRect(cx - tw / 2, ly, tw, th);
          ctx.strokeStyle = fac.secondaryColor;
          ctx.lineWidth = 1;
          ctx.strokeRect(cx - tw / 2, ly, tw, th);
          ctx.fillStyle = '#f8ecd4';
          ctx.fillText(label, cx, ly + th / 2 + 0.5);
        }
        ctx.restore();
      }
    }

    // 4. Draw Armies (only on visible tiles or player's own armies)
    for (const army of Object.values(state.armies)) {
      if (army.y < startRow - 2 || army.y > endRow + 2) continue;
      const fogVal = state.fog[tileIndex(army.x, army.y)];
      if (fogVal < 2 && army.factionId !== state.playerFactionId) continue;

      const fac = state.factions[army.factionId];
      const gen = state.generals[army.generalId];
      const totalTroops = army.squads.reduce((s, q) => s + q.count, 0);
      const leadUnit = army.squads[0] ? UNIT_DEFS[army.squads[0].unitType] : UNIT_DEFS.infantry;

      for (let w = minWrap; w <= maxWrap; w++) {
        const col = army.x + w * MAP_WIDTH;
        if (col < startCol - 2 || col > endCol + 2) continue;
        const cx = toScreenX(col) + zoom / 2;
        const cy = toScreenY(army.y) + zoom / 2;
        const isSelected = state.selectedArmyId === army.id;
        const rad = Math.max(6, zoom * 0.42);

        ctx.save();
        if (isSelected) {
          ctx.strokeStyle = '#ffdf6b';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cx, cy, rad + 4, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Shield circle
        ctx.fillStyle = fac.color;
        ctx.strokeStyle = '#faf0d7';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.font = `${Math.max(10, Math.round(zoom * 0.46))}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(army.isNaval ? '⛵' : leadUnit.icon, cx, cy + 1);

        // Troop count + general tag
        if (zoom >= 15) {
          const genLabel = gen ? tGeneral(gen.id, gen.name) : t('defaultGeneral');
          const tag = `${genLabel} ${totalTroops}`;
          ctx.font = `600 ${Math.max(9, Math.min(12, Math.round(zoom * 0.36)))}px "Noto Sans TC", sans-serif`;
          const tw = ctx.measureText(tag).width + 8;
          ctx.fillStyle = 'rgba(20, 16, 12, 0.85)';
          ctx.fillRect(cx - tw / 2, cy - rad - 16, tw, 14);
          ctx.fillStyle = army.mp > 0 && army.factionId === state.playerFactionId ? '#9ef5c6' : '#f0e2c4';
          ctx.fillText(tag, cx, cy - rad - 8.5);
        }
        ctx.restore();
      }
    }

    // 5. Hover / Selected tile cursor
    if (hoverTile) {
      for (let w = minWrap; w <= maxWrap; w++) {
        const col = hoverTile.x + w * MAP_WIDTH;
        if (col < startCol - 1 || col > endCol + 1) continue;
        ctx.strokeStyle = 'rgba(255, 240, 180, 0.85)';
        ctx.lineWidth = 2;
        ctx.strokeRect(toScreenX(col) + 1, toScreenY(hoverTile.y) + 1, zoom - 2, zoom - 2);
      }
    }
  }
}
