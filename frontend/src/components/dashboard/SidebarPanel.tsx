import React, { useState } from 'react';
import { useI18n } from '../../i18n/I18nContext';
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
  const { t } = useI18n();
  const [exportOpen, setExportOpen] = useState(false);

  const subs = simulation.summary?.year_substitutions;
  const subParts: string[] = [];
  if (subs) {
    const yrKey = String(currentYear);
    if (subs.climate?.[yrKey]) subParts.push(t('subClimate', { year: subs.climate[yrKey] }));
    if (subs.population?.[yrKey]) subParts.push(t('subPopulation', { year: subs.population[yrKey] }));
    if (subs.landcover?.[yrKey]) subParts.push(t('subLandcover', { year: subs.landcover[yrKey] }));
  }

  return (
    <aside className="dashboard-column">
      <div className="sidebar-year-bar">
        <div className="year-meta">
          <span>{t('simYearLabel')}</span>
          <strong>{currentYear}</strong>
        </div>
        <div className="export-bar">
          <button
            type="button"
            className="btn btn-primary btn-export-trigger"
            title={t('downloadStatsTitle')}
            onClick={() => setExportOpen(true)}
          >
            {t('downloadStats')}
          </button>
        </div>
      </div>

      {subParts.length > 0 && (
        <div className="warning-strip">
          {t('subWarning', { year: currentYear, parts: subParts.join(', ') })}
        </div>
      )}

      <nav className="tabs" role="tablist">
        <button
          type="button"
          className={`tab ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => onChangeTab('overview')}
        >
          {t('tabOverview')}
        </button>
        <button
          type="button"
          className={`tab ${activeTab === 'countries' ? 'active' : ''}`}
          onClick={() => onChangeTab('countries')}
        >
          {t('tabCountries')}
        </button>
        <button
          type="button"
          className={`tab ${activeTab === 'cell' ? 'active' : ''}`}
          onClick={() => onChangeTab('cell')}
        >
          {t('tabCell')}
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
