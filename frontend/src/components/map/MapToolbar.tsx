import React from 'react';
import { useI18n } from '../../i18n/I18nContext';

interface Props {
  dualMode: boolean;
  onChangeDualMode: (dual: boolean) => void;
  sidebarHidden: boolean;
  onToggleSidebar: () => void;
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
}

export const MapToolbar: React.FC<Props> = ({
  dualMode,
  onChangeDualMode,
  sidebarHidden,
  onToggleSidebar,
  zoom,
  onZoomIn,
  onZoomOut,
  onResetZoom,
}) => {
  const { t } = useI18n();

  return (
    <div className="map-toolbar">
      <div className="tool-group">
        <span className="tool-label">{t('mapViewLabel')}</span>
        <div className="segmented">
          <button
            type="button"
            className={`seg-btn ${!dualMode ? 'active' : ''}`}
            onClick={() => onChangeDualMode(false)}
          >
            {t('oneMap')}
          </button>
          <button
            type="button"
            className={`seg-btn ${dualMode ? 'active' : ''}`}
            onClick={() => onChangeDualMode(true)}
          >
            {t('twoMaps')}
          </button>
        </div>
        <button type="button" className="btn btn-ghost" onClick={onToggleSidebar}>
          {sidebarHidden ? t('showStatsPanel') : t('hidePanel')}
        </button>
      </div>

      <div className="tool-group">
        <button type="button" className="btn btn-icon" onClick={onZoomOut} aria-label={t('zoomOutAria')}>
          -
        </button>
        <span className="zoom-label">{Math.round(zoom * 100)}%</span>
        <button type="button" className="btn btn-icon" onClick={onZoomIn} aria-label={t('zoomInAria')}>
          +
        </button>
        <button type="button" className="btn btn-ghost" onClick={onResetZoom}>
          {t('reset')}
        </button>
      </div>
    </div>
  );
};
