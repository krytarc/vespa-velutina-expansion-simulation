"""RangeSpatialFitness powered by the C11 engine (Bray-Curtis, box sums, Moore dispersion, 8-sector range)."""

from __future__ import annotations

import statistics
from dataclasses import dataclass

import numpy as np

from . import DEFAULT_ORIGIN
from .c_engine import box_sum_2d, bray_curtis, dispersion_stats, range_stats, scalar_similarity
from .clean_db import CleanDatabase


@dataclass
class FitnessBreakdown:
    fitness: float
    mean_score: float
    std_score: float
    range_score: float
    pattern_score: float
    dispersion_score: float
    sparsity_score: float
    count_score: float
    complexity: float
    replication_scores: tuple[float, ...]


class RangeSpatialFitnessEvaluator:
    """Evaluates simulation replications against France GBIF nests (Y) and Europe GBIF occurrences (N > 0)."""

    def __init__(
        self,
        clean_db: CleanDatabase,
        *,
        years: list[int] | None = None,
        radii: tuple[int, ...] = (2, 5),
        range_quantile: float = 0.95,
        range_weight: float = 0.25,
        density_pattern_weight: float = 0.25,
        dispersion_weight: float = 0.20,
        cell_sparsity_weight: float = 0.10,
        count_weight: float = 0.20,
        complexity_weight: float = 0.02,
        noise_weight: float = 0.50,
        origin_xy: tuple[float, float] = DEFAULT_ORIGIN,
    ):
        self.years = sorted(set(years or list(range(2005, 2014))))
        self.radii = tuple(radii)
        self.regional_r = max(self.radii)
        self.range_quantile = float(range_quantile)
        self.origin_xy = (float(origin_xy[0]), float(origin_xy[1]))
        self.complexity_weight = float(complexity_weight)
        self.noise_weight = float(noise_weight)

        total_w = range_weight + density_pattern_weight + dispersion_weight + cell_sparsity_weight + count_weight
        self.w_range = range_weight / total_w
        self.w_pattern = density_pattern_weight / total_w
        self.w_disp = dispersion_weight / total_w
        self.w_sparsity = cell_sparsity_weight / total_w
        self.w_count = count_weight / total_w

        # Precompute compact France bounding box & observed statistics for each calibration year
        fra_id = clean_db.country_id("FRA")
        fra_full = clean_db.countries_grid() == fra_id
        ys_f, xs_f = np.nonzero(fra_full)
        self.min_y, self.max_y = int(ys_f.min()), int(ys_f.max())
        self.min_x, self.max_x = int(xs_f.min()), int(xs_f.max())
        self.box_h = self.max_y - self.min_y + 1
        self.box_w = self.max_x - self.min_x + 1

        nests_by_year = clean_db.load_observations("gbif_nests_fr", years=self.years)
        occ_by_year = clean_db.load_observations("gbif_occurrences", years=self.years)

        self._obs_cache: dict[int, dict] = {}
        for yr in self.years:
            act = clean_db.active_mask(yr).astype(bool)
            lc = clean_db.landcover(yr)
            not_water = (lc["water"] < 1.0) & np.isfinite(lc["water"])
            dom_full = fra_full & act & not_water
            dom_box = dom_full[self.min_y : self.max_y + 1, self.min_x : self.max_x + 1]
            dom_f64 = dom_box.astype(np.float64)
            win_areas = {r: box_sum_2d(dom_f64, r)[dom_box] for r in set(self.radii) | {self.regional_r}}

            obs_occ = np.zeros((self.box_h, self.box_w), dtype=np.float64)
            obs_cnt = np.zeros((self.box_h, self.box_w), dtype=np.float64)
            for gx, gy, cnt in nests_by_year.get(yr, []):
                if self.min_x <= gx <= self.max_x and self.min_y <= gy <= self.max_y:
                    ly, lx = gy - self.min_y, gx - self.min_x
                    if dom_box[ly, lx] and cnt > 0:
                        obs_occ[ly, lx] = 1.0
                        obs_cnt[ly, lx] = float(cnt)

            obs_dens = {r: box_sum_2d(obs_occ, r)[dom_box] / win_areas[r] for r in self.radii}
            obs_reg = box_sum_2d(obs_cnt, self.regional_r)[dom_box] / win_areas[self.regional_r]
            obs_fill, obs_spread = dispersion_stats(obs_occ)

            occ_pts = occ_by_year.get(yr, [])
            oxs = np.array([p[0] for p in occ_pts], dtype=np.float64)
            oys = np.array([p[1] for p in occ_pts], dtype=np.float64)
            obs_range = range_stats(oxs, oys, self.origin_xy, self.range_quantile)

            self._obs_cache[yr] = {
                "dom_box": dom_box,
                "win_areas": win_areas,
                "obs_dens": obs_dens,
                "obs_reg": obs_reg,
                "obs_k": float(obs_occ.sum()),
                "obs_m": float(obs_cnt.sum()),
                "obs_fill": obs_fill,
                "obs_spread": obs_spread,
                "obs_range": obs_range,
            }

    def evaluate_replications(
        self,
        replications: list[dict[int, list[list[int]]]],
        masks: list[int],
    ) -> FitnessBreakdown:
        """Score a list of replications, each mapping year -> [[x, y, N, Y], ...]."""
        complexity = (sum(masks) / len(masks)) if masks else 0.0
        n_years = len(self.years)

        rep_scores: list[float] = []
        r_acc, p_acc, d_acc, s_acc, c_acc = [], [], [], [], []

        for frames in replications:
            yr_r = yr_p = yr_d = yr_s = yr_c = yr_fit = 0.0
            for yr in self.years:
                obs = self._obs_cache[yr]
                dom_box = obs["dom_box"]
                win_areas = obs["win_areas"]

                sim_occ = np.zeros((self.box_h, self.box_w), dtype=np.float64)
                sim_cnt = np.zeros((self.box_h, self.box_w), dtype=np.float64)
                n_xs: list[float] = []
                n_ys: list[float] = []

                for gx, gy, n_val, y_val in frames.get(yr, []):
                    if n_val > 0:
                        n_xs.append(float(gx))
                        n_ys.append(float(gy))
                    if y_val > 0 and self.min_x <= gx <= self.max_x and self.min_y <= gy <= self.max_y:
                        ly, lx = gy - self.min_y, gx - self.min_x
                        if dom_box[ly, lx]:
                            sim_occ[ly, lx] = 1.0
                            sim_cnt[ly, lx] = float(y_val)

                pattern = statistics.mean(
                    bray_curtis(box_sum_2d(sim_occ, r)[dom_box] / win_areas[r], obs["obs_dens"][r])
                    for r in self.radii
                )
                sim_fill, sim_spread = dispersion_stats(sim_occ)
                disp = 0.5 * (
                    scalar_similarity(sim_fill, obs["obs_fill"])
                    + scalar_similarity(sim_spread, obs["obs_spread"])
                )
                sparsity = scalar_similarity(float(sim_occ.sum()), obs["obs_k"])

                total_y = scalar_similarity(float(sim_cnt.sum()), obs["obs_m"])
                reg_y = bray_curtis(
                    box_sum_2d(sim_cnt, self.regional_r)[dom_box] / win_areas[self.regional_r],
                    obs["obs_reg"],
                )
                c_score = 0.5 * (total_y + reg_y)

                s_rad, s_sec, s_sx, s_sy = range_stats(
                    np.array(n_xs, dtype=np.float64),
                    np.array(n_ys, dtype=np.float64),
                    self.origin_xy,
                    self.range_quantile,
                )
                o_rad, o_sec, o_sx, o_sy = obs["obs_range"]
                r_score = (
                    scalar_similarity(s_rad, o_rad)
                    + bray_curtis(s_sec, o_sec)
                    + 0.5 * (scalar_similarity(s_sx, o_sx) + scalar_similarity(s_sy, o_sy))
                ) / 3.0

                fit_y = (
                    self.w_range * r_score
                    + self.w_pattern * pattern
                    + self.w_disp * disp
                    + self.w_sparsity * sparsity
                    + self.w_count * c_score
                )
                yr_r += r_score / n_years
                yr_p += pattern / n_years
                yr_d += disp / n_years
                yr_s += sparsity / n_years
                yr_c += c_score / n_years
                yr_fit += fit_y / n_years

            rep_scores.append(yr_fit - self.complexity_weight * complexity)
            r_acc.append(yr_r)
            p_acc.append(yr_p)
            d_acc.append(yr_d)
            s_acc.append(yr_s)
            c_acc.append(yr_c)

        mean_s = statistics.mean(rep_scores)
        sd_s = statistics.stdev(rep_scores) if len(rep_scores) > 1 else 0.0
        return FitnessBreakdown(
            fitness=mean_s - self.noise_weight * sd_s,
            mean_score=mean_s,
            std_score=sd_s,
            range_score=statistics.mean(r_acc),
            pattern_score=statistics.mean(p_acc),
            dispersion_score=statistics.mean(d_acc),
            sparsity_score=statistics.mean(s_acc),
            count_score=statistics.mean(c_acc),
            complexity=complexity,
            replication_scores=tuple(rep_scores),
        )
