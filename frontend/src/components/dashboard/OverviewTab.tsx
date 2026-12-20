import React, { useMemo } from 'react';
import type { ObservationLayer, SimulationRecord, SimulationStats, ThemeMode } from '../../types/simulator';
import { formatInt } from '../../utils/format';
import { SvgLineChart } from './SvgLineChart';

interface Props {
  simulation: SimulationRecord;
  stats: SimulationStats;
  observations: ObservationLayer | null;
  yearIndex: number;
  currentYear: number;
  theme: ThemeMode;
}

export const OverviewTab: React.FC<Props> = ({
  simulation,
  stats,
  observations,
  yearIndex,
  currentYear,
  theme,
}) => {
  const nVal = stats.europe.N[yearIndex] ?? 0;
  const yVal = stats.europe.Y[yearIndex] ?? 0;
  const detPct = nVal > 0 ? `${((100 * yVal) / nVal).toFixed(1)}% wykrywalność` : 'brak kolonii';

  const gbifSeries = useMemo(() => {
    if (!observations) return [];
    return [
      { label: 'Symulacja (komórki Y)', color: '#f9733c', values: stats.europe.cells_Y },
      {
        label: 'GBIF gniazda FR',
        color: '#38bdf8',
        values: stats.years.map((y) => observations.nests.by_year[String(y)]?.cells.length ?? 0),
      },
      {
        label: 'GBIF osobniki Europa',
        color: '#fbbf24',
        values: stats.years.map((y) => observations.occurrences.by_year[String(y)]?.cells.length ?? 0),
      },
    ];
  }, [stats, observations]);

  return (
    <>
      <div className="section-label">Podsumowanie roku {currentYear}</div>
      <div className="kpi-grid">
        <div className="kpi-card accent-warm">
          <span>Wszystkie kolonie (N)</span>
          <strong>{formatInt(nVal)}</strong>
          <small>{formatInt(stats.europe.cells_N[yearIndex])} komórek</small>
        </div>
        <div className="kpi-card accent-green">
          <span>Wykryte kolonie (Y)</span>
          <strong>{formatInt(yVal)}</strong>
          <small>{detPct}</small>
        </div>
        <div className="kpi-card">
          <span>Zlikwidowane gniazda</span>
          <strong>{formatInt(stats.europe.removed[yearIndex])}</strong>
          <small>wskaźnik a(t): {((stats.europe.removal_rate[yearIndex] ?? 0) * 100).toFixed(1)}%</small>
        </div>
        <div className="kpi-card">
          <span>Zasięg p95 / dyspersja</span>
          <strong>{(stats.europe.p95_range_km[yearIndex] ?? 0).toFixed(0)} km</strong>
          <small>śr. skok: {(stats.europe.mean_dispersal_km[yearIndex] ?? 0).toFixed(1)} km</small>
        </div>
      </div>

      <div className="section-label">Dynamika i walidacja</div>
      <SvgLineChart
        title="Dynamika populacji (Europa)"
        subtitle="N, Y oraz usunięte kolonie"
        years={stats.years}
        currentYear={currentYear}
        theme={theme}
        series={[
          { label: 'Wszystkie N', color: '#f9733c', values: stats.europe.N },
          { label: 'Wykryte Y', color: '#38bdf8', values: stats.europe.Y },
          { label: 'Usunięte', color: '#f87171', values: stats.europe.removed },
        ]}
      />

      {gbifSeries.length > 0 && (
        <SvgLineChart
          title="Symulacja Y vs obserwacje GBIF"
          subtitle="liczba zajętych komórek 10x10 km"
          years={stats.years}
          currentYear={currentYear}
          theme={theme}
          series={gbifSeries}
        />
      )}

      <SvgLineChart
        title="Zasięg frontu p95 i dyspersja"
        subtitle="km od punktu startowego"
        years={stats.years}
        currentYear={currentYear}
        theme={theme}
        series={[
          { label: 'Zasięg p95 (km)', color: '#18b87a', values: stats.europe.p95_range_km },
          { label: 'Śr. dyspersja (km)', color: '#fbbf24', values: stats.europe.mean_dispersal_km },
        ]}
      />

      <div className="chart-card">
        <details className="params-disclosure">
          <summary>Parametry użytego zestawu (JSON)</summary>
          <pre className="meta-pre">{JSON.stringify(simulation.params, null, 2)}</pre>
        </details>
      </div>
    </>
  );
};
