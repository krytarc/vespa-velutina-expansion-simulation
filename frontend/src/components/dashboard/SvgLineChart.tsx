import React, { useMemo, useRef, useState } from 'react';
import type { ThemeMode } from '../../types/simulator';
import { exportChartAsPng, exportChartAsSvg } from '../../utils/export';
import { formatCompact } from '../../utils/format';

export interface ChartSeries {
  label: string;
  color: string;
  values: number[];
  dashed?: boolean;
}

interface Props {
  title: string;
  subtitle?: string;
  years: number[];
  series: ChartSeries[];
  currentYear: number;
  theme: ThemeMode;
  height?: number;
}

export const SvgLineChart: React.FC<Props> = ({
  title,
  subtitle,
  years,
  series,
  currentYear,
  theme,
  height = 178,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const modalSvgRef = useRef<SVGSVGElement | null>(null);

  const gridColor = theme === 'light' ? '#dde7e4' : '#1e323d';
  const axisColor = theme === 'light' ? '#5b736c' : '#86a0ad';
  const markerColor = theme === 'light' ? '#d9481f' : '#f9733c';
  const hoverColor = theme === 'light' ? '#142521' : '#dbeafe';
  const dotStroke = theme === 'light' ? '#ffffff' : '#0e191f';

  const renderSvg = (w: number, h: number, refObj: React.RefObject<SVGSVGElement | null>) => {
    const padL = 46;
    const padR = 14;
    const padT = 12;
    const padB = 24;
    const iw = w - padL - padR;
    const ih = h - padT - padB;
    const n = years.length;
    if (n === 0 || series.length === 0) {
      return <div className="hint">Brak danych do wyświetlenia</div>;
    }

    let maxV = 1;
    for (const s of series) {
      for (const v of s.values) {
        if (Number.isFinite(v) && v > maxV) maxV = v;
      }
    }
    maxV *= 1.08;

    const xOf = (i: number) => (n === 1 ? padL + iw / 2 : padL + (i / (n - 1)) * iw);
    const yOf = (v: number) => padT + ih - (Math.max(0, v) / maxV) * ih;
    const curIdx = years.indexOf(currentYear);

    return (
      <svg
        ref={refObj}
        viewBox={`0 0 ${w} ${h}`}
        className="svg-chart"
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const relX = ((e.clientX - rect.left) / rect.width) * w;
          const t = Math.max(0, Math.min(1, (relX - padL) / Math.max(1, iw)));
          setHoverIdx(Math.round(t * (n - 1)));
        }}
        onMouseLeave={() => setHoverIdx(null)}
      >
        {[0, 0.5, 1].map((frac, idx) => {
          const y = padT + ih * (1 - frac);
          return (
            <g key={idx}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke={gridColor} strokeWidth="1" />
              <text x={padL - 6} y={y + 4} textAnchor="end" fill={axisColor} fontSize="10">
                {formatCompact(maxV * frac)}
              </text>
            </g>
          );
        })}

        {[0, Math.floor((n - 1) / 2), n - 1]
          .filter((v, i, arr) => arr.indexOf(v) === i)
          .map((idx) => (
            <text
              key={idx}
              x={xOf(idx)}
              y={h - 6}
              textAnchor={idx === 0 ? 'start' : idx === n - 1 ? 'end' : 'middle'}
              fill={axisColor}
              fontSize="10"
            >
              {years[idx]}
            </text>
          ))}

        {curIdx >= 0 && (
          <line
            x1={xOf(curIdx)}
            y1={padT}
            x2={xOf(curIdx)}
            y2={padT + ih}
            stroke={markerColor}
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />
        )}

        {series.map((s) => {
          const pts = s.values.map((v, i) => `${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(' ');
          return (
            <polyline
              key={s.label}
              fill="none"
              stroke={s.color}
              strokeWidth="2.1"
              strokeDasharray={s.dashed ? '4 3' : undefined}
              points={pts}
            />
          );
        })}

        {hoverIdx !== null && hoverIdx >= 0 && hoverIdx < n && (
          <g>
            <line
              x1={xOf(hoverIdx)}
              y1={padT}
              x2={xOf(hoverIdx)}
              y2={padT + ih}
              stroke={hoverColor}
              strokeWidth="1"
              strokeOpacity="0.55"
            />
            {series.map((s) => (
              <circle
                key={s.label}
                cx={xOf(hoverIdx)}
                cy={yOf(s.values[hoverIdx] ?? 0)}
                r="3.5"
                fill={s.color}
                stroke={dotStroke}
                strokeWidth="1.2"
              />
            ))}
          </g>
        )}
      </svg>
    );
  };

  const hoverValues = useMemo(() => {
    if (hoverIdx === null || hoverIdx < 0 || hoverIdx >= years.length) return null;
    return {
      year: years[hoverIdx],
      items: series.map((s) => ({
        label: s.label,
        color: s.color,
        value: s.values[hoverIdx] ?? 0,
      })),
    };
  }, [hoverIdx, years, series]);

  const handleExport = (fmt: 'svg' | 'png', useModal = false) => {
    const el = useModal ? modalSvgRef.current : svgRef.current;
    if (!el) return;
    const legend = series.map((s) => ({ label: s.label, color: s.color }));
    if (fmt === 'svg') {
      exportChartAsSvg(title, subtitle, el, legend, theme);
    } else {
      exportChartAsPng(title, subtitle, el, legend, theme);
    }
  };

  return (
    <>
      <div className="chart-card">
        <div className="chart-head">
          <div>
            <h3>{title}</h3>
            {subtitle && <span className="chart-sub">{subtitle}</span>}
          </div>
          <div className="chart-actions">
            <button type="button" className="btn-mini" title="Pobierz wykres jako PNG" onClick={() => handleExport('png')}>
              PNG
            </button>
            <button type="button" className="btn-mini" title="Pobierz wykres jako SVG" onClick={() => handleExport('svg')}>
              SVG
            </button>
            <button type="button" className="btn-mini" title="Powiększ wykres" onClick={() => setExpanded(true)}>
              ⤢
            </button>
          </div>
        </div>

        <div className="chart-legend">
          {series.map((s) => (
            <span key={s.label} className="legend-item">
              <i style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
        </div>

        <div className="chart-wrap">
          {renderSvg(410, height, svgRef)}
          {hoverValues && (
            <div className="chart-tooltip">
              <strong>{hoverValues.year}</strong>
              {hoverValues.items.map((it) => (
                <div key={it.label}>
                  <i style={{ background: it.color }} />
                  {it.label}: <b>{formatCompact(it.value)}</b>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {expanded && (
        <div className="modal-backdrop" onClick={() => setExpanded(false)}>
          <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h2>{title}</h2>
                {subtitle && <span className="chart-sub">{subtitle}</span>}
              </div>
              <div className="chart-actions">
                <button type="button" className="btn btn-ghost" onClick={() => handleExport('png', true)}>
                  Pobierz PNG
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => handleExport('svg', true)}>
                  Pobierz SVG
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setExpanded(false)}>
                  Zamknij
                </button>
              </div>
            </div>
            <div className="chart-legend">
              {series.map((s) => (
                <span key={s.label} className="legend-item">
                  <i style={{ background: s.color }} />
                  {s.label}
                </span>
              ))}
            </div>
            <div className="chart-wrap">
              {renderSvg(840, 380, modalSvgRef)}
              {hoverValues && (
                <div className="chart-tooltip">
                  <strong>{hoverValues.year}</strong>
                  {hoverValues.items.map((it) => (
                    <div key={it.label}>
                      <i style={{ background: it.color }} />
                      {it.label}: <b>{formatCompact(it.value)}</b>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
