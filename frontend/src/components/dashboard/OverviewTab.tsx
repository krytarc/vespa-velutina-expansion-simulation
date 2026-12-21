import React, { useMemo } from 'react';
import { useI18n } from '../../i18n/I18nContext';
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
  const { lang, t } = useI18n();
  const nVal = stats.europe.N[yearIndex] ?? 0;
  const yVal = stats.europe.Y[yearIndex] ?? 0;
  const detPct =
    nVal > 0
      ? t('kpiDetectability', { pct: ((100 * yVal) / nVal).toFixed(1) })
      : t('kpiNoColonies');

  const gbifSeries = useMemo(() => {
    if (!observations) return [];
    return [
      { label: t('seriesSimCellsY'), color: '#f9733c', values: stats.europe.cells_Y },
      {
        label: t('seriesGbifNestsFr'),
        color: '#38bdf8',
        values: stats.years.map((y) => observations.nests.by_year[String(y)]?.cells.length ?? 0),
      },
      {
        label: t('seriesGbifOccEu'),
        color: '#fbbf24',
        values: stats.years.map((y) => observations.occurrences.by_year[String(y)]?.cells.length ?? 0),
      },
    ];
  }, [stats, observations, t]);

  return (
    <>
      <div className="section-label">{t('yearSummary', { year: currentYear })}</div>
      <div className="kpi-grid">
        <div className="kpi-card accent-warm">
          <span>{t('kpiAllN')}</span>
          <strong>{formatInt(nVal, lang)}</strong>
          <small>{t('kpiCellsCount', { count: formatInt(stats.europe.cells_N[yearIndex], lang) })}</small>
        </div>
        <div className="kpi-card accent-green">
          <span>{t('kpiDetectedY')}</span>
          <strong>{formatInt(yVal, lang)}</strong>
          <small>{detPct}</small>
        </div>
        <div className="kpi-card">
          <span>{t('kpiRemoved')}</span>
          <strong>{formatInt(stats.europe.removed[yearIndex], lang)}</strong>
          <small>{t('kpiRemovalRate', { pct: ((stats.europe.removal_rate[yearIndex] ?? 0) * 100).toFixed(1) })}</small>
        </div>
        <div className="kpi-card">
          <span>{t('kpiRangeDispersal')}</span>
          <strong>{(stats.europe.p95_range_km[yearIndex] ?? 0).toFixed(0)} km</strong>
          <small>{t('kpiMeanJump', { km: (stats.europe.mean_dispersal_km[yearIndex] ?? 0).toFixed(1) })}</small>
        </div>
      </div>

      <div className="section-label">{t('sectionDynamics')}</div>
      <SvgLineChart
        title={t('chartPopTitle')}
        subtitle={t('chartPopSub')}
        years={stats.years}
        currentYear={currentYear}
        theme={theme}
        series={[
          { label: t('seriesAllN'), color: '#f9733c', values: stats.europe.N },
          { label: t('seriesDetectedY'), color: '#38bdf8', values: stats.europe.Y },
          { label: t('seriesRemoved'), color: '#f87171', values: stats.europe.removed },
        ]}
      />

      {gbifSeries.length > 0 && (
        <SvgLineChart
          title={t('chartGbifTitle')}
          subtitle={t('chartGbifSub')}
          years={stats.years}
          currentYear={currentYear}
          theme={theme}
          series={gbifSeries}
        />
      )}

      <SvgLineChart
        title={t('chartRangeTitle')}
        subtitle={t('chartRangeSub')}
        years={stats.years}
        currentYear={currentYear}
        theme={theme}
        series={[
          { label: t('seriesP95Range'), color: '#18b87a', values: stats.europe.p95_range_km },
          { label: t('seriesMeanDisp'), color: '#fbbf24', values: stats.europe.mean_dispersal_km },
        ]}
      />

      <div className="chart-card">
        <details className="params-disclosure">
          <summary>{t('paramsJsonSummary')}</summary>
          <pre className="meta-pre">{JSON.stringify(simulation.params, null, 2)}</pre>
        </details>
      </div>
    </>
  );
};
