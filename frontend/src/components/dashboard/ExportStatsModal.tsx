import React, { useEffect, useMemo, useState } from 'react';
import { useI18n } from '../../i18n/I18nContext';
import type {
  CellInspection,
  ObservationLayer,
  SidebarTab,
  SimulationRecord,
  SimulationStats,
} from '../../types/simulator';
import {
  exportCustomStatistics,
  getCellMetrics,
  getCountryMetrics,
  getEuropeMetrics,
  type ExportFormat,
  type ExportScope,
} from '../../utils/export';
import { countryName } from '../../utils/format';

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
  const { lang, t } = useI18n();
  const defaultScope: ExportScope =
    activeTab === 'countries' ? 'countries' : activeTab === 'cell' && cellInfo ? 'cell' : 'europe';

  const minYear = stats.years[0] ?? simulation.start_year;
  const maxYear = stats.years[stats.years.length - 1] ?? simulation.end_year;

  const europeMetrics = useMemo(() => getEuropeMetrics(lang), [lang]);
  const countryMetricsDefs = useMemo(() => getCountryMetrics(lang), [lang]);
  const cellMetricsDefs = useMemo(() => getCellMetrics(lang), [lang]);

  const [scope, setScope] = useState<ExportScope>(defaultScope);
  const [format, setFormat] = useState<ExportFormat>('csv');
  const [yearFrom, setYearFrom] = useState(minYear);
  const [yearTo, setYearTo] = useState(maxYear);

  const [euMetrics, setEuMetrics] = useState<string[]>(() => europeMetrics.map((m) => m.key));
  const [countryMetrics, setCountryMetrics] = useState<string[]>(() => countryMetricsDefs.map((m) => m.key));
  const [cellMetrics, setCellMetrics] = useState<string[]>(() => cellMetricsDefs.map((m) => m.key));

  // Reset selected metric keys cleanly if user toggles language while modal is open
  useEffect(() => {
    setEuMetrics(europeMetrics.map((m) => m.key));
    setCountryMetrics(countryMetricsDefs.map((m) => m.key));
    setCellMetrics(cellMetricsDefs.map((m) => m.key));
  }, [europeMetrics, countryMetricsDefs, cellMetricsDefs]);

  const allCountryCodes = useMemo(() => {
    return Object.keys(stats.countries).sort((a, b) =>
      countryName(a, lang).localeCompare(countryName(b, lang), lang === 'pl' ? 'pl' : 'en')
    );
  }, [stats, lang]);

  const [countryMode, setCountryMode] = useState<'all' | 'selected' | 'custom'>('all');
  const [customCountries, setCustomCountries] = useState<string[]>(() =>
    selectedCountries.length > 0 ? selectedCountries : allCountryCodes.slice(0, 5)
  );
  const [countrySearch, setCountrySearch] = useState('');
  const [includeEmptyYears, setIncludeEmptyYears] = useState(false);
  const [includeMetadata, setIncludeMetadata] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const activeMetricDefs =
    scope === 'europe' ? europeMetrics : scope === 'countries' ? countryMetricsDefs : cellMetricsDefs;
  const selectedMetrics =
    scope === 'europe' ? euMetrics : scope === 'countries' ? countryMetrics : cellMetrics;
  const setSelectedMetrics =
    scope === 'europe' ? setEuMetrics : scope === 'countries' ? setCountryMetrics : setCellMetrics;

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return allCountryCodes;
    return allCountryCodes.filter(
      (iso) => iso.toLowerCase().includes(q) || countryName(iso, lang).toLowerCase().includes(q)
    );
  }, [allCountryCodes, countrySearch, lang]);

  const toggleMetric = (key: string) => {
    setSelectedMetrics((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const toggleCustomCountry = (iso: string) => {
    setCustomCountries((prev) => (prev.includes(iso) ? prev.filter((c) => c !== iso) : [...prev, iso]));
  };

  const handleDownload = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedMetrics.length === 0) {
      setError(t('errSelectMetric'));
      return;
    }
    if (yearFrom < minYear || yearTo > maxYear || yearFrom > yearTo) {
      setError(t('errYearRange', { min: minYear, max: maxYear }));
      return;
    }
    if (scope === 'cell' && !cellInfo) {
      setError(t('errNoCell'));
      return;
    }

    let chosenCountries: string[] | undefined;
    if (scope === 'countries') {
      if (countryMode === 'selected') {
        if (selectedCountries.length === 0) {
          setError(t('errNoChartCountries'));
          return;
        }
        chosenCountries = selectedCountries;
      } else if (countryMode === 'custom') {
        if (customCountries.length === 0) {
          setError(t('errSelectCountry'));
          return;
        }
        chosenCountries = customCountries;
      }
    }

    setError(null);
    exportCustomStatistics({
      lang,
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
          <h2>{t('exportTitle')}</h2>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            {t('close')}
          </button>
        </div>

        <form onSubmit={handleDownload} className="launch-form">
          <div className="export-row-2">
            <div>
              <span className="export-field-label">{t('exportScopeLabel')}</span>
              <div className="segmented" style={{ width: '100%' }}>
                <button
                  type="button"
                  className={`seg-btn ${scope === 'europe' ? 'active' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => setScope('europe')}
                >
                  {t('scopeEurope')}
                </button>
                <button
                  type="button"
                  className={`seg-btn ${scope === 'countries' ? 'active' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => setScope('countries')}
                >
                  {t('scopeCountries')}
                </button>
                <button
                  type="button"
                  className={`seg-btn ${scope === 'cell' ? 'active' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => setScope('cell')}
                >
                  {t('scopeCell')}
                </button>
              </div>
            </div>

            <div>
              <span className="export-field-label">{t('exportFormatLabel')}</span>
              <div className="segmented" style={{ width: '100%' }}>
                <button
                  type="button"
                  className={`seg-btn ${format === 'csv' ? 'active' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => setFormat('csv')}
                >
                  {t('formatCsv')}
                </button>
                <button
                  type="button"
                  className={`seg-btn ${format === 'json' ? 'active' : ''}`}
                  style={{ flex: 1 }}
                  onClick={() => setFormat('json')}
                >
                  {t('formatJson')}
                </button>
              </div>
            </div>
          </div>

          <div className="form-row">
            <label>
              <span>{t('yearFromLabel', { min: minYear, max: maxYear })}</span>
              <input
                type="number"
                min={minYear}
                max={maxYear}
                value={yearFrom}
                onChange={(e) => setYearFrom(Number(e.target.value))}
              />
            </label>
            <label>
              <span>{t('yearToLabel', { min: minYear, max: maxYear })}</span>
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
                <span className="export-field-label" style={{ marginBottom: 0 }}>
                  {t('countryPickLabel')}
                </span>
                <div className="segmented">
                  <button
                    type="button"
                    className={`seg-btn ${countryMode === 'all' ? 'active' : ''}`}
                    onClick={() => setCountryMode('all')}
                  >
                    {t('countriesAll', { count: allCountryCodes.length })}
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${countryMode === 'selected' ? 'active' : ''}`}
                    onClick={() => setCountryMode('selected')}
                  >
                    {t('countriesFromChart', { count: selectedCountries.length })}
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${countryMode === 'custom' ? 'active' : ''}`}
                    onClick={() => setCountryMode('custom')}
                  >
                    {t('countriesCustom')}
                  </button>
                </div>
              </div>

              {countryMode === 'custom' && (
                <>
                  <input
                    type="search"
                    placeholder={t('filterCountriesPlaceholder')}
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
                        {countryName(iso, lang)}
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
                {t('includeZeroYears')}
              </label>
            </div>
          )}

          {scope === 'cell' && (
            <div className="param-preview">
              {cellInfo ? (
                <>
                  {t('selectedCellPrefix')}{' '}
                  <b>
                    ({cellInfo.x}, {cellInfo.y})
                  </b>{' '}
                  ({countryName(cellInfo.country, lang)}).
                </>
              ) : (
                t('noCellExportHint')
              )}
            </div>
          )}

          <div className="export-subbox">
            <div className="export-subhead">
              <span className="export-field-label" style={{ marginBottom: 0 }}>
                {t('metricsToDownload', { selected: selectedMetrics.length, total: activeMetricDefs.length })}
              </span>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="btn-mini"
                  onClick={() => setSelectedMetrics(activeMetricDefs.map((m) => m.key))}
                >
                  {t('selectAll')}
                </button>
                <button type="button" className="btn-mini" onClick={() => setSelectedMetrics([])}>
                  {t('clear')}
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
              {t('includeJsonMeta')}
            </label>
          )}

          {error && <div className="error-banner">{error}</div>}

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              {t('cancel')}
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={scope === 'cell' && !cellInfo}
            >
              {t('downloadBtn', { format: format.toUpperCase() })}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
