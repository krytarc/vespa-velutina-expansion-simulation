"""End-to-end test suite for C11 engine, SQLite databases, GP runner, and FastAPI backend."""

from __future__ import annotations

import copy
import time
from pathlib import Path

import numpy as np
import pytest
from fastapi.testclient import TestClient

from backend.app import create_app
from genetic import DEFAULT_CONFIG_PATH
from genetic.algorithm import run_genetic_breeding
from vespa_sim import DEFAULT_CLEAN_DB
from vespa_sim.c_engine import (
    box_sum_2d,
    bray_curtis,
    dispersion_stats,
    range_stats,
    scalar_similarity,
)
from vespa_sim.clean_db import CleanDatabase
from vespa_sim.fitness import RangeSpatialFitnessEvaluator
from vespa_sim.model6 import run_model6
from vespa_sim.results_db import ResultsDatabase
from vespa_sim.seed_defaults import CONFERENCE_MODEL6_PARAMS


def test_c_fitness_primitives_exact():
    grid = np.array(
        [
            [1.0, 0.0, 1.0, 0.0],
            [0.0, 1.0, 0.0, 0.0],
            [0.0, 0.0, 1.0, 1.0],
        ],
        dtype=np.float64,
    )
    bs = box_sum_2d(grid, 1)
    assert bs[1, 1] == pytest.approx(4.0)
    assert bs[0, 0] == pytest.approx(2.0)

    a = np.array([4.0, 2.0, 0.0, 2.0])
    b = np.array([4.0, 4.0, 2.0, 0.0])
    assert bray_curtis(a, b) == pytest.approx(1.0 - 6.0 / 18.0)
    assert scalar_similarity(100.0, 150.0) == pytest.approx(0.8)

    fill, spread = dispersion_stats(grid)
    assert 0.0 < fill < 1.0
    assert spread > 0.0

    xs = np.array([10.0, 12.0, 8.0, 10.0])
    ys = np.array([10.0, 10.0, 10.0, 13.0])
    rad, secs, sx, sy = range_stats(xs, ys, (10.0, 10.0), 0.95)
    assert rad > 0.0
    assert secs.shape == (8,)
    assert sx > 0.0 and sy > 0.0


def test_clean_db_and_c_model6_determinism():
    cdb = CleanDatabase(DEFAULT_CLEAN_DB)
    assert cdb.meta.rows == 546 and cdb.meta.cols == 706
    assert 2035 in cdb.available_years("climate")

    env = cdb.load_environment_bundle(2004, 2008)
    r1 = run_model6(CONFERENCE_MODEL6_PARAMS, env, start_year=2004, end_year=2008, seed=12345, dispersal_trials=200)
    r2 = run_model6(CONFERENCE_MODEL6_PARAMS, env, start_year=2004, end_year=2008, seed=12345, dispersal_trials=200)

    assert r1.years == [2004, 2005, 2006, 2007, 2008]
    assert r1.frames[2008] == r2.frames[2008]
    assert r1.year_stats[2008]["total_n"] > 0

    evaluator = RangeSpatialFitnessEvaluator(cdb, years=[2005, 2006, 2007, 2008])
    bd = evaluator.evaluate_replications([r1.frames], [1, 0, 0, 1, 0, 1, 1])
    assert 0.0 < bd.fitness <= 1.0


def test_mini_gp_breeding_and_promotion(tmp_path: Path):
    import json

    cfg = json.loads(DEFAULT_CONFIG_PATH.read_text(encoding="utf-8"))
    cfg["run_name"] = "pytest_mini_gp"
    cfg["simulation"]["end_year"] = 2006
    cfg["simulation"]["dispersal_trials_per_source"] = 100
    cfg["fitness"]["years"] = [2005, 2006]
    cfg["replication_seeds"] = [101]
    cfg["algorithm"]["population_size"] = 4
    cfg["algorithm"]["generations"] = 2
    cfg["algorithm"]["workers"] = 1

    run_dir = tmp_path / "run_01"
    summary = run_genetic_breeding(cfg, run_dir, clean_db_path=DEFAULT_CLEAN_DB)
    assert summary["generations_completed"] == 2
    assert (run_dir / "history.json").is_file()
    assert (run_dir / "best.json").is_file()

    best = json.loads((run_dir / "best.json").read_text(encoding="utf-8"))
    rdb = ResultsDatabase(tmp_path / "results.sqlite")
    saved = rdb.save_parameter_set(
        name="Promoted GP test",
        params=best["model_params"],
        gp_run_id="run_01",
        fitness_score=best["fitness"],
        allowed_for_simulation=True,
    )
    assert saved["allowed_for_simulation"] is True
    assert len(rdb.list_parameter_sets(only_allowed=True)) == 1


def test_fastapi_async_simulation_lifecycle(tmp_path: Path):
    rdb_path = tmp_path / "api_results.sqlite"
    rdb = ResultsDatabase(rdb_path)
    pset = rdb.save_parameter_set(
        param_id="prm_test",
        name="Test Preset",
        params=copy.deepcopy(CONFERENCE_MODEL6_PARAMS),
        allowed_for_simulation=True,
    )

    app = create_app(clean_db_path=DEFAULT_CLEAN_DB, results_db_path=rdb_path, seed_on_startup=False)
    with TestClient(app) as client:
        assert client.get("/api/health").status_code == 200
        assert len(client.get("/api/params?only_allowed=true").json()["items"]) == 1

        launch = client.post(
            "/api/simulations",
            json={
                "name": "API Async Run",
                "param_set_id": pset["id"],
                "start_year": 2004,
                "end_year": 2007,
                "seed": 777,
                "dispersal_trials_per_source": 150,
            },
        )
        assert launch.status_code == 202
        sim_id = launch.json()["id"]

        # Poll until background C11 simulation completes
        status = None
        for _ in range(60):
            r = client.get(f"/api/simulations/{sim_id}").json()
            status = r["status"]
            if status in ("done", "failed"):
                break
            time.sleep(0.25)
        assert status == "done"

        stats = client.get(f"/api/simulations/{sim_id}/stats")
        assert stats.status_code == 200
        assert stats.json()["years"] == [2004, 2005, 2006, 2007]

        frame = client.get(f"/api/simulations/{sim_id}/frames/2007")
        assert frame.status_code == 200
        assert len(frame.json()["cells"]) > 0

        cell = client.get(f"/api/simulations/{sim_id}/cell/275/328?year=2007")
        assert cell.status_code == 200
        assert cell.json()["country"] == "FRA"

        cover = client.get("/api/layers/cover/2007")
        assert cover.status_code == 200
        assert cover.json()["rows"] == 546

        # Strict range & coordinate validation (2004..2035 and active land cell)
        bad_start = client.post(
            "/api/simulations",
            json={
                "name": "Too early",
                "param_set_id": pset["id"],
                "start_year": 2003,
                "end_year": 2020,
            },
        )
        assert bad_start.status_code in (400, 422)

        bad_end = client.post(
            "/api/simulations",
            json={
                "name": "Too late",
                "param_set_id": pset["id"],
                "start_year": 2004,
                "end_year": 2036,
            },
        )
        assert bad_end.status_code in (400, 422)

        bad_order = client.post(
            "/api/simulations",
            json={
                "name": "Inverted years",
                "param_set_id": pset["id"],
                "start_year": 2020,
                "end_year": 2020,
            },
        )
        assert bad_order.status_code == 400

        bad_ocean = client.post(
            "/api/simulations",
            json={
                "name": "Ocean origin",
                "param_set_id": pset["id"],
                "start_year": 2004,
                "end_year": 2006,
                "initial_colonies": [{"cell": [0, 0], "count": 1}],
            },
        )
        assert bad_ocean.status_code == 400

        # Default simulation cannot be deleted
        del_default = client.delete("/api/simulations/sim_default_2004_2035")
        assert del_default.status_code == 403

        # Deleting another simulation frees frames/stats but preserves its parameters & allows recreation
        del_custom = client.delete(f"/api/simulations/{sim_id}")
        assert del_custom.status_code == 200
        assert del_custom.json()["parameters_preserved"] is True

        # Frames are gone, but parameter_set AND simulation config are still preserved
        assert client.get(f"/api/simulations/{sim_id}/frames/2007").status_code == 404
        assert client.get(f"/api/simulations/{sim_id}/stats").status_code == 404
        assert len(client.get("/api/params?only_allowed=false").json()["items"]) == 1
        preserved = client.get(f"/api/simulations/{sim_id}").json()
        assert preserved["status"] == "deleted"
        assert preserved["seed"] == 777
        assert preserved["params"]["R0"] == pytest.approx(CONFERENCE_MODEL6_PARAMS["R0"])

        # Recreating the deleted simulation works with the exact preserved parameters
        recreate = client.post(f"/api/simulations/{sim_id}/recreate")
        assert recreate.status_code == 202
        for _ in range(60):
            r = client.get(f"/api/simulations/{sim_id}").json()
            if r["status"] in ("done", "failed"):
                break
            time.sleep(0.25)
        assert r["status"] == "done"
        assert client.get(f"/api/simulations/{sim_id}/frames/2007").status_code == 200
