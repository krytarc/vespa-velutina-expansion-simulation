import React from 'react';
import type { AppView, SimulationRecord, ThemeMode } from '../../types/simulator';

interface Props {
  activeView: AppView;
  onChangeView: (view: AppView) => void;
  activeSim: SimulationRecord | null;
  runningCount: number;
  onOpenDrawer: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const Topbar: React.FC<Props> = ({
  activeView,
  onChangeView,
  activeSim,
  runningCount,
  onOpenDrawer,
  theme,
  onToggleTheme,
}) => {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <div className="brand">
          <span className="brand-mark">V</span>
          <span>VESPA</span>
        </div>

        <nav className="main-nav" aria-label="Nawigacja główna">
          <button
            type="button"
            className={`nav-btn ${activeView === 'simulator' ? 'active' : ''}`}
            onClick={() => onChangeView('simulator')}
          >
            Symulator
          </button>
          <button
            type="button"
            className={`nav-btn ${activeView === 'guide' ? 'active' : ''}`}
            onClick={() => onChangeView('guide')}
          >
            Przewodnik
          </button>
          <button
            type="button"
            className={`nav-btn ${activeView === 'technical' ? 'active' : ''}`}
            onClick={() => onChangeView('technical')}
          >
            Dokumentacja techniczna
          </button>
        </nav>
      </div>

      <div className="topbar-right">
        <button
          type="button"
          className="active-sim-trigger"
          onClick={onOpenDrawer}
          title="Otwórz listę symulacji, zadania w tle i kalibrację"
        >
          <span className="sim-trigger-label">Wybór symulacji</span>
          <span className="sim-trigger-marquee">
            <span className="active-sim-name">
              {activeSim ? activeSim.name : 'Brak wybranej symulacji'}
            </span>
          </span>
          {runningCount > 0 && (
            <span className="running-count-badge">
              <span className="pulse-dot" />
              {runningCount} w tle
            </span>
          )}
        </button>

        <button
          type="button"
          className="btn btn-ghost"
          onClick={onToggleTheme}
          title="Przełącz motyw ciemny / jasny"
        >
          {theme === 'dark' ? 'Tryb jasny' : 'Tryb ciemny'}
        </button>
      </div>
    </header>
  );
};
