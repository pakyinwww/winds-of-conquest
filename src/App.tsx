import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BuildingType,
  GameState,
  MAP_HEIGHT,
  UnitTypeId,
  tileIndex,
  wrapX,
} from './engine/types';
import { t, tBuilding, tCity, tFaction, tSeason, tTerrain, useI18n } from './i18n';
import { createScenario1206State } from './engine/scenario1206';
import { computeReachableTiles } from './engine/pathfinding';
import {
  applyActiveBattleResult,
  buildOnTile,
  endTurn,
  moveArmy,
  recruitAndDeployArmy,
} from './engine/simulation';
import {
  attackTacticalTarget,
  autoResolveTacticalBattle,
  endTacticalPlayerPhase,
  moveTacticalUnit,
} from './engine/tacticalBattle';
import { Camera, WorldMapRenderer } from './renderer/WorldCanvas';
import { StartScreen } from './ui/StartScreen';
import { TopBar } from './ui/TopBar';
import { CityPanel } from './ui/CityPanel';
import { ArmyPanel } from './ui/ArmyPanel';
import { MiniMap } from './ui/MiniMap';
import { TacticalModal } from './ui/TacticalModal';
import { SettingsModal } from './ui/SettingsModal';

export function App() {
  const { locale } = useI18n();
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [tick, setTick] = useState(0); // forces React re-render after in-place engine mutations
  const [camera, setCamera] = useState<Camera>({ x: 150, y: 24, zoom: 28 });
  const [hoverTile, setHoverTile] = useState<{ x: number; y: number } | null>(null);
  const [toast, setToast] = useState<{ msg: string; tone: 'error' | 'info' } | null>(null);
  const [viewport, setViewport] = useState({ w: window.innerWidth, h: window.innerHeight });
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [showMinimap, setShowMinimap] = useState(true);
  const [showLog, setShowLog] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<WorldMapRenderer>(new WorldMapRenderer());
  const dragRef = useRef<{
    active: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    camX: number;
    camY: number;
  }>({ active: false, moved: false, startX: 0, startY: 0, camX: 0, camY: 0 });

  const bump = useCallback(() => setTick((t) => t + 1), []);

  const showToast = useCallback((msg: string, tone: 'error' | 'info' = 'error') => {
    setToast({ msg, tone });
    setTimeout(() => {
      setToast((cur) => (cur?.msg === msg ? null : cur));
    }, 2800);
  }, []);

  const handleStartGame = (factionId: string) => {
    const st = createScenario1206State(factionId);
    const cap = st.cities[st.factions[factionId].capitalCityId];
    setGameState(st);
    setCamera({ x: cap.x + 0.5, y: cap.y + 0.5, zoom: 30 });
    setIsSettingsOpen(false);
    bump();
  };

  const handleRestartGame = () => {
    if (!gameState) return;
    const factionId = gameState.playerFactionId;
    const st = createScenario1206State(factionId);
    const cap = st.cities[st.factions[factionId].capitalCityId];
    setGameState(st);
    setCamera({ x: cap.x + 0.5, y: cap.y + 0.5, zoom: 30 });
    setIsSettingsOpen(false);
    bump();
    showToast(t('settingsToastRestarted', { faction: tFaction(factionId, locale).name }, locale), 'info');
  };

  const handleReturnTitle = () => {
    setIsSettingsOpen(false);
    setGameState(null);
  };

  const handleResetCamera = () => {
    if (!gameState) return;
    const cap = gameState.cities[gameState.factions[gameState.playerFactionId].capitalCityId];
    if (cap) {
      setCamera({ x: cap.x + 0.5, y: cap.y + 0.5, zoom: 30 });
    }
  };

  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!gameState) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsSettingsOpen((open) => {
          if (open) return false;
          if (gameState.activeBattle) return false;
          return true;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState]);

  const selectedArmy = gameState?.selectedArmyId ? gameState.armies[gameState.selectedArmyId] ?? null : null;
  const selectedCity = gameState?.selectedCityId ? gameState.cities[gameState.selectedCityId] ?? null : null;

  const reachable = useMemo(() => {
    if (!gameState || !selectedArmy || selectedArmy.factionId !== gameState.playerFactionId || selectedArmy.mp <= 0) {
      return null;
    }
    return computeReachableTiles(gameState, selectedArmy);
  }, [gameState, selectedArmy, tick]);

  // Render World Canvas
  useEffect(() => {
    if (!gameState) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.floor(viewport.w * dpr);
    canvas.height = Math.floor(viewport.h * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);
    rendererRef.current.render(ctx, viewport.w, viewport.h, gameState, camera, reachable, hoverTile);
    ctx.restore();
  }, [gameState, camera, viewport, reachable, hoverTile, tick, locale]);

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    dragRef.current = {
      active: true,
      moved: false,
      startX: e.clientX,
      startY: e.clientY,
      camX: camera.x,
      camY: camera.y,
    };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!gameState) return;
    if (dragRef.current.active) {
      const dx = e.clientX - dragRef.current.startX;
      const dy = e.clientY - dragRef.current.startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) dragRef.current.moved = true;
      const nextX = wrapX(dragRef.current.camX - dx / camera.zoom);
      const nextY = Math.max(4, Math.min(MAP_HEIGHT - 4, dragRef.current.camY - dy / camera.zoom));
      setCamera((c) => ({ ...c, x: nextX, y: nextY }));
      return;
    }
    const tile = rendererRef.current.screenToTile(e.clientX, e.clientY, viewport.w, viewport.h, camera);
    setHoverTile(tile);
  };

  const handleMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const wasMoved = dragRef.current.moved;
    dragRef.current.active = false;
    if (wasMoved || !gameState) return;

    const hit = rendererRef.current.screenToTile(e.clientX, e.clientY, viewport.w, viewport.h, camera);
    if (!hit) return;

    // 1. If in building placement mode
    if (gameState.pendingBuildType && gameState.selectedCityId) {
      const res = buildOnTile(gameState, gameState.selectedCityId, hit.x, hit.y, gameState.pendingBuildType);
      if (res.ok) {
        gameState.pendingBuildType = null;
        bump();
      } else if (res.reason) {
        showToast(res.reason);
      }
      return;
    }

    // 2. If player army selected and clicked a reachable square -> move / attack!
    if (
      selectedArmy &&
      selectedArmy.factionId === gameState.playerFactionId &&
      reachable &&
      reachable.costs.has(tileIndex(hit.x, hit.y)) &&
      (hit.x !== selectedArmy.x || hit.y !== selectedArmy.y)
    ) {
      const res = moveArmy(gameState, selectedArmy.id, hit.x, hit.y);
      if (!res.ok && res.reason) showToast(res.reason);
      bump();
      return;
    }

    // 3. Check if clicked an army
    const clickedArmy = Object.values(gameState.armies).find(
      (a) => a.x === hit.x && a.y === hit.y && (gameState.fog[tileIndex(hit.x, hit.y)] === 2 || a.factionId === gameState.playerFactionId)
    );
    if (clickedArmy) {
      gameState.selectedArmyId = clickedArmy.id;
      gameState.selectedCityId = null;
      gameState.pendingBuildType = null;
      bump();
      return;
    }

    // 4. Check if clicked a city
    const t = gameState.tiles[tileIndex(hit.x, hit.y)];
    if (t.cityId && gameState.fog[tileIndex(hit.x, hit.y)] > 0) {
      gameState.selectedCityId = t.cityId;
      gameState.selectedArmyId = null;
      gameState.pendingBuildType = null;
      bump();
      return;
    }

    // Deselect
    gameState.selectedArmyId = null;
    gameState.selectedCityId = null;
    gameState.pendingBuildType = null;
    bump();
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const factor = e.deltaY < 0 ? 1.15 : 0.87;
    setCamera((c) => ({
      ...c,
      zoom: Math.max(10, Math.min(58, c.zoom * factor)),
    }));
  };

  if (!gameState) {
    return <StartScreen onStart={handleStartGame} />;
  }

  const hoverInfo = (() => {
    if (!hoverTile) return null;
    const idx = tileIndex(hoverTile.x, hoverTile.y);
    const fogVal = gameState.fog[idx];
    if (fogVal === 0) return t('unexploredTile', { x: hoverTile.x, y: hoverTile.y }, locale);
    const tile = gameState.tiles[idx];
    const parts = [`(${hoverTile.x}, ${hoverTile.y})`, tTerrain(tile.terrain, locale)];
    if (tile.cityId) {
      const c = gameState.cities[tile.cityId];
      parts.push(t('hoverCity', { name: tCity(c.id, c.name, locale).name }, locale));
    }
    if (tile.building) {
      parts.push(t('hoverBuilding', { name: tBuilding(tile.building, locale).name }, locale));
    }
    if (tile.ownerFactionId) {
      parts.push(t('hoverOwner', { name: tFaction(tile.ownerFactionId, locale).shortName }, locale));
    }
    return parts.join(' ・ ');
  })();

  const handleTacticalCellClick = (x: number, y: number) => {
    const battle = gameState.activeBattle;
    if (!battle || battle.result) return;

    // Select own unit if clicked
    const ownUnit = battle.units.find((u) => u.side === 'attacker' && u.count > 0 && u.x === x && u.y === y);
    if (ownUnit) {
      battle.selectedUnitId = ownUnit.id;
      bump();
      return;
    }

    if (!battle.selectedUnitId) return;

    // Try attack first (enemy or unbroken gate)
    if (attackTacticalTarget(battle, battle.selectedUnitId, x, y)) {
      bump();
      return;
    }

    // Otherwise try move
    if (moveTacticalUnit(battle, battle.selectedUnitId, x, y)) {
      bump();
    }
  };

  return (
    <div className="game-shell">
      <canvas
        ref={canvasRef}
        className={`world-canvas ${dragRef.current.active ? 'dragging' : ''} ${
          gameState.pendingBuildType ? 'build-mode' : ''
        }`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => {
          dragRef.current.active = false;
        }}
        onWheel={handleWheel}
      />

      <TopBar
        state={gameState}
        onEndTurn={() => {
          endTurn(gameState);
          bump();
        }}
        onJumpCapital={() => {
          const cap = gameState.cities[gameState.factions[gameState.playerFactionId].capitalCityId];
          if (cap) {
            setCamera((c) => ({ ...c, x: cap.x + 0.5, y: cap.y + 0.5 }));
            gameState.selectedCityId = cap.id;
            gameState.selectedArmyId = null;
            bump();
          }
        }}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {hoverInfo && <div className="hover-pill">{hoverInfo}</div>}

      {toast && (
        <div
          style={{
            position: 'absolute',
            top: 66,
            left: '50%',
            transform: 'translateX(-50%)',
            background: toast.tone === 'info' ? 'rgba(34, 27, 18, 0.95)' : 'rgba(180, 50, 40, 0.94)',
            color: toast.tone === 'info' ? '#f2cf7e' : '#fff',
            padding: '7px 16px',
            borderRadius: 6,
            fontSize: 13,
            fontWeight: 600,
            zIndex: 35,
            border: toast.tone === 'info' ? '1px solid #d6a954' : '1px solid #fca5a5',
          }}
        >
          {toast.msg}
        </div>
      )}

      {selectedCity && (
        <CityPanel
          state={gameState}
          city={selectedCity}
          onClose={() => {
            gameState.selectedCityId = null;
            gameState.pendingBuildType = null;
            bump();
          }}
          onSelectBuild={(bt: BuildingType | null) => {
            gameState.pendingBuildType = bt;
            bump();
          }}
          onDeployArmy={(generalId: string, unitTypes: UnitTypeId[]) => {
            const res = recruitAndDeployArmy(gameState, selectedCity.id, generalId, unitTypes);
            if (res.ok && res.armyId) {
              gameState.selectedCityId = null;
              gameState.selectedArmyId = res.armyId;
              bump();
            } else if (res.reason) {
              showToast(res.reason);
            }
          }}
        />
      )}

      {selectedArmy && (
        <ArmyPanel
          state={gameState}
          army={selectedArmy}
          onClose={() => {
            gameState.selectedArmyId = null;
            bump();
          }}
        />
      )}

      {showMinimap && (
        <MiniMap
          state={gameState}
          camera={camera}
          viewportW={viewport.w}
          viewportH={viewport.h}
          onJump={(x, y) => setCamera((c) => ({ ...c, x: x + 0.5, y: y + 0.5 }))}
        />
      )}

      {showLog && (
        <div className="log-box" style={showMinimap ? undefined : { left: 12 }}>
          {gameState.logs.slice(0, 8).map((entry) => (
            <div key={entry.id} style={{ color: entry.type === 'conquest' ? '#f2cf7e' : '#dfd2b8' }}>
              <span style={{ color: '#8f7d60', marginRight: 6 }}>
                [{entry.year} {tSeason(entry.season, locale)}]
              </span>
              {entry.message}
            </div>
          ))}
        </div>
      )}

      {gameState.activeBattle && (
        <TacticalModal
          battle={gameState.activeBattle}
          attackerColor={gameState.factions[gameState.activeBattle.attackerFactionId].color}
          defenderColor={gameState.factions[gameState.activeBattle.defenderFactionId].color}
          attackerFactionName={tFaction(gameState.activeBattle.attackerFactionId, locale).name}
          defenderFactionName={tFaction(gameState.activeBattle.defenderFactionId, locale).name}
          onCellClick={handleTacticalCellClick}
          onEndPhase={() => {
            endTacticalPlayerPhase(gameState.activeBattle!);
            bump();
          }}
          onAutoResolve={() => {
            autoResolveTacticalBattle(gameState.activeBattle!);
            bump();
          }}
          onFinish={() => {
            applyActiveBattleResult(gameState);
            bump();
          }}
        />
      )}

      {isSettingsOpen && (
        <SettingsModal
          factionName={tFaction(gameState.playerFactionId, locale).name}
          showMinimap={showMinimap}
          showLog={showLog}
          onToggleMinimap={() => setShowMinimap((v) => !v)}
          onToggleLog={() => setShowLog((v) => !v)}
          onResetCamera={handleResetCamera}
          onRestartGame={handleRestartGame}
          onReturnTitle={handleReturnTitle}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}
    </div>
  );
}
export default App;
