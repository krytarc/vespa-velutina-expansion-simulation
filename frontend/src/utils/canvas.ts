import type { TerrainFilter, ThemeMode } from '../types/simulator';

export const CANVAS_W = 1200;
export const CANVAS_H = 928;

export const BASE_COVER_PALETTE: Record<ThemeMode, [number, number, number][]> = {
  dark: [
    [118, 134, 130], // 0: city
    [66, 84, 65],    // 1: agriculture
    [38, 70, 58],    // 2: forest
    [17, 30, 36],    // 3: other / sea
    [15, 42, 56],    // 4: water
  ],
  light: [
    [186, 194, 191], // 0: city
    [237, 241, 230], // 1: agriculture
    [206, 224, 211], // 2: forest
    [220, 234, 242], // 3: other / sea
    [183, 214, 234], // 4: water
  ],
};

export const FILTER_RGB: Record<Exclude<TerrainFilter, 'none'>, [number, number, number]> = {
  forest: [24, 184, 122],
  agriculture: [219, 184, 72],
  city: [236, 102, 148],
  water: [56, 182, 255],
  elevation: [240, 146, 70],
};

export function canvasDrawRect(canvas: HTMLCanvasElement) {
  const rect = canvas.getBoundingClientRect();
  const cAspect = canvas.width / canvas.height;
  const rAspect = rect.width / Math.max(1, rect.height);
  if (rAspect > cAspect) {
    const drawH = rect.height;
    const drawW = drawH * cAspect;
    return { left: rect.left + (rect.width - drawW) / 2, top: rect.top, drawW, drawH };
  }
  const drawW = rect.width;
  const drawH = drawW / cAspect;
  return { left: rect.left, top: rect.top + (rect.height - drawH) / 2, drawW, drawH };
}
