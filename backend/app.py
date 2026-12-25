"""FastAPI REST API serving environmental layers, GP parameter sets, and async C11 simulations."""

from __future__ import annotations

import base64
import os
import socket
import subprocess
import sys
import time
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

import numpy as np
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from vespa_sim import (
    COVER_KEYS,
    DEFAULT_CLEAN_DB,
    DEFAULT_ORIGIN,
    DEFAULT_PARAM_ID,
    DEFAULT_RESULTS_DB,
    DEFAULT_SIM_ID,
)
from vespa_sim.clean_db import CleanDatabase
from vespa_sim.results_db import ResultsDatabase
from vespa_sim.seed_defaults import DEFAULT_MODEL_PARAMS, seed_default_data

from .worker import SimulationWorker

CLEAN_DB_PATH = Path(os.environ.get("VESPA_CLEAN_DB", str(DEFAULT_CLEAN_DB)))
RESULTS_DB_PATH = Path(os.environ.get("VESPA_RESULTS_DB", str(DEFAULT_RESULTS_DB)))
GP_UI_PORT = int(os.environ.get("VESPA_GP_PORT", "8501"))
GP_UI_URL = os.environ.get("VESPA_GP_URL", f"http://localhost:{GP_UI_PORT}")


def _is_port_open(host: str, port: int, timeout: float = 0.5) -> bool:
    try:
        with socket.create_connection((host, port), timeout=timeout):
            return True
    except OSError:
        return False


def _gp_host_running() -> bool:
    """True when native GP Streamlit is already running on the host machine."""
    if Path("/.dockerenv").exists():
        return _is_port_open("host.docker.internal", GP_UI_PORT, timeout=0.35)
    return _is_port_open("127.0.0.1", GP_UI_PORT, timeout=0.35)


def _gp_local_running() -> bool:
    """True when GP Streamlit is running inside the current process namespace (container or host)."""
    return _is_port_open("127.0.0.1", GP_UI_PORT, timeout=0.35)


def _gp_reachable() -> bool:
    return _gp_host_running() or _gp_local_running()


def _spawn_gp_streamlit(in_docker: bool) -> subprocess.Popen | None:
    gp_script = Path(__file__).resolve().parents[1] / "genetic" / "ui" / "app.py"
    if not gp_script.is_file():
        return None
    cmd = [
        sys.executable,
        "-m",
        "streamlit",
        "run",
        str(gp_script),
        "--server.port",
        str(GP_UI_PORT),
        "--server.headless",
        "true",
        "--browser.gatherUsageStats",
        "false",
    ]
    if in_docker:
        cmd.extend([
            "--server.address",
            "0.0.0.0",
            "--server.baseUrlPath",
            "/gp",
            "--server.enableCORS",
            "false",
            "--server.enableXsrfProtection",
            "false",
        ])
    return subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


class InitialColonyIn(BaseModel):
    cell: tuple[int, int] = DEFAULT_ORIGIN
    count: int = Field(default=1, ge=1, le=1000)


class LaunchSimulationRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=160)
    param_set_id: str
    start_year: int = Field(default=2004, ge=2004, le=2034)
    end_year: int = Field(default=2035, ge=2005, le=2035)
    seed: int = Field(default=20261026, ge=0, le=2_147_483_647)
    dispersal_trials_per_source: int | None = Field(default=None, ge=50, le=3000)
    initial_colonies: list[InitialColonyIn] = Field(
        default_factory=lambda: [InitialColonyIn(cell=DEFAULT_ORIGIN, count=1)],
        min_length=1,
        max_length=50,
    )


class ToggleParamAllowedRequest(BaseModel):
    allowed_for_simulation: bool


class AppState:
    clean_db: CleanDatabase
    results_db: ResultsDatabase
    worker: SimulationWorker
    cover_payload_cache: dict[int, dict[str, Any]]
    elevation_payload: dict[str, Any] | None
    countries_payload: dict[str, Any] | None
    observations_payload: dict[str, Any] | None


state = AppState()


def create_app(
    clean_db_path: Path | None = None,
    results_db_path: Path | None = None,
    seed_on_startup: bool = True,
) -> FastAPI:
    cdb_path = clean_db_path or CLEAN_DB_PATH
    rdb_path = results_db_path or RESULTS_DB_PATH

    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        if seed_on_startup:
            seed_default_data(cdb_path, rdb_path, run_initial_sim=False)
        state.clean_db = CleanDatabase(cdb_path)
        state.results_db = ResultsDatabase(rdb_path)
        state.worker = SimulationWorker(state.clean_db, state.results_db, max_workers=2)
        if seed_on_startup:
            existing_default = state.results_db.get_simulation(DEFAULT_SIM_ID)
            if existing_default is None:
                state.results_db.create_simulation(
                    sim_id=DEFAULT_SIM_ID,
                    name="Default (2004-2035)",
                    param_set_id=DEFAULT_PARAM_ID,
                    params=DEFAULT_MODEL_PARAMS,
                    seed=20261026,
                    start_year=2004,
                    end_year=2035,
                    initial_colonies=[{"cell": list(DEFAULT_ORIGIN), "count": 1}],
                )
                state.worker.submit(DEFAULT_SIM_ID)
            elif existing_default["status"] in ("queued", "running", "failed"):
                state.worker.submit(DEFAULT_SIM_ID)
        state.cover_payload_cache = {}
        state.elevation_payload = None
        state.countries_payload = None
        state.observations_payload = None
        if seed_on_startup and Path("/.dockerenv").exists() and not _gp_reachable():
            _spawn_gp_streamlit(in_docker=True)
        yield
        state.worker.shutdown()

    app = FastAPI(
        title="VESPA Expansion Simulator API",
        version="0.2.0",
        lifespan=lifespan,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.get("/api/health")
    def health():
        return {"status": "ok", "clean_db": str(cdb_path), "results_db": str(rdb_path)}

    @app.get("/api/gp/status")
    def gp_status():
        in_docker = Path("/.dockerenv").exists()
        host_up = _gp_host_running()
        local_up = _gp_local_running()
        url = GP_UI_URL if host_up or not in_docker else "/gp/"
        return {
            "running": host_up or local_up,
            "url": url,
            "in_docker": in_docker,
            "cli_command": "uv run streamlit run genetic/ui/app.py",
        }

    @app.post("/api/gp/launch")
    def launch_gp_ui():
        in_docker = Path("/.dockerenv").exists()

        # Prefer an already-running native GP panel on the host if present
        if _gp_host_running():
            return {"status": "running", "url": GP_UI_URL, "message": "Panel kalibracji już działa."}

        # Otherwise check if our managed Streamlit instance is already up
        if _gp_local_running():
            return {
                "status": "running",
                "url": "/gp/" if in_docker else GP_UI_URL,
                "message": "Panel kalibracji już działa.",
            }

        target_url = "/gp/" if in_docker else GP_UI_URL
        health_url = f"http://127.0.0.1:{GP_UI_PORT}{'/gp' if in_docker else ''}/_stcore/health"
        try:
            proc = _spawn_gp_streamlit(in_docker=in_docker)
            if proc is None:
                raise HTTPException(status_code=500, detail="Nie znaleziono skryptu panelu GP (genetic/ui/app.py).")
            import urllib.request

            for _ in range(48):
                try:
                    with urllib.request.urlopen(health_url, timeout=0.5) as resp:
                        if resp.status == 200:
                            return {"status": "started", "url": target_url, "message": "Uruchomiono panel kalibracji."}
                except Exception:
                    pass
                time.sleep(0.25)
            return {
                "status": "starting",
                "url": target_url,
                "message": "Panel kalibracji uruchamia się w tle.",
            }
        except Exception as exc:
            raise HTTPException(status_code=500, detail=f"Nie udało się uruchomić panelu GP: {exc}") from exc

    @app.get("/api/meta")
    def get_meta():
        m = state.clean_db.meta
        return {
            "grid": {
                "crs": m.crs,
                "rows": m.rows,
                "cols": m.cols,
                "cell_km": m.cell_km,
                "origin": list(DEFAULT_ORIGIN),
            },
            "available_years": {
                "climate": state.clean_db.available_years("climate"),
                "landcover": state.clean_db.available_years("landcover"),
                "population": state.clean_db.available_years("population"),
            },
            "countries": state.clean_db.countries_lookup(),
        }

    # ---------- Parameter Sets ----------

    @app.get("/api/params")
    def list_params(only_allowed: bool = Query(default=True)):
        return {"items": state.results_db.list_parameter_sets(only_allowed=only_allowed)}

    @app.patch("/api/params/{param_id}")
    def update_param_allowed(param_id: str, body: ToggleParamAllowedRequest):
        updated = state.results_db.set_parameter_allowed(param_id, body.allowed_for_simulation)
        if updated is None:
            raise HTTPException(status_code=404, detail="Parameter set not found.")
        return updated

    # ---------- Simulations ----------

    @app.get("/api/simulations")
    def list_simulations():
        return {"items": state.results_db.list_simulations()}

    @app.post("/api/simulations", status_code=202)
    def launch_simulation(req: LaunchSimulationRequest):
        clean_name = req.name.strip()
        if not clean_name:
            raise HTTPException(status_code=400, detail="Nazwa symulacji nie może być pusta.")

        climate_years = state.clean_db.available_years("climate")
        min_year = min(climate_years) if climate_years else 2004
        max_year = max(climate_years) if climate_years else 2035
        if req.start_year < min_year or req.end_year > max_year:
            raise HTTPException(
                status_code=400,
                detail=f"Lata symulacji muszą mieścić się w zakresie {min_year}..{max_year}.",
            )
        if req.end_year <= req.start_year:
            raise HTTPException(
                status_code=400,
                detail="Rok końca musi być większy niż rok startu.",
            )

        meta = state.clean_db.meta
        active_mask = state.clean_db.active_mask(req.start_year)
        for ic in req.initial_colonies:
            cx, cy = ic.cell
            if not (0 <= cx < meta.cols and 0 <= cy < meta.rows):
                raise HTTPException(
                    status_code=400,
                    detail=f"Współrzędne startowe ({cx}, {cy}) wykraczają poza siatkę 0..{meta.cols - 1} x 0..{meta.rows - 1}.",
                )
            if not bool(active_mask[cy, cx]):
                raise HTTPException(
                    status_code=400,
                    detail=f"Komórka startowa ({cx}, {cy}) leży poza aktywnym obszarem lądowym z danymi środowiskowymi (np. na morzu).",
                )

        pset = state.results_db.get_parameter_set(req.param_set_id)
        if pset is None:
            raise HTTPException(status_code=404, detail="Nie znaleziono wybranego zestawu parametrów.")
        if not pset["allowed_for_simulation"]:
            raise HTTPException(status_code=403, detail="Wybrany zestaw parametrów nie jest dopuszczony do symulacji.")

        params = dict(pset["params"])
        if req.dispersal_trials_per_source is not None:
            params["dispersal_trials_per_source"] = int(req.dispersal_trials_per_source)

        sim = state.results_db.create_simulation(
            name=clean_name,
            param_set_id=pset["id"],
            params=params,
            seed=req.seed,
            start_year=req.start_year,
            end_year=req.end_year,
            initial_colonies=[{"cell": list(ic.cell), "count": ic.count} for ic in req.initial_colonies],
        )
        state.worker.submit(sim["id"])
        return sim

    @app.get("/api/simulations/{sim_id}")
    def get_simulation(sim_id: str):
        sim = state.results_db.get_simulation(sim_id)
        if sim is None:
            raise HTTPException(status_code=404, detail="Simulation not found.")
        return sim

    @app.delete("/api/simulations/{sim_id}")
    def delete_simulation(sim_id: str):
        if sim_id == DEFAULT_SIM_ID:
            raise HTTPException(
                status_code=403,
                detail="Domyślnej symulacji (Default) nie można usunąć.",
            )
        sim = state.results_db.get_simulation(sim_id)
        if sim is None or sim["status"] == "deleted":
            raise HTTPException(status_code=404, detail="Nie znaleziono symulacji.")
        if sim["status"] in ("queued", "running"):
            raise HTTPException(status_code=409, detail="Nie można usunąć symulacji w trakcie obliczeń.")
        state.results_db.delete_simulation(sim_id)
        return {"deleted": sim_id, "parameters_preserved": True}

    @app.post("/api/simulations/{sim_id}/recreate", status_code=202)
    def recreate_simulation(sim_id: str):
        sim = state.results_db.get_simulation(sim_id)
        if sim is None:
            raise HTTPException(status_code=404, detail="Nie znaleziono symulacji.")
        if sim["status"] != "deleted":
            raise HTTPException(status_code=409, detail="Odtworzyć można tylko usuniętą symulację.")
        requeued = state.results_db.recreate_simulation(sim_id)
        if requeued is None:
            raise HTTPException(status_code=409, detail="Nie udało się ponownie uruchomić symulacji.")
        state.worker.submit(sim_id)
        return requeued

    @app.get("/api/simulations/{sim_id}/stats")
    def get_simulation_stats(sim_id: str):
        sim = state.results_db.get_simulation(sim_id)
        if sim is None or sim["status"] == "deleted":
            raise HTTPException(status_code=404, detail="Simulation not found.")
        stats = state.results_db.get_simulation_stats(sim_id)
        if stats is None:
            raise HTTPException(status_code=404, detail="Simulation not found.")
        return stats

    @app.get("/api/simulations/{sim_id}/frames/{year}")
    def get_simulation_frame(sim_id: str, year: int):
        frame = state.results_db.get_simulation_frame(sim_id, year)
        if frame is None:
            raise HTTPException(status_code=404, detail=f"Frame for year {year} not found.")
        return frame

    @app.get("/api/simulations/{sim_id}/cell/{x}/{y}")
    def inspect_cell(sim_id: str, x: int, y: int, year: int = Query(default=2025)):
        meta = state.clean_db.meta
        if not (0 <= x < meta.cols and 0 <= y < meta.rows):
            raise HTTPException(status_code=400, detail="Cell coordinates out of bounds.")
        sim = state.results_db.get_simulation(sim_id)
        if sim is None:
            raise HTTPException(status_code=404, detail="Simulation not found.")

        elev = float(state.clean_db.elevation()[y, x])
        pop = float(state.clean_db.population(year)[y, x])
        lc = state.clean_db.landcover(year)
        cover_pct = {}
        for k in COVER_KEYS:
            v = float(lc[k][y, x])
            cover_pct[k] = round(v * 100.0, 1) if np.isfinite(v) else None

        cid = int(state.clean_db.countries_grid()[y, x])
        iso3 = state.clean_db.countries_lookup().get(cid) if cid > 0 else None

        sim_hist = state.results_db.get_cell_history(sim_id, x, y)

        # GBIF history for this cell
        obs_all = _get_observations_payload()
        gbif_hist: dict[int, dict[str, int]] = {}
        for yr_s, frame in obs_all["nests"]["by_year"].items():
            for gx, gy, cnt in frame["cells"]:
                if gx == x and gy == y:
                    gbif_hist.setdefault(int(yr_s), {"nests": 0, "occ": 0})["nests"] = cnt
        for yr_s, frame in obs_all["occurrences"]["by_year"].items():
            for gx, gy, cnt in frame["cells"]:
                if gx == x and gy == y:
                    gbif_hist.setdefault(int(yr_s), {"nests": 0, "occ": 0})["occ"] = cnt

        for row in sim_hist:
            g = gbif_hist.get(row["year"], {"nests": 0, "occ": 0})
            row["gbif_nests"] = g["nests"]
            row["gbif_occ"] = g["occ"]

        return {
            "x": x,
            "y": y,
            "year": year,
            "country": iso3,
            "elevation_m": round(elev, 1) if np.isfinite(elev) else None,
            "population": round(pop) if np.isfinite(pop) else None,
            "cover_pct": cover_pct,
            "history": sim_hist,
        }

    # ---------- Environmental & Observation Layers ----------

    @app.get("/api/layers/cover/{year}")
    def get_cover_layer(year: int):
        eff = state.clean_db.resolve_year("landcover", year)
        cached = state.cover_payload_cache.get(eff)
        if cached is not None:
            return cached

        lc = state.clean_db.landcover(eff)
        rows, cols = state.clean_db.meta.rows, state.clean_db.meta.cols
        # Order: 0=city, 1=agriculture, 2=forest, 3=other, 4=water (matching frontend palette)
        order = ("city", "agriculture", "forest", "other", "water")
        stack = np.stack([np.nan_to_num(lc[k], nan=-1.0) for k in order], axis=0)
        valid = np.isfinite(lc["city"])
        dom = np.argmax(stack, axis=0).astype(np.uint8)
        dom[~valid] = 3  # ocean/outside -> other/bg

        shares_b64 = {}
        for k in order:
            pct = np.clip(np.nan_to_num(lc[k], nan=0.0) * 100.0, 0.0, 100.0).astype(np.uint8)
            shares_b64[k] = base64.b64encode(pct.tobytes()).decode("ascii")

        payload = {
            "rows": rows,
            "cols": cols,
            "source_year": eff,
            "dominant": base64.b64encode(dom.tobytes()).decode("ascii"),
            "shares": shares_b64,
        }
        state.cover_payload_cache[eff] = payload
        return payload

    @app.get("/api/layers/elevation")
    def get_elevation_layer():
        if state.elevation_payload is None:
            el = state.clean_db.elevation()
            max_m = float(np.nanmax(el))
            norm = np.clip(np.nan_to_num(el, nan=0.0) / max(1.0, max_m) * 255.0, 0.0, 255.0).astype(np.uint8)
            state.elevation_payload = {
                "rows": el.shape[0],
                "cols": el.shape[1],
                "max_m": round(max_m, 1),
                "values": base64.b64encode(norm.tobytes()).decode("ascii"),
            }
        return state.elevation_payload

    @app.get("/api/layers/countries")
    def get_countries_layer():
        if state.countries_payload is None:
            cg = state.clean_db.countries_grid()
            lk = state.clean_db.countries_lookup()
            max_id = max(lk.keys()) if lk else 0
            codes = [""] + [lk.get(i, "") for i in range(1, max_id + 1)]
            state.countries_payload = {
                "rows": cg.shape[0],
                "cols": cg.shape[1],
                "codes": codes,
                "grid": base64.b64encode(cg.tobytes()).decode("ascii"),
            }
        return state.countries_payload

    def _get_observations_payload() -> dict[str, Any]:
        if state.observations_payload is None:
            nests = state.clean_db.load_observations("gbif_nests_fr")
            occ = state.clean_db.load_observations("gbif_occurrences")

            def pack(by_year: dict[int, list[tuple[int, int, int]]]) -> dict[str, Any]:
                out = {}
                for yr, pts in sorted(by_year.items()):
                    out[str(yr)] = {
                        "records": sum(c for _, _, c in pts),
                        "cells": [[x, y, c] for x, y, c in pts],
                    }
                return {"available_years": sorted(by_year.keys()), "by_year": out}

            state.observations_payload = {
                "nests": pack(nests),
                "occurrences": pack(occ),
            }
        return state.observations_payload

    @app.get("/api/layers/observations")
    def get_observations_layer():
        return _get_observations_payload()

    return app


app = create_app()
