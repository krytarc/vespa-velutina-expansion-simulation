import React, { useMemo, useState } from 'react';
import { useI18n } from '../../i18n/I18nContext';
import type { CellInspection, ThemeMode } from '../../types/simulator';
import { countryName, formatInt } from '../../utils/format';
import { SvgLineChart } from './SvgLineChart';

interface Props {
  selectedCell: [number, number] | null;
  cellInfo: CellInspection | null;
  loading: boolean;
  currentYear: number;
  theme: ThemeMode;
}

export const CellInspectorTab: React.FC<Props> = ({
  selectedCell,
  cellInfo,
  loading,
  currentYear,
  theme,
}) => {
  const { lang, t } = useI18n();
  const [visibleSeries, setVisibleSeries] = useState<string[]>(['N', 'Y', 'gbif_nests', 'gbif_occ']);

  const seriesMeta = useMemo(
    () =>
      [
        { key: 'N', label: t('seriesAllN'), color: '#f9733c' },
        { key: 'Y', label: t('seriesDetectedY'), color: '#38bdf8' },
        { key: 'removed', label: t('seriesRemoved'), color: '#f87171' },
        { key: 'gbif_nests', label: t('seriesGbifNests'), color: '#18b87a' },
        { key: 'gbif_occ', label: t('seriesGbifOcc'), color: '#fbbf24' },
      ] as const,
    [t]
  );

  if (!selectedCell) {
    return (
      <div className="chart-card">
        <h3>{t('cellInspectorTitle')}</h3>
        <p className="hint">{t('cellInspectorHint')}</p>
      </div>
    );
  }

  const cellMismatch = !cellInfo || cellInfo.x !== selectedCell[0] || cellInfo.y !== selectedCell[1];
  if (cellMismatch) {
    return (
      <div className="chart-card">
        {loading
          ? t('cellLoading', { x: selectedCell[0], y: selectedCell[1] })
          : t('cellFetching', { x: selectedCell[0], y: selectedCell[1] })}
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
            <h3>{t('cellTitle', { x: cellInfo.x, y: cellInfo.y })}</h3>
            <span className="chart-sub">{countryName(cellInfo.country, lang)}</span>
          </div>
        </div>

        <div className="section-label" style={{ marginTop: 8 }}>
          {t('cellInputs', { year: cellInfo.year })}
        </div>
        <div className="cell-kv">
          <div>
            <span>{t('cellElevation')}</span>
            <b>{cellInfo.elevation_m !== null ? `${cellInfo.elevation_m} m` : t('cellNoData')}</b>
          </div>
          <div>
            <span>{t('cellPopulation')}</span>
            <b>{formatInt(cellInfo.population, lang)}</b>
          </div>
          <div>
            <span>{t('cellCoverMain')}</span>
            <b>
              {cellInfo.cover_pct.city ?? 0}% / {cellInfo.cover_pct.agriculture ?? 0}% /{' '}
              {cellInfo.cover_pct.forest ?? 0}%
            </b>
          </div>
          <div>
            <span>{t('cellCoverOther')}</span>
            <b>
              {cellInfo.cover_pct.water ?? 0}% / {cellInfo.cover_pct.other ?? 0}%
            </b>
          </div>
        </div>
      </div>

      {curRow && (
        <div className="kpi-grid">
          <div className="kpi-card accent-warm">
            <span>{t('cellSimNY')}</span>
            <strong>
              {curRow.N} / {curRow.Y}
            </strong>
            <small>{t('cellRemovedSmall', { val: curRow.removed })}</small>
          </div>
          <div className="kpi-card">
            <span>GBIF ({currentYear})</span>
            <strong>
              {curRow.gbif_nests} / {curRow.gbif_occ}
            </strong>
            <small>{t('cellGbifSmall')}</small>
          </div>
        </div>
      )}

      <div className="country-chips">
        {seriesMeta.map((s) => (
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
        title={t('cellHistoryTitle')}
        subtitle={t('cellHistorySub', { x: cellInfo.x, y: cellInfo.y })}
        years={cellInfo.history.map((h) => h.year)}
        currentYear={currentYear}
        theme={theme}
        height={210}
        series={seriesMeta
          .filter((s) => visibleSeries.includes(s.key))
          .map((s) => ({
            label: s.label,
            color: s.color,
            values: cellInfo.history.map((h) => h[s.key]),
          }))}
      />
    </>
  );
};
