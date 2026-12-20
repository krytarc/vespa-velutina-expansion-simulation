#include "vespa_engine.h"

#include <math.h>
#include <stdlib.h>
#include <string.h>

#ifndef M_PI
#define M_PI 3.14159265358979323846
#endif

void vespa_box_sum_2d(
    int32_t rows,
    int32_t cols,
    const double *grid,
    int32_t radius,
    double *out_sum
) {
    int32_t prow = rows + 1;
    int32_t pcol = cols + 1;
    double *integ = (double *)calloc((size_t)prow * (size_t)pcol, sizeof(double));
    if (!integ) return;

    for (int32_t y = 0; y < rows; ++y) {
        double row_acc = 0.0;
        int64_t g_off = (int64_t)y * cols;
        int64_t p_cur = (int64_t)(y + 1) * pcol;
        int64_t p_prev = (int64_t)y * pcol;
        for (int32_t x = 0; x < cols; ++x) {
            row_acc += grid[g_off + x];
            integ[p_cur + x + 1] = integ[p_prev + x + 1] + row_acc;
        }
    }

    for (int32_t y = 0; y < rows; ++y) {
        int32_t y0 = y - radius;
        if (y0 < 0) y0 = 0;
        int32_t y1 = y + radius + 1;
        if (y1 > rows) y1 = rows;
        int64_t o_off = (int64_t)y * cols;
        int64_t p0 = (int64_t)y0 * pcol;
        int64_t p1 = (int64_t)y1 * pcol;
        for (int32_t x = 0; x < cols; ++x) {
            int32_t x0 = x - radius;
            if (x0 < 0) x0 = 0;
            int32_t x1 = x + radius + 1;
            if (x1 > cols) x1 = cols;
            out_sum[o_off + x] =
                integ[p1 + x1] - integ[p0 + x1] - integ[p1 + x0] + integ[p0 + x0];
        }
    }

    free(integ);
}

double vespa_bray_curtis(int32_t n, const double *a, const double *b) {
    double denom = 0.0;
    double diff = 0.0;
    for (int32_t i = 0; i < n; ++i) {
        denom += a[i] + b[i];
        diff += fabs(a[i] - b[i]);
    }
    if (denom <= 0.0) return 1.0;
    double sim = 1.0 - diff / denom;
    return sim > 0.0 ? sim : 0.0;
}

double vespa_scalar_similarity(double a, double b) {
    double total = a + b;
    if (total <= 0.0) return 1.0;
    double sim = 1.0 - fabs(a - b) / total;
    return sim > 0.0 ? sim : 0.0;
}

void vespa_dispersion_stats(
    int32_t rows,
    int32_t cols,
    const double *occ_binary,
    double *out_fill,
    double *out_spread
) {
    int64_t count = 0;
    double sum_x = 0.0, sum_y = 0.0;
    double neighbor_sum = 0.0;

    for (int32_t y = 0; y < rows; ++y) {
        int64_t off = (int64_t)y * cols;
        for (int32_t x = 0; x < cols; ++x) {
            if (occ_binary[off + x] <= 0.0) continue;
            count++;
            sum_x += (double)x;
            sum_y += (double)y;
            double nb = 0.0;
            for (int32_t dy = -1; dy <= 1; ++dy) {
                int32_t ny = y + dy;
                if (ny < 0 || ny >= rows) continue;
                int64_t noff = (int64_t)ny * cols;
                for (int32_t dx = -1; dx <= 1; ++dx) {
                    if (dx == 0 && dy == 0) continue;
                    int32_t nx = x + dx;
                    if (nx < 0 || nx >= cols) continue;
                    if (occ_binary[noff + nx] > 0.0) nb += 1.0;
                }
            }
            neighbor_sum += nb / 8.0;
        }
    }

    if (count == 0) {
        *out_fill = 0.0;
        *out_spread = 0.0;
        return;
    }
    *out_fill = neighbor_sum / (double)count;
    if (count == 1) {
        *out_spread = 0.0;
        return;
    }

    double mx = sum_x / (double)count;
    double my = sum_y / (double)count;
    double sq_sum = 0.0;
    for (int32_t y = 0; y < rows; ++y) {
        int64_t off = (int64_t)y * cols;
        for (int32_t x = 0; x < cols; ++x) {
            if (occ_binary[off + x] <= 0.0) continue;
            double dx = (double)x - mx;
            double dy = (double)y - my;
            sq_sum += dx * dx + dy * dy;
        }
    }
    *out_spread = sqrt(sq_sum / (double)count);
}

static int cmp_double_fit(const void *a, const void *b) {
    double da = *(const double *)a;
    double db = *(const double *)b;
    return (da > db) - (da < db);
}

static double sorted_quantile(const double *sorted, int32_t n, double q) {
    if (n <= 0) return 0.0;
    if (n == 1) return sorted[0];
    double pos = q * (double)(n - 1);
    int32_t lo = (int32_t)floor(pos);
    int32_t hi = (int32_t)ceil(pos);
    double frac = pos - (double)lo;
    return sorted[lo] * (1.0 - frac) + sorted[hi] * frac;
}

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
) {
    for (int s = 0; s < 8; ++s) out_sector_q[s] = 0.0;
    if (n_points <= 0) {
        *out_radial_q = 0.0;
        *out_span_x = 0.0;
        *out_span_y = 0.0;
        return;
    }

    double *dists = (double *)malloc((size_t)n_points * sizeof(double));
    double *sx_copy = (double *)malloc((size_t)n_points * sizeof(double));
    double *sy_copy = (double *)malloc((size_t)n_points * sizeof(double));
    int32_t *sec_idx = (int32_t *)malloc((size_t)n_points * sizeof(int32_t));
    int32_t sec_cnt[8] = {0};

    for (int32_t i = 0; i < n_points; ++i) {
        double dx = xs[i] - origin_x;
        double dy = ys[i] - origin_y;
        dists[i] = hypot(dx, dy);
        sx_copy[i] = xs[i];
        sy_copy[i] = ys[i];
        double ang = atan2(dy, dx);
        int32_t sec = (int32_t)floor(((ang + M_PI) / (2.0 * M_PI)) * 8.0) % 8;
        if (sec < 0) sec += 8;
        sec_idx[i] = sec;
        sec_cnt[sec]++;
    }

    for (int s = 0; s < 8; ++s) {
        if (sec_cnt[s] == 0) continue;
        double *buf = (double *)malloc((size_t)sec_cnt[s] * sizeof(double));
        int32_t k = 0;
        for (int32_t i = 0; i < n_points; ++i) {
            if (sec_idx[i] == s) buf[k++] = dists[i];
        }
        qsort(buf, (size_t)k, sizeof(double), cmp_double_fit);
        out_sector_q[s] = sorted_quantile(buf, k, quantile);
        free(buf);
    }

    qsort(dists, (size_t)n_points, sizeof(double), cmp_double_fit);
    qsort(sx_copy, (size_t)n_points, sizeof(double), cmp_double_fit);
    qsort(sy_copy, (size_t)n_points, sizeof(double), cmp_double_fit);

    *out_radial_q = sorted_quantile(dists, n_points, quantile);
    double lo = (1.0 - quantile) * 0.5;
    double hi = 1.0 - lo;
    *out_span_x = sorted_quantile(sx_copy, n_points, hi) - sorted_quantile(sx_copy, n_points, lo);
    *out_span_y = sorted_quantile(sy_copy, n_points, hi) - sorted_quantile(sy_copy, n_points, lo);

    free(dists);
    free(sx_copy);
    free(sy_copy);
    free(sec_idx);
}
