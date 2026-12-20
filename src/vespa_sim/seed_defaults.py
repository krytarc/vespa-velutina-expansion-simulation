"""Seed vespa_results.sqlite with the conference-calibrated Model 6 preset & initial run."""

from __future__ import annotations

from pathlib import Path

from . import DEFAULT_CLEAN_DB, DEFAULT_ORIGIN, DEFAULT_RESULTS_DB
from .clean_db import CleanDatabase
from .model6 import run_model6
from .results_db import ResultsDatabase

DEFAULT_MODEL_PARAMS = {
    "model_version": "1.0.0",
    "R0": 8.103848045830587,
    "b": 0.007282676727238828,
    "mean_dispersal_km": 55.0,
    "dispersal_trials_per_source": 1200,
    "colony_draws": 10,
    "car_dispersal": {"probability": 0.02, "mean_km": 150.0, "std_km": 40.0},
    "long_dispersal": {"probability": 0.006, "mean_km": 300.0, "std_km": 60.0},
    "climate_cap": 2.0,
    "carrying_capacity_per_km2": 0.18,
    "terrain_gz_per_1000m": 0.04370134490328622,
    "removal_schedule": {
        "mode": "exponential",
        "start_year": 2005,
        "initial_a": 0.02,
        "max_a": 0.35,
        "tau_years": 3.0,
    },
    "climate_k": {
        "BIO1": 1.7876371706442606,
        "BIO3": 1.0,
        "BIO4": 1.0,
        "BIO10": 2.0382006615281423,
        "BIO12": 1.0,
        "BIO15": 0.6725456007228209,
        "BIO17": 1.7181323752560016,
    },
    "cover_weights": {
        "city": 1.0,
        "agriculture": 0.9690604287881619,
        "forest": 0.7741399456214011,
        "other": 0.2991026473163025,
        "water": 0.0,
    },
}


CONFERENCE_MODEL6_PARAMS = DEFAULT_MODEL_PARAMS


def seed_default_data(
    clean_db_path: Path = DEFAULT_CLEAN_DB,
    results_db_path: Path = DEFAULT_RESULTS_DB,
    run_initial_sim: bool = True,
) -> None:
    rdb = ResultsDatabase(results_db_path)
    preset = rdb.get_parameter_set("prm_default")
    if preset is None:
        preset = rdb.save_parameter_set(
            param_id="prm_default",
            name="Default",
            description="Domyślny zestaw parametrów modelu.",
            source="default",
            fitness_score=0.6192,
            params=DEFAULT_MODEL_PARAMS,
            masks=[1, 0, 0, 1, 0, 1, 1],
            allowed_for_simulation=True,
        )
        print(f"[SEED] Parameter set saved: {preset['id']} (allowed={preset['allowed_for_simulation']})")

    if run_initial_sim and rdb.get_simulation("sim_default_2004_2035") is None:
        cdb = CleanDatabase(clean_db_path)
        env = cdb.load_environment_bundle(2004, 2035)
        init_cols = [{"cell": list(DEFAULT_ORIGIN), "count": 1}]
        sim = rdb.create_simulation(
            sim_id="sim_default_2004_2035",
            name="Default (2004-2035)",
            param_set_id=preset["id"],
            params=DEFAULT_MODEL_PARAMS,
            seed=20261026,
            start_year=2004,
            end_year=2035,
            initial_colonies=init_cols,
        )
        rdb.update_simulation_progress(sim["id"], status="running", progress_pct=0.0, current_year=2004, mark_started=True)

        def on_yr(yr, pct, cells, ystat, crows):
            rdb.save_simulation_year(sim["id"], yr, cells, ystat, crows)
            rdb.update_simulation_progress(sim["id"], status="running", progress_pct=pct, current_year=yr)

        res = run_model6(
            CONFERENCE_MODEL6_PARAMS,
            env,
            start_year=2004,
            end_year=2035,
            seed=20261026,
            initial_colonies=init_cols,
            on_year_done=on_yr,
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
        rdb.update_simulation_progress(
            sim["id"],
            status="done",
            progress_pct=100.0,
            current_year=last_yr,
            summary=summary,
            mark_finished=True,
        )
        print(f"[SEED] Baseline simulation done: {sim['id']} | {summary}")


def main() -> None:
    seed_default_data()


if __name__ == "__main__":
    main()
