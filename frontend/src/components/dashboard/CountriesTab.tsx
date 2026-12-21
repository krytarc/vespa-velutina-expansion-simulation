import React, { useMemo, useState } from 'react';
import { useI18n } from '../../i18n/I18nContext';
import type { SimulationStats, ThemeMode } from '../../types/simulator';
import { countryName, formatInt } from '../../utils/format';
import { SvgLineChart } from './SvgLineChart';

const PALETTE = [
  '#f9733c', '#38bdf8', '#18b87a', '#fbbf24', '#c084fc',
  '#f472b6', '#22d3ee', '#a3e635', '#fb7185', '#f59e0b',
];

interface Props {
  stats: SimulationStats;
  yearIndex: number;
  currentYear: number;
  theme: ThemeMode;
  selectedCountries: string[];
  onChangeSelectedCountries: (codes: string[]) => void;
}

export const CountriesTab: React.FC<Props> = ({
  stats,
  yearIndex,
  currentYear,
  theme,
  selectedCountries,
  onChangeSelectedCountries,
}) => {
  const { lang, t } = useI18n();
  const [metric, setMetric] = useState<'N' | 'Y' | 'removed'>('N');
  const [query, setQuery] = useState('');

  const sortedCodes = useMemo(() => {
    return Object.keys(stats.countries).sort((a, b) => {
      const peakA = Math.max(...stats.countries[a].N, 0);
      const peakB = Math.max(...stats.countries[b].N, 0);
      return peakB - peakA;
    });
  }, [stats]);

  const filteredCodes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sortedCodes;
    return sortedCodes.filter(
      (iso) =>
        iso.toLowerCase().includes(q) ||
        countryName(iso, lang).toLowerCase().includes(q)
    );
  }, [sortedCodes, query, lang]);

  const activeRows = useMemo(() => {
    return sortedCodes
      .filter((iso) => (stats.countries[iso].N[yearIndex] ?? 0) > 0)
      .sort((a, b) => (stats.countries[b].N[yearIndex] ?? 0) - (stats.countries[a].N[yearIndex] ?? 0));
  }, [sortedCodes, stats, yearIndex]);

  const toggleCountry = (iso: string) => {
    onChangeSelectedCountries(
      selectedCountries.includes(iso)
        ? selectedCountries.filter((c) => c !== iso)
        : [...selectedCountries, iso]
    );
  };

  return (
    <>
      <div className="country-toolbar">
        <div className="segmented">
          {(['N', 'Y', 'removed'] as const).map((m) => (
            <button
              key={m}
              type="button"
              className={`seg-btn ${metric === m ? 'active' : ''}`}
              onClick={() => setMetric(m)}
            >
              {m === 'N' ? t('metricAllN') : m === 'Y' ? t('metricDetectedY') : t('metricRemoved')}
            </button>
          ))}
        </div>

        <div className="country-filter-row">
          <input
            type="search"
            placeholder={t('searchCountryPlaceholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button
            type="button"
            className="btn-mini"
            onClick={() => onChangeSelectedCountries(sortedCodes.slice(0, 5))}
          >
            {t('top5')}
          </button>
          <button type="button" className="btn-mini" onClick={() => onChangeSelectedCountries([])}>
            {t('clear')}
          </button>
        </div>

        <div className="country-chips">
          {filteredCodes.map((iso, i) => {
            const active = selectedCountries.includes(iso);
            return (
              <button
                key={iso}
                type="button"
                className={`chip ${active ? 'active' : ''}`}
                onClick={() => toggleCountry(iso)}
              >
                <i style={{ background: PALETTE[i % PALETTE.length] }} />
                {countryName(iso, lang)}
              </button>
            );
          })}
        </div>
      </div>

      <SvgLineChart
        title={t('chartCountryTitle')}
        subtitle={
          metric === 'N'
            ? t('chartCountrySubN')
            : metric === 'Y'
            ? t('chartCountrySubY')
            : t('chartCountrySubRem')
        }
        years={stats.years}
        currentYear={currentYear}
        theme={theme}
        height={210}
        series={selectedCountries
          .filter((iso) => stats.countries[iso])
          .map((iso, idx) => ({
            label: countryName(iso, lang),
            color: PALETTE[idx % PALETTE.length],
            values: stats.countries[iso][metric],
          }))}
      />

      <div className="chart-card">
        <div className="chart-head">
          <h3>{t('tableCountriesTitle', { year: currentYear })}</h3>
          <span className="chart-sub">{t('tableOccupiedCount', { count: activeRows.length })}</span>
        </div>
        {activeRows.length === 0 ? (
          <p className="hint">{t('noActiveColoniesYear')}</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>{t('colCountry')}</th>
                <th>{t('colAll')}</th>
                <th>{t('colDetected')}</th>
                <th>{t('colRemoved')}</th>
                <th>{t('colCells')}</th>
              </tr>
            </thead>
            <tbody>
              {activeRows.map((iso) => (
                <tr key={iso}>
                  <td>
                    <b>{countryName(iso, lang)}</b>
                  </td>
                  <td>{formatInt(stats.countries[iso].N[yearIndex], lang)}</td>
                  <td>{formatInt(stats.countries[iso].Y[yearIndex], lang)}</td>
                  <td>{formatInt(stats.countries[iso].removed[yearIndex], lang)}</td>
                  <td>{formatInt(stats.countries[iso].cells_N[yearIndex], lang)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
};
