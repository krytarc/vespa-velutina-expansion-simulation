export type ThemeMode = 'dark' | 'light';
export type AppView = 'simulator' | 'guide' | 'technical';
export type SidebarTab = 'overview' | 'countries' | 'cell';
export type TerrainFilter = 'none' | 'forest' | 'agriculture' | 'city' | 'water' | 'elevation';

export interface GridMeta {
  crs: string;
  rows: number;
  cols: number;
  cell_km: number;
  origin: [number, number];
}

export interface MetaResponse {
  grid: GridMeta;
  available_years: {
    climate: number[];
    landcover: number[];
    population: number[];
  };
  countries: Record<string, string>;
}

export interface ParameterSet {
  id: string;
  name: string;
  description: string;
  source: string;
  gp_run_id: string | null;
  fitness_score: number | null;
  params: Record<string, unknown>;
  masks: number[] | null;
  allowed_for_simulation: boolean;
  created_at: string;
}

export interface SimulationSummary {
  final_year: number;
  final_N: number;
  final_Y: number;
  countries_colonized: number;
  year_substitutions?: Record<string, Record<string, number>>;
}

export interface SimulationRecord {
  id: string;
  name: string;
  param_set_id: string | null;
  params: Record<string, unknown>;
  seed: number;
  start_year: number;
  end_year: number;
  initial_colonies: Array<{ cell: [number, number]; count: number }>;
  status: 'queued' | 'running' | 'done' | 'failed' | 'deleted';
  progress_pct: number;
  current_year: number | null;
  error_message: string | null;
  summary: SimulationSummary | null;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
}

export interface YearFrame {
  year: number;
  cells: Array<[number, number, number, number]>;
  stats: {
    year: number;
    total_n: number;
    total_y: number;
    occupied_n: number;
    occupied_y: number;
    max_n: number;
    max_y: number;
    removal_rate: number;
    removed_est: number;
    mean_dispersal_km: number;
    p95_range_km: number;
  };
}

export interface CountrySeries {
  N: number[];
  Y: number[];
  removed: number[];
  cells_N: number[];
  cells_Y: number[];
}

export interface SimulationStats {
  years: number[];
  europe: {
    N: number[];
    Y: number[];
    removed: number[];
    removal_rate: number[];
    cells_N: number[];
    cells_Y: number[];
    mean_dispersal_km: number[];
    p95_range_km: number[];
  };
  countries: Record<string, CountrySeries>;
}

export interface CellInspection {
  x: number;
  y: number;
  year: number;
  country: string | null;
  elevation_m: number | null;
  population: number | null;
  cover_pct: Record<string, number | null>;
  history: Array<{
    year: number;
    N: number;
    Y: number;
    removed: number;
    gbif_nests: number;
    gbif_occ: number;
  }>;
}

export interface CoverLayerDecoded {
  rows: number;
  cols: number;
  source_year: number;
  dominant: Uint8Array;
  shares: Record<string, Uint8Array>;
}

export interface ElevationLayerDecoded {
  rows: number;
  cols: number;
  max_m: number;
  values: Uint8Array;
}

export interface ObservationLayer {
  nests: {
    available_years: number[];
    by_year: Record<string, { records: number; cells: Array<[number, number, number]> }>;
  };
  occurrences: {
    available_years: number[];
    by_year: Record<string, { records: number; cells: Array<[number, number, number]> }>;
  };
}

export interface GpLaunchResponse {
  status: 'running' | 'started' | 'starting' | 'manual_required';
  url: string;
  cli_command?: string;
  message: string;
}

export interface MapPaneConfig {
  mode: 'Y' | 'N';
  showSim: boolean;
  showNests: boolean;
  showOcc: boolean;
  filter: TerrainFilter;
  opacity: number;
}
