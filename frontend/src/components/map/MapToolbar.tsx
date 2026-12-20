import React from 'react';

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
  return (
    <div className="map-toolbar">
      <div className="tool-group">
        <span className="tool-label">Widok mapy:</span>
        <div className="segmented">
          <button
            type="button"
            className={`seg-btn ${!dualMode ? 'active' : ''}`}
            onClick={() => onChangeDualMode(false)}
          >
            1 mapa
          </button>
          <button
            type="button"
            className={`seg-btn ${dualMode ? 'active' : ''}`}
            onClick={() => onChangeDualMode(true)}
          >
            2 mapy
          </button>
        </div>
        <button type="button" className="btn btn-ghost" onClick={onToggleSidebar}>
          {sidebarHidden ? 'Pokaż panel statystyk' : 'Ukryj panel'}
        </button>
      </div>

      <div className="tool-group">
        <button type="button" className="btn btn-icon" onClick={onZoomOut} aria-label="Oddal">
          -
        </button>
        <span className="zoom-label">{Math.round(zoom * 100)}%</span>
        <button type="button" className="btn btn-icon" onClick={onZoomIn} aria-label="Przybliż">
          +
        </button>
        <button type="button" className="btn btn-ghost" onClick={onResetZoom}>
          Reset
        </button>
      </div>
    </div>
  );
};
