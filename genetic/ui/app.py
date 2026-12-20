"""Minimalist scientific web interface (Streamlit) for Model 6 genetic calibration."""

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
    page_title="VESPA: Kalibracja GP",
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

STATE_LABELS = {
    "running": ("W trakcie", "st-running"),
    "done": ("Zakończony", "st-done"),
    "stopped": ("Zatrzymany", "st-stopped"),
    "failed": ("Błąd", "st-failed"),
}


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
    label, cls = STATE_LABELS.get(state, (state, "st-unknown"))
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
    return pd.DataFrame(
        [
            {"Parametr": name, "Wartość": f"{val:.6f}" if isinstance(val, (int, float)) else str(val)}
            for name, val in rows
        ]
    )


def _render_sidebar(runs: list[dict[str, Any]]) -> str:
    with st.sidebar:
        st.markdown("### VESPA Kalibracja GP")
        page = st.radio(
            "Sekcja",
            options=["Przebiegi i podgląd", "Nowa kalibracja", "Parametry symulatora"],
            label_visibility="collapsed",
        )
        st.divider()
        st.caption(f"Zapisane przebiegi ({len(runs)})")
        if not runs:
            st.caption("Brak uruchomionych przebiegów.")
        else:
            for r in runs[:12]:
                fit_txt = f"{r['best_fitness']:.4f}" if isinstance(r["best_fitness"], (int, float)) else "brak"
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
        return page


def _render_runs_view(runs: list[dict[str, Any]], rdb: ResultsDatabase) -> None:
    st.markdown(
        '<div class="gp-header"><span class="gp-title">Przebiegi kalibracji</span>'
        '<span class="gp-sub">Katalog zapisu: genetic/runs/</span></div>',
        unsafe_allow_html=True,
    )

    if not runs:
        st.info("Nie ma jeszcze żadnego przebiegu. Przejdź do sekcji Nowa kalibracja, aby uruchomić pierwszą hodowlę.")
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
            auto_ref = act_cols[0].checkbox("Auto 3 s", value=True)
            if act_cols[1].button("Zatrzymaj", use_container_width=True):
                (chosen["dir"] / "stop.flag").write_text("stop", encoding="utf-8")
                st.toast("Wysłano sygnał zatrzymania po bieżącym pokoleniu.")
        else:
            if act_cols[0].button("Odśwież", use_container_width=True):
                st.rerun()

        has_best = bool(chosen["best"] and chosen["best"].get("model_params"))
        if act_cols[2].button(
            "Przekaż do symulatora",
            type="primary",
            disabled=not has_best,
            use_container_width=True,
        ):
            saved = rdb.save_parameter_set(
                name=f"{chosen['run_name']} ({chosen['run_id']})",
                description=f"Wyhodowano w GP ({chosen['run_id']}), fitness {chosen['best'].get('fitness')}",
                source="gp",
                gp_run_id=chosen["run_id"],
                fitness_score=chosen["best"].get("fitness"),
                params=chosen["best"]["model_params"],
                masks=chosen["best"].get("masks"),
                allowed_for_simulation=True,
            )
            st.success(f"Zapisano zestaw {saved['id']} w vespa_results.sqlite i udostępniono symulatorowi.")

    st.progress(min(1.0, max(0.0, chosen["progress_pct"] / 100.0)))

    m1, m2, m3, m4 = st.columns(4)
    m1.metric("Pokolenie", f"{chosen['generation']} / {chosen['total_generations']}")
    m2.metric(
        "Najlepszy fitness",
        f"{chosen['best_fitness']:.4f}" if isinstance(chosen["best_fitness"], (int, float)) else "brak",
    )
    m3.metric("Czas trwania", f"{chosen['elapsed_sec']:.1f} s")
    m4.metric("Postęp", f"{chosen['progress_pct']:.0f}%")

    history = _load_json(chosen["dir"] / "history.json", []) or []
    if history:
        df = pd.DataFrame(history)
        fig = go.Figure()
        fig.add_trace(
            go.Scatter(
                x=df["generation"],
                y=df["overall_best_fitness"],
                name="Najlepszy (globalny)",
                line=dict(color="#10b981", width=2.8),
            )
        )
        fig.add_trace(
            go.Scatter(
                x=df["generation"],
                y=df["mean_fitness"],
                name="Średnia populacji",
                line=dict(color="#60a5fa", width=1.8),
            )
        )
        fig.add_trace(
            go.Scatter(
                x=df["generation"],
                y=df["worst_fitness"],
                name="Najsłabszy",
                line=dict(color="#f87171", width=1.3, dash="dot"),
            )
        )
        fig.update_layout(
            title=dict(text="Przebieg funkcji fitness", font=dict(size=14)),
            xaxis_title="Pokolenie",
            yaxis_title="Fitness",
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
        st.caption("Oczekiwanie na zakończenie pierwszego pokolenia...")

    best_doc = chosen["best"] or {}
    if best_doc.get("model_params"):
        col_left, col_right = st.columns([1.05, 1.0], gap="large")
        with col_left:
            bd = best_doc.get("breakdown")
            if bd:
                labels = ["Zasięg", "Wzorzec", "Rozproszenie", "Komórki", "Liczebność"]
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
                    title=dict(text="Składowe najlepszego fitnessu", font=dict(size=14)),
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
                st.markdown("**Aktywne zmienne klimatyczne**")
                tags = "".join(
                    f'<span class="bio-tag {"bio-on" if m else "bio-off"}">{bio}: {"tak" if m else "nie"}</span>'
                    for bio, m in zip(BIO_KEYS, masks)
                )
                st.markdown(f'<div class="bio-row">{tags}</div>', unsafe_allow_html=True)

        with col_right:
            st.markdown("**Najlepsze parametry modelu**")
            st.dataframe(
                _format_params_table(best_doc["model_params"]),
                use_container_width=True,
                hide_index=True,
                height=340,
            )
            with st.expander("Surowy JSON (best.json)"):
                st.code(json.dumps(best_doc["model_params"], indent=2), language="json")

    log_path = chosen["dir"] / "runner.log"
    if log_path.is_file():
        with st.expander("Log wykonania procesu"):
            lines = log_path.read_text(encoding="utf-8", errors="replace").splitlines()
            st.code("\n".join(lines[-40:]) if lines else "(pusty log)", language="text")

    if auto_ref and chosen["state"] == "running":
        time.sleep(3)
        st.rerun()


def _render_new_calibration_view() -> None:
    st.markdown(
        '<div class="gp-header"><span class="gp-title">Nowa kalibracja</span>'
        '<span class="gp-sub">Konfiguracja zapisywana w JSON przed uruchomieniem</span></div>',
        unsafe_allow_html=True,
    )

    if "gp_config" not in st.session_state:
        st.session_state["gp_config"] = _load_json(DEFAULT_CONFIG_PATH, {})
    cfg = st.session_state["gp_config"]

    st.markdown("**Podstawowe ustawienia**")
    r1, r2, r3, r4, r5 = st.columns([2.2, 1, 1, 1, 1])
    cfg["run_name"] = r1.text_input("Nazwa przebiegu", value=cfg.get("run_name", "kalibracja_domyslna"))
    cfg["algorithm"]["population_size"] = r2.number_input("Populacja", 4, 500, int(cfg["algorithm"]["population_size"]))
    cfg["algorithm"]["generations"] = r3.number_input("Pokolenia", 1, 1000, int(cfg["algorithm"]["generations"]))
    cfg["algorithm"]["workers"] = r4.number_input("Rdzenie", 1, 32, int(cfg["algorithm"]["workers"]))
    cfg["algorithm"]["seed"] = r5.number_input("Seed", 0, 99999999, int(cfg["algorithm"]["seed"]))

    st.markdown("**Operatory genetyczne**")
    o1, o2, o3, o4, o5 = st.columns(5)
    cfg["algorithm"]["crossover_rate"] = o1.number_input("Krzyżowanie", 0.0, 1.0, float(cfg["algorithm"]["crossover_rate"]), 0.05)
    cfg["algorithm"]["mutation_rate"] = o2.number_input("Mutacja (p)", 0.0, 1.0, float(cfg["algorithm"]["mutation_rate"]), 0.05)
    cfg["algorithm"]["mutation_sigma"] = o3.number_input("Sigma mutacji", 0.01, 0.5, float(cfg["algorithm"]["mutation_sigma"]), 0.01)
    cfg["algorithm"]["elite_count"] = o4.number_input("Elita", 1, 20, int(cfg["algorithm"]["elite_count"]))
    cfg["algorithm"]["patience"] = o5.number_input("Early stop", 1, 200, int(cfg["algorithm"]["patience"]))

    st.markdown("**Symulacja i wagi funkcji fitness**")
    s1, s2, s3 = st.columns([1, 1, 1.5])
    cfg["simulation"]["dispersal_trials_per_source"] = s1.number_input(
        "Próby dyspersji", 50, 2000, int(cfg["simulation"]["dispersal_trials_per_source"]), step=50
    )
    cfg["simulation"]["end_year"] = s2.number_input("Rok końcowy", 2006, 2025, int(cfg["simulation"]["end_year"]))
    seeds_str = s3.text_input("Ziarna replikacji (oddzielone przecinkiem)", value=",".join(str(x) for x in cfg["replication_seeds"]))
    try:
        cfg["replication_seeds"] = [int(x.strip()) for x in seeds_str.split(",") if x.strip()]
    except ValueError:
        st.warning("Ziarna replikacji muszą być liczbami całkowitymi.")

    w1, w2, w3, w4, w5 = st.columns(5)
    cfg["fitness"]["range_weight"] = w1.number_input("Zasięg", 0.0, 1.0, float(cfg["fitness"]["range_weight"]), 0.05)
    cfg["fitness"]["density_pattern_weight"] = w2.number_input("Wzorzec", 0.0, 1.0, float(cfg["fitness"]["density_pattern_weight"]), 0.05)
    cfg["fitness"]["dispersion_weight"] = w3.number_input("Rozproszenie", 0.0, 1.0, float(cfg["fitness"]["dispersion_weight"]), 0.05)
    cfg["fitness"]["cell_sparsity_weight"] = w4.number_input("Komórki", 0.0, 1.0, float(cfg["fitness"]["cell_sparsity_weight"]), 0.05)
    cfg["fitness"]["count_weight"] = w5.number_input("Liczebność", 0.0, 1.0, float(cfg["fitness"]["count_weight"]), 0.05)

    with st.expander("Pełna konfiguracja JSON (zakresy parametrów i bramki)"):
        edited_json = st.text_area(
            "JSON",
            value=json.dumps(cfg, indent=2),
            height=340,
            label_visibility="collapsed",
        )

    st.divider()
    b1, b2, _ = st.columns([1.2, 1.2, 2.5])
    if b1.button("Zapisz jako domyślny JSON", use_container_width=True):
        try:
            parsed = json.loads(edited_json)
            DEFAULT_CONFIG_PATH.write_text(json.dumps(parsed, indent=2), encoding="utf-8")
            st.session_state["gp_config"] = parsed
            st.success("Zapisano genetic/config.default.json.")
        except json.JSONDecodeError as exc:
            st.error(f"Niepoprawny JSON: {exc}")

    if b2.button("Uruchom kalibrację", type="primary", use_container_width=True):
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
            st.success(f"Uruchomiono przebieg {run_id}. Przejdź do sekcji Przebiegi i podgląd.")
        except Exception as exc:
            st.error(f"Błąd uruchamiania: {exc}")


def _render_simulator_params_view(runs: list[dict[str, Any]], rdb: ResultsDatabase) -> None:
    st.markdown(
        '<div class="gp-header"><span class="gp-title">Parametry symulatora</span>'
        '<span class="gp-sub">Baza danych: data/vespa_results.sqlite</span></div>',
        unsafe_allow_html=True,
    )

    saved_params = rdb.list_parameter_sets(only_allowed=False)
    if not saved_params:
        st.info("Brak zestawów parametrów w bazie wyników.")
    else:
        for ps in saved_params:
            st.markdown('<div class="param-row">', unsafe_allow_html=True)
            c1, c2, c3, c4 = st.columns([3.2, 1.0, 1.0, 1.5])
            with c1:
                st.markdown(f"**{ps['name']}** &nbsp; `{ps['id']}`")
                if ps["description"]:
                    st.caption(ps["description"])
            c2.caption("Źródło")
            c2.write(ps["source"])
            c3.caption("Fitness")
            c3.write(f"{ps['fitness_score']:.4f}" if ps["fitness_score"] is not None else "brak")
            with c4:
                new_allow = st.toggle(
                    "Dozwolony w symulatorze",
                    value=ps["allowed_for_simulation"],
                    key=f"allow_{ps['id']}",
                )
                if new_allow != ps["allowed_for_simulation"]:
                    rdb.set_parameter_allowed(ps["id"], new_allow)
                    st.rerun()
            with st.expander("Podgląd wartości parametrów"):
                st.dataframe(_format_params_table(ps["params"]), use_container_width=True, hide_index=True)
            st.markdown("</div>", unsafe_allow_html=True)

    promotable = [r for r in runs if r["best"] and r["best"].get("model_params")]
    if promotable:
        st.divider()
        st.markdown("**Importuj wynik hodowli z katalogu genetic/runs/**")
        f1, f2, f3 = st.columns([1.6, 2.0, 1.2])
        p_run_id = f1.selectbox("Przebieg", [r["run_id"] for r in promotable])
        p_run = next(r for r in promotable if r["run_id"] == p_run_id)
        p_name = f2.text_input("Nazwa zestawu", value=f"{p_run['run_name']} ({p_run['run_id']})")
        p_allow = f3.checkbox("Dozwolony od razu", value=True)
        if st.button("Zapisz zestaw do bazy", type="primary"):
            saved = rdb.save_parameter_set(
                name=p_name,
                description=f"Import z hodowli {p_run['run_id']}, fitness {p_run['best'].get('fitness')}",
                source="gp",
                gp_run_id=p_run["run_id"],
                fitness_score=p_run["best"].get("fitness"),
                params=p_run["best"]["model_params"],
                masks=p_run["best"].get("masks"),
                allowed_for_simulation=p_allow,
            )
            st.success(f"Dodano zestaw {saved['id']} do bazy vespa_results.sqlite.")
            st.rerun()


def main() -> None:
    runs = _list_runs()
    rdb = ResultsDatabase(DEFAULT_RESULTS_DB)
    page = _render_sidebar(runs)

    if page == "Przebiegi i podgląd":
        _render_runs_view(runs, rdb)
    elif page == "Nowa kalibracja":
        _render_new_calibration_view()
    else:
        _render_simulator_params_view(runs, rdb)


if __name__ == "__main__":
    main()
