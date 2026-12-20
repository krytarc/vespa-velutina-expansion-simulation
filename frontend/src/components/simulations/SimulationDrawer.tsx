import React, { useState } from 'react';
import { apiClient } from '../../api/client';
import type { GpLaunchResponse, SimulationRecord } from '../../types/simulator';
import { formatInt } from '../../utils/format';

const DEFAULT_SIM_ID = 'sim_default_2004_2035';

interface Props {
  simulations: SimulationRecord[];
  activeSimId: string | null;
  onSelectSim: (simId: string) => void;
  onDeleteSim: (simId: string) => Promise<void>;
  onRecreateSim: (simId: string) => Promise<void>;
  onOpenNewSim: () => void;
  onClose: () => void;
}

export const SimulationDrawer: React.FC<Props> = ({
  simulations,
  activeSimId,
  onSelectSim,
  onDeleteSim,
  onRecreateSim,
  onOpenNewSim,
  onClose,
}) => {
  const [gpBusy, setGpBusy] = useState(false);
  const [gpResult, setGpResult] = useState<GpLaunchResponse | null>(null);
  const [gpError, setGpError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [recreatingId, setRecreatingId] = useState<string | null>(null);

  const running = simulations.filter((s) => s.status === 'queued' || s.status === 'running');
  const completed = simulations.filter((s) => s.status === 'done');
  const failed = simulations.filter((s) => s.status === 'failed');
  const deleted = simulations.filter((s) => s.status === 'deleted');

  const handleOpenGp = async () => {
    setGpBusy(true);
    setGpError(null);
    setGpResult(null);

    // Open tab synchronously inside click gesture so popup blockers never block it
    const popup = window.open('', '_blank');
    if (popup) {
      popup.document.write(
        '<!doctype html><html lang="pl"><head><meta charset="utf-8"><title>VESPA: Uruchamianie panelu kalibracji...</title>' +
          '<style>body{margin:0;height:100vh;display:grid;place-items:center;background:#091116;color:#e6eef2;font-family:system-ui,sans-serif}' +
          '.box{text-align:center;max-width:420px;padding:24px}.sub{color:#8fa3af;font-size:14px;margin-top:8px}</style></head>' +
          '<body><div class="box"><h2>Uruchamianie panelu kalibracji (GP)...</h2><p class="sub">Za chwilę strona przekieruje automatycznie.</p></div></body></html>'
      );
      popup.document.close();
    }

    try {
      const res = await apiClient.launchGpPanel();
      if (res.url) {
        const targetUrl = res.url.startsWith('/') ? `${window.location.origin}${res.url}` : res.url;
        if (popup && !popup.closed) {
          popup.location.href = targetUrl;
        } else {
          window.open(targetUrl, '_blank', 'noopener,noreferrer');
        }
      } else {
        if (popup && !popup.closed) popup.close();
        setGpResult(res);
      }
    } catch (err) {
      if (popup && !popup.closed) popup.close();
      setGpError(err instanceof Error ? err.message : 'Nie udało się uruchomić panelu kalibracji.');
    } finally {
      setGpBusy(false);
    }
  };

  const handleDelete = async (e: React.MouseEvent, simId: string) => {
    e.stopPropagation();
    setDeletingId(simId);
    try {
      await onDeleteSim(simId);
    } finally {
      setDeletingId(null);
    }
  };

  const handleRecreate = async (simId: string) => {
    setRecreatingId(simId);
    try {
      await onRecreateSim(simId);
    } finally {
      setRecreatingId(null);
    }
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()} aria-label="Panel symulacji">
        <div className="drawer-head">
          <h2>Symulacje i kalibracja</h2>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Zamknij
          </button>
        </div>

        <div className="drawer-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              onClose();
              onOpenNewSim();
            }}
          >
            + Nowa symulacja
          </button>
          <button type="button" className="btn btn-warm" onClick={handleOpenGp} disabled={gpBusy}>
            {gpBusy ? 'Uruchamianie...' : 'Panel kalibracji (GP)'}
          </button>
        </div>

        {gpError && (
          <div className="gp-notice">
            <span style={{ color: 'var(--accent-danger)' }}>{gpError}</span>
          </div>
        )}

        {gpResult && (
          <div className="gp-notice">
            <span>{gpResult.message}</span>
            {gpResult.cli_command && <code>{gpResult.cli_command}</code>}
            <a href={gpResult.url} target="_blank" rel="noreferrer" style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>
              Otwórz {gpResult.url}
            </a>
          </div>
        )}

        <div className="drawer-body">
          {running.length > 0 && (
            <section>
              <h3 className="drawer-section-title">Liczone w tle ({running.length})</h3>
              <div className="sim-list">
                {running.map((job) => (
                  <div key={job.id} className="sim-item">
                    <div className="sim-item-top">
                      <span className="sim-item-title">{job.name}</span>
                      <span className="status-chip status-running">
                        {job.status === 'queued' ? 'W kolejce' : `${job.progress_pct.toFixed(0)}%`}
                      </span>
                    </div>
                    <div className="sim-item-meta">
                      <span>
                        Zakres: {job.start_year} do {job.end_year}
                      </span>
                      <span>
                        Bieżący rok: <b>{job.current_year ?? job.start_year}</b>
                      </span>
                      <span>Seed: {job.seed}</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill" style={{ width: `${Math.max(4, job.progress_pct)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section>
            <h3 className="drawer-section-title">Gotowe symulacje ({completed.length})</h3>
            {completed.length === 0 ? (
              <p className="hint">Brak ukończonych symulacji. Zleć pierwszą przyciskiem powyżej.</p>
            ) : (
              <div className="sim-list">
                {completed.map((sim) => {
                  const selected = sim.id === activeSimId;
                  return (
                    <div
                      key={sim.id}
                      className={`sim-item clickable ${selected ? 'selected' : ''}`}
                      onClick={() => {
                        onSelectSim(sim.id);
                        onClose();
                      }}
                    >
                      <div className="sim-item-top">
                        <span className="sim-item-title">{sim.name}</span>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          {selected && <span className="status-chip status-done">Aktywna</span>}
                          {sim.id === DEFAULT_SIM_ID ? (
                            <span className="status-chip" title="Domyślna symulacja jest chroniona przed usunięciem">
                              Domyślna
                            </span>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-danger-ghost"
                              disabled={deletingId === sim.id}
                              onClick={(e) => handleDelete(e, sim.id)}
                              title="Usuń wyniki symulacji (z zachowaniem parametrów do odtworzenia)"
                            >
                              Usuń
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="sim-item-meta">
                        <span>
                          Lata: {sim.start_year}..{sim.end_year}
                        </span>
                        {sim.summary && (
                          <>
                            <span>Kolonie N: {formatInt(sim.summary.final_N)}</span>
                            <span>Państwa: {sim.summary.countries_colonized}</span>
                          </>
                        )}
                        <span>Seed: {sim.seed}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {failed.length > 0 && (
            <section>
              <h3 className="drawer-section-title">Zakończone błędem ({failed.length})</h3>
              <div className="sim-list">
                {failed.map((sim) => (
                  <div key={sim.id} className="sim-item">
                    <div className="sim-item-top">
                      <span className="sim-item-title">{sim.name}</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className="status-chip status-failed">Błąd</span>
                        <button
                          type="button"
                          className="btn btn-danger-ghost"
                          onClick={(e) => handleDelete(e, sim.id)}
                        >
                          Usuń
                        </button>
                      </div>
                    </div>
                    {sim.error_message && (
                      <small style={{ color: 'var(--accent-danger)' }}>{sim.error_message.slice(0, 180)}</small>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
          {deleted.length > 0 && (
            <section>
              <h3 className="drawer-section-title">Usunięte (zachowane parametry: {deleted.length})</h3>
              <div className="sim-list">
                {deleted.map((sim) => {
                  const origin = sim.initial_colonies[0]?.cell;
                  return (
                    <div key={sim.id} className="sim-item">
                      <div className="sim-item-top">
                        <span className="sim-item-title">{sim.name}</span>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          disabled={recreatingId === sim.id}
                          onClick={() => handleRecreate(sim.id)}
                          title="Uruchom ponownie z zachowanymi parametrami i ziarnem losowym"
                        >
                          {recreatingId === sim.id ? 'Odtwarzanie...' : 'Odtwórz'}
                        </button>
                      </div>
                      <div className="sim-item-meta">
                        <span>
                          Lata: {sim.start_year}..{sim.end_year}
                        </span>
                        <span>Seed: {sim.seed}</span>
                        {origin && (
                          <span>
                            Start: ({origin[0]}, {origin[1]})
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </aside>
    </div>
  );
};
