import React, { useMemo, useState } from 'react';
import type {
  CellInspection,
  ObservationLayer,
  SidebarTab,
  SimulationRecord,
  SimulationStats,
} from '../../types/simulator';
import {
  CELL_METRICS,
  COUNTRY_METRICS,
  EUROPE_METRICS,
  exportCustomStatistics,
  type ExportFormat,
  type ExportScope,
} from '../../utils/export';
import { countryNamePl } from '../../utils/format';

interface Props {
  simulation: SimulationRecord;
  stats: SimulationStats;
  observations: ObservationLayer | null;
  activeTab: SidebarTab;
  selectedCountries: string[];
  cellInfo: CellInspection | null;
  onClose: () => void;
}

export const ExportStatsModal: React.FC<Props> = ({
  simulation,
  stats,
  observations,
  activeTab,
  selectedCountries,
  cellInfo,
  onClose,
}) => {
  const defaultScope: ExportScope =
    activeTab === 'countries' ? 'countries' : activeTab === 'cell' && cellInfo ? 'cell' : 'europe';

  const minYear = stats.years[0] ?? simulation.start_year;
  const maxYear = stats.years[stats.years.length - 1] ?? simulation.end_year;

  const [scope, setScope] = useState<ExportScope>(defaultScope);
  const [format, setFormat] = useState<ExportFormat>('csv');
  const [yearFrom, setYearFrom] = useState(minYear);
  const [yearTo, setYearTo] = useState(maxYear);

  const [euMetrics, setEuMetrics] = useState<string[]>(() => EUROPE_METRICS.map((m) => m.key));
  const [countryMetrics, setCountryMetrics] = useState<string[]>(() => COUNTRY_METRICS.map((m) => m.key));
  const [cellMetrics, setCellMetrics] = useState<string[]>(() => CELL_METRICS.map((m) => m.key));

  const allCountryCodes = useMemo(() => {
    return Object.keys(stats.countries).sort((a, b) => countryNamePl(a).localeCompare(countryNamePl(b), 'pl'));
  }, [stats]);

  const [countryMode, setCountryMode] = useState<'all' | 'selected' | 'custom'>('all');
  const [customCountries, setCustomCountries] = useState<string[]>(() =>
    selectedCountries.length > 0 ? selectedCountries : allCountryCodes.slice(0, 5)
  );
  const [countrySearch, setCountrySearch] = useState('');
  const [includeEmptyYears, setIncludeEmptyYears] = useState(false);
  const [includeMetadata, setIncludeMetadata] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const activeMetricDefs =
    scope === 'europe' ? EUROPE_METRICS : scope === 'countries' ? COUNTRY_METRICS : CELL_METRICS;
  const selectedMetrics =
    scope === 'europe' ? euMetrics : scope === 'countries' ? countryMetrics : cellMetrics;
  const setSelectedMetrics =
    scope === 'europe' ? setEuMetrics : scope === 'countries' ? setCountryMetrics : setCellMetrics;

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return allCountryCodes;
    return allCountryCodes.filter(
      (iso) => iso.toLowerCase().includes(q) || countryNamePl(iso).toLowerCase().includes(q)
    );
  }, [allCountryCodes, countrySearch]);

  const toggleMetric = (key: string) => {
    setSelectedMetrics((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const toggleCustomCountry = (iso: string) => {
    setCustomCountries((prev) => (prev.includes(iso) ? prev.filter((c) => c !== iso) : [...prev, iso]));
  };

  const handleDownload = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedMetrics.length === 0) {
      setError('Zaznacz co najmniej jedną statystykę do pobrania.');
      return;
    }
    if (yearFrom < minYear || yearTo > maxYear || yearFrom > yearTo) {
      setError(`Zakres lat musi mieścić się w przedziale ${minYear}..${maxYear} (rok od <= rok do).`);
      return;
    }
    if (scope === 'cell' && !cellInfo) {
      setError('Najpierw kliknij wybraną komórkę 10x10 km na mapie, aby pobrać jej statystyki.');
      return;
    }

    let chosenCountries: string[] | undefined;
    if (scope === 'countries') {
      if (countryMode === 'selected') {
        if (selectedCountries.length === 0) {
          setError('W zakładce Państwa nie wybrano żadnych krajów. Wybierz wszystkie lub własną listę.');
          return;
        }
        chosenCountries = selectedCountries;
      } else if (countryMode === 'custom') {
        if (customCountries.length === 0) {
          setError('Zaznacz co najmniej jedno państwo do eksportu.');
          return;
        }
        chosenCountries = customCountries;
      }
    }

    setError(null);
    exportCustomStatistics({
      scope,
      format,
      metrics: selectedMetrics,
      yearFrom,
      yearTo,
      countryCodes: chosenCountries,
      includeEmptyCountryYears: includeEmptyYears,
      includeMetadataInJson: includeMetadata,
      simulation,
      stats,
      observations,
      cellInfo,
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-export" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Pobierz statystyki</h2>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Zamknij
          </button>
        </div>

        <form onSubmit={handleDownload} className="launch-form">
          <div className="export-row-2">
            <div>
              <span className="export-field-label">Zakres danych</span>
              <div className="segmented" style={{ width: '100%' }}>
                <button
                  type="button"
                  className={`seg-btn ${scope === 'europe' ? 'active' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => setScope('europe')}
                >
                  Europa
                </button>
                <button
                  type="button"
                  className={`seg-btn ${scope === 'countries' ? 'active' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => setScope('countries')}
                >
                  Państwa
                </button>
                <button
                  type="button"
                  className={`seg-btn ${scope === 'cell' ? 'active' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => setScope('cell')}
                >
                  Komórka
                </button>
              </div>
            </div>

            <div>
              <span className="export-field-label">Format pliku</span>
              <div className="segmented" style={{ width: '100%' }}>
                <button
                  type="button"
                  className={`seg-btn ${format === 'csv' ? 'active' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => setFormat('csv')}
                >
                  CSV (arkusz)
                </button>
                <button
                  type="button"
                  className={`seg-btn ${format === 'json' ? 'active' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => setFormat('json')}
                >
                  JSON
                </button>
              </div>
            </div>
          </div>

          <div className="form-row">
            <label>
              <span>Rok od ({minYear}..{maxYear})</span>
              <input
                type="number"
                min={minYear}
                max={maxYear}
                value={yearFrom}
                onChange={(e) => setYearFrom(Number(e.target.value))}
              />
            </label>
            <label>
              <span>Rok do ({minYear}..{maxYear})</span>
              <input
                type="number"
                min={minYear}
                max={maxYear}
                value={yearTo}
                onChange={(e) => setYearTo(Number(e.target.value))}
              />
            </label>
          </div>

          {scope === 'countries' && (
            <div className="export-subbox">
              <div className="export-subhead">
                <span className="export-field-label" style={{ marginBottom: 0 }}>Wybór państw</span>
                <div className="segmented">
                  <button
                    type="button"
                    className={`seg-btn ${countryMode === 'all' ? 'active' : ''}`}
                    onClick={() => setCountryMode('all')}
                  >
                    Wszystkie ({allCountryCodes.length})
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${countryMode === 'selected' ? 'active' : ''}`}
                    onClick={() => setCountryMode('selected')}
                  >
                    Z wykresu ({selectedCountries.length})
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${countryMode === 'custom' ? 'active' : ''}`}
                    onClick={() => setCountryMode('custom')}
                  >
                    Własny wybór
                  </button>
                </div>
              </div>

              {countryMode === 'custom' && (
                <>
                  <input
                    type="search"
                    placeholder="Filtruj państwa..."
                    value={countrySearch}
                    onChange={(e) => setCountrySearch(e.target.value)}
                  />
                  <div className="country-chips" style={{ maxHeight: 96 }}>
                    {filteredCountries.map((iso) => (
                      <button
                        key={iso}
                        type="button"
                        className={`chip ${customCountries.includes(iso) ? 'active' : ''}`}
                        onClick={() => toggleCustomCountry(iso)}
                      >
                        {countryNamePl(iso)}
                      </button>
                    ))}
                  </div>
                </>
              )}

              <label className="export-inline-chk">
                <input
                  type="checkbox"
                  checked={includeEmptyYears}
                  onChange={(e) => setIncludeEmptyYears(e.target.checked)}
                />
                Dołącz lata z zerową liczbą kolonii
              </label>
            </div>
          )}

          {scope === 'cell' && (
            <div className="param-preview">
              {cellInfo ? (
                <>
                  Wybrana komórka: <b>({cellInfo.x}, {cellInfo.y})</b> ({countryNamePl(cellInfo.country)}).
                </>
              ) : (
                'Brak wybranej komórki. Zamknij okno i kliknij dowolny punkt na mapie, aby pobrać dane komórki 10x10 km.'
              )}
            </div>
          )}

          <div className="export-subbox">
            <div className="export-subhead">
              <span className="export-field-label" style={{ marginBottom: 0 }}>
                Statystyki do pobrania ({selectedMetrics.length}/{activeMetricDefs.length})
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="btn-mini"
                  onClick={() => setSelectedMetrics(activeMetricDefs.map((m) => m.key))}
                >
                  Zaznacz wszystkie
                </button>
                <button type="button" className="btn-mini" onClick={() => setSelectedMetrics([])}>
                  Wyczyść
                </button>
              </div>
            </div>

            <div className="export-metrics-grid">
              {activeMetricDefs.map((m) => (
                <label key={m.key} className="export-metric-item" title={m.description}>
                  <input
                    type="checkbox"
                    checked={selectedMetrics.includes(m.key)}
                    onChange={() => toggleMetric(m.key)}
                  />
                  <span>{m.label}</span>
                </label>
              ))}
            </div>
          </div>

          {format === 'json' && (
            <label className="export-inline-chk">
              <input
                type="checkbox"
                checked={includeMetadata}
                onChange={(e) => setIncludeMetadata(e.target.checked)}
              />
              Dołącz metadane i parametry modelu w pliku JSON
            </label>
          )}

          {error && <div className="error-banner">{error}</div>}

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Anuluj
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={scope === 'cell' && !cellInfo}
            >
              Pobierz {format.toUpperCase()}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
