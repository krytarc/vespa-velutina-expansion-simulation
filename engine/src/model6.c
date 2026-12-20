#include "vespa_engine.h"
#include "rng.h"

#include <math.h>
#include <stdlib.h>
#include <string.h>

void vespa_rng_seed(VespaRng *rng, uint64_t seed) {
    uint64_t x = seed;
    for (int i = 0; i < 4; ++i) {
        rng->s[i] = vespa_splitmix64(&x);
    }
    rng->has_spare_gauss = 0;
    rng->spare_gauss = 0.0;
}

double vespa_removal_rate(const VespaModel6Params *p, int32_t year) {
    if (year <= p->removal_start_year) {
        return p->removal_initial_a;
    }
    if (p->removal_mode == 0) {
        double dt = (double)(year - p->removal_start_year);
        return p->removal_initial_a +
               (p->removal_max_a - p->removal_initial_a) *
                   (1.0 - exp(-dt / p->removal_tau_years));
    }
    if (year >= p->removal_full_year) {
        return p->removal_max_a;
    }
    double frac = (double)(year - p->removal_start_year) /
                  (double)(p->removal_full_year - p->removal_start_year);
    return p->removal_initial_a + (p->removal_max_a - p->removal_initial_a) * frac;
}

void vespa_compute_habitat(
    int32_t rows,
    int32_t cols,
    const float *cover_city,
    const float *cover_agri,
    const float *cover_forest,
    const float *cover_water,
    const float *cover_other,
    const double cover_weights[VESPA_NUM_COVER],
    float *out_land_fraction,
    uint8_t *out_water_mask,
    float *out_habitat
) {
    const int64_t total = (int64_t)rows * (int64_t)cols;
    const double w_city = cover_weights[0];
    const double w_agri = cover_weights[1];
    const double w_forest = cover_weights[2];
    const double w_other = cover_weights[4];

    for (int64_t i = 0; i < total; ++i) {
        float c0 = cover_city[i];
        float c1 = cover_agri[i];
        float c2 = cover_forest[i];
        float c3 = cover_water[i];
        float c4 = cover_other[i];

        if (!isfinite(c0) || !isfinite(c1) || !isfinite(c2) || !isfinite(c3) || !isfinite(c4)) {
            /* Missing landcover -> treated as 100% other (inactive mask handles exclusion) */
            out_land_fraction[i] = 1.0f;
            out_water_mask[i] = 0;
            out_habitat[i] = (float)w_other;
            continue;
        }
        double sum = (double)c0 + (double)c1 + (double)c2 + (double)c3 + (double)c4;
        if (sum <= 0.0) {
            out_land_fraction[i] = 0.0f;
            out_water_mask[i] = 1;
            out_habitat[i] = 0.0f;
            continue;
        }
        double inv_sum = 1.0 / sum;
        double water_frac = (double)c3 * inv_sum;
        double land = 1.0 - water_frac;
        if (land <= 1e-9) {
            out_land_fraction[i] = 0.0f;
            out_water_mask[i] = 1;
            out_habitat[i] = 0.0f;
        } else {
            double h = (w_city * ((double)c0 * inv_sum) +
                        w_agri * ((double)c1 * inv_sum) +
                        w_forest * ((double)c2 * inv_sum) +
                        w_other * ((double)c4 * inv_sum)) /
                       land;
            out_land_fraction[i] = (float)land;
            out_water_mask[i] = 0;
            out_habitat[i] = (float)h;
        }
    }
}

void vespa_observe_state(
    int32_t rows,
    int32_t cols,
    const int32_t *state_n,
    const float *population,
    const uint8_t *active_mask,
    const uint8_t *water_mask,
    VespaRng *rng,
    int32_t *out_detected_y
) {
    const int64_t total = (int64_t)rows * (int64_t)cols;
    for (int64_t i = 0; i < total; ++i) {
        int32_t n = state_n[i];
        if (n <= 0 || !active_mask[i] || water_mask[i]) {
            out_detected_y[i] = 0;
            continue;
        }
        double pop = (double)population[i];
        if (!isfinite(pop) || pop <= 0.0) {
            out_detected_y[i] = 0;
            continue;
        }
        double prob = pop / (6366.0 + pop);
        out_detected_y[i] = vespa_rng_binomial(rng, n, prob);
    }
}

static inline double terrain_acceptance(
    int32_t x0,
    int32_t y0,
    int32_t x1,
    int32_t y1,
    int32_t cols,
    const float *elevation,
    const uint8_t *active_mask,
    double log_gz
) {
    int32_t dx = x1 - x0;
    int32_t dy = y1 - y0;
    int32_t adx = dx < 0 ? -dx : dx;
    int32_t ady = dy < 0 ? -dy : dy;
    int32_t steps = adx > ady ? adx : ady;
    if (steps < 1) steps = 1;

    float z0 = elevation[(int64_t)y0 * cols + x0];
    float z1 = elevation[(int64_t)y1 * cols + x1];
    float ends = z0 > z1 ? z0 : z1;
    float ridge = ends;

    double inv_steps = 1.0 / (double)steps;
    for (int32_t s = 0; s <= steps; ++s) {
        double frac = (double)s * inv_steps;
        int32_t xx = (int32_t)llround((double)x0 + (double)dx * frac);
        int32_t yy = (int32_t)llround((double)y0 + (double)dy * frac);
        int64_t idx = (int64_t)yy * cols + xx;
        if (!active_mask[idx]) {
            return 0.0;
        }
        float h = elevation[idx];
        if (!isfinite(h)) {
            return 0.0;
        }
        if (h > ridge) {
            ridge = h;
        }
    }
    double excess = (double)(ridge - ends);
    if (excess <= 0.0) {
        return 1.0;
    }
    return exp(log_gz * (excess / 1000.0));
}

static int cmp_double_asc(const void *a, const void *b) {
    double da = *(const double *)a;
    double db = *(const double *)b;
    return (da > db) - (da < db);
}

int32_t vespa_model6_step(
    const VespaModel6Params *p,
    int32_t census_year,
    int32_t rows,
    int32_t cols,
    double origin_x,
    double origin_y,
    const int32_t *state_n,
    const int32_t *cached_detected_y,
    const float *population,
    const float *elevation,
    const float *land_fraction,
    const float *habitat,
    const uint8_t *active_mask,
    const uint8_t *water_mask,
    const float * const climate_bio[VESPA_NUM_BIO],
    VespaRng *rng,
    int32_t *out_detected_y,
    int32_t *out_next_n,
    VespaStepStats *out_stats
) {
    const int64_t total = (int64_t)rows * (int64_t)cols;
    double *arrivals = (double *)calloc((size_t)total, sizeof(double));
    if (!arrivals) {
        return -1;
    }
    memset(out_detected_y, 0, (size_t)total * sizeof(int32_t));
    memset(out_next_n, 0, (size_t)total * sizeof(int32_t));

    const double rate = vespa_removal_rate(p, census_year);
    const double cell_km = p->cell_km;
    const double cell_area = cell_km * cell_km;
    const double inv_cell_km = 1.0 / cell_km;
    const double rayleigh_sigma = p->mean_dispersal_km * sqrt(2.0 / M_PI);
    const double log_gz = log(p->terrain_gz_per_1000m > 1e-15 ? p->terrain_gz_per_1000m : 1e-15);

    double p_car = p->car_prob;
    double p_long = p->long_prob;
    if (p_car + p_long > 1.0) {
        double s = p_car + p_long;
        p_car /= s;
        p_long /= s;
    }
    const double p_transport = p_long + p_car;
    const int32_t trials = p->dispersal_trials;
    const double inv_trials = 1.0 / (double)trials;

    /* Precompute log(climate_k[b]) / divisor[b] for fast exp() */
    double bio_coef[VESPA_NUM_BIO];
    for (int b = 0; b < VESPA_NUM_BIO; ++b) {
        double k = p->climate_k[b];
        if (fabs(k - 1.0) < 1e-12) {
            bio_coef[b] = 0.0;
        } else {
            bio_coef[b] = log(k > 1e-15 ? k : 1e-15) / p->climate_divisors[b];
        }
    }

    int64_t total_y_prev = 0;
    int32_t occupied_y_prev = 0;
    int32_t max_y_prev = 0;
    double removed_est = 0.0;
    double disp_dist_weighted = 0.0;
    double disp_weight_sum = 0.0;

    /* Phase 1: Detection, removal, offspring production & 3-tier Monte Carlo dispersal */
    for (int32_t sy = 0; sy < rows; ++sy) {
        int64_t row_off = (int64_t)sy * cols;
        for (int32_t sx = 0; sx < cols; ++sx) {
            int64_t idx = row_off + sx;
            int32_t colonies = state_n[idx];
            if (colonies <= 0 || water_mask[idx] || !active_mask[idx]) {
                continue;
            }
            int32_t detected;
            if (cached_detected_y != NULL) {
                detected = cached_detected_y[idx];
            } else {
                double pop = (double)population[idx];
                double det_p = (isfinite(pop) && pop > 0.0) ? (pop / (6366.0 + pop)) : 0.0;
                detected = vespa_rng_binomial(rng, colonies, det_p);
            }
            out_detected_y[idx] = detected;
            if (detected > 0) {
                total_y_prev += detected;
                occupied_y_prev++;
                if (detected > max_y_prev) max_y_prev = detected;
            }

            double removed = rate * (double)detected;
            removed_est += removed;
            double surviving = (double)colonies - removed;
            if (surviving <= 0.0) {
                continue;
            }
            double land_area = cell_area * (double)land_fraction[idx];
            if (land_area <= 0.0) {
                continue;
            }
            double offspring = p->R0 * surviving / (1.0 + (double)colonies / (p->b * land_area));
            double per_hit = offspring * inv_trials;

            for (int32_t t = 0; t < trials; ++t) {
                double u = vespa_rng_uniform(rng);
                double distance;
                int is_transport;
                if (u < p_long) {
                    is_transport = 1;
                    distance = vespa_rng_pos_normal(rng, p->long_mean_km, p->long_std_km);
                } else if (u < p_transport) {
                    is_transport = 1;
                    distance = vespa_rng_pos_normal(rng, p->car_mean_km, p->car_std_km);
                } else {
                    is_transport = 0;
                    double ur = vespa_rng_uniform(rng);
                    if (ur >= 1.0 - 1e-16) ur = 1.0 - 1e-16;
                    distance = rayleigh_sigma * sqrt(-2.0 * log(1.0 - ur));
                }

                double angle = vespa_rng_uniform(rng) * (2.0 * M_PI);
                int32_t tx = (int32_t)llround((double)sx + distance * cos(angle) * inv_cell_km);
                int32_t ty = (int32_t)llround((double)sy + distance * sin(angle) * inv_cell_km);
                if (tx < 0 || tx >= cols || ty < 0 || ty >= rows) {
                    continue;
                }
                int64_t tidx = (int64_t)ty * cols + tx;
                if (water_mask[tidx] || !active_mask[tidx]) {
                    continue;
                }

                double acceptance;
                if (is_transport) {
                    float tpop = population[tidx];
                    if (!isfinite(tpop) || tpop <= 0.0f) {
                        continue;
                    }
                    acceptance = (double)land_fraction[tidx];
                } else {
                    double g = terrain_acceptance(sx, sy, tx, ty, cols, elevation, active_mask, log_gz);
                    acceptance = g * (double)land_fraction[tidx];
                }

                if (vespa_rng_uniform(rng) < acceptance) {
                    arrivals[tidx] += per_hit;
                    disp_dist_weighted += per_hit * distance;
                    disp_weight_sum += per_hit;
                }
            }
        }
    }

    /* Phase 2: Climate cap + habitat suitability + carrying capacity K + averaged Poisson draws */
    int64_t total_n = 0;
    int32_t occupied_n = 0;
    int32_t max_n = 0;
    const double k_max = p->carrying_capacity_per_km2;
    const double cap = p->climate_cap;

    for (int64_t i = 0; i < total; ++i) {
        if (!active_mask[i] || water_mask[i]) {
            continue;
        }
        double inflow = arrivals[i];
        if (inflow <= 0.0) {
            continue;
        }
        double hab = (double)habitat[i];
        if (hab <= 0.0) {
            continue;
        }
        double log_c = 0.0;
        int climate_ok = 1;
        for (int b = 0; b < VESPA_NUM_BIO; ++b) {
            if (bio_coef[b] == 0.0) continue;
            float bv = climate_bio[b][i];
            if (!isfinite(bv)) {
                climate_ok = 0;
                break;
            }
            log_c += bio_coef[b] * ((double)bv - p->climate_ref[b]);
        }
        if (!climate_ok) {
            continue;
        }
        double c_eff;
        if (log_c > 50.0) {
            c_eff = cap;
        } else if (log_c < -50.0) {
            c_eff = 0.0;
        } else {
            double raw_c = exp(log_c);
            c_eff = (cap * raw_c) / ((cap - 1.0) + raw_c);
        }

        double raw_mean = inflow * c_eff * hab;
        double capacity = k_max * cell_area * (double)land_fraction[i] * hab;
        if (capacity <= 0.0 || raw_mean <= 0.0) {
            continue;
        }
        double mean = raw_mean / (1.0 + raw_mean / capacity);
        int32_t next_val = vespa_rng_averaged_poisson(rng, mean, p->colony_draws);
        if (next_val > 0) {
            out_next_n[i] = next_val;
            total_n += next_val;
            occupied_n++;
            if (next_val > max_n) max_n = next_val;
        }
    }

    free(arrivals);

    int32_t aborted = 0;
    if (p->max_total_colonies > 0 && total_n > p->max_total_colonies) {
        aborted = 1;
    } else if (p->max_occupied_cells > 0 && occupied_n > p->max_occupied_cells) {
        aborted = 2;
    } else if (p->max_detected_colonies > 0 && total_y_prev > p->max_detected_colonies) {
        aborted = 3;
    }

    /* Compute p95 range from origin for newly occupied cells */
    double p95_km = 0.0;
    if (occupied_n > 0) {
        double *dists = (double *)malloc((size_t)occupied_n * sizeof(double));
        if (dists) {
            int32_t k = 0;
            for (int32_t y = 0; y < rows; ++y) {
                int64_t row_off = (int64_t)y * cols;
                for (int32_t x = 0; x < cols; ++x) {
                    if (out_next_n[row_off + x] > 0) {
                        double dx = (double)x - origin_x;
                        double dy = (double)y - origin_y;
                        dists[k++] = hypot(dx, dy) * cell_km;
                    }
                }
            }
            qsort(dists, (size_t)k, sizeof(double), cmp_double_asc);
            double pos = 0.95 * (double)(k - 1);
            int32_t lo = (int32_t)floor(pos);
            int32_t hi = (int32_t)ceil(pos);
            double frac = pos - (double)lo;
            p95_km = dists[lo] * (1.0 - frac) + dists[hi] * frac;
            free(dists);
        }
    }

    if (out_stats != NULL) {
        out_stats->total_n = total_n;
        out_stats->total_y = total_y_prev;
        out_stats->occupied_n = occupied_n;
        out_stats->occupied_y = occupied_y_prev;
        out_stats->max_n = max_n;
        out_stats->max_y = max_y_prev;
        out_stats->removal_rate = rate;
        out_stats->removed_est = removed_est;
        out_stats->mean_dispersal_km = disp_weight_sum > 0.0 ? (disp_dist_weighted / disp_weight_sum) : 0.0;
        out_stats->p95_range_km = p95_km;
        out_stats->aborted = aborted;
    }
    return aborted;
}
