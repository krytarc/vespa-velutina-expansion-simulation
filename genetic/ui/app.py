"""Minimalist scientific web interface (Streamlit) for model genetic calibration."""

from __future__ import annotations

import datetime
import json
import subprocess
import sys
import time
from pathlib import Path
from typing import Any

import pandas as pd
import plotly.graph_objects as go
import streamlit as st

from genetic import DEFAULT_CONFIG_PATH, DEFAULT_RUNS_DIR
from vespa_sim import BIO_KEYS, DEFAULT_CLEAN_DB, DEFAULT_RESULTS_DB
from vespa_sim.results_db import ResultsDatabase

st.set_page_config(
    page_title="VESPA: GP Calibration",
    layout="wide",
    initial_sidebar_state="expanded",
)

CUSTOM_CSS = """
<style>
    .block-container {
        padding-top: 3.8rem;
        padding-bottom: 2rem;
        max-width: 1320px;
    }
    section[data-testid="stSidebar"] {
        border-right: 1px solid #22303a;
    }
    h1, h2, h3 {
        letter-spacing: -0.02em;
        font-weight: 600;
    }
    .gp-header {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        border-bottom: 1px solid #22303a;
        padding-bottom: 0.65rem;
        margin-bottom: 1.1rem;
    }
    .gp-title {
        font-size: 1.45rem;
        font-weight: 600;
        color: #eef4f7;
        margin: 0;
    }
    .gp-sub {
        font-size: 0.84rem;
        color: #8ba0ad;
    }
    .status-pill {
        display: inline-block;
        font-size: 0.72rem;
        font-weight: 600;
        letter-spacing: 0.05em;
        padding: 2px 8px;
        border-radius: 4px;
        text-transform: uppercase;
        border: 1px solid transparent;
    }
    .st-running { background: rgba(16, 185, 129, 0.14); color: #34d399; border-color: rgba(16, 185, 129, 0.35); }
    .st-done    { background: rgba(96, 165, 250, 0.14); color: #93c5fd; border-color: rgba(96, 165, 250, 0.35); }
    .st-stopped { background: rgba(245, 158, 11, 0.14); color: #fcd34d; border-color: rgba(245, 158, 11, 0.35); }
    .st-failed  { background: rgba(239, 68, 68, 0.14); color: #fca5a5; border-color: rgba(239, 68, 68, 0.35); }
    .st-unknown { background: rgba(148, 163, 184, 0.14); color: #cbd5e1; border-color: rgba(148, 163, 184, 0.3); }

    .bio-row {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        margin-top: 6px;
        margin-bottom: 12px;
    }
    .bio-tag {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-size: 0.76rem;
        padding: 3px 8px;
        border-radius: 4px;
        border: 1px solid #2a3b47;
    }
    .bio-on  { background: rgba(16, 185, 129, 0.16); border-color: rgba(16, 185, 129, 0.45); color: #a7f3d0; }
    .bio-off { background: rgba(15, 23, 30, 0.5); color: #64748b; }

    .param-row {
        border: 1px solid #22303a;
        border-radius: 6px;
        padding: 12px 14px;
        margin-bottom: 10px;
        background: rgba(17, 29, 37, 0.55);
    }
    div[data-testid="stMetric"] {
        background: rgba(17, 29, 37, 0.65);
        border: 1px solid #22303a;
        border-radius: 6px;
        padding: 10px 14px;
    }
</style>
"""
st.markdown(CUSTOM_CSS, unsafe_allow_html=True)

TEXT: dict[str, dict[str, Any]] = {
    "en": {
        "sidebar_title": "### VESPA GP Calibration",
        "lang_label": "Language",
        "section_label": "Section",
        "nav_runs": "Runs & overview",
        "nav_new": "New calibration",
        "nav_params": "Simulator parameters",
        "saved_runs": "Saved runs ({count})",
        "no_runs_sidebar": "No runs launched yet.",
        "none_val": "N/A",
        "states": {
            "running": ("Running", "st-running"),
            "done": ("Completed", "st-done"),
            "stopped": ("Stopped", "st-stopped"),
            "failed": ("Failed", "st-failed"),
        },
        "col_param": "Parameter",
        "col_value": "Value",
        "runs_title": "Calibration runs",
        "runs_sub": "Output directory: genetic/runs/",
        "runs_empty": "No calibration runs yet. Switch to New calibration to launch the first run.",
        "auto_refresh": "Auto 3 s",
        "btn_stop": "Stop",
        "toast_stop": "Stop signal sent; run will halt after the current generation.",
        "btn_refresh": "Refresh",
        "btn_send_sim": "Send to simulator",
        "promoted_desc": "Bred in GP ({run_id}), fitness {fitness}",
        "promoted_ok": "Saved parameter set {id} to vespa_results.sqlite and enabled it for the simulator.",
        "metric_gen": "Generation",
        "metric_best": "Best fitness",
        "metric_elapsed": "Elapsed time",
        "metric_progress": "Progress",
        "trace_best": "Best (global)",
        "trace_mean": "Population mean",
        "trace_worst": "Worst",
        "chart_fitness_title": "Fitness convergence",
        "chart_gen_axis": "Generation",
        "chart_fit_axis": "Fitness",
        "waiting_first_gen": "Waiting for the first generation to finish...",
        "bd_labels": ["Range", "Pattern", "Dispersion", "Cells", "Abundance"],
        "bd_title": "Best fitness breakdown",
        "active_bio": "**Active bioclimatic variables**",
        "yes": "on",
        "no": "off",
        "best_params_heading": "**Best model parameters**",
        "raw_json_exp": "Raw JSON (best.json)",
        "process_log_exp": "Process execution log",
        "empty_log": "(empty log)",
        "new_title": "New calibration",
        "new_sub": "Configuration saved to JSON before launch",
        "sec_basic": "**Basic settings**",
        "lbl_run_name": "Run name",
        "default_run_name": "default_calibration",
        "lbl_pop": "Population",
        "lbl_gens": "Generations",
        "lbl_workers": "CPU cores",
        "lbl_seed": "Seed",
        "sec_ops": "**Genetic operators**",
        "lbl_cross": "Crossover",
        "lbl_mut": "Mutation (p)",
        "lbl_sigma": "Mutation sigma",
        "lbl_elite": "Elite",
        "lbl_patience": "Early stop",
        "sec_sim_fit": "**Simulation & fitness weights**",
        "lbl_trials": "Dispersal trials",
        "lbl_end_year": "End year",
        "lbl_rep_seeds_mode": "Replication seeds mode",
        "mode_seeds_range": "Start seed + count (n)",
        "mode_seeds_list": "Manual list",
        "lbl_seed_start": "Start seed",
        "lbl_seed_count": "Count (n)",
        "lbl_rep_seeds": "Replication seeds (comma-separated)",
        "seeds_preview": "Seeds ({n}): {preview}",
        "warn_seeds": "Replication seeds must be a non-empty list of integers.",
        "lbl_w_range": "Range",
        "lbl_w_pattern": "Pattern",
        "lbl_w_disp": "Dispersion",
        "lbl_w_cells": "Cells",
        "lbl_w_count": "Abundance",
        "exp_full_json": "Full JSON configuration (parameter bounds and safety gates)",
        "btn_save_default": "Save as default JSON",
        "saved_default_ok": "Saved genetic/config.default.json.",
        "err_invalid_json": "Invalid JSON: {exc}",
        "btn_launch": "Launch calibration",
        "launch_ok": "Started run {run_id}. Switch to Runs & overview to monitor progress.",
        "err_launch": "Launch failed: {exc}",
        "params_title": "Simulator parameters",
        "params_sub": "Database: data/vespa_results.sqlite",
        "params_empty": "No parameter sets found in the results database.",
        "lbl_source": "Source",
        "lbl_fitness": "Fitness",
        "toggle_allowed": "Allowed in simulator",
        "exp_param_values": "Inspect parameter values",
        "import_heading": "**Import calibration result from genetic/runs/** ",
        "lbl_run": "Run",
        "lbl_set_name": "Parameter set name",
        "chk_allow_now": "Allow immediately",
        "btn_save_db": "Save set to database",
        "import_desc": "Imported from GP run {run_id}, fitness {fitness}",
        "import_ok": "Added parameter set {id} to vespa_results.sqlite.",
    },
    "pl": {
        "sidebar_title": "### VESPA Kalibracja GP",
        "lang_label": "Język",
        "section_label": "Sekcja",
        "nav_runs": "Przebiegi i podgląd",
        "nav_new": "Nowa kalibracja",
        "nav_params": "Parametry symulatora",
        "saved_runs": "Zapisane przebiegi ({count})",
        "no_runs_sidebar": "Brak uruchomionych przebiegów.",
        "none_val": "brak",
        "states": {
            "running": ("W trakcie", "st-running"),
            "done": ("Zakończony", "st-done"),
            "stopped": ("Zatrzymany", "st-stopped"),
            "failed": ("Błąd", "st-failed"),
        },
        "col_param": "Parametr",
        "col_value": "Wartość",
        "runs_title": "Przebiegi kalibracji",
        "runs_sub": "Katalog zapisu: genetic/runs/",
        "runs_empty": "Nie ma jeszcze żadnego przebiegu. Przejdź do sekcji Nowa kalibracja, aby uruchomić pierwszą hodowlę.",
        "auto_refresh": "Auto 3 s",
        "btn_stop": "Zatrzymaj",
        "toast_stop": "Wysłano sygnał zatrzymania po bieżącym pokoleniu.",
        "btn_refresh": "Odśwież",
        "btn_send_sim": "Przekaż do symulatora",
        "promoted_desc": "Wyhodowano w GP ({run_id}), fitness {fitness}",
        "promoted_ok": "Zapisano zestaw {id} w vespa_results.sqlite i udostępniono symulatorowi.",
        "metric_gen": "Pokolenie",
        "metric_best": "Najlepszy fitness",
        "metric_elapsed": "Czas trwania",
        "metric_progress": "Postęp",
        "trace_best": "Najlepszy (globalny)",
        "trace_mean": "Średnia populacji",
        "trace_worst": "Najsłabszy",
        "chart_fitness_title": "Przebieg funkcji fitness",
        "chart_gen_axis": "Pokolenie",
        "chart_fit_axis": "Fitness",
        "waiting_first_gen": "Oczekiwanie na zakończenie pierwszego pokolenia...",
        "bd_labels": ["Zasięg", "Wzorzec", "Rozproszenie", "Komórki", "Liczebność"],
        "bd_title": "Składowe najlepszego fitnessu",
        "active_bio": "**Aktywne zmienne klimatyczne**",
        "yes": "tak",
        "no": "nie",
        "best_params_heading": "**Najlepsze parametry modelu**",
        "raw_json_exp": "Surowy JSON (best.json)",
        "process_log_exp": "Log wykonania procesu",
        "empty_log": "(pusty log)",
        "new_title": "Nowa kalibracja",
        "new_sub": "Konfiguracja zapisywana w JSON przed uruchomieniem",
        "sec_basic": "**Podstawowe ustawienia**",
        "lbl_run_name": "Nazwa przebiegu",
        "default_run_name": "kalibracja_domyslna",
        "lbl_pop": "Populacja",
        "lbl_gens": "Pokolenia",
        "lbl_workers": "Rdzenie",
        "lbl_seed": "Seed",
        "sec_ops": "**Operatory genetyczne**",
        "lbl_cross": "Krzyżowanie",
        "lbl_mut": "Mutacja (p)",
        "lbl_sigma": "Sigma mutacji",
        "lbl_elite": "Elita",
        "lbl_patience": "Early stop",
        "sec_sim_fit": "**Symulacja i wagi funkcji fitness**",
        "lbl_trials": "Próby dyspersji",
        "lbl_end_year": "Rok końcowy",
        "lbl_rep_seeds_mode": "Tryb ziaren replikacji",
        "mode_seeds_range": "Początkowy seed + ilość (n)",
        "mode_seeds_list": "Lista ręczna",
        "lbl_seed_start": "Początkowy seed",
        "lbl_seed_count": "Ilość (n)",
        "lbl_rep_seeds": "Ziarna replikacji (oddzielone przecinkiem)",
        "seeds_preview": "Seedy ({n}): {preview}",
        "warn_seeds": "Ziarna replikacji muszą być niepustą listą liczb całkowitych.",
        "lbl_w_range": "Zasięg",
        "lbl_w_pattern": "Wzorzec",
        "lbl_w_disp": "Rozproszenie",
        "lbl_w_cells": "Komórki",
        "lbl_w_count": "Liczebność",
        "exp_full_json": "Pełna konfiguracja JSON (zakresy parametrów i bramki)",
        "btn_save_default": "Zapisz jako domyślny JSON",
        "saved_default_ok": "Zapisano genetic/config.default.json.",
        "err_invalid_json": "Niepoprawny JSON: {exc}",
        "btn_launch": "Uruchom kalibrację",
        "launch_ok": "Uruchomiono przebieg {run_id}. Przejdź do sekcji Przebiegi i podgląd.",
        "err_launch": "Błąd uruchamiania: {exc}",
        "params_title": "Parametry symulatora",
        "params_sub": "Baza danych: data/vespa_results.sqlite",
        "params_empty": "Brak zestawów parametrów w bazie wyników.",
        "lbl_source": "Źródło",
        "lbl_fitness": "Fitness",
        "toggle_allowed": "Dozwolony w symulatorze",
        "exp_param_values": "Podgląd wartości parametrów",
        "import_heading": "**Importuj wynik hodowli z katalogu genetic/runs/** ",
        "lbl_run": "Przebieg",
        "lbl_set_name": "Nazwa zestawu",
        "chk_allow_now": "Dozwolony od razu",
        "btn_save_db": "Zapisz zestaw do bazy",
        "import_desc": "Import z hodowli {run_id}, fitness {fitness}",
        "import_ok": "Dodano zestaw {id} do bazy vespa_results.sqlite.",
    },
}


def _get_lang() -> str:
    if "lang" not in st.session_state:
        qp = st.query_params.get("lang", "en")
        if isinstance(qp, list):
            qp = qp[0] if qp else "en"
        st.session_state["lang"] = "pl" if str(qp).lower() == "pl" else "en"
    return str(st.session_state["lang"])


def _tr(key: str, **kwargs: Any) -> Any:
    val = TEXT[_get_lang()][key]
    if isinstance(val, str) and kwargs:
        return val.format(**kwargs)
    return val


def _load_json(path: Path, default: Any = None) -> Any:
    if not path.is_file():
        return default
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError:
        return default


def _list_runs() -> list[dict[str, Any]]:
    DEFAULT_RUNS_DIR.mkdir(parents=True, exist_ok=True)
    items: list[dict[str, Any]] = []
    for d in sorted(DEFAULT_RUNS_DIR.iterdir(), reverse=True):
        if not d.is_dir():
            continue
        status = _load_json(d / "status.json", {}) or {}
        best = _load_json(d / "best.json", {}) or {}
        summary = _load_json(d / "summary.json", {}) or {}
        items.append(
            {
                "run_id": d.name,
                "dir": d,
                "run_name": status.get("run_name") or summary.get("run_name") or d.name,
                "state": status.get("state", "unknown"),
                "generation": int(status.get("generation", 0)),
                "total_generations": int(status.get("total_generations", 0)),
                "progress_pct": float(status.get("progress_pct", 0.0)),
                "best_fitness": best.get("fitness", status.get("best_fitness")),
                "elapsed_sec": float(status.get("elapsed_sec", summary.get("elapsed_sec", 0.0))),
                "status": status,
                "best": best,
                "summary": summary,
            }
        )
    return items


def _status_badge_html(state: str) -> str:
    state_map = _tr("states")
    label, cls = state_map.get(state, (state, "st-unknown"))
    return f'<span class="status-pill {cls}">{label}</span>'


def _format_params_table(model_params: dict[str, Any]) -> pd.DataFrame:
    rows = [
        ("R0", model_params.get("R0")),
        ("b", model_params.get("b")),
        ("terrain_gz_per_1000m", model_params.get("terrain_gz_per_1000m")),
        ("car_dispersal.probability", (model_params.get("car_dispersal") or {}).get("probability")),
        ("long_dispersal.probability", (model_params.get("long_dispersal") or {}).get("probability")),
    ]
    cw = model_params.get("cover_weights") or {}
    for k in ("agriculture", "forest", "other"):
        rows.append((f"cover_weights.{k}", cw.get(k)))
    ck = model_params.get("climate_k") or {}
    for b in BIO_KEYS:
        rows.append((f"climate_k.{b}", ck.get(b)))
    col_p = _tr("col_param")
    col_v = _tr("col_value")
    return pd.DataFrame(
        [
            {col_p: name, col_v: f"{val:.6f}" if isinstance(val, (int, float)) else str(val)}
            for name, val in rows
        ]
    )


def _render_sidebar(runs: list[dict[str, Any]]) -> str:
    with st.sidebar:
        cur_lang = _get_lang()
        st.markdown(_tr("sidebar_title"))
        chosen_lang = st.radio(
            _tr("lang_label"),
            options=["en", "pl"],
            format_func=lambda code: "English (EN)" if code == "en" else "Polski (PL)",
            index=0 if cur_lang == "en" else 1,
            horizontal=True,
            label_visibility="collapsed",
        )
        if chosen_lang != cur_lang:
            st.session_state["lang"] = chosen_lang
            st.query_params["lang"] = chosen_lang
            st.rerun()

        page_keys = ["runs", "new", "params"]
        page_labels = {
            "runs": _tr("nav_runs"),
            "new": _tr("nav_new"),
            "params": _tr("nav_params"),
        }
        page = st.radio(
            _tr("section_label"),
            options=page_keys,
            format_func=lambda k: page_labels[k],
            label_visibility="collapsed",
        )
        st.divider()
        st.caption(_tr("saved_runs", count=len(runs)))
        if not runs:
            st.caption(_tr("no_runs_sidebar"))
        else:
            for r in runs[:12]:
                fit_txt = f"{r['best_fitness']:.4f}" if isinstance(r["best_fitness"], (int, float)) else _tr("none_val")
                is_sel = st.session_state.get("selected_run_id") == r["run_id"]
                btn_label = f"{r['run_name']} ({fit_txt})"
                if st.button(
                    btn_label,
                    key=f"side_{r['run_id']}",
                    type="primary" if is_sel else "secondary",
                    use_container_width=True,
                ):
                    st.session_state["selected_run_id"] = r["run_id"]
                    st.rerun()
        return str(page)


def _render_runs_view(runs: list[dict[str, Any]], rdb: ResultsDatabase) -> None:
    st.markdown(
        f'<div class="gp-header"><span class="gp-title">{_tr("runs_title")}</span>'
        f'<span class="gp-sub">{_tr("runs_sub")}</span></div>',
        unsafe_allow_html=True,
    )

    if not runs:
        st.info(_tr("runs_empty"))
        return

    run_ids = [r["run_id"] for r in runs]
    sel_id = st.session_state.get("selected_run_id")
    if sel_id not in run_ids:
        sel_id = run_ids[0]
        st.session_state["selected_run_id"] = sel_id

    chosen = next(r for r in runs if r["run_id"] == sel_id)

    top_l, top_r = st.columns([3, 2])
    with top_l:
        st.markdown(
            f"**{chosen['run_name']}** &nbsp; `{chosen['run_id']}` &nbsp; {_status_badge_html(chosen['state'])}",
            unsafe_allow_html=True,
        )
        msg = chosen["status"].get("message", "")
        if msg:
            st.caption(msg)

    with top_r:
        act_cols = st.columns([1, 1, 1.3])
        auto_ref = False
        if chosen["state"] == "running":
            auto_ref = act_cols[0].checkbox(_tr("auto_refresh"), value=True)
            if act_cols[1].button(_tr("btn_stop"), use_container_width=True):
                (chosen["dir"] / "stop.flag").write_text("stop", encoding="utf-8")
                st.toast(_tr("toast_stop"))
        else:
            if act_cols[0].button(_tr("btn_refresh"), use_container_width=True):
                st.rerun()

        has_best = bool(chosen["best"] and chosen["best"].get("model_params"))
        if act_cols[2].button(
            _tr("btn_send_sim"),
            type="primary",
            disabled=not has_best,
            use_container_width=True,
        ):
            saved = rdb.save_parameter_set(
                name=f"{chosen['run_name']} ({chosen['run_id']})",
                description=_tr("promoted_desc", run_id=chosen["run_id"], fitness=chosen["best"].get("fitness")),
                source="gp",
                gp_run_id=chosen["run_id"],
                fitness_score=chosen["best"].get("fitness"),
                params=chosen["best"]["model_params"],
                masks=chosen["best"].get("masks"),
                allowed_for_simulation=True,
            )
            st.success(_tr("promoted_ok", id=saved["id"]))

    st.progress(min(1.0, max(0.0, chosen["progress_pct"] / 100.0)))

    m1, m2, m3, m4 = st.columns(4)
    m1.metric(_tr("metric_gen"), f"{chosen['generation']} / {chosen['total_generations']}")
    m2.metric(
        _tr("metric_best"),
        f"{chosen['best_fitness']:.4f}" if isinstance(chosen["best_fitness"], (int, float)) else _tr("none_val"),
    )
    m3.metric(_tr("metric_elapsed"), f"{chosen['elapsed_sec']:.1f} s")
    m4.metric(_tr("metric_progress"), f"{chosen['progress_pct']:.0f}%")

    history = _load_json(chosen["dir"] / "history.json", []) or []
    if history:
        df = pd.DataFrame(history)
        fig = go.Figure()
        fig.add_trace(
            go.Scatter(
                x=df["generation"],
                y=df["overall_best_fitness"],
                name=_tr("trace_best"),
                line=dict(color="#10b981", width=2.8),
            )
        )
        fig.add_trace(
            go.Scatter(
                x=df["generation"],
                y=df["mean_fitness"],
                name=_tr("trace_mean"),
                line=dict(color="#60a5fa", width=1.8),
            )
        )
        fig.add_trace(
            go.Scatter(
                x=df["generation"],
                y=df["worst_fitness"],
                name=_tr("trace_worst"),
                line=dict(color="#f87171", width=1.3, dash="dot"),
            )
        )
        fig.update_layout(
            title=dict(text=_tr("chart_fitness_title"), font=dict(size=14)),
            xaxis_title=_tr("chart_gen_axis"),
            yaxis_title=_tr("chart_fit_axis"),
            height=340,
            template="plotly_dark",
            paper_bgcolor="rgba(0,0,0,0)",
            plot_bgcolor="rgba(17,29,37,0.45)",
            legend=dict(orientation="h", yanchor="bottom", y=1.02, xanchor="right", x=1),
            margin=dict(l=40, r=16, t=48, b=36),
        )
        fig.update_xaxes(gridcolor="#22303a")
        fig.update_yaxes(gridcolor="#22303a")
        st.plotly_chart(fig, use_container_width=True)
    else:
        st.caption(_tr("waiting_first_gen"))

    best_doc = chosen["best"] or {}
    if best_doc.get("model_params"):
        col_left, col_right = st.columns([1.05, 1.0], gap="large")
        with col_left:
            bd = best_doc.get("breakdown")
            if bd:
                labels = _tr("bd_labels")
                vals = [
                    bd["range_score"],
                    bd["pattern_score"],
                    bd["dispersion_score"],
                    bd["sparsity_score"],
                    bd["count_score"],
                ]
                bar_fig = go.Figure(
                    go.Bar(
                        x=vals,
                        y=labels,
                        orientation="h",
                        marker_color="#10b981",
                        text=[f"{v:.3f}" for v in vals],
                        textposition="outside",
                    )
                )
                bar_fig.update_layout(
                    title=dict(text=_tr("bd_title"), font=dict(size=14)),
                    xaxis=dict(range=[0, 1.08], gridcolor="#22303a"),
                    yaxis=dict(autorange="reversed"),
                    height=260,
                    template="plotly_dark",
                    paper_bgcolor="rgba(0,0,0,0)",
                    plot_bgcolor="rgba(17,29,37,0.45)",
                    margin=dict(l=16, r=24, t=42, b=24),
                )
                st.plotly_chart(bar_fig, use_container_width=True)

            masks = best_doc.get("masks") or []
            if len(masks) == len(BIO_KEYS):
                st.markdown(_tr("active_bio"))
                yes_lbl, no_lbl = _tr("yes"), _tr("no")
                tags = "".join(
                    f'<span class="bio-tag {"bio-on" if m else "bio-off"}">{bio}: {yes_lbl if m else no_lbl}</span>'
                    for bio, m in zip(BIO_KEYS, masks)
                )
                st.markdown(f'<div class="bio-row">{tags}</div>', unsafe_allow_html=True)

        with col_right:
            st.markdown(_tr("best_params_heading"))
            st.dataframe(
                _format_params_table(best_doc["model_params"]),
                use_container_width=True,
                hide_index=True,
                height=340,
            )
            with st.expander(_tr("raw_json_exp")):
                st.code(json.dumps(best_doc["model_params"], indent=2), language="json")

    log_path = chosen["dir"] / "runner.log"
    if log_path.is_file():
        with st.expander(_tr("process_log_exp")):
            lines = log_path.read_text(encoding="utf-8", errors="replace").splitlines()
            st.code("\n".join(lines[-40:]) if lines else _tr("empty_log"), language="text")

    if auto_ref and chosen["state"] == "running":
        time.sleep(3)
        st.rerun()


def _render_new_calibration_view() -> None:
    st.markdown(
        f'<div class="gp-header"><span class="gp-title">{_tr("new_title")}</span>'
        f'<span class="gp-sub">{_tr("new_sub")}</span></div>',
        unsafe_allow_html=True,
    )

    if "gp_config" not in st.session_state:
        st.session_state["gp_config"] = _load_json(DEFAULT_CONFIG_PATH, {})
    cfg = st.session_state["gp_config"]

    st.markdown(_tr("sec_basic"))
    r1, r2, r3, r4, r5 = st.columns([2.2, 1, 1, 1, 1])
    cfg["run_name"] = r1.text_input(_tr("lbl_run_name"), value=cfg.get("run_name", _tr("default_run_name")))
    cfg["algorithm"]["population_size"] = r2.number_input(_tr("lbl_pop"), 4, 500, int(cfg["algorithm"]["population_size"]))
    cfg["algorithm"]["generations"] = r3.number_input(_tr("lbl_gens"), 1, 1000, int(cfg["algorithm"]["generations"]))
    cfg["algorithm"]["workers"] = r4.number_input(_tr("lbl_workers"), 1, 32, int(cfg["algorithm"]["workers"]))
    cfg["algorithm"]["seed"] = r5.number_input(_tr("lbl_seed"), 0, 99999999, int(cfg["algorithm"]["seed"]))

    st.markdown(_tr("sec_ops"))
    o1, o2, o3, o4, o5 = st.columns(5)
    cfg["algorithm"]["crossover_rate"] = o1.number_input(_tr("lbl_cross"), 0.0, 1.0, float(cfg["algorithm"]["crossover_rate"]), 0.05)
    cfg["algorithm"]["mutation_rate"] = o2.number_input(_tr("lbl_mut"), 0.0, 1.0, float(cfg["algorithm"]["mutation_rate"]), 0.05)
    cfg["algorithm"]["mutation_sigma"] = o3.number_input(_tr("lbl_sigma"), 0.01, 0.5, float(cfg["algorithm"]["mutation_sigma"]), 0.01)
    cfg["algorithm"]["elite_count"] = o4.number_input(_tr("lbl_elite"), 1, 20, int(cfg["algorithm"]["elite_count"]))
    cfg["algorithm"]["patience"] = o5.number_input(_tr("lbl_patience"), 1, 200, int(cfg["algorithm"]["patience"]))

    st.markdown(_tr("sec_sim_fit"))
    s1, s2, s3 = st.columns([1, 1, 1.8])
    cfg["simulation"]["dispersal_trials_per_source"] = s1.number_input(
        _tr("lbl_trials"), 50, 2000, int(cfg["simulation"]["dispersal_trials_per_source"]), step=50
    )
    cfg["simulation"]["end_year"] = s2.number_input(_tr("lbl_end_year"), 2006, 2025, int(cfg["simulation"]["end_year"]))

    cur_seeds = [int(x) for x in (cfg.get("replication_seeds") or [101])]
    is_consecutive = len(cur_seeds) >= 1 and cur_seeds == list(range(cur_seeds[0], cur_seeds[0] + len(cur_seeds)))
    if "rep_seeds_mode" not in st.session_state:
        st.session_state["rep_seeds_mode"] = "range" if is_consecutive else "list"

    with s3:
        seed_mode = st.radio(
            _tr("lbl_rep_seeds_mode"),
            options=["range", "list"],
            format_func=lambda m: _tr("mode_seeds_range") if m == "range" else _tr("mode_seeds_list"),
            horizontal=True,
            key="rep_seeds_mode",
        )
        if seed_mode == "range":
            rc1, rc2 = st.columns(2)
            start_seed = rc1.number_input(
                _tr("lbl_seed_start"),
                min_value=0,
                max_value=99999999,
                value=int(cur_seeds[0]),
                step=1,
            )
            seed_count = rc2.number_input(
                _tr("lbl_seed_count"),
                min_value=1,
                max_value=200,
                value=max(1, len(cur_seeds)),
                step=1,
            )
            gen_seeds = list(range(int(start_seed), int(start_seed) + int(seed_count)))
            cfg["replication_seeds"] = gen_seeds
            if len(gen_seeds) <= 6:
                preview_txt = ", ".join(str(x) for x in gen_seeds)
            else:
                preview_txt = f"{gen_seeds[0]}, {gen_seeds[1]}, {gen_seeds[2]}, ..., {gen_seeds[-1]}"
            st.caption(_tr("seeds_preview", n=len(gen_seeds), preview=preview_txt))
        else:
            seeds_str = st.text_input(
                _tr("lbl_rep_seeds"),
                value=",".join(str(x) for x in cur_seeds),
            )
            try:
                parsed_seeds = [int(x.strip()) for x in seeds_str.split(",") if x.strip()]
                if not parsed_seeds:
                    st.warning(_tr("warn_seeds"))
                else:
                    cfg["replication_seeds"] = parsed_seeds
            except ValueError:
                st.warning(_tr("warn_seeds"))

    w1, w2, w3, w4, w5 = st.columns(5)
    cfg["fitness"]["range_weight"] = w1.number_input(_tr("lbl_w_range"), 0.0, 1.0, float(cfg["fitness"]["range_weight"]), 0.05)
    cfg["fitness"]["density_pattern_weight"] = w2.number_input(_tr("lbl_w_pattern"), 0.0, 1.0, float(cfg["fitness"]["density_pattern_weight"]), 0.05)
    cfg["fitness"]["dispersion_weight"] = w3.number_input(_tr("lbl_w_disp"), 0.0, 1.0, float(cfg["fitness"]["dispersion_weight"]), 0.05)
    cfg["fitness"]["cell_sparsity_weight"] = w4.number_input(_tr("lbl_w_cells"), 0.0, 1.0, float(cfg["fitness"]["cell_sparsity_weight"]), 0.05)
    cfg["fitness"]["count_weight"] = w5.number_input(_tr("lbl_w_count"), 0.0, 1.0, float(cfg["fitness"]["count_weight"]), 0.05)

    with st.expander(_tr("exp_full_json")):
        edited_json = st.text_area(
            "JSON",
            value=json.dumps(cfg, indent=2),
            height=340,
            label_visibility="collapsed",
        )

    st.divider()
    b1, b2, _ = st.columns([1.2, 1.2, 2.5])
    if b1.button(_tr("btn_save_default"), use_container_width=True):
        try:
            parsed = json.loads(edited_json)
            DEFAULT_CONFIG_PATH.write_text(json.dumps(parsed, indent=2), encoding="utf-8")
            st.session_state["gp_config"] = parsed
            st.success(_tr("saved_default_ok"))
        except json.JSONDecodeError as exc:
            st.error(_tr("err_invalid_json", exc=exc))

    if b2.button(_tr("btn_launch"), type="primary", use_container_width=True):
        try:
            parsed = json.loads(edited_json)
            run_id = datetime.datetime.now(datetime.timezone.utc).strftime("%Y%m%dT%H%M%SZ")
            run_dir = DEFAULT_RUNS_DIR / run_id
            run_dir.mkdir(parents=True, exist_ok=True)
            cfg_file = run_dir / "config.launch.json"
            cfg_file.write_text(json.dumps(parsed, indent=2), encoding="utf-8")

            log_file = (run_dir / "runner.log").open("w", encoding="utf-8")
            subprocess.Popen(
                [
                    sys.executable,
                    "-m",
                    "genetic.runner",
                    "--config",
                    str(cfg_file),
                    "--clean-db",
                    str(DEFAULT_CLEAN_DB),
                    "--runs-dir",
                    str(DEFAULT_RUNS_DIR),
                    "--run-id",
                    run_id,
                ],
                stdout=log_file,
                stderr=subprocess.STDOUT,
            )
            st.session_state["selected_run_id"] = run_id
            st.success(_tr("launch_ok", run_id=run_id))
        except Exception as exc:
            st.error(_tr("err_launch", exc=exc))


def _render_simulator_params_view(runs: list[dict[str, Any]], rdb: ResultsDatabase) -> None:
    st.markdown(
        f'<div class="gp-header"><span class="gp-title">{_tr("params_title")}</span>'
        f'<span class="gp-sub">{_tr("params_sub")}</span></div>',
        unsafe_allow_html=True,
    )

    saved_params = rdb.list_parameter_sets(only_allowed=False)
    if not saved_params:
        st.info(_tr("params_empty"))
    else:
        for ps in saved_params:
            st.markdown('<div class="param-row">', unsafe_allow_html=True)
            c1, c2, c3, c4 = st.columns([3.2, 1.0, 1.0, 1.5])
            with c1:
                st.markdown(f"**{ps['name']}** &nbsp; `{ps['id']}`")
                desc = (
                    ("Domyślny zestaw parametrów modelu." if _get_lang() == "pl" else "Default calibrated model parameter set.")
                    if ps["id"] == "prm_default"
                    else ps["description"]
                )
                if desc:
                    st.caption(desc)
            c2.caption(_tr("lbl_source"))
            c2.write(ps["source"])
            c3.caption(_tr("lbl_fitness"))
            c3.write(f"{ps['fitness_score']:.4f}" if ps["fitness_score"] is not None else _tr("none_val"))
            with c4:
                new_allow = st.toggle(
                    _tr("toggle_allowed"),
                    value=ps["allowed_for_simulation"],
                    key=f"allow_{ps['id']}",
                )
                if new_allow != ps["allowed_for_simulation"]:
                    rdb.set_parameter_allowed(ps["id"], new_allow)
                    st.rerun()
            with st.expander(_tr("exp_param_values")):
                st.dataframe(_format_params_table(ps["params"]), use_container_width=True, hide_index=True)
            st.markdown("</div>", unsafe_allow_html=True)

    promotable = [r for r in runs if r["best"] and r["best"].get("model_params")]
    if promotable:
        st.divider()
        st.markdown(_tr("import_heading"))
        f1, f2, f3 = st.columns([1.6, 2.0, 1.2])
        p_run_id = f1.selectbox(_tr("lbl_run"), [r["run_id"] for r in promotable])
        p_run = next(r for r in promotable if r["run_id"] == p_run_id)
        p_name = f2.text_input(_tr("lbl_set_name"), value=f"{p_run['run_name']} ({p_run['run_id']})")
        p_allow = f3.checkbox(_tr("chk_allow_now"), value=True)
        if st.button(_tr("btn_save_db"), type="primary"):
            saved = rdb.save_parameter_set(
                name=p_name,
                description=_tr("import_desc", run_id=p_run["run_id"], fitness=p_run["best"].get("fitness")),
                source="gp",
                gp_run_id=p_run["run_id"],
                fitness_score=p_run["best"].get("fitness"),
                params=p_run["best"]["model_params"],
                masks=p_run["best"].get("masks"),
                allowed_for_simulation=p_allow,
            )
            st.success(_tr("import_ok", id=saved["id"]))
            st.rerun()


def main() -> None:
    runs = _list_runs()
    rdb = ResultsDatabase(DEFAULT_RESULTS_DB)
    page = _render_sidebar(runs)

    if page == "runs":
        _render_runs_view(runs, rdb)
    elif page == "new":
        _render_new_calibration_view()
    else:
        _render_simulator_params_view(runs, rdb)


if __name__ == "__main__":
    main()
