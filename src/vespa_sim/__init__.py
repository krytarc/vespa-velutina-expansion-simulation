"""Core Vespa velutina expansion simulation package backed by C11 engine and SQLite."""

from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_CLEAN_DB = PROJECT_ROOT / "data"
DEFAULT_RESULTS_DB = PROJECT_ROOT / "data" / "vespa_results.sqlite"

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
