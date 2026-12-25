import React, { useState } from 'react';

export const UserGuideEn: React.FC = () => {
  const [subtab, setSubtab] = useState<'simulator' | 'gp'>('simulator');

  return (
    <main className="docs-page">
      <div className="docs-container">
        <section className="docs-hero">
          <p className="docs-eyebrow">Manual</p>
          <h1>User Guide</h1>
          <p>
            This application simulates and analyzes the spread of the invasive yellow-legged Asian hornet (Vespa
            velutina nigrithorax) across Europe on a 10 x 10 km grid from its 2004 introduction in France through the
            2035 forecast. Below you will find a complete tour of the interface, step-by-step workflows, and a guide to
            genetic programming calibration.
          </p>
        </section>

        <div className="docs-subtabs">
          <button
            type="button"
            className={`docs-subtab ${subtab === 'simulator' ? 'active' : ''}`}
            onClick={() => setSubtab('simulator')}
          >
            Using the simulator
          </button>
          <button
            type="button"
            className={`docs-subtab ${subtab === 'gp' ? 'active' : ''}`}
            onClick={() => setSubtab('gp')}
          >
            Genetic programming & statistics
          </button>
        </div>

        {subtab === 'simulator' && (
          <>
            <section className="docs-card">
              <h2>1. Screen layout: where everything lives</h2>
              <p>When you open the simulator, the screen is organized into five main zones:</p>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Zone</th>
                    <th>Location</th>
                    <th>Purpose</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Top navigation bar</strong></td>
                    <td>Top of the screen</td>
                    <td>
                      Switches between <b>Simulator</b>, <b>User Guide</b>, and <b>Technical Docs</b>. On the right you
                      will find the active simulation selector (opens the side drawer for managing runs and calibration),
                      the <b>EN / PL</b> language switcher, and the <b>Light mode / Dark mode</b> theme toggle.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Map toolbar</strong></td>
                    <td>Directly above the map</td>
                    <td>
                      Switches between <b>1 map</b> and <b>2 maps</b> (synchronized side-by-side comparison), controls
                      zoom (<b>-</b>, <b>+</b>, <b>Reset</b>), and hides or shows the right statistics sidebar so you
                      can expand the map.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Map canvas (Map A / Map B)</strong></td>
                    <td>Left and center</td>
                    <td>
                      Displays Europe with simulated colonies, GBIF observations, and land-cover filters. Each map pane
                      has its own control bar, so in 2-map mode you can configure layers independently.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Timeline player</strong></td>
                    <td>Bottom below the map</td>
                    <td>
                      <b>Play / Pause</b> animates the expansion year by year. The slider jumps to any year within the
                      active run, and the speed menu (<b>0.5x</b>, <b>1x</b>, <b>2x</b>, <b>4x</b>) controls playback
                      tempo.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Right statistics sidebar</strong></td>
                    <td>Right side (resizable)</td>
                    <td>
                      Contains three tabs: <b>Overview</b> (Europe-wide KPIs and charts), <b>Countries</b> (multi-country
                      comparison and annual table), and <b>Cell inspector</b> (detailed inspection of a single clicked
                      10 x 10 km cell). Drag the left edge of the sidebar to resize it (double-click to reset).
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="docs-card">
              <h2>2. Getting started: three common workflows</h2>

              <h3>Workflow A: Launching a new simulation in the background</h3>
              <ol>
                <li>
                  Click the <b>Simulation</b> button in the top-right corner to open the <b>Simulations &amp;
                  calibration</b> drawer.
                </li>
                <li>
                  Click <b>+ New simulation</b> to open the run configuration dialog.
                </li>
                <li>
                  Pick a <b>Parameter set</b> (<b>Default</b> is built in; custom sets appear here once approved in the
                  GP calibration panel), enter a name, and set the year range (allowed range: <b>2004..2035</b>).
                </li>
                <li>
                  Optionally adjust the <b>Seed</b> (different seeds produce independent stochastic realizations with the
                  same parameters), <b>Dispersal trials</b> (flight sampling accuracy), or origin coordinates{' '}
                  <b>Start X / Start Y</b> (default <b>275, 328</b>, Lot-et-Garonne in south-western France).
                </li>
                <li>
                  Click <b>Run in background</b>. The run appears under <b>Running in background</b> with a live progress
                  bar and current year. You can close the drawer and inspect other completed runs while it computes; the
                  top bar badge (e.g., <b>1 running</b>) tracks active jobs.
                </li>
                <li>
                  Once finished, the run moves into <b>Completed simulations</b>. Click it to load its map and charts.
                </li>
              </ol>

              <h3>Workflow B: Comparing the simulation with GBIF observations in 2-map mode</h3>
              <ol>
                <li>
                  Click <b>2 maps</b> in the toolbar above the map. The viewport splits into <b>Map A</b> and{' '}
                  <b>Map B</b> with synchronized zoom, pan, and year.
                </li>
                <li>
                  On <b>Map A</b>, select mode <b>Y</b> (detected colonies), keep <b>Simulation</b> and <b>GBIF nests</b>{' '}
                  checked, and turn off <b>GBIF individuals</b>.
                </li>
                <li>
                  On <b>Map B</b>, select mode <b>N</b> (all colonies) and pick a terrain filter such as <b>Forest</b> or{' '}
                  <b>Elevation (m)</b>, then adjust its opacity slider on the right.
                </li>
                <li>
                  Move the timeline to <b>2015</b> or <b>2020</b> and zoom in on Western Europe (France, Spain, Belgium,
                  Italy) to visually compare the invasion front against terrain and field records.
                </li>
              </ol>

              <h3>Workflow C: Inspecting a specific 10 x 10 km cell and exporting data</h3>
              <ol>
                <li>
                  Zoom into the region of interest with the mouse wheel (hold left mouse button and drag to pan).
                </li>
                <li>
                  Click a single cell without dragging. The selected square is outlined on the map and the sidebar
                  switches automatically to <b>Cell inspector</b>.
                </li>
                <li>
                  Review the country, elevation, human population, land-cover shares (urban, agriculture, forest, water,
                  other), and the time-series chart of <b>N</b>, <b>Y</b>, and GBIF records.
                </li>
                <li>
                  Click <b>Download stats</b> in the sidebar header, select scope <b>Cell</b>, check the columns you want
                  (including environmental data and GBIF), and export to <b>CSV</b> or <b>JSON</b>.
                </li>
              </ol>
            </section>

            <section className="docs-card">
              <h2>3. Map controls and layer meanings</h2>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Control / Layer</th>
                    <th>Behavior and interpretation</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Y / N switch</strong></td>
                    <td>
                      <b>N (all colonies)</b> displays the true number of active nests in the model, including undetected
                      ones in sparsely populated areas. <b>Y (detected colonies)</b> shows the subset observed by humans
                      (detection probability increases with local population). Use <b>Y</b> when comparing directly with
                      GBIF nest records.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Simulation (orange dots)</strong></td>
                    <td>
                      10 x 10 km cells containing at least one active colony in the selected year (N or Y depending on
                      the mode switch).
                    </td>
                  </tr>
                  <tr>
                    <td><strong>GBIF nests (blue dots)</strong></td>
                    <td>
                      Confirmed Asian hornet nests from GBIF in France, covering <b>2004..2021</b>. For years 2022..2035
                      a notice indicates that no nest dataset exists for that year.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>GBIF individuals (amber dots)</strong></td>
                    <td>
                      Individual hornet sightings from GBIF across all of Europe, covering <b>2004..2025</b>. Useful for
                      tracking expansion front direction and extent beyond France.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Terrain filter + intensity slider</strong></td>
                    <td>
                      Highlights an environmental layer on the base map: <b>Base terrain</b> (dominant cover),{' '}
                      <b>Forest</b>, <b>Agriculture</b>, <b>Urban</b>, <b>Water</b>, or <b>Elevation (m)</b>. The slider
                      (15%..100%) adjusts overlay strength.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Map navigation</strong></td>
                    <td>
                      Mouse wheel zooms around the cursor (1x to 12x). Left-click drag pans the view. Clicking{' '}
                      <b>Reset</b> restores the full Europe view.
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="docs-card">
              <h2>4. &quot;New simulation&quot; fields and validation limits</h2>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Field</th>
                    <th>Allowed range</th>
                    <th>Meaning</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Parameter set</strong></td>
                    <td>Approved sets</td>
                    <td>
                      Biological and environmental parameter preset used by the model. Only sets flagged as allowed in
                      the results database appear here (<b>Default</b> plus sets approved in the GP panel).
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Start year / End year</strong></td>
                    <td>2004..2034 and 2005..2035 (end &gt; start)</td>
                    <td>
                      Bounded by climate data availability: <b>2004..2025</b> uses historical E-OBS observations, while{' '}
                      <b>2026..2035</b> uses the CMIP6 SSP2-4.5 climate projection.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Seed</strong></td>
                    <td>0..2,147,483,647</td>
                    <td>
                      Deterministic random seed. Identical parameters and seed produce bit-identical runs; changing the
                      seed explores stochastic spread variability.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Dispersal trials</strong></td>
                    <td>50..3000 (default 1200)</td>
                    <td>
                      Number of Monte Carlo flights sampled per occupied source cell each year. Values around 1000..1500
                      give smooth, stable expansion; lower values (300..500) speed up quick tests.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Start X, Start Y</strong></td>
                    <td>0..705 and 0..545 (active land only)</td>
                    <td>
                      Starting cell indices on the European grid. Default <b>(275, 328)</b> is the historical origin in
                      France. Sea or inactive cells are rejected. You can read any city&apos;s coordinates by clicking it
                      on the map and checking the <b>Cell inspector</b> header.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Initial colonies</strong></td>
                    <td>1..1000 (default 1)</td>
                    <td>Number of active nests placed in the starting cell in the initial year.</td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="docs-card">
              <h2>5. Statistics sidebar, charts, and file export</h2>
              <div className="docs-grid-2">
                <div className="docs-mini-card">
                  <h4>Overview tab</h4>
                  <p>
                    Displays KPI cards for the current timeline year: all colonies <b>N</b>, detected <b>Y</b>, estimated
                    removed nests (with current removal rate), occupied cell counts, and <b>p95</b> front range (km from
                    origin). Below are Europe-wide dynamics, GBIF comparison, and range charts.
                  </p>
                </div>
                <div className="docs-mini-card">
                  <h4>Countries tab</h4>
                  <p>
                    Provides instant country search, quick selectors (<b>Top 5</b>, <b>Clear</b>), and metric switches
                    (<b>All N</b>, <b>Detected Y</b>, <b>Removed</b>). Selected countries plot together on the comparison
                    chart above a full table of all colonized countries for the active year.
                  </p>
                </div>
                <div className="docs-mini-card">
                  <h4>Expanding and saving charts</h4>
                  <p>
                    Every chart card has three buttons in its top-right corner: <b>PNG</b> (high-resolution 2x raster),{' '}
                    <b>SVG</b> (vector format for papers and slides), and <b>Expand</b> (large modal preview).
                  </p>
                </div>
                <div className="docs-mini-card">
                  <h4>Custom statistics export (CSV / JSON)</h4>
                  <p>
                    Click <b>Download stats</b> in the sidebar header to pick any scope (<b>Europe</b>, all or selected{' '}
                    <b>Countries</b>, or the clicked <b>Cell</b>), year range, exact columns to include, and output
                    format (<b>CSV</b> or <b>JSON</b>).
                  </p>
                </div>
              </div>
            </section>

            <section className="docs-card">
              <h2>6. Frequently asked questions</h2>
              <ul>
                <li>
                  <strong>Why does &quot;No data: GBIF nests FR&quot; appear after 2021?</strong> The confirmed French
                  nest dataset ends in 2021. For later years you can still compare spatial extent against{' '}
                  <b>GBIF individuals</b> (available through 2025).
                </li>
                <li>
                  <strong>Why is a substitute-data notice shown for 2027..2035?</strong> Climate evolves annually from
                  2026..2035 using CMIP6 SSP2-4.5 projections, whereas land cover (CORINE) and population (WorldPop) end
                  in 2026 and are held constant at their 2026 state for 2027..2035.
                </li>
                <li>
                  <strong>Why can&apos;t I delete Default or a running simulation?</strong> The built-in <b>Default</b>{' '}
                  simulation is protected so a reference run is always available. Running jobs cannot be deleted until
                  they finish. Deleting any other completed run frees its frames while preserving its parameters so you
                  can recreate it with one click.
                </li>
                <li>
                  <strong>Why did a new run produce the exact same result as Default?</strong> With identical parameters,
                  years, origin, and <b>Seed</b>, the deterministic RNG reproduces the exact same trajectory. Change the{' '}
                  <b>Seed</b> to inspect stochastic variation or pick a GP-calibrated parameter set.
                </li>
              </ul>
            </section>
          </>
        )}

        {subtab === 'gp' && (
          <>
            <section className="docs-card">
              <h2>1. Why we calibrate the model and how the workflow operates</h2>
              <p>
                The expansion model includes 15 continuous biological and environmental parameters (reproduction rate,
                density dependence, sensitivity to 7 bioclimatic variables, mountain barrier permeability, habitat
                weights, and human-mediated jump probabilities). Instead of tuning them by hand, the calibration panel
                runs an evolutionary algorithm over historical 2004..2013 data to discover parameter sets that best match
                real-world spread.
              </p>
              <h3>Step-by-step workflow</h3>
              <ol>
                <li>
                  <strong>Open the GP panel:</strong> click <b>Calibration panel (GP)</b> inside the simulator drawer (it
                  opens in a new tab), or run natively outside Docker for full CPU throughput:
                  <div className="formula-box">uv run streamlit run genetic/ui/app.py</div>
                </li>
                <li>
                  <strong>Configure under &quot;New calibration&quot;:</strong> set a run name, population size,
                  generations, CPU workers, and fitness weights. You can inspect or save the JSON configuration before
                  launching.
                </li>
                <li>
                  <strong>Monitor live under &quot;Runs &amp; overview&quot;:</strong> watch best, mean, and worst
                  fitness curves alongside the five component scores (Range, Pattern, Dispersion, Cells, Abundance). All
                  artifacts are saved automatically in <code>genetic/runs/</code>.
                </li>
                <li>
                  <strong>Promote to simulator:</strong> click <b>Send to simulator</b> on any run with a best solution.
                  Under <b>Simulator parameters</b> you can toggle <b>Allowed in simulator</b> for each saved set to
                  control which presets appear in <b>+ New simulation</b>.
                </li>
              </ol>
            </section>

            <section className="docs-card">
              <h2>2. &quot;New calibration&quot; form settings</h2>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Setting</th>
                    <th>What it controls and recommended values</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Population</strong></td>
                    <td>
                      Number of candidate parameter sets evaluated per generation. Larger populations (24..40) explore
                      the search space more thoroughly; 8..12 is enough for fast smoke tests.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Generations</strong></td>
                    <td>
                      Maximum number of evolutionary cycles (selection, crossover, mutation). Typically 20..40
                      generations suffice for convergence.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Elite</strong></td>
                    <td>
                      Number of top individuals copied unchanged into the next generation (typically 2..3), guaranteeing
                      the best solution found so far is never lost.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Crossover</strong></td>
                    <td>
                      Probability of blending genes from two parents (default ~0.70) to combine strong traits across
                      candidates.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Mutation (p) &amp; Sigma</strong></td>
                    <td>
                      <b>p</b> controls per-gene mutation probability; <b>Sigma</b> sets Gaussian step size relative to
                      gene bounds. Too small slows escape from local optima; too large disrupts good solutions.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Early stop (patience)</strong></td>
                    <td>
                      Stops evolution early if best fitness does not improve for the specified number of consecutive
                      generations.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>CPU workers</strong></td>
                    <td>
                      Number of candidates evaluated in parallel. Set close to your physical CPU core count (e.g., 4..8).
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Replication seeds</strong></td>
                    <td>
                      Seeds used to evaluate every candidate multiple times. You can switch between{' '}
                      <b>Start seed + count</b> (generates consecutive integers automatically, e.g., from{' '}
                      <code>101</code>) and <b>Manual list</b> (comma-separated values, e.g., <code>101, 202, 303</code>).
                      Scoring with <code>mean - 0.5 * std</code> filters out lucky single-seed outliers.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Dispersal trials (GP)</strong></td>
                    <td>
                      Monte Carlo flight trials per occupied cell during calibration (default 400). Using fewer trials
                      than full simulations (1200) speeds up breeding roughly 3x without hurting candidate ranking.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Auto-stop gate</strong></td>
                    <td>
                      Aborts explosive or clearly invalid candidates mid-simulation when colony or cell counts exceed
                      configured safety limits, saving compute time.
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="docs-card">
              <h2>3. Buttons and controls in the GP panel</h2>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Button / control</th>
                    <th>Section</th>
                    <th>What it does</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Settings</strong></td>
                    <td>Runs &amp; overview</td>
                    <td>
                      Opens a modal window displaying the saved configuration of the selected run (algorithm, operators,
                      replication seeds, fitness weights, and raw JSON).
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Refresh</strong></td>
                    <td>Runs &amp; overview</td>
                    <td>
                      Reloads the latest run status, charts, and logs from disk (<code>genetic/runs/</code>). It only
                      updates the view and does not restart a failed or finished run.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Auto-refresh</strong></td>
                    <td>Runs &amp; overview (running)</td>
                    <td>
                      Automatically refreshes generation progress and fitness charts every 3 seconds while calibration
                      is running without blocking button clicks.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Stop</strong></td>
                    <td>Runs &amp; overview (running)</td>
                    <td>
                      Immediately halts the calibration and terminates worker processes. All previously completed
                      generations (<code>checkpoint.json</code>, <code>history.json</code>, <code>best.json</code>)
                      remain safely saved for resuming later.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Resume / Retry</strong></td>
                    <td>Runs &amp; overview (failed / stopped)</td>
                    <td>
                      Continues a stopped run in place from the next generation using its saved population checkpoint
                      (<code>checkpoint.json</code>). For a run that failed at generation 0, restarts it in the same
                      folder without creating a duplicate.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Delete</strong></td>
                    <td>Runs &amp; overview (done / failed / stopped)</td>
                    <td>
                      Removes the selected run directory from <code>genetic/runs/</code> without deleting parameter sets
                      already saved in <code>vespa_results.sqlite</code>.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Send to simulator</strong></td>
                    <td>Runs &amp; overview</td>
                    <td>
                      Saves the run&apos;s best parameter set into <code>vespa_results.sqlite</code> and immediately
                      enables it for selection in <b>+ New simulation</b>.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Save as default JSON</strong></td>
                    <td>New calibration</td>
                    <td>
                      Writes the current form configuration to <code>genetic/config.default.json</code> so it loads by
                      default next time.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Launch calibration</strong></td>
                    <td>New calibration</td>
                    <td>
                      Creates a new folder in <code>genetic/runs/</code>, saves the launch JSON, and starts breeding in
                      the background.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Allowed in simulator</strong></td>
                    <td>Simulator parameters</td>
                    <td>
                      Toggle controlling whether a saved parameter set appears in the simulator&apos;s run creation menu.
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="docs-card">
              <h2>4. Reading fitness scores and components</h2>
              <p>
                Total <b>Fitness</b> lies in <b>0.00..1.00</b> and combines five complementary metrics comparing
                simulated detected colonies (<b>Y</b>) and occupied extent (<b>N &gt; 0</b>) against historical GBIF
                records (2005..2013), minus a small complexity penalty for active climate variables:
              </p>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Component / Metric</th>
                    <th>Default weight</th>
                    <th>How to interpret</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Total Fitness</strong></td>
                    <td>100% (0..1 scale)</td>
                    <td>
                      Overall calibration quality. Given dispersal stochasticity and incomplete GBIF reporting, strong
                      parameter sets typically score around <b>0.58..0.65</b>.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Range</strong></td>
                    <td>25%</td>
                    <td>
                      Compares Europe-wide invasion extent against GBIF sightings: 95th-percentile radial distance from
                      origin, 8 directional octants (N, NE, E, SE, S, SW, W, NW), and East-West / North-South span.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Pattern</strong></td>
                    <td>25%</td>
                    <td>
                      Compares spatial clustering of detected nests in France using Bray-Curtis similarity at two scales:
                      local (50 km window) and regional (110 km window), avoiding harsh penalties for 1-cell offsets.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Dispersion</strong></td>
                    <td>20%</td>
                    <td>
                      Measures cloud structure via average 3 x 3 Moore neighborhood fill and standard distance around the
                      centroid, preventing artificially solid blobs.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Cells</strong></td>
                    <td>10%</td>
                    <td>
                      Compares the total count of occupied 10 x 10 km cells with detected nests in France.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Abundance</strong></td>
                    <td>20%</td>
                    <td>
                      Evaluates agreement in total detected nest counts and regional mean nest density across France year
                      by year.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>BIO climate weights (climate_k)</strong></td>
                    <td>All 7 active</td>
                    <td>
                      The algorithm continuously optimizes <code>climate_k</code> weights for all 7 bioclimatic
                      variables (BIO1, BIO3, BIO4, BIO10, BIO12, BIO15, BIO17) simultaneously, without forcing any
                      variable to a neutral 1.0 via binary masking.
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>
          </>
        )}
      </div>
    </main>
  );
};
