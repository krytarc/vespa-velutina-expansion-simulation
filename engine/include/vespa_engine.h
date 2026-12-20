#ifndef VESPA_ENGINE_H
#define VESPA_ENGINE_H

#include <stdint.h>

#ifdef __cplusplus
extern "C" {
#endif

#define VESPA_NUM_BIO 7
#define VESPA_NUM_COVER 5

/* Cover indices: 0=city, 1=agriculture, 2=forest, 3=water, 4=other */
/* BIO indices:   0=BIO1, 1=BIO3, 2=BIO4, 3=BIO10, 4=BIO12, 5=BIO15, 6=BIO17 */

typedef struct {
    double R0;
    double b;
    double mean_dispersal_km;
    double cell_km;
    int32_t dispersal_trials;
    int32_t colony_draws;

    double car_prob;
    double car_mean_km;
    double car_std_km;

    double long_prob;
    double long_mean_km;
    double long_std_km;

    double climate_cap;
    double carrying_capacity_per_km2;
    double terrain_gz_per_1000m;

    int32_t removal_mode;       /* 0 = exponential, 1 = linear */
    int32_t removal_start_year;
    int32_t removal_full_year;
    double removal_initial_a;
    double removal_max_a;
    double removal_tau_years;

    double climate_k[VESPA_NUM_BIO];
    double climate_ref[VESPA_NUM_BIO];
    double climate_divisors[VESPA_NUM_BIO];
    double cover_weights[VESPA_NUM_COVER];

    /* Optional population auto-stop gate (<= 0 disables each check) */
    int32_t max_total_colonies;
    int32_t max_occupied_cells;
    int32_t max_detected_colonies;
} VespaModel6Params;

typedef struct {
    uint64_t s[4];
    int has_spare_gauss;
    double spare_gauss;
} VespaRng;

typedef struct {
    int64_t total_n;
    int64_t total_y;
    int32_t occupied_n;
    int32_t occupied_y;
    int32_t max_n;
    int32_t max_y;
    double removal_rate;
    double removed_est;
    double mean_dispersal_km;
    double p95_range_km;
    int32_t aborted; /* 0 = ok, 1 = max_total_colonies, 2 = max_occupied_cells, 3 = max_detected_colonies */
} VespaStepStats;

void vespa_rng_seed(VespaRng *rng, uint64_t seed);

double vespa_removal_rate(const VespaModel6Params *p, int32_t year);

/* Compute land_fraction, water_mask, and habitat suitability for one landcover epoch */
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
);

/* Draw Binomial(N, pop / (6366 + pop)) for all active land cells */
void vespa_observe_state(
    int32_t rows,
    int32_t cols,
    const int32_t *state_n,
    const float *population,
    const uint8_t *active_mask,
    const uint8_t *water_mask,
    VespaRng *rng,
    int32_t *out_detected_y
);

/*
 * Advance Model 6 by one calendar year (census_year -> census_year + 1).
 * climate_bio is an array of 7 pointers (BIO1, BIO3, BIO4, BIO10, BIO12, BIO15, BIO17),
 * each pointing to a row-major float[rows * cols] grid for census_year.
 * If cached_detected_y is non-NULL, uses it instead of re-drawing Binomial detection.
 * Writes detected_y for census_year into out_detected_y and new colonies into out_next_n.
 * Returns 0 on success, or >0 abort code if population gate triggered.
 */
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
);

/* -------- Fast C Fitness Building Blocks (RangeSpatialFitness) -------- */

void vespa_box_sum_2d(
    int32_t rows,
    int32_t cols,
    const double *grid,
    int32_t radius,
    double *out_sum
);

double vespa_bray_curtis(int32_t n, const double *a, const double *b);

double vespa_scalar_similarity(double a, double b);

void vespa_dispersion_stats(
    int32_t rows,
    int32_t cols,
    const double *occ_binary,
    double *out_fill,
    double *out_spread
);

void vespa_range_stats(
    int32_t n_points,
    const double *xs,
    const double *ys,
    double origin_x,
    double origin_y,
    double quantile,
    double *out_radial_q,
    double out_sector_q[8],
    double *out_span_x,
    double *out_span_y
);

#ifdef __cplusplus
}
#endif

#endif /* VESPA_ENGINE_H */
