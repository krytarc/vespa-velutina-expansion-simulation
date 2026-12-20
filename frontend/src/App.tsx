import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiClient } from './api/client';
import { SidebarPanel } from './components/dashboard/SidebarPanel';
import { Topbar } from './components/layout/Topbar';
import { MapPane } from './components/map/MapPane';
import { MapToolbar } from './components/map/MapToolbar';
import { TimelinePlayer } from './components/map/TimelinePlayer';
import { LaunchSimModal } from './components/simulations/LaunchSimModal';
import { SimulationDrawer } from './components/simulations/SimulationDrawer';
import { TechnicalDocsView } from './components/views/TechnicalDocsView';
import { UserGuideView } from './components/views/UserGuideView';
import type {
  AppView,
  CellInspection,
  CoverLayerDecoded,
  ElevationLayerDecoded,
  MapPaneConfig,
  MetaResponse,
  ObservationLayer,
  ParameterSet,
  SidebarTab,
  SimulationRecord,
  SimulationStats,
  ThemeMode,
  YearFrame,
} from './types/simulator';
import { CANVAS_H, CANVAS_W } from './utils/canvas';

const THEME_STORAGE_KEY = 'vespa_theme_mode';
const SIDEBAR_WIDTH_KEY = 'vespa_sidebar_width';
const DEFAULT_SIDEBAR_WIDTH = 430;

function initialSidebarWidth(): number {
  try {
    const saved = Number(localStorage.getItem(SIDEBAR_WIDTH_KEY));
    if (Number.isFinite(saved) && saved >= 320 && saved <= 860) return saved;
  } catch {
    // ignore
  }
  return DEFAULT_SIDEBAR_WIDTH;
}

function initialTheme(): ThemeMode {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage access issues
  }
  return 'dark';
}

export const App: React.FC = () => {
  const [theme, setTheme] = useState<ThemeMode>(initialTheme);
  const [activeView, setActiveView] = useState<AppView>('simulator');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [launchModalOpen, setLaunchModalOpen] = useState(false);

  const [meta, setMeta] = useState<MetaResponse | null>(null);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [simulations, setSimulations] = useState<SimulationRecord[]>([]);
  const [approvedParams, setApprovedParams] = useState<ParameterSet[]>([]);
  const [activeSimId, setActiveSimId] = useState<string | null>(null);

  const [statsState, setStatsState] = useState<{ simId: string; data: SimulationStats } | null>(null);
  const [simLoading, setSimLoading] = useState(false);
  const [yearIndex, setYearIndex] = useState(0);
  const [frameCache, setFrameCache] = useState<Map<string, YearFrame>>(new Map());
  const [cover, setCover] = useState<CoverLayerDecoded | null>(null);
  const [elevation, setElevation] = useState<ElevationLayerDecoded | null>(null);
  const [observations, setObservations] = useState<ObservationLayer | null>(null);

  const [dualMode, setDualMode] = useState(false);
  const [sidebarHidden, setSidebarHidden] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState<number>(initialSidebarWidth);
  const [resizingSidebar, setResizingSidebar] = useState(false);
  const [activeTab, setActiveTab] = useState<SidebarTab>('overview');

  const [paneA, setPaneA] = useState<MapPaneConfig>({
    mode: 'Y',
    showSim: true,
    showNests: true,
    showOcc: true,
    filter: 'none',
    opacity: 80,
  });
  const [paneB, setPaneB] = useState<MapPaneConfig>({
    mode: 'N',
    showSim: true,
    showNests: false,
    showOcc: true,
    filter: 'forest',
    opacity: 80,
  });

  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);

  const [playing, setPlaying] = useState(false);
  const [playSpeedMs, setPlaySpeedMs] = useState(600);

  const [selectedCountries, setSelectedCountries] = useState<string[]>(['FRA', 'ESP', 'DEU', 'ITA', 'POL']);
  const [selectedCell, setSelectedCell] = useState<[number, number] | null>(null);
  const [cellInfo, setCellInfo] = useState<CellInspection | null>(null);
  const [cellLoading, setCellLoading] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const loadBootstrap = useCallback(async () => {
    const [m, sims, params, elev, obs] = await Promise.all([
      apiClient.getMeta(),
      apiClient.listSimulations(),
      apiClient.listApprovedParams(),
      apiClient.getElevationLayer(),
      apiClient.getObservations(),
    ]);
    setMeta(m);
    setBootstrapError(null);
    setSimulations(sims);
    setApprovedParams(params);
    setElevation(elev);
    setObservations(obs);
    setActiveSimId((prev) => {
      if (prev && sims.some((s) => s.id === prev && s.status === 'done')) return prev;
      const firstDone = sims.find((s) => s.status === 'done');
      return firstDone ? firstDone.id : null;
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    let retryTimer: number | null = null;

    const attempt = async () => {
      try {
        await loadBootstrap();
      } catch (err) {
        if (cancelled) return;
        setBootstrapError(err instanceof Error ? err.message : 'Brak połączenia z backendem.');
        retryTimer = window.setTimeout(attempt, 1200);
      }
    };

    attempt();
    return () => {
      cancelled = true;
      if (retryTimer !== null) window.clearTimeout(retryTimer);
    };
  }, [loadBootstrap]);

  const runningJobs = useMemo(
    () => simulations.filter((s) => s.status === 'queued' || s.status === 'running'),
    [simulations]
  );

  // Poll simulations whenever jobs run in background OR the drawer is open
  useEffect(() => {
    if (runningJobs.length === 0 && !drawerOpen) return;
    const timer = window.setInterval(async () => {
      try {
        const sims = await apiClient.listSimulations();
        setSimulations((prev) => {
          const same =
            prev.length === sims.length &&
            prev.every(
              (p, i) =>
                p.id === sims[i].id &&
                p.status === sims[i].status &&
                p.progress_pct === sims[i].progress_pct &&
                p.current_year === sims[i].current_year
            );
          return same ? prev : sims;
        });
      } catch (e) {
        console.error(e);
      }
    }, 1500);
    return () => window.clearInterval(timer);
  }, [runningJobs.length, drawerOpen]);

  const activeSim = useMemo(
    () => simulations.find((s) => s.id === activeSimId) ?? null,
    [simulations, activeSimId]
  );

  const stats = statsState && statsState.simId === activeSimId ? statsState.data : null;

  useEffect(() => {
    if (!activeSimId) {
      setStatsState(null);
      setSimLoading(false);
      return;
    }
    let aborted = false;
    setPlaying(false);
    setSelectedCell(null);
    setCellInfo(null);
    setSimLoading(true);
    apiClient
      .getSimulationStats(activeSimId)
      .then((st) => {
        if (aborted) return;
        setStatsState({ simId: activeSimId, data: st });
        setYearIndex(Math.max(0, st.years.length - 1));
        const available = Object.keys(st.countries);
        const defaults = ['FRA', 'ESP', 'DEU', 'ITA', 'POL'].filter((c) => available.includes(c));
        setSelectedCountries(defaults.length ? defaults : available.slice(0, 5));
      })
      .catch(console.error)
      .finally(() => {
        if (!aborted) setSimLoading(false);
      });
    return () => {
      aborted = true;
    };
  }, [activeSimId]);

  const safeYearIndex = stats && stats.years.length > 0 ? Math.min(yearIndex, stats.years.length - 1) : 0;
  const currentYear = stats?.years[safeYearIndex] ?? activeSim?.start_year ?? 2004;

  const frameCacheRef = useRef(frameCache);
  frameCacheRef.current = frameCache;
  const lastFrameRef = useRef<{ simId: string; frame: YearFrame } | null>(null);
  const inflightFramesRef = useRef<Set<string>>(new Set());

  const prefetchFrame = useCallback((simId: string, yr: number) => {
    const cacheKey = `${simId}:${yr}`;
    if (frameCacheRef.current.has(cacheKey) || inflightFramesRef.current.has(cacheKey)) return;
    inflightFramesRef.current.add(cacheKey);
    apiClient
      .getSimulationFrame(simId, yr)
      .then((f) => {
        setFrameCache((prev) => {
          if (prev.has(cacheKey)) return prev;
          const next = new Map(prev);
          if (next.size > 120) {
            const firstKey = next.keys().next().value;
            if (firstKey !== undefined) next.delete(firstKey);
          }
          next.set(cacheKey, f);
          return next;
        });
      })
      .catch(console.error)
      .finally(() => {
        inflightFramesRef.current.delete(cacheKey);
      });
  }, []);

  useEffect(() => {
    if (!activeSimId || !stats) return;
    const yr = stats.years[safeYearIndex];
    if (yr === undefined) return;
    let aborted = false;

    apiClient
      .getCoverLayer(yr)
      .then((c) => {
        if (!aborted) setCover((prev) => (prev === c ? prev : c));
      })
      .catch(console.error);

    prefetchFrame(activeSimId, yr);

    // Prefetch next 2 years in background for flicker-free timeline stepping & playback
    const nYears = stats.years.length;
    if (nYears > 1) {
      const next1 = stats.years[(safeYearIndex + 1) % nYears];
      const next2 = stats.years[(safeYearIndex + 2) % nYears];
      if (next1 !== undefined) prefetchFrame(activeSimId, next1);
      if (next2 !== undefined) prefetchFrame(activeSimId, next2);
    }

    return () => {
      aborted = true;
    };
  }, [activeSimId, stats, safeYearIndex, prefetchFrame]);

  useEffect(() => {
    if (!playing || !stats || stats.years.length === 0) return;
    const timer = window.setInterval(() => {
      setYearIndex((prev) => (prev + 1) % stats.years.length);
    }, playSpeedMs);
    return () => window.clearInterval(timer);
  }, [playing, playSpeedMs, stats]);

  useEffect(() => {
    if (!activeSimId || !selectedCell) return;
    let aborted = false;
    setCellLoading(true);
    apiClient
      .inspectCell(activeSimId, selectedCell[0], selectedCell[1], currentYear)
      .then((info) => {
        if (!aborted) setCellInfo(info);
      })
      .catch(console.error)
      .finally(() => {
        if (!aborted) setCellLoading(false);
      });
    return () => {
      aborted = true;
    };
  }, [activeSimId, selectedCell, currentYear]);

  const clampOffsets = (z: number, ox: number, oy: number) => ({
    x: Math.max(CANVAS_W * (1 - z), Math.min(0, ox)),
    y: Math.max(CANVAS_H * (1 - z), Math.min(0, oy)),
  });

  const handleZoomBy = (factor: number, normX = 0.5, normY = 0.5) => {
    const nextZ = Math.max(1, Math.min(12, zoom * factor));
    const px = normX * CANVAS_W;
    const py = normY * CANVAS_H;
    const ox = px - ((px - offsetX) * nextZ) / zoom;
    const oy = py - ((py - offsetY) * nextZ) / zoom;
    const clamped = clampOffsets(nextZ, ox, oy);
    setZoom(nextZ);
    setOffsetX(clamped.x);
    setOffsetY(clamped.y);
  };

  const handlePan = (dx: number, dy: number) => {
    const clamped = clampOffsets(zoom, offsetX + dx, offsetY + dy);
    setOffsetX(clamped.x);
    setOffsetY(clamped.y);
  };

  const handleResetView = () => {
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
  };

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_WIDTH_KEY, String(sidebarWidth));
    } catch {
      // ignore
    }
  }, [sidebarWidth]);

  const handleStartSidebarResize = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = sidebarWidth;
    setResizingSidebar(true);
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';

    const onMove = (ev: PointerEvent) => {
      const delta = startX - ev.clientX;
      const maxAllowed = Math.max(360, Math.min(860, window.innerWidth - 360));
      const next = Math.max(320, Math.min(maxAllowed, Math.round(startWidth + delta)));
      setSidebarWidth(next);
    };

    const onUp = () => {
      setResizingSidebar(false);
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const handleOpenNewSim = async () => {
    try {
      const p = await apiClient.listApprovedParams();
      setApprovedParams(p);
    } catch (e) {
      console.error(e);
    }
    setLaunchModalOpen(true);
  };

  const handleDeleteSim = async (simId: string) => {
    await apiClient.deleteSimulation(simId);
    const updated = await apiClient.listSimulations();
    setSimulations(updated);
    if (activeSimId === simId) {
      const nextDone = updated.find((s) => s.status === 'done');
      setActiveSimId(nextDone ? nextDone.id : null);
    }
  };

  const handleRecreateSim = async (simId: string) => {
    await apiClient.recreateSimulation(simId);
    const updated = await apiClient.listSimulations();
    setSimulations(updated);
  };

  const exactFrame = activeSimId ? frameCache.get(`${activeSimId}:${currentYear}`) ?? null : null;
  if (exactFrame && activeSimId) {
    lastFrameRef.current = { simId: activeSimId, frame: exactFrame };
  }
  const currentFrame =
    exactFrame ?? (activeSimId && lastFrameRef.current?.simId === activeSimId ? lastFrameRef.current.frame : null);

  return (
    <div className="app-shell">
      <Topbar
        activeView={activeView}
        onChangeView={setActiveView}
        activeSim={activeSim}
        runningCount={runningJobs.length}
        onOpenDrawer={() => {
          if (!meta) {
            loadBootstrap().catch(console.error);
          } else {
            apiClient.listSimulations().then(setSimulations).catch(console.error);
          }
          setDrawerOpen(true);
        }}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />

      {activeView === 'guide' && <UserGuideView />}
      {activeView === 'technical' && <TechnicalDocsView />}

      {activeView === 'simulator' &&
        (!meta ? (
          <main className="empty-state">
            <h2>Łączenie z serwerem symulacji...</h2>
            <p>
              {bootstrapError
                ? `Serwer jeszcze się uruchamia lub chwilowo nie odpowiada (${bootstrapError}). Ponawianie połączenia odbywa się automatycznie.`
                : 'Wczytywanie warstw środowiskowych i listy symulacji z bazy danych.'}
            </p>
            <button type="button" className="btn btn-primary" onClick={() => loadBootstrap().catch(console.error)}>
              Spróbuj ponownie teraz
            </button>
          </main>
        ) : !activeSim ? (
          <main className="empty-state">
            <h2>Brak wybranej symulacji</h2>
            <p>
              Otwórz panel symulacji w prawym górnym rogu, aby wybrać gotowy przebieg lub uruchomić nową symulację w tle.
            </p>
            <button type="button" className="btn btn-primary" onClick={() => setDrawerOpen(true)}>
              Otwórz panel symulacji
            </button>
          </main>
        ) : !stats ? (
          <main className="empty-state">
            <h2>Wczytywanie symulacji...</h2>
            <p>
              {simLoading
                ? `Pobieranie statystyk i klatek dla przebiegu „${activeSim.name}”.`
                : `Przygotowywanie widoku dla przebiegu „${activeSim.name}”.`}
            </p>
          </main>
        ) : (
          <main
            className={`workspace ${sidebarHidden ? 'sidebar-hidden' : ''}`}
            style={{
              gridTemplateColumns: sidebarHidden ? 'minmax(0, 1fr)' : `minmax(0, 1fr) 6px ${sidebarWidth}px`,
            }}
          >
            <section className="map-column">
              <MapToolbar
                dualMode={dualMode}
                onChangeDualMode={setDualMode}
                sidebarHidden={sidebarHidden}
                onToggleSidebar={() => setSidebarHidden((v) => !v)}
                zoom={zoom}
                onZoomIn={() => handleZoomBy(1.3)}
                onZoomOut={() => handleZoomBy(1 / 1.3)}
                onResetZoom={handleResetView}
              />

              <div className={`maps-grid ${dualMode ? 'dual' : ''}`}>
                <MapPane
                  label="Mapa A"
                  theme={theme}
                  config={paneA}
                  onConfigChange={setPaneA}
                  grid={meta.grid}
                  year={currentYear}
                  frame={currentFrame}
                  cover={cover}
                  elevation={elevation}
                  observations={observations}
                  zoom={zoom}
                  offsetX={offsetX}
                  offsetY={offsetY}
                  selectedCell={selectedCell}
                  onPan={handlePan}
                  onWheelZoom={(dy, nx, ny) => handleZoomBy(dy < 0 ? 1.2 : 1 / 1.2, nx, ny)}
                  onSelectCell={(x, y) => {
                    setSelectedCell([x, y]);
                    setActiveTab('cell');
                    setSidebarHidden(false);
                  }}
                />
                {dualMode && (
                  <MapPane
                    label="Mapa B"
                    theme={theme}
                    config={paneB}
                    onConfigChange={setPaneB}
                    grid={meta.grid}
                    year={currentYear}
                    frame={currentFrame}
                    cover={cover}
                    elevation={elevation}
                    observations={observations}
                    zoom={zoom}
                    offsetX={offsetX}
                    offsetY={offsetY}
                    selectedCell={selectedCell}
                    onPan={handlePan}
                    onWheelZoom={(dy, nx, ny) => handleZoomBy(dy < 0 ? 1.2 : 1 / 1.2, nx, ny)}
                    onSelectCell={(x, y) => {
                      setSelectedCell([x, y]);
                      setActiveTab('cell');
                      setSidebarHidden(false);
                    }}
                  />
                )}
              </div>

              <TimelinePlayer
                years={stats.years}
                yearIndex={safeYearIndex}
                onChangeYearIndex={setYearIndex}
                playing={playing}
                onTogglePlay={() => setPlaying((p) => !p)}
                playSpeedMs={playSpeedMs}
                onChangeSpeed={setPlaySpeedMs}
              />
            </section>

            {!sidebarHidden && (
              <>
                <div
                  className={`sidebar-resizer ${resizingSidebar ? 'dragging' : ''}`}
                  role="separator"
                  aria-orientation="vertical"
                  aria-label="Zmień szerokość panelu bocznego"
                  title="Przeciągnij, aby zmienić szerokość panelu bocznego (dwuklik resetuje)"
                  onPointerDown={handleStartSidebarResize}
                  onDoubleClick={() => setSidebarWidth(DEFAULT_SIDEBAR_WIDTH)}
                />
                <SidebarPanel
                  simulation={activeSim}
                  stats={stats}
                  observations={observations}
                  yearIndex={safeYearIndex}
                  currentYear={currentYear}
                  theme={theme}
                  activeTab={activeTab}
                  onChangeTab={setActiveTab}
                  selectedCountries={selectedCountries}
                  onChangeSelectedCountries={setSelectedCountries}
                  selectedCell={selectedCell}
                  cellInfo={cellInfo}
                  cellLoading={cellLoading}
                />
              </>
            )}
          </main>
        ))}

      {drawerOpen && (
        <SimulationDrawer
          simulations={simulations}
          activeSimId={activeSimId}
          onSelectSim={(id) => {
            if (!meta) loadBootstrap().catch(console.error);
            setActiveSimId(id);
            setActiveView('simulator');
          }}
          onDeleteSim={handleDeleteSim}
          onRecreateSim={handleRecreateSim}
          onOpenNewSim={handleOpenNewSim}
          onClose={() => setDrawerOpen(false)}
        />
      )}

      {launchModalOpen && (
        <LaunchSimModal
          approvedParams={approvedParams}
          meta={meta}
          onClose={() => setLaunchModalOpen(false)}
          onLaunched={(sim) => {
            setSimulations((prev) => [sim, ...prev]);
            setDrawerOpen(true);
          }}
        />
      )}
    </div>
  );
};
