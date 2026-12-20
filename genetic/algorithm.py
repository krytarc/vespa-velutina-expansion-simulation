"""Parallel evolutionary algorithm for Model 6 parameter breeding backed by the C11 engine."""

from __future__ import annotations

import copy
import datetime
import json
import math
import random
import statistics
import time
from concurrent.futures import ProcessPoolExecutor
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from vespa_sim import BIO_KEYS, DEFAULT_CLEAN_DB
from vespa_sim.clean_db import CleanDatabase
from vespa_sim.fitness import RangeSpatialFitnessEvaluator
from vespa_sim.model6 import run_model6

GENE_NAMES = (
    "R0",
    "b",
    "terrain_gz_per_1000m",
    "climate_k.BIO1",
    "climate_k.BIO3",
    "climate_k.BIO4",
    "climate_k.BIO10",
    "climate_k.BIO12",
    "climate_k.BIO15",
    "climate_k.BIO17",
    "cover_weights.agriculture",
    "cover_weights.forest",
    "cover_weights.other",
    "car_dispersal.probability",
    "long_dispersal.probability",
)

# Per-worker cached clean DB & evaluator to avoid reloading SQLite on every candidate
_WORKER_ENV: dict[str, Any] | None = None
_WORKER_EVAL: RangeSpatialFitnessEvaluator | None = None
_WORKER_CFG: dict[str, Any] | None = None


def _init_worker(clean_db_path: str, cfg: dict[str, Any]) -> None:
    global _WORKER_ENV, _WORKER_EVAL, _WORKER_CFG
    _WORKER_CFG = cfg
    sim_cfg = cfg["simulation"]
    fit_cfg = cfg["fitness"]
    cdb = CleanDatabase(clean_db_path)
    _WORKER_ENV = cdb.load_environment_bundle(int(sim_cfg["start_year"]), int(sim_cfg["end_year"]))
    _WORKER_EVAL = RangeSpatialFitnessEvaluator(
        cdb,
        years=list(fit_cfg["years"]),
        radii=tuple(fit_cfg.get("radii", [2, 5])),
        range_quantile=float(fit_cfg.get("range_quantile", 0.95)),
        range_weight=float(fit_cfg.get("range_weight", 0.25)),
        density_pattern_weight=float(fit_cfg.get("density_pattern_weight", 0.25)),
        dispersion_weight=float(fit_cfg.get("dispersion_weight", 0.20)),
        cell_sparsity_weight=float(fit_cfg.get("cell_sparsity_weight", 0.10)),
        count_weight=float(fit_cfg.get("count_weight", 0.20)),
        complexity_weight=float(fit_cfg.get("complexity_weight", 0.02)),
        noise_weight=float(fit_cfg.get("noise_weight", 0.50)),
    )


def candidate_to_model_params(theta: dict[str, float], masks: list[int], sim_cfg: dict[str, Any]) -> dict[str, Any]:
    climate_k = {}
    for i, bio in enumerate(BIO_KEYS):
        climate_k[bio] = float(theta[f"climate_k.{bio}"]) if masks[i] else 1.0
    return {
        "model_version": "model6_v1.0.0",
        "R0": float(theta["R0"]),
        "b": float(theta["b"]),
        "mean_dispersal_km": float(sim_cfg.get("mean_dispersal_km", 55.0)),
        "dispersal_trials_per_source": int(sim_cfg.get("dispersal_trials_per_source", 400)),
        "colony_draws": int(sim_cfg.get("colony_draws", 10)),
        "car_dispersal": {
            "probability": float(theta["car_dispersal.probability"]),
            "mean_km": float(sim_cfg["car_dispersal"]["mean_km"]),
            "std_km": float(sim_cfg["car_dispersal"]["std_km"]),
        },
        "long_dispersal": {
            "probability": float(theta["long_dispersal.probability"]),
            "mean_km": float(sim_cfg["long_dispersal"]["mean_km"]),
            "std_km": float(sim_cfg["long_dispersal"]["std_km"]),
        },
        "climate_cap": float(sim_cfg.get("climate_cap", 2.0)),
        "carrying_capacity_per_km2": float(sim_cfg.get("carrying_capacity_per_km2", 0.18)),
        "terrain_gz_per_1000m": float(theta["terrain_gz_per_1000m"]),
        "removal_schedule": copy.deepcopy(sim_cfg["removal_schedule"]),
        "climate_k": climate_k,
        "cover_weights": {
            "city": 1.0,
            "agriculture": float(theta["cover_weights.agriculture"]),
            "forest": float(theta["cover_weights.forest"]),
            "other": float(theta["cover_weights.other"]),
            "water": 0.0,
        },
    }


def _eval_candidate_worker(task: tuple[dict[str, float], list[int]]) -> dict[str, Any]:
    theta, masks = task
    assert _WORKER_ENV is not None and _WORKER_EVAL is not None and _WORKER_CFG is not None
    sim_cfg = _WORKER_CFG["simulation"]
    gate = _WORKER_CFG.get("population_gate")
    seeds = _WORKER_CFG["replication_seeds"]
    params = candidate_to_model_params(theta, masks, sim_cfg)

    replications: list[dict[int, list[list[int]]]] = []
    for seed in seeds:
        res = run_model6(
            params,
            _WORKER_ENV,
            start_year=int(sim_cfg["start_year"]),
            end_year=int(sim_cfg["end_year"]),
            seed=int(seed),
            initial_colonies=sim_cfg.get("initial_colonies"),
            dispersal_trials=int(sim_cfg.get("dispersal_trials_per_source", 400)),
            population_gate=gate,
            collect_country_stats=False,
        )
        if res.aborted:
            return {
                "fitness": -1.0,
                "aborted": True,
                "abort_code": res.aborted,
                "abort_year": res.aborted_year,
                "breakdown": None,
            }
        replications.append(res.frames)

    bd = _WORKER_EVAL.evaluate_replications(replications, masks)
    return {
        "fitness": bd.fitness,
        "aborted": False,
        "abort_code": 0,
        "abort_year": None,
        "breakdown": {
            "fitness": round(bd.fitness, 6),
            "mean_score": round(bd.mean_score, 6),
            "std_score": round(bd.std_score, 6),
            "range_score": round(bd.range_score, 6),
            "pattern_score": round(bd.pattern_score, 6),
            "dispersion_score": round(bd.dispersion_score, 6),
            "sparsity_score": round(bd.sparsity_score, 6),
            "count_score": round(bd.count_score, 6),
            "complexity": round(bd.complexity, 4),
        },
    }


@dataclass
class Individual:
    theta: dict[str, float]
    masks: list[int]
    fitness: float = -1.0
    aborted: bool = False
    breakdown: dict[str, Any] | None = None


def _sample_individual(rng: random.Random, bounds: dict[str, list[float]]) -> Individual:
    theta = {}
    for g in GENE_NAMES:
        lo, hi = float(bounds[g][0]), float(bounds[g][1])
        theta[g] = rng.uniform(lo, hi)
    masks = [1 if rng.random() < 0.5 else 0 for _ in BIO_KEYS]
    if sum(masks) == 0:
        masks[rng.randrange(len(BIO_KEYS))] = 1
    return Individual(theta=theta, masks=masks)


def _crossover(rng: random.Random, a: Individual, b: Individual, bounds: dict[str, list[float]]) -> Individual:
    theta = {}
    for g in GENE_NAMES:
        alpha = rng.uniform(-0.15, 1.15)
        lo, hi = float(bounds[g][0]), float(bounds[g][1])
        v = a.theta[g] * alpha + b.theta[g] * (1.0 - alpha)
        theta[g] = max(lo, min(hi, v))
    masks = [a.masks[i] if rng.random() < 0.5 else b.masks[i] for i in range(len(BIO_KEYS))]
    return Individual(theta=theta, masks=masks)


def _mutate(
    rng: random.Random,
    ind: Individual,
    bounds: dict[str, list[float]],
    mutation_rate: float,
    mutation_sigma: float,
    mask_flip_rate: float,
) -> Individual:
    theta = dict(ind.theta)
    for g in GENE_NAMES:
        if rng.random() < mutation_rate:
            lo, hi = float(bounds[g][0]), float(bounds[g][1])
            span = hi - lo
            v = theta[g] + rng.gauss(0.0, mutation_sigma * span)
            theta[g] = max(lo, min(hi, v))
    masks = [1 - m if rng.random() < mask_flip_rate else m for m in ind.masks]
    return Individual(theta=theta, masks=masks)


def _tournament(rng: random.Random, pop: list[Individual], k: int) -> Individual:
    picks = rng.sample(pop, min(k, len(pop)))
    return max(picks, key=lambda ind: ind.fitness)


def _atomic_write_json(path: Path, payload: Any) -> None:
    tmp = path.with_name(path.name + ".tmp")
    tmp.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    tmp.replace(path)


def run_genetic_breeding(
    cfg: dict[str, Any],
    run_dir: Path,
    clean_db_path: Path = DEFAULT_CLEAN_DB,
) -> dict[str, Any]:
    """Execute evolutionary breeding and continuously write live status, history & best.json."""
    run_dir.mkdir(parents=True, exist_ok=True)
    _atomic_write_json(run_dir / "config.json", cfg)

    alg = cfg["algorithm"]
    bounds = cfg["bounds"]
    pop_size = int(alg["population_size"])
    generations = int(alg["generations"])
    elite_count = max(1, int(alg.get("elite_count", 2)))
    t_size = max(2, int(alg.get("tournament_size", 3)))
    cx_rate = float(alg.get("crossover_rate", 0.8))
    mut_rate = float(alg.get("mutation_rate", 0.25))
    mut_sigma = float(alg.get("mutation_sigma", 0.12))
    mask_flip = float(alg.get("mask_flip_rate", 0.10))
    patience = int(alg.get("patience", 25))
    workers = max(1, int(alg.get("workers", 4)))
    rng = random.Random(int(alg.get("seed", 42)))

    started_at = datetime.datetime.now(datetime.timezone.utc).isoformat()
    t_start = time.perf_counter()

    def write_status(state: str, gen: int, best_fit: float, stalled: int, message: str = "") -> None:
        _atomic_write_json(
            run_dir / "status.json",
            {
                "run_id": run_dir.name,
                "run_name": cfg.get("run_name", run_dir.name),
                "state": state,
                "generation": gen,
                "total_generations": generations,
                "progress_pct": round(100.0 * gen / max(1, generations), 1),
                "best_fitness": round(best_fit, 6) if math.isfinite(best_fit) else None,
                "stalled_generations": stalled,
                "elapsed_sec": round(time.perf_counter() - t_start, 2),
                "started_at": started_at,
                "updated_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
                "message": message,
            },
        )

    write_status("running", 0, -1.0, 0, "Initializing population...")

    population = [_sample_individual(rng, bounds) for _ in range(pop_size)]
    history: list[dict[str, Any]] = []
    best_overall: Individual | None = None
    stalled = 0
    stop_flag = run_dir / "stop.flag"

    def evaluate_pop(inds: list[Individual], pool: ProcessPoolExecutor | None) -> None:
        tasks = [(ind.theta, ind.masks) for ind in inds]
        if pool is not None:
            results = list(pool.map(_eval_candidate_worker, tasks))
        else:
            results = [_eval_candidate_worker(t) for t in tasks]
        for ind, res in zip(inds, results):
            ind.fitness = float(res["fitness"])
            ind.aborted = bool(res["aborted"])
            ind.breakdown = res["breakdown"]

    pool: ProcessPoolExecutor | None = None
    try:
        if workers > 1:
            pool = ProcessPoolExecutor(
                max_workers=workers,
                initializer=_init_worker,
                initargs=(str(clean_db_path), cfg),
            )
        else:
            _init_worker(str(clean_db_path), cfg)

        for gen in range(1, generations + 1):
            if stop_flag.exists():
                write_status("stopped", gen - 1, best_overall.fitness if best_overall else -1.0, stalled, "Stopped by user")
                break

            g_t0 = time.perf_counter()
            evaluate_pop(population, pool)
            population.sort(key=lambda ind: ind.fitness, reverse=True)

            valid_fits = [ind.fitness for ind in population if not ind.aborted]
            gen_best = population[0]
            aborted_cnt = sum(1 for ind in population if ind.aborted)
            mean_fit = statistics.mean(valid_fits) if valid_fits else -1.0
            worst_fit = min(valid_fits) if valid_fits else -1.0

            improved = best_overall is None or gen_best.fitness > best_overall.fitness + 1e-6
            if improved:
                best_overall = copy.deepcopy(gen_best)
                stalled = 0
                best_params = candidate_to_model_params(best_overall.theta, best_overall.masks, cfg["simulation"])
                _atomic_write_json(
                    run_dir / "best.json",
                    {
                        "run_id": run_dir.name,
                        "run_name": cfg.get("run_name", run_dir.name),
                        "generation": gen,
                        "fitness": round(best_overall.fitness, 6),
                        "breakdown": best_overall.breakdown,
                        "theta": best_overall.theta,
                        "masks": best_overall.masks,
                        "model_params": best_params,
                        "updated_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
                    },
                )
            else:
                stalled += 1

            gen_record = {
                "generation": gen,
                "best_fitness": round(gen_best.fitness, 6),
                "overall_best_fitness": round(best_overall.fitness, 6) if best_overall else -1.0,
                "mean_fitness": round(mean_fit, 6),
                "worst_fitness": round(worst_fit, 6),
                "aborted_count": aborted_cnt,
                "valid_count": len(valid_fits),
                "duration_sec": round(time.perf_counter() - g_t0, 2),
                "best_breakdown": gen_best.breakdown,
            }
            history.append(gen_record)
            _atomic_write_json(run_dir / "history.json", history)
            write_status(
                "running",
                gen,
                best_overall.fitness if best_overall else -1.0,
                stalled,
                f"Gen {gen}/{generations} | best={gen_best.fitness:.4f} | mean={mean_fit:.4f}",
            )

            print(
                f"[GP] gen {gen:3d}/{generations} | best={gen_best.fitness:.4f} "
                f"| overall={best_overall.fitness:.4f} | mean={mean_fit:.4f} "
                f"| aborted={aborted_cnt}/{pop_size} | {gen_record['duration_sec']:.2f}s",
                flush=True,
            )

            if stalled >= patience:
                write_status("done", gen, best_overall.fitness if best_overall else -1.0, stalled, f"Early stopped (patience={patience})")
                break

            if gen < generations:
                next_pop = [copy.deepcopy(ind) for ind in population[:elite_count]]
                while len(next_pop) < pop_size:
                    p1 = _tournament(rng, population, t_size)
                    if rng.random() < cx_rate:
                        p2 = _tournament(rng, population, t_size)
                        child = _crossover(rng, p1, p2, bounds)
                    else:
                        child = copy.deepcopy(p1)
                    child = _mutate(rng, child, bounds, mut_rate, mut_sigma, mask_flip)
                    next_pop.append(child)
                population = next_pop
        else:
            write_status("done", generations, best_overall.fitness if best_overall else -1.0, stalled, "Completed all generations")

    except Exception as exc:
        write_status("failed", len(history), best_overall.fitness if best_overall else -1.0, stalled, str(exc))
        raise
    finally:
        if pool is not None:
            pool.shutdown(wait=True)

    summary = {
        "run_id": run_dir.name,
        "run_name": cfg.get("run_name", run_dir.name),
        "generations_completed": len(history),
        "best_fitness": round(best_overall.fitness, 6) if best_overall else None,
        "best_breakdown": best_overall.breakdown if best_overall else None,
        "elapsed_sec": round(time.perf_counter() - t_start, 2),
        "finished_at": datetime.datetime.now(datetime.timezone.utc).isoformat(),
    }
    _atomic_write_json(run_dir / "summary.json", summary)
    return summary
