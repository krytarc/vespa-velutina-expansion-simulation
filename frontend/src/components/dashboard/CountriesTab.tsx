import React, { useMemo, useState } from 'react';
import type { SimulationStats, ThemeMode } from '../../types/simulator';
import { countryNamePl, formatInt } from '../../utils/format';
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
      (iso) => iso.toLowerCase().includes(q) || countryNamePl(iso).toLowerCase().includes(q)
    );
  }, [sortedCodes, query]);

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
              {m === 'N' ? 'Wszystkie (N)' : m === 'Y' ? 'Wykryte (Y)' : 'Usunięte'}
            </button>
          ))}
        </div>

        <div className="country-filter-row">
          <input
            type="search"
            placeholder="Szukaj państwa (np. Polska, Niemcy)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button
            type="button"
            className="btn-mini"
            onClick={() => onChangeSelectedCountries(sortedCodes.slice(0, 5))}
          >
            Top 5
          </button>
          <button type="button" className="btn-mini" onClick={() => onChangeSelectedCountries([])}>
            Wyczyść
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
                {countryNamePl(iso)}
              </button>
            );
          })}
        </div>
      </div>

      <SvgLineChart
        title="Porównanie państw w czasie"
        subtitle={metric === 'N' ? 'Wszystkie kolonie (N)' : metric === 'Y' ? 'Wykryte kolonie (Y)' : 'Usunięte'}
        years={stats.years}
        currentYear={currentYear}
        theme={theme}
        height={210}
        series={selectedCountries
          .filter((iso) => stats.countries[iso])
          .map((iso, idx) => ({
            label: countryNamePl(iso),
            color: PALETTE[idx % PALETTE.length],
            values: stats.countries[iso][metric],
          }))}
      />

      <div className="chart-card">
        <div className="chart-head">
          <h3>Zestawienie państw w roku {currentYear}</h3>
          <span className="chart-sub">{activeRows.length} zajętych</span>
        </div>
        {activeRows.length === 0 ? (
          <p className="hint">Brak aktywnych kolonii w tym roku.</p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Państwo</th>
                <th>N</th>
                <th>Y</th>
                <th>Usunięte</th>
                <th>Komórki</th>
              </tr>
            </thead>
            <tbody>
              {activeRows.map((iso) => (
                <tr key={iso}>
                  <td>
                    <b>{countryNamePl(iso)}</b>
                  </td>
                  <td>{formatInt(stats.countries[iso].N[yearIndex])}</td>
                  <td>{formatInt(stats.countries[iso].Y[yearIndex])}</td>
                  <td>{formatInt(stats.countries[iso].removed[yearIndex])}</td>
                  <td>{formatInt(stats.countries[iso].cells_N[yearIndex])}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
};
