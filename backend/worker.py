"""Background worker executing C11 Model 6 simulations asynchronously with live progress updates."""

from __future__ import annotations

import threading
import traceback
from concurrent.futures import ThreadPoolExecutor
from typing import Any

from vespa_sim.clean_db import CleanDatabase
from vespa_sim.model6 import run_model6
from vespa_sim.results_db import ResultsDatabase


class SimulationWorker:
    """Runs submitted simulations in background threads (C11 releases the GIL via ctypes)."""

    def __init__(self, clean_db: CleanDatabase, results_db: ResultsDatabase, max_workers: int = 2):
        self.clean_db = clean_db
        self.results_db = results_db
        self._executor = ThreadPoolExecutor(max_workers=max_workers, thread_name_prefix="vespa-sim")
        self._env_lock = threading.Lock()
        self._env_cache: dict[tuple[int, int], dict[str, Any]] = {}

    def _get_env(self, start_year: int, end_year: int) -> dict[str, Any]:
        key = (start_year, end_year)
        with self._env_lock:
            env = self._env_cache.get(key)
            if env is None:
                env = self.clean_db.load_environment_bundle(start_year, end_year)
                self._env_cache[key] = env
            return env

    def submit(self, sim_id: str) -> None:
        self._executor.submit(self._run_job, sim_id)

    def _run_job(self, sim_id: str) -> None:
        sim = self.results_db.get_simulation(sim_id)
        if sim is None:
            return
        try:
            self.results_db.update_simulation_progress(
                sim_id,
                status="running",
                progress_pct=1.0,
                current_year=sim["start_year"],
                mark_started=True,
            )
            env = self._get_env(sim["start_year"], sim["end_year"])

            def on_year(yr, pct, cells, ystat, crows):
                self.results_db.save_simulation_year(sim_id, yr, cells, ystat, crows)
                self.results_db.update_simulation_progress(
                    sim_id,
                    status="running",
                    progress_pct=min(99.0, pct),
                    current_year=yr,
                )

            res = run_model6(
                sim["params"],
                env,
                start_year=sim["start_year"],
                end_year=sim["end_year"],
                seed=sim["seed"],
                initial_colonies=sim["initial_colonies"],
                on_year_done=on_year,
            )
            last_yr = res.years[-1]
            last_st = res.year_stats[last_yr]
            summary = {
                "final_year": last_yr,
                "final_N": last_st["total_n"],
                "final_Y": last_st["total_y"],
                "countries_colonized": len(res.country_stats[last_yr]),
                "year_substitutions": env["year_substitutions"],
            }
            self.results_db.update_simulation_progress(
                sim_id,
                status="done",
                progress_pct=100.0,
                current_year=last_yr,
                summary=summary,
                mark_finished=True,
            )
        except Exception as exc:
            self.results_db.update_simulation_progress(
                sim_id,
                status="failed",
                progress_pct=0.0,
                error_message=f"{exc}\n{traceback.format_exc()[-600:]}",
                mark_finished=True,
            )

    def shutdown(self) -> None:
        self._executor.shutdown(wait=False)
