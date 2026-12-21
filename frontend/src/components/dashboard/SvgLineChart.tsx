import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useI18n } from '../../i18n/I18nContext';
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

function niceStep(range: number, targetTicks: number): number {
  if (range <= 0 || !Number.isFinite(range)) return 1;
  const rough = range / Math.max(1, targetTicks);
  const exp = Math.floor(Math.log10(rough));
  const pow = Math.pow(10, exp);
  const frac = rough / pow;
  let nice = 1;
  if (frac <= 1.2) nice = 1;
  else if (frac <= 2.2) nice = 2;
  else if (frac <= 3.0) nice = 2.5;
  else if (frac <= 5.5) nice = 5;
  else nice = 10;
  return nice * pow;
}

function buildYTicks(rawMax: number, targetSteps: number): { maxVal: number; major: number[]; minor: number[] } {
  const safeMax = Math.max(1e-6, rawMax * 1.06);
  const step = niceStep(safeMax, targetSteps);
  const top = Math.ceil(safeMax / step) * step;
  const major: number[] = [];
  const minor: number[] = [];
  const count = Math.min(20, Math.round(top / step));
  for (let i = 0; i <= count; i++) {
    major.push(i * step);
    if (i < count) {
      minor.push((i + 0.5) * step);
    }
  }
  return { maxVal: count * step, major, minor };
}

export const SvgLineChart: React.FC<Props> = ({
  title,
  subtitle,
  years,
  series,
  currentYear,
  theme,
  height = 186,
}) => {
  const { t } = useI18n();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [expanded, setExpanded] = useState(false);

  const inlineWrapRef = useRef<HTMLDivElement | null>(null);
  const modalWrapRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const modalSvgRef = useRef<SVGSVGElement | null>(null);

  const [inlineWidth, setInlineWidth] = useState(390);
  const [modalSize, setModalSize] = useState({ w: 1200, h: 640 });

  useEffect(() => {
    const el = inlineWrapRef.current;
    if (!el) return;
    const update = () => {
      const w = Math.round(el.clientWidth);
      if (w > 80) setInlineWidth(w);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    const el = modalWrapRef.current;
    let ro: ResizeObserver | null = null;
    if (el) {
      const update = () => {
        const w = Math.round(el.clientWidth);
        const h = Math.round(el.clientHeight);
        if (w > 120 && h > 120) setModalSize({ w, h });
      };
      update();
      ro = new ResizeObserver(update);
      ro.observe(el);
    }
    return () => {
      window.removeEventListener('keydown', onKey);
      ro?.disconnect();
    };
  }, [expanded]);

  const gridMajorColor = theme === 'light' ? '#cbd9d4' : '#243a47';
  const gridMinorColor = theme === 'light' ? '#e7f0ed' : '#162730';
  const axisColor = theme === 'light' ? '#526b64' : '#89a5b3';
  const markerColor = theme === 'light' ? '#d9481f' : '#f9733c';
  const hoverColor = theme === 'light' ? '#142521' : '#dbeafe';
  const dotStroke = theme === 'light' ? '#ffffff' : '#0e191f';

  const renderSvg = (
    w: number,
    h: number,
    refObj: React.RefObject<SVGSVGElement | null>,
    isFullscreen: boolean
  ) => {
    const padL = isFullscreen ? 58 : 46;
    const padR = isFullscreen ? 24 : 14;
    const padT = isFullscreen ? 18 : 12;
    const padB = isFullscreen ? 34 : 24;
    const iw = Math.max(40, w - padL - padR);
    const ih = Math.max(40, h - padT - padB);
    const n = years.length;
    if (n === 0 || series.length === 0) {
      return <div className="hint">{t('noChartData')}</div>;
    }

    let rawMax = 0;
    for (const s of series) {
      for (const v of s.values) {
        if (Number.isFinite(v) && v > rawMax) rawMax = v;
      }
    }
    if (rawMax <= 0) rawMax = 1;

    const targetYSteps = isFullscreen ? Math.max(8, Math.min(12, Math.round(ih / 58))) : 5;
    const { maxVal, major: yMajor, minor: yMinor } = buildYTicks(rawMax, targetYSteps);

    const xOf = (i: number) => (n === 1 ? padL + iw / 2 : padL + (i / (n - 1)) * iw);
    const yOf = (v: number) => padT + ih - (Math.max(0, v) / maxVal) * ih;
    const curIdx = years.indexOf(currentYear);

    // Dense vertical gridlines + non-overlapping year labels
    const minLabelPx = isFullscreen ? 46 : 44;
    const labelStep = Math.max(1, Math.ceil((n * minLabelPx) / iw));
    const vMinorStep = isFullscreen ? 1 : n <= 16 || iw >= 520 ? 1 : 2;
    const labelIndices: number[] = [];
    for (let i = 0; i < n; i += labelStep) {
      labelIndices.push(i);
    }
    if (n > 1 && labelIndices[labelIndices.length - 1] !== n - 1) {
      const lastPos = xOf(labelIndices[labelIndices.length - 1]);
      if (xOf(n - 1) - lastPos >= 30) {
        labelIndices.push(n - 1);
      } else {
        labelIndices[labelIndices.length - 1] = n - 1;
      }
    }
    const labelSet = new Set(labelIndices);

    const fontSize = isFullscreen ? 12 : 10;
    const lineWidth = isFullscreen ? 1.9 : 1.55;

    return (
      <svg
        ref={refObj}
        viewBox={`0 0 ${w} ${h}`}
        width={w}
        height={h}
        className="svg-chart"
        onMouseMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect();
          const relX = ((e.clientX - rect.left) / Math.max(1, rect.width)) * w;
          const frac = Math.max(0, Math.min(1, (relX - padL) / Math.max(1, iw)));
          setHoverIdx(Math.round(frac * (n - 1)));
        }}
        onMouseLeave={() => setHoverIdx(null)}
      >
        {/* Minor horizontal grid */}
        {yMinor.map((val, idx) => {
          const y = yOf(val);
          return (
            <line
              key={`ym-${idx}`}
              x1={padL}
              y1={y}
              x2={w - padR}
              y2={y}
              stroke={gridMinorColor}
              strokeWidth="1"
              vectorEffect="non-scaling-stroke"
            />
          );
        })}

        {/* Vertical gridlines (dense) */}
        {Array.from({ length: n }, (_, i) => i)
          .filter((i) => i % vMinorStep === 0 || labelSet.has(i))
          .map((i) => {
            const x = xOf(i);
            const isMajor = labelSet.has(i);
            return (
              <line
                key={`xv-${i}`}
                x1={x}
                y1={padT}
                x2={x}
                y2={padT + ih}
                stroke={isMajor ? gridMajorColor : gridMinorColor}
                strokeWidth="1"
                strokeDasharray={isMajor ? undefined : '2 3'}
                vectorEffect="non-scaling-stroke"
              />
            );
          })}

        {/* Major horizontal grid & Y labels */}
        {yMajor.map((val, idx) => {
          const y = yOf(val);
          return (
            <g key={`y-${idx}`}>
              <line
                x1={padL}
                y1={y}
                x2={w - padR}
                y2={y}
                stroke={gridMajorColor}
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
              <text x={padL - 7} y={y + 3.5} textAnchor="end" fill={axisColor} fontSize={fontSize}>
                {formatCompact(val)}
              </text>
            </g>
          );
        })}

        {/* X-axis year labels */}
        {labelIndices.map((idx) => (
          <text
            key={`xl-${idx}`}
            x={xOf(idx)}
            y={h - (isFullscreen ? 10 : 6)}
            textAnchor={idx === 0 ? 'start' : idx === n - 1 ? 'end' : 'middle'}
            fill={axisColor}
            fontSize={fontSize}
          >
            {years[idx]}
          </text>
        ))}

        {/* Active year vertical indicator */}
        {curIdx >= 0 && (
          <line
            x1={xOf(curIdx)}
            y1={padT}
            x2={xOf(curIdx)}
            y2={padT + ih}
            stroke={markerColor}
            strokeWidth="1.2"
            strokeDasharray="4 3"
            vectorEffect="non-scaling-stroke"
          />
        )}

        {/* Data lines */}
        {series.map((s) => {
          const pts = s.values.map((v, i) => `${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(' ');
          return (
            <polyline
              key={s.label}
              fill="none"
              stroke={s.color}
              strokeWidth={lineWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={s.dashed ? '4 3' : undefined}
              vectorEffect="non-scaling-stroke"
              points={pts}
            />
          );
        })}

        {/* Hover cursor & dots */}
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
              vectorEffect="non-scaling-stroke"
            />
            {series.map((s) => (
              <circle
                key={s.label}
                cx={xOf(hoverIdx)}
                cy={yOf(s.values[hoverIdx] ?? 0)}
                r={isFullscreen ? 4.2 : 3.2}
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
            <button type="button" className="btn-mini" title={t('downloadPngTitle')} onClick={() => handleExport('png')}>
              PNG
            </button>
            <button type="button" className="btn-mini" title={t('downloadSvgTitle')} onClick={() => handleExport('svg')}>
              SVG
            </button>
            <button type="button" className="btn-mini" title={t('expandChartTitle')} onClick={() => setExpanded(true)}>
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

        <div
          ref={inlineWrapRef}
          className="chart-wrap chart-clickable"
          title={t('expandChartTitle')}
          onClick={() => setExpanded(true)}
        >
          {renderSvg(inlineWidth, height, svgRef, false)}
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
        <div className="modal-backdrop modal-backdrop-fullscreen" onClick={() => setExpanded(false)}>
          <div className="modal-card modal-fullscreen" onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <div>
                <h2>{title}</h2>
                {subtitle && <span className="chart-sub">{subtitle}</span>}
              </div>
              <div className="chart-actions">
                <button type="button" className="btn btn-ghost" onClick={() => handleExport('png', true)}>
                  {t('downloadPng')}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => handleExport('svg', true)}>
                  {t('downloadSvg')}
                </button>
                <button type="button" className="btn btn-ghost" onClick={() => setExpanded(false)}>
                  {t('close')}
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
            <div ref={modalWrapRef} className="chart-wrap chart-wrap-fullscreen">
              {renderSvg(modalSize.w, modalSize.h, modalSvgRef, true)}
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
