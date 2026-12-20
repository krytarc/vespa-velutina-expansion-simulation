import React, { useState } from 'react';
import type {
  CellInspection,
  ObservationLayer,
  SidebarTab,
  SimulationRecord,
  SimulationStats,
  ThemeMode,
} from '../../types/simulator';
import { CellInspectorTab } from './CellInspectorTab';
import { CountriesTab } from './CountriesTab';
import { ExportStatsModal } from './ExportStatsModal';
import { OverviewTab } from './OverviewTab';

interface Props {
  simulation: SimulationRecord;
  stats: SimulationStats;
  observations: ObservationLayer | null;
  yearIndex: number;
  currentYear: number;
  theme: ThemeMode;
  activeTab: SidebarTab;
  onChangeTab: (tab: SidebarTab) => void;
  selectedCountries: string[];
  onChangeSelectedCountries: (codes: string[]) => void;
  selectedCell: [number, number] | null;
  cellInfo: CellInspection | null;
  cellLoading: boolean;
}

export const SidebarPanel: React.FC<Props> = ({
  simulation,
  stats,
  observations,
  yearIndex,
  currentYear,
  theme,
  activeTab,
  onChangeTab,
  selectedCountries,
  onChangeSelectedCountries,
  selectedCell,
  cellInfo,
  cellLoading,
}) => {
  const [exportOpen, setExportOpen] = useState(false);

  const subs = simulation.summary?.year_substitutions;
  const subParts: string[] = [];
  if (subs) {
    const yrKey = String(currentYear);
    if (subs.climate?.[yrKey]) subParts.push(`klimat z ${subs.climate[yrKey]}`);
    if (subs.population?.[yrKey]) subParts.push(`ludność z ${subs.population[yrKey]}`);
    if (subs.landcover?.[yrKey]) subParts.push(`pokrycie terenu z ${subs.landcover[yrKey]}`);
  }

  return (
    <aside className="dashboard-column">
      <div className="sidebar-year-bar">
        <div className="year-meta">
          <span>Rok symulacji</span>
          <strong>{currentYear}</strong>
        </div>
        <div className="export-bar">
          <button
            type="button"
            className="btn btn-primary btn-export-trigger"
            title="Wybierz zakres, statystyki i format pliku (CSV lub JSON)"
            onClick={() => setExportOpen(true)}
          >
            Pobierz statystyki
          </button>
        </div>
      </div>

      {subParts.length > 0 && (
        <div className="warning-strip">
          Dla roku {currentYear} użyto danych zastępczych: {subParts.join(', ')}.
        </div>
      )}

      <nav className="tabs" role="tablist">
        <button
          type="button"
          className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => onChangeTab('overview')}
        >
          Przegląd
        </button>
        <button
          type="button"
          className={`tab ${activeTab === 'countries' ? 'active' : ''}`}
          onClick={() => onChangeTab('countries')}
        >
          Państwa
        </button>
        <button
          type="button"
          className={`tab ${activeTab === 'cell' ? 'active' : ''}`}
          onClick={() => onChangeTab('cell')}
        >
          Dane komórki
        </button>
      </nav>

      <div className="tab-body">
        {activeTab === 'overview' && (
          <OverviewTab
            simulation={simulation}
            stats={stats}
            observations={observations}
            yearIndex={yearIndex}
            currentYear={currentYear}
            theme={theme}
          />
        )}
        {activeTab === 'countries' && (
          <CountriesTab
            stats={stats}
            yearIndex={yearIndex}
            currentYear={currentYear}
            theme={theme}
            selectedCountries={selectedCountries}
            onChangeSelectedCountries={onChangeSelectedCountries}
          />
        )}
        {activeTab === 'cell' && (
          <CellInspectorTab
            selectedCell={selectedCell}
            cellInfo={cellInfo}
            loading={cellLoading}
            currentYear={currentYear}
            theme={theme}
          />
        )}
      </div>

      {exportOpen && (
        <ExportStatsModal
          simulation={simulation}
          stats={stats}
          observations={observations}
          activeTab={activeTab}
          selectedCountries={selectedCountries}
          cellInfo={cellInfo}
          onClose={() => setExportOpen(false)}
        />
      )}
    </aside>
  );
};
