import type {
  CellInspection,
  CoverLayerDecoded,
  ElevationLayerDecoded,
  GpLaunchResponse,
  MetaResponse,
  ObservationLayer,
  ParameterSet,
  SimulationRecord,
  SimulationStats,
  YearFrame,
} from '../types/simulator';

const API_BASE = '/api';

async function extractErrorMessage(res: Response): Promise<string> {
  const raw = await res.text();
  if (!raw) return `Błąd HTTP ${res.status}`;
  try {
    const parsed = JSON.parse(raw) as { detail?: unknown };
    if (typeof parsed.detail === 'string') return parsed.detail;
    if (Array.isArray(parsed.detail) && parsed.detail.length > 0) {
      const first = parsed.detail[0] as { msg?: string; loc?: unknown[] };
      if (first?.msg) {
        const field = Array.isArray(first.loc) ? first.loc.slice(1).join('.') : '';
        return field ? `${field}: ${first.msg}` : first.msg;
      }
    }
  } catch {
    // plain text error
  }
  return raw;
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`);
  if (!res.ok) {
    throw new Error(await extractErrorMessage(res));
  }
  return res.json() as Promise<T>;
}

function decodeBase64Bytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

const coverCache = new Map<number, CoverLayerDecoded>();
let elevCache: ElevationLayerDecoded | null = null;
let obsCache: ObservationLayer | null = null;

export const apiClient = {
  getMeta: () => getJson<MetaResponse>('/meta'),

  listApprovedParams: async (): Promise<ParameterSet[]> => {
    const res = await getJson<{ items: ParameterSet[] }>('/params?only_allowed=true');
    return res.items;
  },

  listSimulations: async (): Promise<SimulationRecord[]> => {
    const res = await getJson<{ items: SimulationRecord[] }>('/simulations');
    return res.items;
  },

  launchSimulation: async (payload: {
    name: string;
    param_set_id: string;
    start_year: number;
    end_year: number;
    seed: number;
    dispersal_trials_per_source?: number;
    initial_colonies?: Array<{ cell: [number, number]; count: number }>;
  }): Promise<SimulationRecord> => {
    const res = await fetch(`${API_BASE}/simulations`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(await extractErrorMessage(res));
    }
    return res.json() as Promise<SimulationRecord>;
  },

  deleteSimulation: async (simId: string): Promise<void> => {
    const res = await fetch(`${API_BASE}/simulations/${encodeURIComponent(simId)}`, {
      method: 'DELETE',
    });
    if (!res.ok) {
      throw new Error(await extractErrorMessage(res));
    }
  },

  recreateSimulation: async (simId: string): Promise<SimulationRecord> => {
    const res = await fetch(`${API_BASE}/simulations/${encodeURIComponent(simId)}/recreate`, {
      method: 'POST',
    });
    if (!res.ok) {
      throw new Error(await extractErrorMessage(res));
    }
    return res.json() as Promise<SimulationRecord>;
  },

  launchGpPanel: async (): Promise<GpLaunchResponse> => {
    const res = await fetch(`${API_BASE}/gp/launch`, { method: 'POST' });
    if (!res.ok) {
      throw new Error(await extractErrorMessage(res));
    }
    return res.json() as Promise<GpLaunchResponse>;
  },

  getSimulationStats: (simId: string) =>
    getJson<SimulationStats>(`/simulations/${encodeURIComponent(simId)}/stats`),

  getSimulationFrame: (simId: string, year: number) =>
    getJson<YearFrame>(`/simulations/${encodeURIComponent(simId)}/frames/${year}`),

  inspectCell: (simId: string, x: number, y: number, year: number) =>
    getJson<CellInspection>(
      `/simulations/${encodeURIComponent(simId)}/cell/${x}/${y}?year=${year}`
    ),

  getCoverLayer: async (year: number): Promise<CoverLayerDecoded> => {
    const bucket = year <= 2008 ? 2004 : year <= 2014 ? 2009 : 2015;
    const cached = coverCache.get(bucket);
    if (cached) return cached;
    const raw = await getJson<{
      rows: number;
      cols: number;
      source_year: number;
      dominant: string;
      shares: Record<string, string>;
    }>(`/layers/cover/${year}`);
    const shares: Record<string, Uint8Array> = {};
    for (const [k, v] of Object.entries(raw.shares)) {
      shares[k] = decodeBase64Bytes(v);
    }
    const decoded: CoverLayerDecoded = {
      rows: raw.rows,
      cols: raw.cols,
      source_year: raw.source_year,
      dominant: decodeBase64Bytes(raw.dominant),
      shares,
    };
    coverCache.set(bucket, decoded);
    return decoded;
  },

  getElevationLayer: async (): Promise<ElevationLayerDecoded> => {
    if (elevCache) return elevCache;
    const raw = await getJson<{ rows: number; cols: number; max_m: number; values: string }>(
      '/layers/elevation'
    );
    elevCache = {
      rows: raw.rows,
      cols: raw.cols,
      max_m: raw.max_m,
      values: decodeBase64Bytes(raw.values),
    };
    return elevCache;
  },

  getObservations: async (): Promise<ObservationLayer> => {
    if (obsCache) return obsCache;
    obsCache = await getJson<ObservationLayer>('/layers/observations');
    return obsCache;
  },
};
