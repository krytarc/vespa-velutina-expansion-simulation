"""Zero-copy ctypes bindings to the C11 libvespa_engine shared library."""

from __future__ import annotations

import ctypes
import os
import subprocess
from pathlib import Path

import numpy as np

from . import BIO_DIVISORS, BIO_KEYS, COVER_KEYS, PROJECT_ROOT

_C_FLOAT_P = ctypes.POINTER(ctypes.c_float)
_C_DOUBLE_P = ctypes.POINTER(ctypes.c_double)
_C_INT32_P = ctypes.POINTER(ctypes.c_int32)
_C_UINT8_P = ctypes.POINTER(ctypes.c_uint8)
_C_FLOAT_P_7 = _C_FLOAT_P * 7


class VespaModel6ParamsC(ctypes.Structure):
    _fields_ = [
        ("R0", ctypes.c_double),
        ("b", ctypes.c_double),
        ("mean_dispersal_km", ctypes.c_double),
        ("cell_km", ctypes.c_double),
        ("dispersal_trials", ctypes.c_int32),
        ("colony_draws", ctypes.c_int32),
        ("car_prob", ctypes.c_double),
        ("car_mean_km", ctypes.c_double),
        ("car_std_km", ctypes.c_double),
        ("long_prob", ctypes.c_double),
        ("long_mean_km", ctypes.c_double),
        ("long_std_km", ctypes.c_double),
        ("climate_cap", ctypes.c_double),
        ("carrying_capacity_per_km2", ctypes.c_double),
        ("terrain_gz_per_1000m", ctypes.c_double),
        ("removal_mode", ctypes.c_int32),
        ("removal_start_year", ctypes.c_int32),
        ("removal_full_year", ctypes.c_int32),
        ("removal_initial_a", ctypes.c_double),
        ("removal_max_a", ctypes.c_double),
        ("removal_tau_years", ctypes.c_double),
        ("climate_k", ctypes.c_double * 7),
        ("climate_ref", ctypes.c_double * 7),
        ("climate_divisors", ctypes.c_double * 7),
        ("cover_weights", ctypes.c_double * 5),
        ("max_total_colonies", ctypes.c_int32),
        ("max_occupied_cells", ctypes.c_int32),
        ("max_detected_colonies", ctypes.c_int32),
    ]


class VespaRngC(ctypes.Structure):
    _fields_ = [
        ("s", ctypes.c_uint64 * 4),
        ("has_spare_gauss", ctypes.c_int),
        ("spare_gauss", ctypes.c_double),
    ]


class VespaStepStatsC(ctypes.Structure):
    _fields_ = [
        ("total_n", ctypes.c_int64),
        ("total_y", ctypes.c_int64),
        ("occupied_n", ctypes.c_int32),
        ("occupied_y", ctypes.c_int32),
        ("max_n", ctypes.c_int32),
        ("max_y", ctypes.c_int32),
        ("removal_rate", ctypes.c_double),
        ("removed_est", ctypes.c_double),
        ("mean_dispersal_km", ctypes.c_double),
        ("p95_range_km", ctypes.c_double),
        ("aborted", ctypes.c_int32),
    ]


_LIB: ctypes.CDLL | None = None


def _locate_library() -> Path:
    env_path = os.environ.get("VESPA_ENGINE_LIB")
    if env_path:
        p = Path(env_path)
        if p.is_file():
            return p
    default = PROJECT_ROOT / "engine" / "build" / "libvespa_engine.so"
    if not default.is_file():
        subprocess.run(["make", "-C", str(PROJECT_ROOT / "engine")], check=True)
    return default


def get_lib() -> ctypes.CDLL:
    global _LIB
    if _LIB is not None:
        return _LIB
    lib = ctypes.CDLL(str(_locate_library()))

    lib.vespa_rng_seed.argtypes = [ctypes.POINTER(VespaRngC), ctypes.c_uint64]
    lib.vespa_rng_seed.restype = None

    lib.vespa_removal_rate.argtypes = [ctypes.POINTER(VespaModel6ParamsC), ctypes.c_int32]
    lib.vespa_removal_rate.restype = ctypes.c_double

    lib.vespa_compute_habitat.argtypes = [
        ctypes.c_int32,
        ctypes.c_int32,
        _C_FLOAT_P,
        _C_FLOAT_P,
        _C_FLOAT_P,
        _C_FLOAT_P,
        _C_FLOAT_P,
        ctypes.POINTER(ctypes.c_double),
        _C_FLOAT_P,
        _C_UINT8_P,
        _C_FLOAT_P,
    ]
    lib.vespa_compute_habitat.restype = None

    lib.vespa_observe_state.argtypes = [
        ctypes.c_int32,
        ctypes.c_int32,
        _C_INT32_P,
        _C_FLOAT_P,
        _C_UINT8_P,
        _C_UINT8_P,
        ctypes.POINTER(VespaRngC),
        _C_INT32_P,
    ]
    lib.vespa_observe_state.restype = None

    lib.vespa_model6_step.argtypes = [
        ctypes.POINTER(VespaModel6ParamsC),
        ctypes.c_int32,
        ctypes.c_int32,
        ctypes.c_int32,
        ctypes.c_double,
        ctypes.c_double,
        _C_INT32_P,
        _C_INT32_P,
        _C_FLOAT_P,
        _C_FLOAT_P,
        _C_FLOAT_P,
        _C_FLOAT_P,
        _C_UINT8_P,
        _C_UINT8_P,
        _C_FLOAT_P_7,
        ctypes.POINTER(VespaRngC),
        _C_INT32_P,
        _C_INT32_P,
        ctypes.POINTER(VespaStepStatsC),
    ]
    lib.vespa_model6_step.restype = ctypes.c_int32

    lib.vespa_box_sum_2d.argtypes = [
        ctypes.c_int32,
        ctypes.c_int32,
        _C_DOUBLE_P,
        ctypes.c_int32,
        _C_DOUBLE_P,
    ]
    lib.vespa_box_sum_2d.restype = None

    lib.vespa_bray_curtis.argtypes = [ctypes.c_int32, _C_DOUBLE_P, _C_DOUBLE_P]
    lib.vespa_bray_curtis.restype = ctypes.c_double

    lib.vespa_scalar_similarity.argtypes = [ctypes.c_double, ctypes.c_double]
    lib.vespa_scalar_similarity.restype = ctypes.c_double

    lib.vespa_dispersion_stats.argtypes = [
        ctypes.c_int32,
        ctypes.c_int32,
        _C_DOUBLE_P,
        _C_DOUBLE_P,
        _C_DOUBLE_P,
    ]
    lib.vespa_dispersion_stats.restype = None

    lib.vespa_range_stats.argtypes = [
        ctypes.c_int32,
        _C_DOUBLE_P,
        _C_DOUBLE_P,
        ctypes.c_double,
        ctypes.c_double,
        ctypes.c_double,
        _C_DOUBLE_P,
        ctypes.c_double * 8,
        _C_DOUBLE_P,
        _C_DOUBLE_P,
    ]
    lib.vespa_range_stats.restype = None

    _LIB = lib
    return lib


def build_c_params(
    params: dict,
    climate_ref: dict[str, float],
    *,
    cell_km: float = 10.0,
    dispersal_trials: int = 1200,
    population_gate: dict | None = None,
) -> VespaModel6ParamsC:
    """Convert Python Model 6 dict into the C struct."""
    rem = params["removal_schedule"]
    car = params["car_dispersal"]
    lng = params["long_dispersal"]
    gate = population_gate or {}

    cp = VespaModel6ParamsC()
    cp.R0 = float(params["R0"])
    cp.b = float(params["b"])
    cp.mean_dispersal_km = float(params.get("mean_dispersal_km", 55.0))
    cp.cell_km = float(cell_km)
    cp.dispersal_trials = int(params.get("dispersal_trials_per_source", dispersal_trials))
    cp.colony_draws = int(params.get("colony_draws", 10))

    cp.car_prob = float(car["probability"])
    cp.car_mean_km = float(car["mean_km"])
    cp.car_std_km = float(car["std_km"])

    cp.long_prob = float(lng["probability"])
    cp.long_mean_km = float(lng["mean_km"])
    cp.long_std_km = float(lng["std_km"])

    cp.climate_cap = float(params.get("climate_cap", 2.0))
    cp.carrying_capacity_per_km2 = float(params.get("carrying_capacity_per_km2", 0.18))
    cp.terrain_gz_per_1000m = float(params["terrain_gz_per_1000m"])

    cp.removal_mode = 0 if rem.get("mode", "exponential") == "exponential" else 1
    cp.removal_start_year = int(rem["start_year"])
    cp.removal_full_year = int(rem.get("full_year", rem["start_year"] + 1))
    cp.removal_initial_a = float(rem["initial_a"])
    cp.removal_max_a = float(rem["max_a"])
    cp.removal_tau_years = float(rem.get("tau_years", 3.0))

    for i, bio in enumerate(BIO_KEYS):
        cp.climate_k[i] = float(params["climate_k"][bio])
        cp.climate_ref[i] = float(climate_ref[bio])
        cp.climate_divisors[i] = float(BIO_DIVISORS[bio])

    cw = params["cover_weights"]
    for i, cov in enumerate(COVER_KEYS):
        cp.cover_weights[i] = float(cw.get(cov, 1.0 if cov == "city" else 0.0))

    if gate.get("enabled", False):
        cp.max_total_colonies = int(gate.get("max_total_colonies") or 0)
        cp.max_occupied_cells = int(gate.get("max_occupied_cells") or 0)
        cp.max_detected_colonies = int(gate.get("max_detected_colonies") or 0)
    else:
        cp.max_total_colonies = 0
        cp.max_occupied_cells = 0
        cp.max_detected_colonies = 0

    return cp


def make_rng(seed: int) -> VespaRngC:
    rng = VespaRngC()
    get_lib().vespa_rng_seed(ctypes.byref(rng), ctypes.c_uint64(seed & 0xFFFFFFFFFFFFFFFF))
    return rng


def compute_habitat(
    cover_layers: dict[str, np.ndarray],
    cover_weights: dict[str, float],
) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Compute (land_fraction float32, water_mask uint8, habitat float32) in C."""
    lib = get_lib()
    c_city = np.ascontiguousarray(cover_layers["city"], dtype=np.float32)
    c_agri = np.ascontiguousarray(cover_layers["agriculture"], dtype=np.float32)
    c_forest = np.ascontiguousarray(cover_layers["forest"], dtype=np.float32)
    c_water = np.ascontiguousarray(cover_layers["water"], dtype=np.float32)
    c_other = np.ascontiguousarray(cover_layers["other"], dtype=np.float32)
    rows, cols = c_city.shape

    weights = (ctypes.c_double * 5)(
        float(cover_weights.get("city", 1.0)),
        float(cover_weights.get("agriculture", 0.5)),
        float(cover_weights.get("forest", 0.5)),
        float(cover_weights.get("water", 0.0)),
        float(cover_weights.get("other", 0.2)),
    )
    land = np.empty((rows, cols), dtype=np.float32)
    water = np.empty((rows, cols), dtype=np.uint8)
    hab = np.empty((rows, cols), dtype=np.float32)

    lib.vespa_compute_habitat(
        rows,
        cols,
        c_city.ctypes.data_as(_C_FLOAT_P),
        c_agri.ctypes.data_as(_C_FLOAT_P),
        c_forest.ctypes.data_as(_C_FLOAT_P),
        c_water.ctypes.data_as(_C_FLOAT_P),
        c_other.ctypes.data_as(_C_FLOAT_P),
        weights,
        land.ctypes.data_as(_C_FLOAT_P),
        water.ctypes.data_as(_C_UINT8_P),
        hab.ctypes.data_as(_C_FLOAT_P),
    )
    return land, water, hab


def observe_state(
    state_n: np.ndarray,
    population: np.ndarray,
    active_mask: np.ndarray,
    water_mask: np.ndarray,
    rng: VespaRngC,
) -> np.ndarray:
    lib = get_lib()
    sn = np.ascontiguousarray(state_n, dtype=np.int32)
    pop = np.ascontiguousarray(population, dtype=np.float32)
    act = np.ascontiguousarray(active_mask, dtype=np.uint8)
    wat = np.ascontiguousarray(water_mask, dtype=np.uint8)
    rows, cols = sn.shape
    out_y = np.empty((rows, cols), dtype=np.int32)
    lib.vespa_observe_state(
        rows,
        cols,
        sn.ctypes.data_as(_C_INT32_P),
        pop.ctypes.data_as(_C_FLOAT_P),
        act.ctypes.data_as(_C_UINT8_P),
        wat.ctypes.data_as(_C_UINT8_P),
        ctypes.byref(rng),
        out_y.ctypes.data_as(_C_INT32_P),
    )
    return out_y


def model6_step(
    c_params: VespaModel6ParamsC,
    census_year: int,
    origin_xy: tuple[float, float],
    state_n: np.ndarray,
    cached_detected_y: np.ndarray | None,
    population: np.ndarray,
    elevation: np.ndarray,
    land_fraction: np.ndarray,
    habitat: np.ndarray,
    active_mask: np.ndarray,
    water_mask: np.ndarray,
    climate_bio: dict[str, np.ndarray],
    rng: VespaRngC,
) -> tuple[np.ndarray, np.ndarray, VespaStepStatsC]:
    lib = get_lib()
    sn = np.ascontiguousarray(state_n, dtype=np.int32)
    pop = np.ascontiguousarray(population, dtype=np.float32)
    elev = np.ascontiguousarray(elevation, dtype=np.float32)
    lf = np.ascontiguousarray(land_fraction, dtype=np.float32)
    hab = np.ascontiguousarray(habitat, dtype=np.float32)
    act = np.ascontiguousarray(active_mask, dtype=np.uint8)
    wat = np.ascontiguousarray(water_mask, dtype=np.uint8)
    rows, cols = sn.shape

    cached_ptr = _C_INT32_P()
    cached_arr = None
    if cached_detected_y is not None:
        cached_arr = np.ascontiguousarray(cached_detected_y, dtype=np.int32)
        cached_ptr = cached_arr.ctypes.data_as(_C_INT32_P)

    bio_arrs = [np.ascontiguousarray(climate_bio[b], dtype=np.float32) for b in BIO_KEYS]
    bio_ptrs = _C_FLOAT_P_7(*(a.ctypes.data_as(_C_FLOAT_P) for a in bio_arrs))

    out_y = np.empty((rows, cols), dtype=np.int32)
    out_next = np.empty((rows, cols), dtype=np.int32)
    stats = VespaStepStatsC()

    lib.vespa_model6_step(
        ctypes.byref(c_params),
        int(census_year),
        rows,
        cols,
        float(origin_xy[0]),
        float(origin_xy[1]),
        sn.ctypes.data_as(_C_INT32_P),
        cached_ptr,
        pop.ctypes.data_as(_C_FLOAT_P),
        elev.ctypes.data_as(_C_FLOAT_P),
        lf.ctypes.data_as(_C_FLOAT_P),
        hab.ctypes.data_as(_C_FLOAT_P),
        act.ctypes.data_as(_C_UINT8_P),
        wat.ctypes.data_as(_C_UINT8_P),
        bio_ptrs,
        ctypes.byref(rng),
        out_y.ctypes.data_as(_C_INT32_P),
        out_next.ctypes.data_as(_C_INT32_P),
        ctypes.byref(stats),
    )
    return out_y, out_next, stats


def box_sum_2d(grid: np.ndarray, radius: int) -> np.ndarray:
    arr = np.ascontiguousarray(grid, dtype=np.float64)
    out = np.empty_like(arr)
    get_lib().vespa_box_sum_2d(
        arr.shape[0],
        arr.shape[1],
        arr.ctypes.data_as(_C_DOUBLE_P),
        int(radius),
        out.ctypes.data_as(_C_DOUBLE_P),
    )
    return out


def bray_curtis(a: np.ndarray, b: np.ndarray) -> float:
    aa = np.ascontiguousarray(a, dtype=np.float64).ravel()
    bb = np.ascontiguousarray(b, dtype=np.float64).ravel()
    return float(
        get_lib().vespa_bray_curtis(
            len(aa),
            aa.ctypes.data_as(_C_DOUBLE_P),
            bb.ctypes.data_as(_C_DOUBLE_P),
        )
    )


def scalar_similarity(a: float, b: float) -> float:
    return float(get_lib().vespa_scalar_similarity(float(a), float(b)))


def dispersion_stats(occ_binary: np.ndarray) -> tuple[float, float]:
    arr = np.ascontiguousarray(occ_binary, dtype=np.float64)
    fill = ctypes.c_double()
    spread = ctypes.c_double()
    get_lib().vespa_dispersion_stats(
        arr.shape[0],
        arr.shape[1],
        arr.ctypes.data_as(_C_DOUBLE_P),
        ctypes.byref(fill),
        ctypes.byref(spread),
    )
    return float(fill.value), float(spread.value)


def range_stats(
    xs: np.ndarray,
    ys: np.ndarray,
    origin_xy: tuple[float, float],
    quantile: float = 0.95,
) -> tuple[float, np.ndarray, float, float]:
    xa = np.ascontiguousarray(xs, dtype=np.float64).ravel()
    ya = np.ascontiguousarray(ys, dtype=np.float64).ravel()
    radial = ctypes.c_double()
    sectors = (ctypes.c_double * 8)()
    span_x = ctypes.c_double()
    span_y = ctypes.c_double()
    get_lib().vespa_range_stats(
        len(xa),
        xa.ctypes.data_as(_C_DOUBLE_P),
        ya.ctypes.data_as(_C_DOUBLE_P),
        float(origin_xy[0]),
        float(origin_xy[1]),
        float(quantile),
        ctypes.byref(radial),
        sectors,
        ctypes.byref(span_x),
        ctypes.byref(span_y),
    )
    return float(radial.value), np.array(list(sectors), dtype=np.float64), float(span_x.value), float(span_y.value)
