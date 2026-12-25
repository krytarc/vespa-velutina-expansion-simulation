"""Native CLI runner for genetic programming calibration (no Docker)."""

from __future__ import annotations

import argparse
import datetime
import json
from pathlib import Path

from vespa_sim import DEFAULT_CLEAN_DB

from . import DEFAULT_CONFIG_PATH, DEFAULT_RUNS_DIR
from .algorithm import run_genetic_breeding


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description="Run Vespa velutina model genetic calibration natively (no Docker).")
    parser.add_argument("--config", type=Path, default=DEFAULT_CONFIG_PATH, help="Path to GP JSON config.")
    parser.add_argument("--clean-db", type=Path, default=DEFAULT_CLEAN_DB, help="Path to data directory or environmental SQLite database.")
    parser.add_argument("--runs-dir", type=Path, default=DEFAULT_RUNS_DIR, help="Output directory for GP runs.")
    parser.add_argument("--run-id", type=str, default=None, help="Optional explicit run directory ID.")
    parser.add_argument("--name", type=str, default=None, help="Optional human-readable run name override.")
    parser.add_argument("--resume", action="store_true", help="Resume an existing run in-place from its checkpoint.")
    args = parser.parse_args(argv)

    cfg = json.loads(args.config.read_text(encoding="utf-8"))
    if args.name:
        cfg["run_name"] = args.name

    run_id = args.run_id or datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    run_dir = args.runs_dir / run_id
    mode_lbl = "Resuming" if args.resume else "Starting"
    print(f"[GP] {mode_lbl} run {run_id} -> {run_dir}", flush=True)
    summary = run_genetic_breeding(cfg, run_dir, clean_db_path=args.clean_db, resume=args.resume)
    print(f"[GP] Finished: {json.dumps(summary)}", flush=True)


if __name__ == "__main__":
    main()
