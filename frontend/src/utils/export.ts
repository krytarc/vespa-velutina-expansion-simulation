import type { Lang } from '../i18n/translations';
import type {
  CellInspection,
  ObservationLayer,
  SimulationRecord,
  SimulationStats,
  ThemeMode,
} from '../types/simulator';
import { countryName, slugifyFilename } from './format';

export type ExportScope = 'europe' | 'countries' | 'cell';
export type ExportFormat = 'csv' | 'json';

export interface MetricDefinition {
  key: string;
  label: string;
  description: string;
}

const EUROPE_METRICS_BY_LANG: Record<Lang, MetricDefinition[]> = {
  en: [
    { key: 'colonies_N', label: 'All colonies', description: 'True number of active nests in Europe' },
    { key: 'detected_Y', label: 'Detected colonies', description: 'Nests detected by humans' },
    { key: 'detectability_pct', label: 'Detectability (%)', description: 'Percentage of nests detected in the year' },
    { key: 'removed', label: 'Removed nests', description: 'Estimated number of destroyed colonies' },
    { key: 'removal_rate_a', label: 'Removal efficacy', description: 'Share of detected nests effectively removed' },
    { key: 'cells_N', label: 'Occupied cells (all)', description: 'Number of 10x10 km cells with active colonies' },
    { key: 'cells_Y', label: 'Occupied cells (detected)', description: 'Number of 10x10 km cells with detected colonies' },
    { key: 'p95_range_km', label: 'Invasion range (km)', description: 'Distance reached by the invasion front from origin' },
    { key: 'mean_dispersal_km', label: 'Mean dispersal (km)', description: 'Mean accepted dispersal jump distance' },
    { key: 'colonized_countries', label: 'Colonized countries', description: 'Number of countries with at least 1 colony' },
    { key: 'gbif_nests_fr_cells', label: 'GBIF nests FR (cells)', description: 'Number of cells with GBIF nests in France' },
    { key: 'gbif_nests_fr_records', label: 'GBIF nests FR (records)', description: 'Total GBIF nest records in France' },
    { key: 'gbif_occ_eu_cells', label: 'GBIF individuals EU (cells)', description: 'Number of cells with GBIF sightings in Europe' },
    { key: 'gbif_occ_eu_records', label: 'GBIF individuals EU (records)', description: 'Total GBIF individual records' },
  ],
  pl: [
    { key: 'kolonie_N', label: 'Wszystkie kolonie', description: 'Rzeczywista liczba aktywnych gniazd w Europie' },
    { key: 'wykryte_Y', label: 'Wykryte kolonie', description: 'Gniazda wykryte przez ludzi' },
    { key: 'wykrywalnosc_pct', label: 'Wykrywalność (%)', description: 'Procent gniazd wykrytych w danym roku' },
    { key: 'usuniete', label: 'Zlikwidowane gniazda', description: 'Szacowana liczba usuniętych kolonii' },
    { key: 'wskaznik_likwidacji_a', label: 'Skuteczność zwalczania', description: 'Odsetek wykrytych gniazd skutecznie usuniętych' },
    { key: 'komorki_N', label: 'Zajęte komórki (wszystkie)', description: 'Liczba komórek 10x10 km z aktywnymi koloniami' },
    { key: 'komorki_Y', label: 'Zajęte komórki (wykryte)', description: 'Liczba komórek 10x10 km z wykrytymi koloniami' },
    { key: 'zasieg_p95_km', label: 'Zasięg ekspansji (km)', description: 'Odległość frontu inwazji od ogniska startowego' },
    { key: 'sr_dyspersja_km', label: 'Średnia dyspersja (km)', description: 'Średni dystans zaakceptowanego przelotu' },
    { key: 'skolonizowane_panstwa', label: 'Skolonizowane państwa', description: 'Liczba krajów z co najmniej 1 kolonią' },
    { key: 'gbif_gniazda_fr_komorki', label: 'GBIF gniazda FR (komórki)', description: 'Liczba komórek z gniazdami GBIF we Francji' },
    { key: 'gbif_gniazda_fr_rekordy', label: 'GBIF gniazda FR (rekordy)', description: 'Łączna liczba zgłoszeń gniazd GBIF we Francji' },
    { key: 'gbif_osobniki_eu_komorki', label: 'GBIF osobniki EU (komórki)', description: 'Liczba komórek z obserwacjami GBIF w Europie' },
    { key: 'gbif_osobniki_eu_rekordy', label: 'GBIF osobniki EU (rekordy)', description: 'Łączna liczba obserwacji osobników GBIF' },
  ],
};

const COUNTRY_METRICS_BY_LANG: Record<Lang, MetricDefinition[]> = {
  en: [
    { key: 'colonies_N', label: 'All colonies', description: 'True colony count in the country' },
    { key: 'detected_Y', label: 'Detected colonies', description: 'Detected colonies in the country' },
    { key: 'detectability_pct', label: 'Detectability (%)', description: 'Percentage of detected nests in the country' },
    { key: 'removed', label: 'Removed nests', description: 'Estimated number of removed colonies' },
    { key: 'cells_N', label: 'Occupied cells (all)', description: 'Number of cells with active colonies' },
    { key: 'cells_Y', label: 'Occupied cells (detected)', description: 'Number of cells with detected colonies' },
  ],
  pl: [
    { key: 'kolonie_N', label: 'Wszystkie kolonie', description: 'Rzeczywista liczba kolonii w kraju' },
    { key: 'wykryte_Y', label: 'Wykryte kolonie', description: 'Wykryte kolonie w kraju' },
    { key: 'wykrywalnosc_pct', label: 'Wykrywalność (%)', description: 'Procent wykrytych gniazd w kraju' },
    { key: 'usuniete', label: 'Zlikwidowane gniazda', description: 'Szacowana liczba usuniętych kolonii' },
    { key: 'komorki_N', label: 'Zajęte komórki (wszystkie)', description: 'Liczba komórek z aktywnymi koloniami' },
    { key: 'komorki_Y', label: 'Zajęte komórki (wykryte)', description: 'Liczba komórek z wykrytymi koloniami' },
  ],
};

const CELL_METRICS_BY_LANG: Record<Lang, MetricDefinition[]> = {
  en: [
    { key: 'colonies_N', label: 'All colonies', description: 'True colony count in the cell' },
    { key: 'detected_Y', label: 'Detected colonies', description: 'Detected colonies in the cell' },
    { key: 'detectability_pct', label: 'Detectability (%)', description: 'Percentage of detected nests in the cell' },
    { key: 'removed', label: 'Removed nests', description: 'Estimated number of removed colonies' },
    { key: 'gbif_nests', label: 'GBIF nests', description: 'Reported GBIF nests in this cell' },
    { key: 'gbif_individuals', label: 'GBIF individuals', description: 'GBIF individual sightings in this cell' },
    { key: 'environment', label: 'Environmental data', description: 'Elevation, population, and land-cover shares' },
  ],
  pl: [
    { key: 'kolonie_N', label: 'Wszystkie kolonie', description: 'Rzeczywista liczba kolonii w komórce' },
    { key: 'wykryte_Y', label: 'Wykryte kolonie', description: 'Wykryte kolonie w komórce' },
    { key: 'wykrywalnosc_pct', label: 'Wykrywalność (%)', description: 'Procent wykrytych gniazd w komórce' },
    { key: 'usuniete', label: 'Zlikwidowane gniazda', description: 'Szacowana liczba usuniętych kolonii' },
    { key: 'gbif_gniazda', label: 'GBIF gniazda', description: 'Zgłoszone gniazda GBIF w tej komórce' },
    { key: 'gbif_osobniki', label: 'GBIF osobniki', description: 'Obserwacje osobników GBIF w tej komórce' },
    { key: 'srodowisko', label: 'Dane środowiskowe', description: 'Wysokość, ludność i udziały pokrycia terenu' },
  ],
};

export function getEuropeMetrics(lang: Lang): MetricDefinition[] {
  return EUROPE_METRICS_BY_LANG[lang];
}

export function getCountryMetrics(lang: Lang): MetricDefinition[] {
  return COUNTRY_METRICS_BY_LANG[lang];
}

export function getCellMetrics(lang: Lang): MetricDefinition[] {
  return CELL_METRICS_BY_LANG[lang];
}

export interface CustomExportOptions {
  lang: Lang;
  scope: ExportScope;
  format: ExportFormat;
  metrics: string[];
  yearFrom: number;
  yearTo: number;
  countryCodes?: string[];
  includeEmptyCountryYears?: boolean;
  includeMetadataInJson?: boolean;
  simulation: SimulationRecord;
  stats: SimulationStats;
  observations: ObservationLayer | null;
  cellInfo: CellInspection | null;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function csvCell(value: string | number | null | undefined): string {
  const s = value === null || value === undefined ? '' : String(value);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function rowsToCsv(columns: string[], rows: Array<Record<string, string | number | null>>): string {
  const lines = [columns.join(',')];
  for (const row of rows) {
    lines.push(columns.map((col) => csvCell(row[col])).join(','));
  }
  return '\uFEFF' + lines.join('\n');
}

export function exportCustomStatistics(opts: CustomExportOptions): void {
  const {
    lang,
    scope,
    format,
    metrics,
    yearFrom,
    yearTo,
    countryCodes,
    includeEmptyCountryYears = false,
    includeMetadataInJson = true,
    simulation,
    stats,
    observations,
    cellInfo,
  } = opts;

  const isPl = lang === 'pl';
  const yearCol = isPl ? 'rok' : 'year';
  const countryCol = isPl ? 'panstwo' : 'country';
  const metricSet = new Set(metrics);
  const rows: Array<Record<string, string | number | null>> = [];
  let columns: string[] = [];
  let scopeSlug: string = scope;

  if (scope === 'europe') {
    const defs = getEuropeMetrics(lang);
    columns = [yearCol, ...defs.filter((m) => metricSet.has(m.key)).map((m) => m.key)];
    stats.years.forEach((yr, i) => {
      if (yr < yearFrom || yr > yearTo) return;
      const nVal = stats.europe.N[i] ?? 0;
      const yVal = stats.europe.Y[i] ?? 0;
      const detPct = nVal > 0 ? Number(((100 * yVal) / nVal).toFixed(2)) : 0;
      const countriesCount = Object.values(stats.countries).filter((c) => (c.N[i] ?? 0) > 0).length;
      const yrKey = String(yr);
      const nestFrame = observations?.nests.by_year[yrKey];
      const occFrame = observations?.occurrences.by_year[yrKey];

      const fullRow: Record<string, string | number | null> = isPl
        ? {
            rok: yr,
            kolonie_N: nVal,
            wykryte_Y: yVal,
            wykrywalnosc_pct: detPct,
            usuniete: Math.round(stats.europe.removed[i] ?? 0),
            wskaznik_likwidacji_a: Number((stats.europe.removal_rate[i] ?? 0).toFixed(4)),
            komorki_N: stats.europe.cells_N[i] ?? 0,
            komorki_Y: stats.europe.cells_Y[i] ?? 0,
            zasieg_p95_km: Number((stats.europe.p95_range_km[i] ?? 0).toFixed(2)),
            sr_dyspersja_km: Number((stats.europe.mean_dispersal_km[i] ?? 0).toFixed(2)),
            skolonizowane_panstwa: countriesCount,
            gbif_gniazda_fr_komorki: nestFrame ? nestFrame.cells.length : null,
            gbif_gniazda_fr_rekordy: nestFrame ? nestFrame.records : null,
            gbif_osobniki_eu_komorki: occFrame ? occFrame.cells.length : null,
            gbif_osobniki_eu_rekordy: occFrame ? occFrame.records : null,
          }
        : {
            year: yr,
            colonies_N: nVal,
            detected_Y: yVal,
            detectability_pct: detPct,
            removed: Math.round(stats.europe.removed[i] ?? 0),
            removal_rate_a: Number((stats.europe.removal_rate[i] ?? 0).toFixed(4)),
            cells_N: stats.europe.cells_N[i] ?? 0,
            cells_Y: stats.europe.cells_Y[i] ?? 0,
            p95_range_km: Number((stats.europe.p95_range_km[i] ?? 0).toFixed(2)),
            mean_dispersal_km: Number((stats.europe.mean_dispersal_km[i] ?? 0).toFixed(2)),
            colonized_countries: countriesCount,
            gbif_nests_fr_cells: nestFrame ? nestFrame.cells.length : null,
            gbif_nests_fr_records: nestFrame ? nestFrame.records : null,
            gbif_occ_eu_cells: occFrame ? occFrame.cells.length : null,
            gbif_occ_eu_records: occFrame ? occFrame.records : null,
          };

      const picked: Record<string, string | number | null> = {};
      for (const col of columns) picked[col] = fullRow[col];
      rows.push(picked);
    });
    scopeSlug = isPl ? 'europa' : 'europe';
  } else if (scope === 'countries') {
    const defs = getCountryMetrics(lang);
    columns = [yearCol, 'iso3', countryCol, ...defs.filter((m) => metricSet.has(m.key)).map((m) => m.key)];
    const codes = (countryCodes && countryCodes.length > 0 ? countryCodes : Object.keys(stats.countries))
      .filter((c) => Boolean(stats.countries[c]))
      .sort();

    for (const iso of codes) {
      const cs = stats.countries[iso];
      const cname = countryName(iso, lang);
      stats.years.forEach((yr, i) => {
        if (yr < yearFrom || yr > yearTo) return;
        const nVal = cs.N[i] ?? 0;
        const yVal = cs.Y[i] ?? 0;
        if (!includeEmptyCountryYears && nVal === 0 && yVal === 0) return;
        const detPct = nVal > 0 ? Number(((100 * yVal) / nVal).toFixed(2)) : 0;

        const fullRow: Record<string, string | number | null> = isPl
          ? {
              rok: yr,
              iso3: iso,
              panstwo: cname,
              kolonie_N: nVal,
              wykryte_Y: yVal,
              wykrywalnosc_pct: detPct,
              usuniete: Math.round(cs.removed[i] ?? 0),
              komorki_N: cs.cells_N[i] ?? 0,
              komorki_Y: cs.cells_Y[i] ?? 0,
            }
          : {
              year: yr,
              iso3: iso,
              country: cname,
              colonies_N: nVal,
              detected_Y: yVal,
              detectability_pct: detPct,
              removed: Math.round(cs.removed[i] ?? 0),
              cells_N: cs.cells_N[i] ?? 0,
              cells_Y: cs.cells_Y[i] ?? 0,
            };
        const picked: Record<string, string | number | null> = {};
        for (const col of columns) picked[col] = fullRow[col];
        rows.push(picked);
      });
    }
    scopeSlug =
      codes.length === 1
        ? `${isPl ? 'panstwo' : 'country'}_${codes[0].toLowerCase()}`
        : isPl
        ? 'panstwa'
        : 'countries';
  } else if (scope === 'cell' && cellInfo) {
    const defs = getCellMetrics(lang);
    const baseCols = [yearCol, 'x', 'y', countryCol];
    const metricCols: string[] = [];
    for (const m of defs) {
      if (!metricSet.has(m.key)) continue;
      if (m.key === 'srodowisko') {
        metricCols.push('wysokosc_m', 'ludnosc', 'miasta_pct', 'rolnictwo_pct', 'lasy_pct', 'wody_pct', 'inne_pct');
      } else if (m.key === 'environment') {
        metricCols.push('elevation_m', 'population', 'urban_pct', 'agriculture_pct', 'forest_pct', 'water_pct', 'other_pct');
      } else {
        metricCols.push(m.key);
      }
    }
    columns = [...baseCols, ...metricCols];

    for (const h of cellInfo.history) {
      if (h.year < yearFrom || h.year > yearTo) continue;
      const detPct = h.N > 0 ? Number(((100 * h.Y) / h.N).toFixed(2)) : 0;
      const fullRow: Record<string, string | number | null> = isPl
        ? {
            rok: h.year,
            x: cellInfo.x,
            y: cellInfo.y,
            panstwo: countryName(cellInfo.country, lang),
            kolonie_N: h.N,
            wykryte_Y: h.Y,
            wykrywalnosc_pct: detPct,
            usuniete: h.removed,
            gbif_gniazda: h.gbif_nests,
            gbif_osobniki: h.gbif_occ,
            wysokosc_m: cellInfo.elevation_m,
            ludnosc: cellInfo.population,
            miasta_pct: cellInfo.cover_pct.city ?? null,
            rolnictwo_pct: cellInfo.cover_pct.agriculture ?? null,
            lasy_pct: cellInfo.cover_pct.forest ?? null,
            wody_pct: cellInfo.cover_pct.water ?? null,
            inne_pct: cellInfo.cover_pct.other ?? null,
          }
        : {
            year: h.year,
            x: cellInfo.x,
            y: cellInfo.y,
            country: countryName(cellInfo.country, lang),
            colonies_N: h.N,
            detected_Y: h.Y,
            detectability_pct: detPct,
            removed: h.removed,
            gbif_nests: h.gbif_nests,
            gbif_individuals: h.gbif_occ,
            elevation_m: cellInfo.elevation_m,
            population: cellInfo.population,
            urban_pct: cellInfo.cover_pct.city ?? null,
            agriculture_pct: cellInfo.cover_pct.agriculture ?? null,
            forest_pct: cellInfo.cover_pct.forest ?? null,
            water_pct: cellInfo.cover_pct.water ?? null,
            other_pct: cellInfo.cover_pct.other ?? null,
          };
      const picked: Record<string, string | number | null> = {};
      for (const col of columns) picked[col] = fullRow[col];
      rows.push(picked);
    }
    scopeSlug = `${isPl ? 'komorka' : 'cell'}_${cellInfo.x}_${cellInfo.y}`;
  }

  const baseName = `${slugifyFilename(simulation.name)}_${scopeSlug}_${yearFrom}_${yearTo}`;
  if (format === 'csv') {
    const csv = rowsToCsv(columns, rows);
    triggerDownload(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `${baseName}.csv`);
  } else {
    const payload: Record<string, unknown> = {
      scope,
      years: { from: yearFrom, to: yearTo },
      columns,
      records: rows,
    };
    if (includeMetadataInJson) {
      payload.simulation = {
        id: simulation.id,
        name: simulation.name,
        seed: simulation.seed,
        start_year: simulation.start_year,
        end_year: simulation.end_year,
        initial_colonies: simulation.initial_colonies,
        params: simulation.params,
        summary: simulation.summary,
      };
    }
    triggerDownload(
      new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }),
      `${baseName}.json`
    );
  }
}

function buildStandaloneSvg(
  title: string,
  subtitle: string | undefined,
  svgEl: SVGSVGElement,
  legend: Array<{ label: string; color: string }>,
  theme: ThemeMode
): string {
  const vb = svgEl.viewBox.baseVal;
  const chartW = vb && vb.width > 0 ? vb.width : 640;
  const chartH = vb && vb.height > 0 ? vb.height : 240;
  const headerH = 54;
  const pad = 16;
  const totalW = chartW + pad * 2;
  const totalH = chartH + headerH + pad * 2;

  const bg = theme === 'light' ? '#ffffff' : '#0e191f';
  const fg = theme === 'light' ? '#142521' : '#eaf2f5';
  const muted = theme === 'light' ? '#5b736c' : '#98b1bd';
  const inner = svgEl.innerHTML;

  let legendXml = '';
  let lx = pad;
  for (const item of legend) {
    const safeLabel = item.label.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    legendXml += `<rect x="${lx}" y="39" width="12" height="4" rx="2" fill="${item.color}"/>`;
    legendXml += `<text x="${lx + 16}" y="44" fill="${muted}" font-family="Inter,Arial,sans-serif" font-size="11">${safeLabel}</text>`;
    lx += 26 + safeLabel.length * 6.5;
  }

  const safeTitle = title.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const safeSub = (subtitle ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">`,
    `<rect width="${totalW}" height="${totalH}" rx="8" fill="${bg}"/>`,
    `<text x="${pad}" y="24" fill="${fg}" font-family="Inter,Arial,sans-serif" font-size="15" font-weight="700">${safeTitle}</text>`,
    safeSub
      ? `<text x="${totalW - pad}" y="24" text-anchor="end" fill="${muted}" font-family="Inter,Arial,sans-serif" font-size="11">${safeSub}</text>`
      : '',
    legendXml,
    `<g transform="translate(${pad}, ${headerH})">${inner}</g>`,
    `</svg>`,
  ].join('');
}

export function exportChartAsSvg(
  title: string,
  subtitle: string | undefined,
  svgEl: SVGSVGElement,
  legend: Array<{ label: string; color: string }>,
  theme: ThemeMode
): void {
  const xml = buildStandaloneSvg(title, subtitle, svgEl, legend, theme);
  const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, `${slugifyFilename(title)}.svg`);
}

export function exportChartAsPng(
  title: string,
  subtitle: string | undefined,
  svgEl: SVGSVGElement,
  legend: Array<{ label: string; color: string }>,
  theme: ThemeMode
): void {
  const xml = buildStandaloneSvg(title, subtitle, svgEl, legend, theme);
  const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  const img = new Image();
  img.onload = () => {
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = img.width * scale;
    canvas.height = img.height * scale;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0);
      canvas.toBlob((pngBlob) => {
        if (pngBlob) triggerDownload(pngBlob, `${slugifyFilename(title)}.png`);
      }, 'image/png');
    }
    URL.revokeObjectURL(url);
  };
  img.src = url;
}
