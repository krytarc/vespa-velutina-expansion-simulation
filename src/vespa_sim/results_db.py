"""Separate SQLite database for bred/approved GP parameter sets and simulation results."""

from __future__ import annotations

import datetime
import json
import sqlite3
import uuid
import zlib
from pathlib import Path
from typing import Any

from . import DEFAULT_RESULTS_DB


def _utc_now() -> str:
    return datetime.datetime.now(datetime.timezone.utc).isoformat()


class ResultsDatabase:
    """Manages data/vespa_results.sqlite: parameter_sets, simulations, frames, country stats."""

    def __init__(self, db_path: Path | str = DEFAULT_RESULTS_DB):
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_schema()

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.db_path, timeout=30.0)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode = WAL;")
        conn.execute("PRAGMA foreign_keys = ON;")
        return conn

    def _init_schema(self) -> None:
        with self._connect() as conn:
            conn.executescript("""
                CREATE TABLE IF NOT EXISTS parameter_sets (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    description TEXT NOT NULL DEFAULT '',
                    source TEXT NOT NULL DEFAULT 'gp',
                    gp_run_id TEXT,
                    fitness_score REAL,
                    params_json TEXT NOT NULL,
                    masks_json TEXT,
                    allowed_for_simulation INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS simulations (
                    id TEXT PRIMARY KEY,
                    name TEXT NOT NULL,
                    param_set_id TEXT,
                    params_json TEXT NOT NULL,
                    seed INTEGER NOT NULL,
                    start_year INTEGER NOT NULL,
                    end_year INTEGER NOT NULL,
                    initial_colonies_json TEXT NOT NULL,
                    status TEXT NOT NULL DEFAULT 'queued',
                    progress_pct REAL NOT NULL DEFAULT 0.0,
                    current_year INTEGER,
                    error_message TEXT,
                    summary_json TEXT,
                    created_at TEXT NOT NULL,
                    started_at TEXT,
                    finished_at TEXT,
                    FOREIGN KEY (param_set_id) REFERENCES parameter_sets(id) ON DELETE SET NULL
                );

                CREATE TABLE IF NOT EXISTS simulation_frames (
                    simulation_id TEXT NOT NULL,
                    year INTEGER NOT NULL,
                    cells_blob BLOB NOT NULL,
                    stats_json TEXT NOT NULL,
                    PRIMARY KEY (simulation_id, year),
                    FOREIGN KEY (simulation_id) REFERENCES simulations(id) ON DELETE CASCADE
                );

                CREATE TABLE IF NOT EXISTS simulation_country_stats (
                    simulation_id TEXT NOT NULL,
                    year INTEGER NOT NULL,
                    iso3 TEXT NOT NULL,
                    total_n INTEGER NOT NULL,
                    total_y INTEGER NOT NULL,
                    removed_est REAL NOT NULL,
                    cells_n INTEGER NOT NULL,
                    cells_y INTEGER NOT NULL,
                    PRIMARY KEY (simulation_id, year, iso3),
                    FOREIGN KEY (simulation_id) REFERENCES simulations(id) ON DELETE CASCADE
                );

                CREATE INDEX IF NOT EXISTS idx_sim_status ON simulations (status, created_at DESC);
                CREATE INDEX IF NOT EXISTS idx_params_allowed ON parameter_sets (allowed_for_simulation, created_at DESC);
            """)

    # ---------- Parameter Sets ----------

    def save_parameter_set(
        self,
        *,
        name: str,
        params: dict[str, Any],
        description: str = "",
        source: str = "gp",
        gp_run_id: str | None = None,
        fitness_score: float | None = None,
        masks: list[int] | None = None,
        allowed_for_simulation: bool = False,
        param_id: str | None = None,
    ) -> dict[str, Any]:
        pid = param_id or f"prm_{uuid.uuid4().hex[:10]}"
        now = _utc_now()
        with self._connect() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO parameter_sets
                    (id, name, description, source, gp_run_id, fitness_score,
                     params_json, masks_json, allowed_for_simulation, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    pid,
                    name,
                    description,
                    source,
                    gp_run_id,
                    fitness_score,
                    json.dumps(params, sort_keys=True),
                    json.dumps(masks) if masks is not None else None,
                    1 if allowed_for_simulation else 0,
                    now,
                ),
            )
        return self.get_parameter_set(pid)  # type: ignore[return-value]

    def set_parameter_allowed(self, param_id: str, allowed: bool) -> dict[str, Any] | None:
        with self._connect() as conn:
            conn.execute(
                "UPDATE parameter_sets SET allowed_for_simulation = ? WHERE id = ?",
                (1 if allowed else 0, param_id),
            )
        return self.get_parameter_set(param_id)

    def get_parameter_set(self, param_id: str) -> dict[str, Any] | None:
        with self._connect() as conn:
            row = conn.execute("SELECT * FROM parameter_sets WHERE id = ?", (param_id,)).fetchone()
        return self._row_to_param(row) if row else None

    def list_parameter_sets(self, *, only_allowed: bool = False) -> list[dict[str, Any]]:
        sql = "SELECT * FROM parameter_sets"
        if only_allowed:
            sql += " WHERE allowed_for_simulation = 1"
        sql += " ORDER BY created_at DESC"
        with self._connect() as conn:
            rows = conn.execute(sql).fetchall()
        return [self._row_to_param(r) for r in rows]

    @staticmethod
    def _row_to_param(row: sqlite3.Row) -> dict[str, Any]:
        return {
            "id": row["id"],
            "name": row["name"],
            "description": row["description"],
            "source": row["source"],
            "gp_run_id": row["gp_run_id"],
            "fitness_score": row["fitness_score"],
            "params": json.loads(row["params_json"]),
            "masks": json.loads(row["masks_json"]) if row["masks_json"] else None,
            "allowed_for_simulation": bool(row["allowed_for_simulation"]),
            "created_at": row["created_at"],
        }

    # ---------- Simulations ----------

    def create_simulation(
        self,
        *,
        name: str,
        param_set_id: str | None,
        params: dict[str, Any],
        seed: int,
        start_year: int,
        end_year: int,
        initial_colonies: list[dict[str, Any]],
        sim_id: str | None = None,
    ) -> dict[str, Any]:
        sid = sim_id or f"sim_{uuid.uuid4().hex[:10]}"
        now = _utc_now()
        with self._connect() as conn:
            conn.execute(
                """
                INSERT INTO simulations
                    (id, name, param_set_id, params_json, seed, start_year, end_year,
                     initial_colonies_json, status, progress_pct, current_year, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'queued', 0.0, ?, ?)
                """,
                (
                    sid,
                    name,
                    param_set_id,
                    json.dumps(params, sort_keys=True),
                    int(seed),
                    int(start_year),
                    int(end_year),
                    json.dumps(initial_colonies),
                    int(start_year),
                    now,
                ),
            )
        return self.get_simulation(sid)  # type: ignore[return-value]

    def update_simulation_progress(
        self,
        sim_id: str,
        *,
        status: str,
        progress_pct: float,
        current_year: int | None = None,
        error_message: str | None = None,
        summary: dict[str, Any] | None = None,
        mark_started: bool = False,
        mark_finished: bool = False,
    ) -> None:
        sets = ["status = ?", "progress_pct = ?"]
        args: list[Any] = [status, float(progress_pct)]
        if current_year is not None:
            sets.append("current_year = ?")
            args.append(int(current_year))
        if error_message is not None:
            sets.append("error_message = ?")
            args.append(error_message)
        if summary is not None:
            sets.append("summary_json = ?")
            args.append(json.dumps(summary))
        if mark_started:
            sets.append("started_at = ?")
            args.append(_utc_now())
        if mark_finished:
            sets.append("finished_at = ?")
            args.append(_utc_now())
        args.append(sim_id)
        with self._connect() as conn:
            conn.execute(f"UPDATE simulations SET {', '.join(sets)} WHERE id = ?", args)

    def save_simulation_year(
        self,
        sim_id: str,
        year: int,
        cells: list[list[int]],
        year_stats: dict[str, Any],
        country_rows: list[tuple[str, int, int, float, int, int]],
    ) -> None:
        blob = zlib.compress(json.dumps(cells, separators=(",", ":")).encode("utf-8"), level=6)
        with self._connect() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO simulation_frames (simulation_id, year, cells_blob, stats_json)
                VALUES (?, ?, ?, ?)
                """,
                (sim_id, int(year), blob, json.dumps(year_stats)),
            )
            conn.execute(
                "DELETE FROM simulation_country_stats WHERE simulation_id = ? AND year = ?",
                (sim_id, int(year)),
            )
            if country_rows:
                conn.executemany(
                    """
                    INSERT INTO simulation_country_stats
                        (simulation_id, year, iso3, total_n, total_y, removed_est, cells_n, cells_y)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    [
                        (sim_id, int(year), iso, int(tn), int(ty), float(rem), int(cn), int(cy))
                        for iso, tn, ty, rem, cn, cy in country_rows
                    ],
                )

    def get_simulation(self, sim_id: str) -> dict[str, Any] | None:
        with self._connect() as conn:
            row = conn.execute("SELECT * FROM simulations WHERE id = ?", (sim_id,)).fetchone()
        return self._row_to_sim(row) if row else None

    def list_simulations(self) -> list[dict[str, Any]]:
        with self._connect() as conn:
            rows = conn.execute("SELECT * FROM simulations ORDER BY created_at DESC").fetchall()
        return [self._row_to_sim(r) for r in rows]

    def delete_simulation(self, sim_id: str) -> bool:
        """Delete simulation frames/stats while preserving its parameters & config for recreation."""
        with self._connect() as conn:
            conn.execute("DELETE FROM simulation_frames WHERE simulation_id = ?", (sim_id,))
            conn.execute("DELETE FROM simulation_country_stats WHERE simulation_id = ?", (sim_id,))
            cur = conn.execute(
                """
                UPDATE simulations
                SET status = 'deleted',
                    progress_pct = 0.0,
                    current_year = start_year,
                    error_message = NULL,
                    summary_json = NULL,
                    finished_at = ?
                WHERE id = ?
                """,
                (_utc_now(), sim_id),
            )
        return cur.rowcount > 0

    def recreate_simulation(self, sim_id: str) -> dict[str, Any] | None:
        """Re-queue a previously deleted simulation using its preserved parameters and seed."""
        with self._connect() as conn:
            cur = conn.execute(
                """
                UPDATE simulations
                SET status = 'queued',
                    progress_pct = 0.0,
                    current_year = start_year,
                    error_message = NULL,
                    summary_json = NULL,
                    started_at = NULL,
                    finished_at = NULL
                WHERE id = ? AND status = 'deleted'
                """,
                (sim_id,),
            )
        if cur.rowcount == 0:
            return None
        return self.get_simulation(sim_id)

    def get_simulation_frame(self, sim_id: str, year: int) -> dict[str, Any] | None:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT cells_blob, stats_json FROM simulation_frames WHERE simulation_id = ? AND year = ?",
                (sim_id, int(year)),
            ).fetchone()
        if row is None:
            return None
        cells = json.loads(zlib.decompress(row["cells_blob"]).decode("utf-8"))
        return {
            "year": int(year),
            "cells": cells,
            "stats": json.loads(row["stats_json"]),
        }

    def get_simulation_stats(self, sim_id: str) -> dict[str, Any] | None:
        sim = self.get_simulation(sim_id)
        if sim is None:
            return None
        with self._connect() as conn:
            frame_rows = conn.execute(
                "SELECT year, stats_json FROM simulation_frames WHERE simulation_id = ? ORDER BY year",
                (sim_id,),
            ).fetchall()
            c_rows = conn.execute(
                "SELECT year, iso3, total_n, total_y, removed_est, cells_n, cells_y "
                "FROM simulation_country_stats WHERE simulation_id = ? ORDER BY year, iso3",
                (sim_id,),
            ).fetchall()

        years = [int(r["year"]) for r in frame_rows]
        year_to_idx = {y: i for i, y in enumerate(years)}
        eu = {
            "N": [],
            "Y": [],
            "removed": [],
            "removal_rate": [],
            "cells_N": [],
            "cells_Y": [],
            "mean_dispersal_km": [],
            "p95_range_km": [],
        }
        for r in frame_rows:
            st = json.loads(r["stats_json"])
            eu["N"].append(st.get("total_n", 0))
            eu["Y"].append(st.get("total_y", 0))
            eu["removed"].append(st.get("removed_est", 0.0))
            eu["removal_rate"].append(st.get("removal_rate", 0.0))
            eu["cells_N"].append(st.get("occupied_n", 0))
            eu["cells_Y"].append(st.get("occupied_y", 0))
            eu["mean_dispersal_km"].append(st.get("mean_dispersal_km", 0.0))
            eu["p95_range_km"].append(st.get("p95_range_km", 0.0))

        n_yrs = len(years)
        countries: dict[str, dict[str, list]] = {}
        for r in c_rows:
            iso = r["iso3"]
            idx = year_to_idx.get(int(r["year"]))
            if idx is None:
                continue
            entry = countries.get(iso)
            if entry is None:
                entry = {
                    "N": [0] * n_yrs,
                    "Y": [0] * n_yrs,
                    "removed": [0.0] * n_yrs,
                    "cells_N": [0] * n_yrs,
                    "cells_Y": [0] * n_yrs,
                }
                countries[iso] = entry
            entry["N"][idx] = int(r["total_n"])
            entry["Y"][idx] = int(r["total_y"])
            entry["removed"][idx] = round(float(r["removed_est"]), 2)
            entry["cells_N"][idx] = int(r["cells_n"])
            entry["cells_Y"][idx] = int(r["cells_y"])

        return {"years": years, "europe": eu, "countries": countries}

    def get_cell_history(self, sim_id: str, x: int, y: int) -> list[dict[str, Any]]:
        """Extract [year, N, Y, removed] for a single cell across all frames of a simulation."""
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT year, cells_blob, stats_json FROM simulation_frames WHERE simulation_id = ? ORDER BY year",
                (sim_id,),
            ).fetchall()
        history = []
        for r in rows:
            yr = int(r["year"])
            st = json.loads(r["stats_json"])
            rate = float(st.get("removal_rate", 0.0))
            cells = json.loads(zlib.decompress(r["cells_blob"]).decode("utf-8"))
            n_val = 0
            y_val = 0
            for cx, cy, cn, cy_det in cells:
                if cx == x and cy == y:
                    n_val = int(cn)
                    y_val = int(cy_det)
                    break
            history.append({
                "year": yr,
                "N": n_val,
                "Y": y_val,
                "removed": round(y_val * rate),
            })
        return history

    @staticmethod
    def _row_to_sim(row: sqlite3.Row) -> dict[str, Any]:
        return {
            "id": row["id"],
            "name": row["name"],
            "param_set_id": row["param_set_id"],
            "params": json.loads(row["params_json"]),
            "seed": int(row["seed"]),
            "start_year": int(row["start_year"]),
            "end_year": int(row["end_year"]),
            "initial_colonies": json.loads(row["initial_colonies_json"]),
            "status": row["status"],
            "progress_pct": float(row["progress_pct"]),
            "current_year": row["current_year"],
            "error_message": row["error_message"],
            "summary": json.loads(row["summary_json"]) if row["summary_json"] else None,
            "created_at": row["created_at"],
            "started_at": row["started_at"],
            "finished_at": row["finished_at"],
        }
