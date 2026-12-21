"""Read-only SQLite data loader for the split environmental databases in data/."""

from __future__ import annotations

import sqlite3
import zlib
from dataclasses import dataclass
from pathlib import Path

import numpy as np

from . import BIO_KEYS, COVER_KEYS, DEFAULT_CLEAN_DB

ENVIRONMENT_DB_NAME = "vespa_environment.sqlite"
LEGACY_CLEAN_DB_NAME = "vespa_clean.sqlite"


@dataclass(frozen=True)
class GridMeta:
    crs: str
    resolution_m: float
    rows: int
    cols: int
    west: float
    north: float
    east: float
    south: float
    origin: str

    @property
    def cell_km(self) -> float:
        return self.resolution_m / 1000.0


def _resolve_db_files(db_path: Path) -> tuple[Path, tuple[Path, ...]]:
    """Resolve a data directory or database file into (primary_db, all_layer_dbs)."""
    if db_path.is_dir():
        env_db = db_path / ENVIRONMENT_DB_NAME
        if env_db.is_file():
            shards = [env_db, *sorted(p for p in db_path.glob("vespa_climate*.sqlite") if p.is_file())]
            return env_db, tuple(shards)
        legacy = db_path / LEGACY_CLEAN_DB_NAME
        if legacy.is_file():
            return legacy, (legacy,)
        raise FileNotFoundError(
            f"Clean SQLite database not found in directory: {db_path} "
            f"(expected {ENVIRONMENT_DB_NAME} or {LEGACY_CLEAN_DB_NAME})"
        )

    if db_path.is_file():
        if db_path.name == ENVIRONMENT_DB_NAME:
            shards = [db_path, *sorted(p for p in db_path.parent.glob("vespa_climate*.sqlite") if p.is_file())]
            return db_path, tuple(shards)
        return db_path, (db_path,)

    # Backwards compatibility if a caller still points to data/vespa_clean.sqlite after split.
    if db_path.name == LEGACY_CLEAN_DB_NAME:
        env_db = db_path.parent / ENVIRONMENT_DB_NAME
        if env_db.is_file():
            shards = [env_db, *sorted(p for p in db_path.parent.glob("vespa_climate*.sqlite") if p.is_file())]
            return env_db, tuple(shards)

    raise FileNotFoundError(f"Clean SQLite database not found: {db_path}")


class CleanDatabase:
    """Fast, thread-safe read-only loader for split environmental SQLite databases with in-memory caching."""

    def __init__(self, db_path: Path | str = DEFAULT_CLEAN_DB):
        self.db_path = Path(db_path)
        self._primary_db, self._layer_dbs = _resolve_db_files(self.db_path)
        self._meta: GridMeta | None = None
        self._countries_map: dict[int, str] | None = None
        self._iso_to_id: dict[str, int] | None = None
        self._layer_cache: dict[tuple[str, str, int], np.ndarray] = {}
        self._layer_index: dict[tuple[str, str, int], Path] | None = None
        self._available_years: dict[str, list[int]] | None = None
        self._climate_ref: dict[str, float] | None = None

    @property
    def db_files(self) -> tuple[Path, ...]:
        return self._layer_dbs

    def _connect(self, path: Path | None = None) -> sqlite3.Connection:
        target = path or self._primary_db
        conn = sqlite3.connect(f"file:{target}?mode=ro", uri=True, timeout=30.0)
        return conn

    def _ensure_layer_index(self) -> None:
        if self._layer_index is not None and self._available_years is not None:
            return
        index: dict[tuple[str, str, int], Path] = {}
        years_by_cat: dict[str, set[int]] = {}
        for shard in self._layer_dbs:
            with self._connect(shard) as conn:
                rows = conn.execute("SELECT category, variable, year FROM grid_layers").fetchall()
            for cat, var, yr in rows:
                c_str, v_str, y_int = str(cat), str(var), int(yr)
                index[(c_str, v_str, y_int)] = shard
                years_by_cat.setdefault(c_str, set()).add(y_int)
        self._layer_index = index
        self._available_years = {cat: sorted(yrs) for cat, yrs in years_by_cat.items()}

    @property
    def meta(self) -> GridMeta:
        if self._meta is None:
            with self._connect() as conn:
                row = conn.execute(
                    "SELECT crs, resolution_m, rows, cols, west, north, east, south, origin FROM grid_meta WHERE id = 1"
                ).fetchone()
            self._meta = GridMeta(*row)
        return self._meta

    def countries_lookup(self) -> dict[int, str]:
        if self._countries_map is None:
            with self._connect() as conn:
                rows = conn.execute("SELECT id, iso3 FROM countries ORDER BY id").fetchall()
            self._countries_map = {int(i): str(iso) for i, iso in rows}
            self._iso_to_id = {str(iso): int(i) for i, iso in rows}
        return self._countries_map

    def country_id(self, iso3: str) -> int:
        self.countries_lookup()
        assert self._iso_to_id is not None
        return self._iso_to_id[iso3.upper()]

    def available_years(self, category: str) -> list[int]:
        self._ensure_layer_index()
        assert self._available_years is not None
        return list(self._available_years.get(category, []))

    def resolve_year(self, category: str, year: int) -> int:
        """Return exact year if available, otherwise clamp to nearest previous (or earliest) year."""
        yrs = self.available_years(category)
        if not yrs:
            raise ValueError(f"No layers found for category '{category}'.")
        if year in yrs:
            return year
        prev = [y for y in yrs if y <= year]
        return prev[-1] if prev else yrs[0]

    def load_layer(self, category: str, variable: str, year: int = 0) -> np.ndarray:
        eff_year = 0 if year == 0 else self.resolve_year(category, year)
        key = (category, variable, eff_year)
        cached = self._layer_cache.get(key)
        if cached is not None:
            return cached
        self._ensure_layer_index()
        assert self._layer_index is not None
        shard = self._layer_index.get(key)
        if shard is None:
            raise KeyError(f"Layer not found: {category}/{variable}/{eff_year}")
        with self._connect(shard) as conn:
            row = conn.execute(
                "SELECT rows, cols, dtype, compression, data FROM grid_layers "
                "WHERE category = ? AND variable = ? AND year = ?",
                (category, variable, eff_year),
            ).fetchone()
        if row is None:
            raise KeyError(f"Layer not found: {category}/{variable}/{eff_year}")
        r, c, dtype_s, comp, blob = row
        raw = zlib.decompress(blob) if comp == "zlib" else blob
        arr = np.frombuffer(raw, dtype=np.dtype(dtype_s)).reshape((r, c)).copy()
        self._layer_cache[key] = arr
        return arr

    def elevation(self) -> np.ndarray:
        return self.load_layer("elevation", "elevation", 0)

    def countries_grid(self) -> np.ndarray:
        return self.load_layer("mask", "countries", 0)

    def population(self, year: int) -> np.ndarray:
        return self.load_layer("population", "population", year)

    def beehive_density(self, year: int) -> np.ndarray:
        return self.load_layer("bees", "beehive_density", year)

    def landcover(self, year: int) -> dict[str, np.ndarray]:
        return {var: self.load_layer("landcover", var, year) for var in COVER_KEYS}

    def climate(self, year: int, variables: tuple[str, ...] = BIO_KEYS) -> dict[str, np.ndarray]:
        return {bio: self.load_layer("climate", bio, year) for bio in variables}

    def active_mask(self, year: int) -> np.ndarray:
        """Cell is active when elevation, population, landcover, and all 7 BIO variables are finite."""
        elev = self.elevation()
        pop = self.population(year)
        lc = self.landcover(year)
        clim = self.climate(year)
        mask = np.isfinite(elev) & np.isfinite(pop)
        for arr in lc.values():
            mask &= np.isfinite(arr)
        for arr in clim.values():
            mask &= np.isfinite(arr)
        return mask.astype(np.uint8)

    def french_climate_reference(self, ref_years: tuple[int, ...] = tuple(range(2004, 2014))) -> dict[str, float]:
        """Compute fixed French calibration climate mean over 2004-2013 active land cells."""
        if self._climate_ref is not None:
            return dict(self._climate_ref)
        fra_id = self.country_id("FRA")
        fra_mask = self.countries_grid() == fra_id
        sums = {bio: 0.0 for bio in BIO_KEYS}
        counts = {bio: 0 for bio in BIO_KEYS}
        for yr in ref_years:
            act = self.active_mask(yr).astype(bool)
            lc = self.landcover(yr)
            land = (lc["water"] < 1.0) & np.isfinite(lc["water"])
            sel = fra_mask & act & land
            clim = self.climate(yr)
            for bio in BIO_KEYS:
                vals = clim[bio][sel]
                sums[bio] += float(np.sum(vals, dtype=np.float64))
                counts[bio] += int(vals.size)
        self._climate_ref = {bio: sums[bio] / counts[bio] for bio in BIO_KEYS}
        return dict(self._climate_ref)

    def load_observations(
        self,
        source: str,
        *,
        years: list[int] | None = None,
        country: str | None = None,
    ) -> dict[int, list[tuple[int, int, int]]]:
        """Return {year: [(x, y, count), ...]} for 'gbif_nests_fr' or 'gbif_occurrences'."""
        clauses = ["source = ?"]
        args: list = [source]
        if years:
            placeholders = ",".join("?" for _ in years)
            clauses.append(f"year IN ({placeholders})")
            args.extend(int(y) for y in years)
        if country:
            clauses.append("country = ?")
            args.append(country.upper())
        sql = f"SELECT year, x, y, count FROM observations WHERE {' AND '.join(clauses)} ORDER BY year, y, x"
        out: dict[int, list[tuple[int, int, int]]] = {}
        with self._connect() as conn:
            for yr, x, y, cnt in conn.execute(sql, args):
                out.setdefault(int(yr), []).append((int(x), int(y), int(cnt)))
        return out

    def load_environment_bundle(self, start_year: int, end_year: int) -> dict:
        """Preload all grids required for running the simulation model across [start_year..end_year]."""
        years = list(range(start_year, end_year + 1))
        climate_by_year = {}
        pop_by_year = {}
        cover_by_year = {}
        active_by_year = {}
        year_substitutions: dict[str, dict[int, int]] = {"climate": {}, "population": {}, "landcover": {}}

        for yr in years:
            eff_c = self.resolve_year("climate", yr)
            eff_p = self.resolve_year("population", yr)
            eff_l = self.resolve_year("landcover", yr)
            if eff_c != yr:
                year_substitutions["climate"][yr] = eff_c
            if eff_p != yr:
                year_substitutions["population"][yr] = eff_p
            if eff_l != yr:
                year_substitutions["landcover"][yr] = eff_l
            climate_by_year[yr] = self.climate(yr)
            pop_by_year[yr] = self.population(yr)
            cover_by_year[yr] = self.landcover(yr)
            active_by_year[yr] = self.active_mask(yr)

        return {
            "meta": self.meta,
            "elevation": self.elevation(),
            "countries_grid": self.countries_grid(),
            "countries_lookup": self.countries_lookup(),
            "climate_ref": self.french_climate_reference(),
            "climate_by_year": climate_by_year,
            "population_by_year": pop_by_year,
            "cover_by_year": cover_by_year,
            "active_by_year": active_by_year,
            "year_substitutions": year_substitutions,
        }
