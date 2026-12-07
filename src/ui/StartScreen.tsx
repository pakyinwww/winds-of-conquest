import React, { useState } from 'react';
import { SCENARIO_1206_FACTIONS } from '../engine/scenario1206';
import { UNIT_DEFS } from '../engine/types';

interface StartScreenProps {
  onStart: (factionId: string) => void;
}

export const StartScreen: React.FC<StartScreenProps> = ({ onStart }) => {
  const [selectedId, setSelectedId] = useState<string>('mongol');

  return (
    <div className="start-screen">
      <div className="start-header">
        <div style={{ color: '#d6a954', fontSize: 13, letterSpacing: 4, marginBottom: 6 }}>
          WINDS OF CONQUEST ・ 1206 全球大戰略
        </div>
        <h1 className="start-title serif">蒼狼征途</h1>
        <p className="start-subtitle">
          致敬《成吉思汗4：蒼狼與白鹿》的 200×100 全世界四角方格箱庭戰略。
          在羊皮紙迷霧中開疆拓土、興建城郭與造船廠、率領史實名將橫渡深海，以 15×15 攻城戰場一統天下！
        </p>
      </div>

      <div className="faction-grid">
        {SCENARIO_1206_FACTIONS.map((fac) => {
          const isSelected = fac.id === selectedId;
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
                  <div className="faction-name serif">{fac.name}</div>
                  <div className="faction-meta">
                    君主：{fac.rulerName} ・ {fac.region} ・ {fac.cities.length} 城
                  </div>
                </div>
              </div>
              <div className="faction-desc">{fac.description}</div>
              <div className="faction-tags">
                <span className="tag">
                  特色兵：{UNIT_DEFS[fac.startingUnits[0]].icon} {UNIT_DEFS[fac.startingUnits[0]].name}
                </span>
                <span className="tag">
                  {fac.navigationLevel >= 2 ? '⛵ 可遠航深海' : '⚓ 近海起步'}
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
        以【{SCENARIO_1206_FACTIONS.find((f) => f.id === selectedId)?.name}】開啟 1206 全球征途
      </button>
    </div>
  );
};
