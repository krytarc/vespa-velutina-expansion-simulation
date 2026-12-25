"""Core Vespa velutina expansion simulation package backed by C11 engine and SQLite."""

import os
from pathlib import Path


def _resolve_project_root() -> Path:
    candidate = Path(__file__).resolve().parents[2]
    if (candidate / "data").is_dir():
        return candidate
    cwd = Path.cwd()
    if (cwd / "data").is_dir():
        return cwd
    return candidate


PROJECT_ROOT = _resolve_project_root()
DEFAULT_CLEAN_DB = Path(os.environ.get("VESPA_CLEAN_DB") or (PROJECT_ROOT / "data"))
DEFAULT_RESULTS_DB = Path(os.environ.get("VESPA_RESULTS_DB") or (PROJECT_ROOT / "data" / "vespa_results.sqlite"))

BIO_KEYS = ("BIO1", "BIO3", "BIO4", "BIO10", "BIO12", "BIO15", "BIO17")
BIO_DIVISORS = {
    "BIO1": 1.0,
    "BIO3": 10.0,
    "BIO4": 100.0,
    "BIO10": 1.0,
    "BIO12": 100.0,
    "BIO15": 10.0,
    "BIO17": 50.0,
}
COVER_KEYS = ("city", "agriculture", "forest", "water", "other")
DEFAULT_ORIGIN = (275, 328)
DEFAULT_PARAM_ID = "prm_default"
DEFAULT_SIM_ID = "sim_default_2004_2035"
