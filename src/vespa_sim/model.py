"""Simulation runner delegating all numerical computation to the C11 engine."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Callable

import numpy as np

from . import DEFAULT_ORIGIN
from .c_engine import (
    build_c_params,
    compute_habitat,
    get_lib,
    make_rng,
    model_step,
    observe_state,
)


@dataclass
class SimulationRunResult:
    years: list[int]
    frames: dict[int, list[list[int]]]  # year -> [[x, y, N, Y], ...]
    year_stats: dict[int, dict[str, Any]]
    country_stats: dict[int, list[tuple[str, int, int, float, int, int]]]
    aborted: int = 0
    aborted_year: int | None = None


def _country_breakdown(
    state_n: np.ndarray,
    detected_y: np.ndarray,
    removal_rate: float,
    countries_grid: np.ndarray,
    countries_lookup: dict[int, str],
) -> list[tuple[str, int, int, float, int, int]]:
    """Fast vectorized per-country totals using np.bincount."""
    occ_mask = (state_n > 0) | (detected_y > 0)
    if not np.any(occ_mask):
        return []
    cids = countries_grid[occ_mask]
    n_vals = state_n[occ_mask]
    y_vals = detected_y[occ_mask]
    max_cid = int(cids.max()) if cids.size else 0
    if max_cid == 0:
        return []

    sum_n = np.bincount(cids, weights=n_vals, minlength=max_cid + 1)
    sum_y = np.bincount(cids, weights=y_vals, minlength=max_cid + 1)
    cells_n = np.bincount(cids, weights=(n_vals > 0).astype(np.int32), minlength=max_cid + 1)
    cells_y = np.bincount(cids, weights=(y_vals > 0).astype(np.int32), minlength=max_cid + 1)

    rows: list[tuple[str, int, int, float, int, int]] = []
    for cid in range(1, max_cid + 1):
        tn = int(sum_n[cid])
        ty = int(sum_y[cid])
        if tn == 0 and ty == 0:
            continue
        iso = countries_lookup.get(cid)
        if not iso:
            continue
        rows.append((iso, tn, ty, round(ty * removal_rate, 2), int(cells_n[cid]), int(cells_y[cid])))
    return rows


def _extract_sparse_cells(state_n: np.ndarray, detected_y: np.ndarray) -> list[list[int]]:
    ys, xs = np.nonzero((state_n > 0) | (detected_y > 0))
    if ys.size == 0:
        return []
    ns = state_n[ys, xs]
    yd = detected_y[ys, xs]
    return [[int(x), int(y), int(n), int(d)] for x, y, n, d in zip(xs.tolist(), ys.tolist(), ns.tolist(), yd.tolist())]


def run_model(
    params: dict[str, Any],
    env: dict[str, Any],
    *,
    start_year: int = 2004,
    end_year: int = 2035,
    seed: int = 20261026,
    initial_colonies: list[dict[str, Any]] | None = None,
    dispersal_trials: int | None = None,
    population_gate: dict[str, Any] | None = None,
    collect_country_stats: bool = True,
    on_year_done: Callable[[int, float, list[list[int]], dict[str, Any], list[tuple[str, int, int, float, int, int]]], None] | None = None,
) -> SimulationRunResult:
    """Execute the simulation model across [start_year..end_year] using the C11 engine."""
    meta = env["meta"]
    rows, cols = meta.rows, meta.cols
    elev = env["elevation"]
    countries_grid = env["countries_grid"]
    countries_lookup = env["countries_lookup"]

    init_list = initial_colonies or [{"cell": list(DEFAULT_ORIGIN), "count": 1}]
    origin_xy = (float(init_list[0]["cell"][0]), float(init_list[0]["cell"][1]))

    trials = int(dispersal_trials or params.get("dispersal_trials_per_source", 1200))
    c_params = build_c_params(
        params,
        env["climate_ref"],
        cell_km=meta.cell_km,
        dispersal_trials=trials,
        population_gate=population_gate,
    )
    rng = make_rng(seed)

    # Precompute habitat per distinct cover_by_year object
    habitat_cache: dict[int, tuple[np.ndarray, np.ndarray, np.ndarray]] = {}

    def get_habitat_tuple(yr: int) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
        lc = env["cover_by_year"][yr]
        key = id(lc["city"])
        if key not in habitat_cache:
            habitat_cache[key] = compute_habitat(lc, params["cover_weights"])
        return habitat_cache[key]

    state_n = np.zeros((rows, cols), dtype=np.int32)
    for item in init_list:
        cx, cy = int(item["cell"][0]), int(item["cell"][1])
        cnt = int(item["count"])
        if 0 <= cx < cols and 0 <= cy < rows and cnt > 0:
            state_n[cy, cx] += cnt

    total_steps = max(1, end_year - start_year)
    frames: dict[int, list[list[int]]] = {}
    year_stats: dict[int, dict[str, Any]] = {}
    country_stats: dict[int, list[tuple[str, int, int, float, int, int]]] = {}
    years_out: list[int] = []

    cached_y: np.ndarray | None = None

    for step_idx, census_year in enumerate(range(start_year, end_year)):
        lf, water_mask, hab = get_habitat_tuple(census_year)
        pop = env["population_by_year"][census_year]
        act = env["active_by_year"][census_year]
        clim = env["climate_by_year"][census_year]

        det_y, next_n, st = model_step(
            c_params,
            census_year,
            origin_xy,
            state_n,
            cached_y,
            pop,
            elev,
            lf,
            hab,
            act,
            water_mask,
            clim,
            rng,
        )

        # Record census_year with its exact state_n & detected_y
        cells = _extract_sparse_cells(state_n, det_y)
        n_total_cur = int(state_n.sum())
        n_occ_cur = int((state_n > 0).sum())
        ystat = {
            "year": census_year,
            "total_n": n_total_cur,
            "total_y": int(st.total_y),
            "occupied_n": n_occ_cur,
            "occupied_y": int(st.occupied_y),
            "max_n": int(state_n.max()) if n_occ_cur else 0,
            "max_y": int(st.max_y),
            "removal_rate": round(float(st.removal_rate), 6),
            "removed_est": round(float(st.removed_est), 2),
            "mean_dispersal_km": round(float(st.mean_dispersal_km), 2),
            "p95_range_km": round(float(st.p95_range_km), 2),
        }
        crows = (
            _country_breakdown(state_n, det_y, float(st.removal_rate), countries_grid, countries_lookup)
            if collect_country_stats
            else []
        )
        years_out.append(census_year)
        frames[census_year] = cells
        year_stats[census_year] = ystat
        country_stats[census_year] = crows

        pct = round(100.0 * (step_idx + 1) / (total_steps + 1), 1)
        if on_year_done is not None:
            on_year_done(census_year, pct, cells, ystat, crows)

        if st.aborted:
            return SimulationRunResult(
                years=years_out,
                frames=frames,
                year_stats=year_stats,
                country_stats=country_stats,
                aborted=int(st.aborted),
                aborted_year=census_year + 1,
            )

        state_n = next_n
        cached_y = None

    # Final year observation (end_year)
    lf_end, water_end, _ = get_habitat_tuple(end_year)
    pop_end = env["population_by_year"][end_year]
    act_end = env["active_by_year"][end_year]
    det_end = observe_state(state_n, pop_end, act_end, water_end, rng)

    import ctypes

    rem_rate_end = float(get_lib().vespa_removal_rate(ctypes.byref(c_params), int(end_year)))
    cells_end = _extract_sparse_cells(state_n, det_end)
    n_occ_end = int((state_n > 0).sum())
    y_occ_end = int((det_end > 0).sum())
    y_tot_end = int(det_end.sum())

    # Compute final p95 range
    p95_end = 0.0
    if n_occ_end > 0:
        ys_n, xs_n = np.nonzero(state_n > 0)
        dists = np.hypot(xs_n - origin_xy[0], ys_n - origin_xy[1]) * meta.cell_km
        p95_end = float(np.quantile(dists, 0.95))

    ystat_end = {
        "year": end_year,
        "total_n": int(state_n.sum()),
        "total_y": y_tot_end,
        "occupied_n": n_occ_end,
        "occupied_y": y_occ_end,
        "max_n": int(state_n.max()) if n_occ_end else 0,
        "max_y": int(det_end.max()) if y_occ_end else 0,
        "removal_rate": round(rem_rate_end, 6),
        "removed_est": round(y_tot_end * rem_rate_end, 2),
        "mean_dispersal_km": year_stats[years_out[-1]]["mean_dispersal_km"] if years_out else 0.0,
        "p95_range_km": round(p95_end, 2),
    }
    crows_end = (
        _country_breakdown(state_n, det_end, rem_rate_end, countries_grid, countries_lookup)
        if collect_country_stats
        else []
    )
    years_out.append(end_year)
    frames[end_year] = cells_end
    year_stats[end_year] = ystat_end
    country_stats[end_year] = crows_end

    if on_year_done is not None:
        on_year_done(end_year, 100.0, cells_end, ystat_end, crows_end)

    return SimulationRunResult(
        years=years_out,
        frames=frames,
        year_stats=year_stats,
        country_stats=country_stats,
    )
