import React, { useState } from 'react';
import type { CellInspection, ThemeMode } from '../../types/simulator';
import { countryNamePl, formatInt } from '../../utils/format';
import { SvgLineChart } from './SvgLineChart';

interface Props {
  selectedCell: [number, number] | null;
  cellInfo: CellInspection | null;
  loading: boolean;
  currentYear: number;
  theme: ThemeMode;
}

const SERIES_META = [
  { key: 'N', label: 'Wszystkie N', color: '#f9733c' },
  { key: 'Y', label: 'Wykryte Y', color: '#38bdf8' },
  { key: 'removed', label: 'Usunięte', color: '#f87171' },
  { key: 'gbif_nests', label: 'GBIF gniazda', color: '#18b87a' },
  { key: 'gbif_occ', label: 'GBIF osobniki', color: '#fbbf24' },
] as const;

export const CellInspectorTab: React.FC<Props> = ({
  selectedCell,
  cellInfo,
  loading,
  currentYear,
  theme,
}) => {
  const [visibleSeries, setVisibleSeries] = useState<string[]>(['N', 'Y', 'gbif_nests', 'gbif_occ']);

  if (!selectedCell) {
    return (
      <div className="chart-card">
        <h3>Inspektor komórki 10x10 km</h3>
        <p className="hint">
          Kliknij dowolną komórkę na mapie, aby zobaczyć jej parametry środowiskowe, liczbę kolonii oraz historię obserwacji GBIF.
        </p>
      </div>
    );
  }

  const cellMismatch = !cellInfo || cellInfo.x !== selectedCell[0] || cellInfo.y !== selectedCell[1];
  if (cellMismatch) {
    return (
      <div className="chart-card">
        {loading
          ? `Ładowanie danych komórki (${selectedCell[0]}, ${selectedCell[1]})...`
          : `Pobieranie danych komórki (${selectedCell[0]}, ${selectedCell[1]})...`}
      </div>
    );
  }

  const curRow = cellInfo.history.find((h) => h.year === currentYear);

  const toggleSeries = (key: string) => {
    setVisibleSeries((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  return (
    <>
      <div className="chart-card">
        <div className="chart-head">
          <div>
            <h3>
              Komórka ({cellInfo.x}, {cellInfo.y})
            </h3>
            <span className="chart-sub">{countryNamePl(cellInfo.country)}</span>
          </div>
        </div>

        <div className="section-label" style={{ marginTop: 8 }}>
          Dane wejściowe ({cellInfo.year})
        </div>
        <div className="cell-kv">
          <div>
            <span>Wysokość n.p.m.</span>
            <b>{cellInfo.elevation_m !== null ? `${cellInfo.elevation_m} m` : 'brak danych'}</b>
          </div>
          <div>
            <span>Ludność w komórce</span>
            <b>{formatInt(cellInfo.population)}</b>
          </div>
          <div>
            <span>Miasta / Rolnictwo / Lasy</span>
            <b>
              {cellInfo.cover_pct.city ?? 0}% / {cellInfo.cover_pct.agriculture ?? 0}% /{' '}
              {cellInfo.cover_pct.forest ?? 0}%
            </b>
          </div>
          <div>
            <span>Wody / Inne</span>
            <b>
              {cellInfo.cover_pct.water ?? 0}% / {cellInfo.cover_pct.other ?? 0}%
            </b>
          </div>
        </div>
      </div>

      {curRow && (
        <div className="kpi-grid">
          <div className="kpi-card accent-warm">
            <span>Symulacja (N / Y)</span>
            <strong>
              {curRow.N} / {curRow.Y}
            </strong>
            <small>usunięte: {curRow.removed}</small>
          </div>
          <div className="kpi-card">
            <span>GBIF ({currentYear})</span>
            <strong>
              {curRow.gbif_nests} / {curRow.gbif_occ}
            </strong>
            <small>gniazda / osobniki</small>
          </div>
        </div>
      )}

      <div className="country-chips">
        {SERIES_META.map((s) => (
          <button
            key={s.key}
            type="button"
            className={`chip ${visibleSeries.includes(s.key) ? 'active' : ''}`}
            onClick={() => toggleSeries(s.key)}
          >
            <i style={{ background: s.color }} />
            {s.label}
          </button>
        ))}
      </div>

      <SvgLineChart
        title="Historia wybranej komórki"
        subtitle={`(${cellInfo.x}, ${cellInfo.y}) w latach`}
        years={cellInfo.history.map((h) => h.year)}
        currentYear={currentYear}
        theme={theme}
        height={210}
        series={SERIES_META.filter((s) => visibleSeries.includes(s.key)).map((s) => ({
          label: s.label,
          color: s.color,
          values: cellInfo.history.map((h) => h[s.key]),
        }))}
      />
    </>
  );
};
