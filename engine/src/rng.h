#ifndef VESPA_RNG_H
#define VESPA_RNG_H

#include "vespa_engine.h"
#include <math.h>
#include <stdint.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

static inline uint64_t vespa_splitmix64(uint64_t *x) {
    uint64_t z = (*x += 0x9e3779b97f4a7c15ULL);
    z = (z ^ (z >> 30)) * 0xbf58476d1ce4e5b9ULL;
    z = (z ^ (z >> 27)) * 0x94d049bb133111ebULL;
    return z ^ (z >> 31);
}

static inline uint64_t vespa_rotl(const uint64_t x, int k) {
    return (x << k) | (x >> (64 - k));
}

static inline uint64_t vespa_rng_next_u64(VespaRng *rng) {
    const uint64_t result = vespa_rotl(rng->s[1] * 5ULL, 7) * 9ULL;
    const uint64_t t = rng->s[1] << 17;
    rng->s[2] ^= rng->s[0];
    rng->s[3] ^= rng->s[1];
    rng->s[1] ^= rng->s[2];
    rng->s[0] ^= rng->s[3];
    rng->s[2] ^= t;
    rng->s[3] = vespa_rotl(rng->s[3], 45);
    return result;
}

/* Uniform double in [0, 1) with 53 bits of precision */
static inline double vespa_rng_uniform(VespaRng *rng) {
    return (vespa_rng_next_u64(rng) >> 11) * (1.0 / 9007199254740992.0);
}

/* Standard normal N(0, 1) via Box-Muller */
static inline double vespa_rng_gauss(VespaRng *rng) {
    if (rng->has_spare_gauss) {
        rng->has_spare_gauss = 0;
        return rng->spare_gauss;
    }
    double u1, u2;
    do {
        u1 = vespa_rng_uniform(rng);
    } while (u1 <= 1e-16);
    u2 = vespa_rng_uniform(rng);
    double r = sqrt(-2.0 * log(u1));
    double theta = 2.0 * M_PI * u2;
    rng->spare_gauss = r * sin(theta);
    rng->has_spare_gauss = 1;
    return r * cos(theta);
}

static inline double vespa_rng_pos_normal(VespaRng *rng, double mean, double std) {
    for (;;) {
        double v = mean + std * vespa_rng_gauss(rng);
        if (v > 0.0) {
            return v;
        }
    }
}

static inline int32_t vespa_rng_binomial(VespaRng *rng, int32_t n, double p) {
    if (n <= 0 || p <= 0.0) return 0;
    if (p >= 1.0) return n;
    int32_t k = 0;
    for (int32_t i = 0; i < n; ++i) {
        if (vespa_rng_uniform(rng) < p) {
            k++;
        }
    }
    return k;
}

/* Exact Poisson sampler: Knuth for lam < 30, Hormann PTRD for lam >= 30 */
static inline int32_t vespa_rng_poisson(VespaRng *rng, double lam) {
    if (!isfinite(lam) || lam <= 0.0) {
        return 0;
    }
    if (lam < 30.0) {
        double limit = exp(-lam);
        double prod = 1.0;
        int32_t k = 0;
        for (;;) {
            prod *= vespa_rng_uniform(rng);
            if (prod <= limit) {
                return k;
            }
            k++;
        }
    }
    /* Hormann (1993) PTRD algorithm for large lambda */
    double slam = sqrt(lam);
    double loglam = log(lam);
    double b = 0.931 + 2.53 * slam;
    double a = -0.059 + 0.02483 * b;
    double invalpha = 1.1239 + 1.1328 / (b - 3.4);
    double vr = 0.9277 - 3.6224 / (b - 2.0);
    for (;;) {
        double u = vespa_rng_uniform(rng) - 0.5;
        double v = vespa_rng_uniform(rng);
        double us = 0.5 - fabs(u);
        int32_t k = (int32_t)floor((2.0 * a / us + b) * u + lam + 0.43);
        if (k < 0) continue;
        if (us >= 0.07 && v <= vr) return k;
        if (us < 0.013 && v > us) continue;
        if ((log(v) + log(invalpha) - log(a / (us * us) + b)) <=
            (-lam + k * loglam - lgamma((double)k + 1.0))) {
            return k;
        }
    }
}

static inline int32_t vespa_rng_averaged_poisson(VespaRng *rng, double lam, int32_t draws) {
    if (lam <= 0.0) return 0;
    if (draws <= 1) return vespa_rng_poisson(rng, lam);
    int64_t total = 0;
    for (int32_t i = 0; i < draws; ++i) {
        total += vespa_rng_poisson(rng, lam);
    }
    double avg = (double)total / (double)draws;
    int32_t base = (int32_t)avg;
    double frac = avg - (double)base;
    return base + (vespa_rng_uniform(rng) < frac ? 1 : 0);
}

#endif /* VESPA_RNG_H */
