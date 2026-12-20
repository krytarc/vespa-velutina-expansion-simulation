import React, { useEffect, useRef } from 'react';
import type {
  CoverLayerDecoded,
  ElevationLayerDecoded,
  GridMeta,
  MapPaneConfig,
  ObservationLayer,
  TerrainFilter,
  ThemeMode,
  YearFrame,
} from '../../types/simulator';
import { BASE_COVER_PALETTE, CANVAS_H, CANVAS_W, FILTER_RGB, canvasDrawRect } from '../../utils/canvas';

interface Props {
  label: string;
  theme: ThemeMode;
  config: MapPaneConfig;
  onConfigChange: (next: MapPaneConfig) => void;
  grid: GridMeta;
  year: number;
  frame: YearFrame | null;
  cover: CoverLayerDecoded | null;
  elevation: ElevationLayerDecoded | null;
  observations: ObservationLayer | null;
  zoom: number;
  offsetX: number;
  offsetY: number;
  selectedCell: [number, number] | null;
  onPan: (dx: number, dy: number) => void;
  onWheelZoom: (deltaY: number, normX: number, normY: number) => void;
  onSelectCell: (x: number, y: number) => void;
}

export const MapPane: React.FC<Props> = ({
  label,
  theme,
  config,
  onConfigChange,
  grid,
  year,
  frame,
  cover,
  elevation,
  observations,
  zoom,
  offsetX,
  offsetY,
  selectedCell,
  onPan,
  onWheelZoom,
  onSelectCell,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgKeyRef = useRef<string>('');
  const dragRef = useRef<{ startX: number; startY: number; moved: boolean } | null>(null);

  useEffect(() => {
    if (!cover) return;
    const key = `${theme}|${cover.source_year}|${config.filter}|${config.opacity}|${elevation ? 1 : 0}`;
    if (bgKeyRef.current === key && bgCanvasRef.current) return;

    const bg = bgCanvasRef.current || document.createElement('canvas');
    bg.width = cover.cols;
    bg.height = cover.rows;
    bgCanvasRef.current = bg;
    const bctx = bg.getContext('2d');
    if (!bctx) return;

    const palette = BASE_COVER_PALETTE[theme];
    const img = bctx.createImageData(cover.cols, cover.rows);
    const data = img.data;
    const total = cover.rows * cover.cols;
    const useFilter = config.filter !== 'none';
    const fRgb = useFilter ? FILTER_RGB[config.filter as Exclude<TerrainFilter, 'none'>] : [255, 255, 255];
    const fArr =
      config.filter === 'elevation'
        ? elevation?.values ?? null
        : useFilter
        ? cover.shares[config.filter] ?? null
        : null;
    const scale = config.filter === 'elevation' ? 255 : 100;
    const alphaScale = config.opacity / 100;

    for (let i = 0; i < total; i++) {
      const base = palette[cover.dominant[i]] || palette[3];
      let r = base[0];
      let g = base[1];
      let b = base[2];
      if (useFilter && fArr) {
        const a = (fArr[i] / scale) * alphaScale;
        if (a > 0) {
          r = r * (1 - a) + fRgb[0] * a;
          g = g * (1 - a) + fRgb[1] * a;
          b = b * (1 - a) + fRgb[2] * a;
        }
      }
      const p = i * 4;
      data[p] = r;
      data[p + 1] = g;
      data[p + 2] = b;
      data[p + 3] = 255;
    }
    bctx.putImageData(img, 0, 0);
    bgKeyRef.current = key;
  }, [theme, cover, elevation, config.filter, config.opacity]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const bg = bgCanvasRef.current;
    if (!canvas || !bg) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { rows, cols } = grid;
    const cellW = (canvas.width * zoom) / cols;
    const cellH = (canvas.height * zoom) / rows;
    const firstX = Math.max(0, Math.floor(-offsetX / cellW));
    const firstY = Math.max(0, Math.floor(-offsetY / cellH));
    const lastX = Math.min(cols, Math.ceil((canvas.width - offsetX) / cellW));
    const lastY = Math.min(rows, Math.ceil((canvas.height - offsetY) / cellH));

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(bg, offsetX, offsetY, canvas.width * zoom, canvas.height * zoom);

    const dr = canvasDrawRect(canvas);
    const pr = dr.drawW > 0 ? canvas.width / dr.drawW : 1;
    const rDot = Math.max(1.05 * pr, Math.min(2.7 * pr, cellW * 0.50));

    if (config.showOcc && observations) {
      const occCells = observations.occurrences.by_year[String(year)]?.cells ?? [];
      ctx.fillStyle = theme === 'light' ? 'rgba(180, 83, 9, 0.55)' : 'rgba(251, 191, 36, 0.55)';
      for (const [x, y] of occCells) {
        if (x < firstX || x >= lastX || y < firstY || y >= lastY) continue;
        ctx.beginPath();
        ctx.arc(offsetX + (x + 0.5) * cellW, offsetY + (y + 0.5) * cellH, rDot * 1.05, 0, 2 * Math.PI);
        ctx.fill();
      }
    }

    if (config.showNests && observations) {
      const nestCells = observations.nests.by_year[String(year)]?.cells ?? [];
      ctx.fillStyle = theme === 'light' ? '#0284c7' : '#38bdf8';
      for (const [x, y] of nestCells) {
        if (x < firstX || x >= lastX || y < firstY || y >= lastY) continue;
        ctx.beginPath();
        ctx.arc(offsetX + (x + 0.5) * cellW, offsetY + (y + 0.5) * cellH, rDot * 0.92, 0, 2 * Math.PI);
        ctx.fill();
      }
    }

    if (config.showSim && frame) {
      const valIdx = config.mode === 'Y' ? 3 : 2;
      ctx.fillStyle = theme === 'light' ? '#d9481f' : '#f9733c';
      for (const row of frame.cells) {
        const v = row[valIdx];
        if (!v) continue;
        const x = row[0];
        const y = row[1];
        if (x < firstX || x >= lastX || y < firstY || y >= lastY) continue;
        ctx.beginPath();
        ctx.arc(offsetX + (x + 0.5) * cellW, offsetY + (y + 0.5) * cellH, rDot, 0, 2 * Math.PI);
        ctx.fill();
      }
    }

    if (selectedCell) {
      const [sx, sy] = selectedCell;
      ctx.strokeStyle = theme === 'light' ? '#142521' : '#ffffff';
      ctx.lineWidth = 2.2 * pr;
      ctx.strokeRect(offsetX + sx * cellW, offsetY + sy * cellH, cellW, cellH);
    }
  }, [theme, grid, year, frame, cover, elevation, observations, config, zoom, offsetX, offsetY, selectedCell]);

  const missingNotices: string[] = [];
  if (config.showOcc && observations && !(observations.occurrences.by_year[String(year)]?.cells.length)) {
    missingNotices.push(`Brak danych: GBIF osobniki (${year})`);
  }
  if (config.showNests && observations && !(observations.nests.by_year[String(year)]?.cells.length)) {
    missingNotices.push(`Brak danych: GBIF gniazda FR (${year})`);
  }

  return (
    <div className="map-pane">
      <div className="pane-bar">
        <span className="pane-tag">{label}</span>
        <div className="segmented">
          <button
            type="button"
            className={`seg-btn ${config.mode === 'Y' ? 'active' : ''}`}
            onClick={() => onConfigChange({ ...config, mode: 'Y' })}
            title="Wykryte kolonie (Y)"
          >
            Y
          </button>
          <button
            type="button"
            className={`seg-btn ${config.mode === 'N' ? 'active' : ''}`}
            onClick={() => onConfigChange({ ...config, mode: 'N' })}
            title="Wszystkie kolonie (N)"
          >
            N
          </button>
        </div>

        <label className="chk">
          <input
            type="checkbox"
            checked={config.showSim}
            onChange={(e) => onConfigChange({ ...config, showSim: e.target.checked })}
          />
          Symulacja
        </label>
        <label className="chk chk-cyan">
          <input
            type="checkbox"
            checked={config.showNests}
            onChange={(e) => onConfigChange({ ...config, showNests: e.target.checked })}
          />
          GBIF gniazda
        </label>
        <label className="chk chk-amber">
          <input
            type="checkbox"
            checked={config.showOcc}
            onChange={(e) => onConfigChange({ ...config, showOcc: e.target.checked })}
          />
          GBIF osobniki
        </label>

        <select
          className="pane-filter"
          value={config.filter}
          onChange={(e) => onConfigChange({ ...config, filter: e.target.value as TerrainFilter })}
        >
          <option value="none">Teren bazowy</option>
          <option value="forest">Lasy</option>
          <option value="agriculture">Rolnictwo</option>
          <option value="city">Miasta</option>
          <option value="water">Wody</option>
          <option value="elevation">Wysokość n.p.m.</option>
        </select>

        <input
          type="range"
          min={15}
          max={100}
          value={config.opacity}
          onChange={(e) => onConfigChange({ ...config, opacity: Number(e.target.value) })}
          title="Intensywność filtra"
          className="pane-opacity"
        />
      </div>

      <div className="canvas-stage">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          className="map-canvas"
          onMouseDown={(e) => {
            dragRef.current = { startX: e.clientX, startY: e.clientY, moved: false };
          }}
          onMouseMove={(e) => {
            const drag = dragRef.current;
            if (!drag || !canvasRef.current) return;
            const dxPx = e.clientX - drag.startX;
            const dyPx = e.clientY - drag.startY;
            if (Math.abs(dxPx) > 3 || Math.abs(dyPx) > 3) drag.moved = true;
            if (!drag.moved) return;
            const dr = canvasDrawRect(canvasRef.current);
            const scaleX = CANVAS_W / Math.max(1, dr.drawW);
            const scaleY = CANVAS_H / Math.max(1, dr.drawH);
            onPan(dxPx * scaleX, dyPx * scaleY);
            drag.startX = e.clientX;
            drag.startY = e.clientY;
          }}
          onMouseUp={(e) => {
            const drag = dragRef.current;
            dragRef.current = null;
            if (!drag || drag.moved || !canvasRef.current) return;
            const dr = canvasDrawRect(canvasRef.current);
            const cx = ((e.clientX - dr.left) / Math.max(1, dr.drawW)) * CANVAS_W;
            const cy = ((e.clientY - dr.top) / Math.max(1, dr.drawH)) * CANVAS_H;
            const cellW = (CANVAS_W * zoom) / grid.cols;
            const cellH = (CANVAS_H * zoom) / grid.rows;
            const gx = Math.floor((cx - offsetX) / cellW);
            const gy = Math.floor((cy - offsetY) / cellH);
            if (gx >= 0 && gx < grid.cols && gy >= 0 && gy < grid.rows) {
              onSelectCell(gx, gy);
            }
          }}
          onMouseLeave={() => {
            dragRef.current = null;
          }}
          onWheel={(e) => {
            e.preventDefault();
            if (!canvasRef.current) return;
            const dr = canvasDrawRect(canvasRef.current);
            const normX = (e.clientX - dr.left) / Math.max(1, dr.drawW);
            const normY = (e.clientY - dr.top) / Math.max(1, dr.drawH);
            onWheelZoom(e.deltaY, normX, normY);
          }}
        />
        {missingNotices.length > 0 && (
          <div className="map-notices">
            {missingNotices.map((m) => (
              <div key={m} className="notice-pill">
                {m}
              </div>
            ))}
          </div>
        )}
        <div className="map-legend">
          <span>
            <i className="dot dot-sim" />
            Symulacja ({config.mode})
          </span>
          <span>
            <i className="dot dot-nests" />
            GBIF gniazda FR
          </span>
          <span>
            <i className="dot dot-occ" />
            GBIF osobniki
          </span>
        </div>
      </div>
    </div>
  );
};
