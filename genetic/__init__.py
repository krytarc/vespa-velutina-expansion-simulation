"""Genetic programming calibration module (native CLI + Streamlit UI, no Docker)."""

from pathlib import Path

GENETIC_ROOT = Path(__file__).resolve().parent
DEFAULT_CONFIG_PATH = GENETIC_ROOT / "config.default.json"
DEFAULT_RUNS_DIR = GENETIC_ROOT / "runs"
