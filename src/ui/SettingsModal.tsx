import React, { useState } from 'react';
import { Compass, Flag, RotateCcw, Settings, X } from 'lucide-react';
import { t, useI18n } from '../i18n';

interface SettingsModalProps {
  factionName: string;
  showMinimap: boolean;
  showLog: boolean;
  onToggleMinimap: () => void;
  onToggleLog: () => void;
  onResetCamera: () => void;
  onRestartGame: () => void;
  onReturnTitle: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  factionName,
  showMinimap,
  showLog,
  onToggleMinimap,
  onToggleLog,
  onResetCamera,
  onRestartGame,
  onReturnTitle,
  onClose,
}) => {
  const { locale, setLocale } = useI18n();
  const [confirmAction, setConfirmAction] = useState<'restart' | 'returnTitle' | null>(null);

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="settings-modal" role="dialog" aria-modal="true" aria-label={t('settingsTitle', undefined, locale)}>
        <div className="panel-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Settings size={18} color="#f2cf7e" />
            <span className="serif" style={{ fontSize: 18, fontWeight: 700, color: '#f2cf7e' }}>
              {t('settingsTitle', undefined, locale)}
            </span>
          </div>
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
            style={{ padding: '4px 7px', display: 'flex', alignItems: 'center' }}
            aria-label={t('cancel', undefined, locale)}
          >
            <X size={16} />
          </button>
        </div>

        <div className="settings-body">
          {/* Display & Language */}
          <div>
            <div className="section-title">{t('settingsSectionDisplay', undefined, locale)}</div>

            <div className="settings-row">
              <span className="settings-row-label">{t('settingsLanguage', undefined, locale)}</span>
              <div className="segmented-toggle">
                <button
                  type="button"
                  className={locale === 'zh-Hant' ? 'active' : ''}
                  onClick={() => setLocale('zh-Hant')}
                >
                  繁體中文
                </button>
                <button
                  type="button"
                  className={locale === 'en' ? 'active' : ''}
                  onClick={() => setLocale('en')}
                >
                  English
                </button>
              </div>
            </div>

            <div className="settings-row">
              <span className="settings-row-label">{t('settingsShowMinimap', undefined, locale)}</span>
              <button
                type="button"
                className="btn-secondary"
                onClick={onToggleMinimap}
                style={{
                  minWidth: 66,
                  padding: '5px 10px',
                  borderColor: showMinimap ? '#d6a954' : undefined,
                  color: showMinimap ? '#f2cf7e' : '#b8a88a',
                }}
              >
                {showMinimap ? t('toggleOn', undefined, locale) : t('toggleOff', undefined, locale)}
              </button>
            </div>

            <div className="settings-row">
              <span className="settings-row-label">{t('settingsShowLog', undefined, locale)}</span>
              <button
                type="button"
                className="btn-secondary"
                onClick={onToggleLog}
                style={{
                  minWidth: 66,
                  padding: '5px 10px',
                  borderColor: showLog ? '#d6a954' : undefined,
                  color: showLog ? '#f2cf7e' : '#b8a88a',
                }}
              >
                {showLog ? t('toggleOn', undefined, locale) : t('toggleOff', undefined, locale)}
              </button>
            </div>

            <div className="settings-row">
              <span className="settings-row-label">{t('settingsResetCamera', undefined, locale)}</span>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  onResetCamera();
                  onClose();
                }}
                style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '5px 10px' }}
              >
                <Compass size={14} />
                {t('settingsResetCameraBtn', undefined, locale)}
              </button>
            </div>
          </div>

          {/* Campaign Actions */}
          <div>
            <div className="section-title">{t('settingsSectionCampaign', undefined, locale)}</div>

            <div className="settings-action-card">
              <div className="settings-action-top">
                <div>
                  <div className="settings-row-label">{t('settingsRestartBtn', undefined, locale)}</div>
                  <div className="settings-row-desc">
                    {t('settingsRestartDesc', { faction: factionName }, locale)}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setConfirmAction(confirmAction === 'restart' ? null : 'restart')}
                  style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}
                >
                  <RotateCcw size={14} />
                  {t('settingsRestartBtn', undefined, locale)}
                </button>
              </div>

              {confirmAction === 'restart' && (
                <div className="settings-confirm-box">
                  <div>{t('settingsRestartConfirm', undefined, locale)}</div>
                  <div className="settings-confirm-actions">
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setConfirmAction(null)}
                      style={{ padding: '5px 10px', fontSize: 12 }}
                    >
                      {t('cancel', undefined, locale)}
                    </button>
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() => {
                        setConfirmAction(null);
                        onRestartGame();
                      }}
                    >
                      {t('settingsConfirmRestartBtn', undefined, locale)}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="settings-action-card">
              <div className="settings-action-top">
                <div>
                  <div className="settings-row-label">{t('settingsReturnTitleBtn', undefined, locale)}</div>
                  <div className="settings-row-desc">
                    {t('settingsReturnTitleDesc', undefined, locale)}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setConfirmAction(confirmAction === 'returnTitle' ? null : 'returnTitle')}
                  style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}
                >
                  <Flag size={14} />
                  {t('chooseFactionBtn', undefined, locale)}
                </button>
              </div>

              {confirmAction === 'returnTitle' && (
                <div className="settings-confirm-box">
                  <div>{t('settingsReturnTitleConfirm', undefined, locale)}</div>
                  <div className="settings-confirm-actions">
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => setConfirmAction(null)}
                      style={{ padding: '5px 10px', fontSize: 12 }}
                    >
                      {t('cancel', undefined, locale)}
                    </button>
                    <button
                      type="button"
                      className="btn-danger"
                      onClick={() => {
                        setConfirmAction(null);
                        onReturnTitle();
                      }}
                    >
                      {t('settingsConfirmReturnBtn', undefined, locale)}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Controls */}
          <div>
            <div className="section-title">{t('settingsSectionControls', undefined, locale)}</div>
            <ul className="settings-controls-list">
              <li>{t('settingsControlsPanZoom', undefined, locale)}</li>
              <li>{t('settingsControlsPlay', undefined, locale)}</li>
              <li>{t('settingsControlsEsc', undefined, locale)}</li>
            </ul>
          </div>
        </div>

        <div className="settings-footer">
          <button
            type="button"
            className="btn-primary"
            onClick={onClose}
            style={{ padding: '8px 22px', fontSize: 14 }}
          >
            {t('settingsResumeBtn', undefined, locale)}
          </button>
        </div>
      </div>
    </div>
  );
};
