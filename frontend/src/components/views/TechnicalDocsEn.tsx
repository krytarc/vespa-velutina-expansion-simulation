import React, { useState } from 'react';

type TechSubtab = 'model' | 'params' | 'genetic' | 'architecture';

export const TechnicalDocsEn: React.FC = () => {
  const [subtab, setSubtab] = useState<TechSubtab>('model');

  return (
    <main className="docs-page">
      <div className="docs-container">
        <section className="docs-hero">
          <p className="docs-eyebrow">Scientific &amp; Engineering Specification</p>
          <h1>Technical Documentation</h1>
          <p>
            Complete specification of the European expansion model for the invasive yellow-legged Asian hornet (Vespa
            velutina nigrithorax): grid geometry, mathematical symbol glossary, annual population cycle equations,
            calibrated parameters, empirical validation, genetic calibration, and system architecture.
          </p>
        </section>

        <div className="docs-subtabs">
          <button
            type="button"
            className={`docs-subtab ${subtab === 'model' ? 'active' : ''}`}
            onClick={() => setSubtab('model')}
          >
            Mathematical model
          </button>
          <button
            type="button"
            className={`docs-subtab ${subtab === 'params' ? 'active' : ''}`}
            onClick={() => setSubtab('params')}
          >
            Parameters &amp; validation
          </button>
          <button
            type="button"
            className={`docs-subtab ${subtab === 'genetic' ? 'active' : ''}`}
            onClick={() => setSubtab('genetic')}
          >
            Genetic programming &amp; fitness
          </button>
          <button
            type="button"
            className={`docs-subtab ${subtab === 'architecture' ? 'active' : ''}`}
            onClick={() => setSubtab('architecture')}
          >
            Architecture &amp; data
          </button>
        </div>

        {subtab === 'model' && (
          <>
            <section className="docs-card">
              <h2>1. Spatial domain, state unit, and annual cycle</h2>
              <ul>
                <li>
                  <strong>Time step (1 year, t = 2004..2035):</strong> matches the annual colony life cycle. Old nests
                  die out each winter, and new colonies are founded in spring solely by mated queens from the previous
                  season.
                </li>
                <li>
                  <strong>State unit:</strong> true number of active colonies <b>N(i, t)</b> (integer &gt;= 0) in cell i
                  in year t, and number of human-detected colonies <b>Y(i, t)</b> (0..N).
                </li>
                <li>
                  <strong>Spatial grid:</strong> regular equal-area <b>EPSG:3035</b> (ETRS89 / LAEA Europe) grid with{' '}
                  <b>546 rows x 706 columns</b> and <b>10 km</b> cell side (cell area A_cell = 100 km²).
                </li>
                <li>
                  <strong>Default origin:</strong> cell <b>(275, 328)</b> in Lot-et-Garonne, south-western France (1
                  colony in 2004).
                </li>
                <li>
                  <strong>Cell activity:</strong> a cell is active in year t if and only if it has finite elevation,
                  human population, all 5 land-cover shares, and all 7 bioclimatic variables, with land fraction f_land
                  &gt; 0. Water and masked cells always hold N = 0 and Y = 0.
                </li>
              </ul>
            </section>

            <section className="docs-card">
              <h2>2. Mathematical symbol glossary</h2>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Symbol</th>
                    <th>Meaning</th>
                    <th>Unit / Range</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>i, j</strong></td>
                    <td>10 x 10 km grid cell indices (i = source, j = destination)</td>
                    <td>coordinates (x, y)</td>
                  </tr>
                  <tr>
                    <td><strong>t</strong></td>
                    <td>Simulation calendar year</td>
                    <td>2004..2035</td>
                  </tr>
                  <tr>
                    <td><strong>N(i, t), Y(i, t)</strong></td>
                    <td>True active colony count and human-detected colony count in cell i</td>
                    <td>integers &gt;= 0</td>
                  </tr>
                  <tr>
                    <td><strong>L(i, t)</strong></td>
                    <td>Human population count in the 10 x 10 km cell</td>
                    <td>inhabitants / 100 km²</td>
                  </tr>
                  <tr>
                    <td><strong>p_det(i, t)</strong></td>
                    <td>Probability that an individual active nest is detected by humans</td>
                    <td>[0, 1)</td>
                  </tr>
                  <tr>
                    <td><strong>a(t), D(i, t), S(i, t)</strong></td>
                    <td>Control efficacy, removed colonies (a * Y), and surviving colonies (N - D)</td>
                    <td>a in [0, 1], D, S &gt;= 0</td>
                  </tr>
                  <tr>
                    <td><strong>A_cell, f_land, A_land</strong></td>
                    <td>Cell area (100 km²), land fraction (1 - u_water), and land area (A_cell * f_land)</td>
                    <td>km², [0, 1], km²</td>
                  </tr>
                  <tr>
                    <td><strong>u_c, w_c, H(j, t)</strong></td>
                    <td>Normalized land-cover class share c, habitat weight, and resulting habitat suitability</td>
                    <td>[0, 1]</td>
                  </tr>
                  <tr>
                    <td><strong>F(i, t), R_0, b</strong></td>
                    <td>Potential new colonies from source, baseline reproduction rate, and competition scale</td>
                    <td>F &gt;= 0, R_0 &gt; 0, b [col./km²]</td>
                  </tr>
                  <tr>
                    <td><strong>M, d, theta</strong></td>
                    <td>Dispersal trials per source, sampled distance (km), and flight azimuth in radians</td>
                    <td>M = 400 / 1200, d &gt; 0, [0, 2*pi)</td>
                  </tr>
                  <tr>
                    <td><strong>d_mean, sigma_R</strong></td>
                    <td>Mean natural flight distance (55 km) and Rayleigh distribution scale parameter</td>
                    <td>km</td>
                  </tr>
                  <tr>
                    <td><strong>N_+(mu, sigma²)</strong></td>
                    <td>Normal distribution with mean mu and std sigma truncated to positive values (d &gt; 0)</td>
                    <td>km</td>
                  </tr>
                  <tr>
                    <td><strong>z_i, z_ridge, delta_z</strong></td>
                    <td>Cell elevation, highest point along flight segment, and ridge excess above higher endpoint</td>
                    <td>m a.s.l.</td>
                  </tr>
                  <tr>
                    <td><strong>g_z, G(i -&gt; j)</strong></td>
                    <td>Ridge permeability per 1000 m excess and barrier crossing probability along path</td>
                    <td>(0, 1]</td>
                  </tr>
                  <tr>
                    <td><strong>U(j, t)</strong></td>
                    <td>Total inflow of potential colonies arriving in cell j from all sources</td>
                    <td>&gt;= 0</td>
                  </tr>
                  <tr>
                    <td><strong>BIO_m(j, t)</strong></td>
                    <td>Value of the m-th bioclimatic variable in cell j in year t</td>
                    <td>°C, mm, or %</td>
                  </tr>
                  <tr>
                    <td><strong>BIO_ref,m (reference mean)</strong></td>
                    <td>Fixed arithmetic mean of BIO_m across active land cells of France over 2004..2013</td>
                    <td>units of BIO_m</td>
                  </tr>
                  <tr>
                    <td><strong>delta_m, k_m</strong></td>
                    <td>Scaling divisor (unit step) and climate multiplier for BIO_m (k_m = 1 disables variable)</td>
                    <td>k_m &gt; 0</td>
                  </tr>
                  <tr>
                    <td><strong>C_raw, C, C_max</strong></td>
                    <td>Raw climate multiplier, soft-capped multiplier, and upper asymptote (2.0)</td>
                    <td>[0, C_max)</td>
                  </tr>
                  <tr>
                    <td><strong>K_max, K(j, t)</strong></td>
                    <td>Maximum target colony density (0.18 col./km²) and local carrying capacity of cell j</td>
                    <td>col./km², colonies</td>
                  </tr>
                  <tr>
                    <td><strong>lambda_raw, lambda</strong></td>
                    <td>Raw and capacity-saturated expected colony count in the next year</td>
                    <td>&gt;= 0</td>
                  </tr>
                  <tr>
                    <td><strong>n_draws, avg, floor(avg)</strong></td>
                    <td>Number of averaged Poisson draws (10), their mean, and integer floor</td>
                    <td>&gt;= 0</td>
                  </tr>
                  <tr>
                    <td><strong>S(a, b), BC(u, v)</strong></td>
                    <td>Normalized scalar similarity and Bray-Curtis vector similarity</td>
                    <td>[0, 1]</td>
                  </tr>
                  <tr>
                    <td><strong>Q_q, mask_m</strong></td>
                    <td>Quantile of order q (e.g., Q_0.95 = 95th percentile) and GP climate variable switch</td>
                    <td>[0, 1], &#123;0, 1&#125;</td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="docs-card">
              <h2>3. Six stages of the annual population cycle (year t to t + 1)</h2>

              <h3>Stage 1: Human nest detection</h3>
              <p>
                In every occupied land cell (N &gt; 0), the probability of detecting a single active nest rises
                hyperbolically with human population L(i, t) in the 10 x 10 km cell (half-saturation constant 6366
                inhabitants). The detected count Y is sampled from a binomial distribution.
              </p>
              <div className="formula-box">
                p_det(i, t) = L(i, t) / (6366 + L(i, t))
                <br />
                Y(i, t) ~ Binomial(N(i, t), p_det(i, t))
              </div>
              <p>
                If L(i, t) &lt;= 0, then p_det = 0 and Y(i, t) = 0. In the final year (t_end), a terminal observation
                pass computes Y without another reproduction step.
              </p>

              <h3>Stage 2: Detected nest removal schedule</h3>
              <p>
                A fraction a(t) of detected nests Y is removed according to an exponentially ramping control efficacy
                curve starting at t_rem (default t_rem = 2005, a_0 = 0.02, a_max = 0.35, tau = 3.0 years). An optional
                linear ramp to t_full is also supported.
              </p>
              <div className="formula-box">
                a(t) = a_0                                                        for t &lt;= t_rem
                <br />
                a(t) = a_0 + (a_max - a_0) * (1 - exp(-(t - t_rem) / tau))        for t &gt; t_rem
                <br />
                D(i, t) = a(t) * Y(i, t)
                <br />
                S(i, t) = max(0, N(i, t) - D(i, t))
              </div>

              <h3>Stage 3: Reproduction with intraspecific competition (Beverton-Holt)</h3>
              <p>
                Surviving colonies S(i, t) in a cell with land area A_land = A_cell * f_land generate an expected number
                of potential new colonies damped by current local density N(i, t):
              </p>
              <div className="formula-box">
                F(i, t) = R_0 * S(i, t) / (1 + N(i, t) / (b * A_land(i, t)))
              </div>

              <h3>Stage 4: Three-tier Monte Carlo dispersal and mountain barrier</h3>
              <p>
                From each occupied source cell, M independent dispersal trials are drawn (default M = 1200 for full
                simulations, M = 400 in GP calibration). Each accepted trial adds F(i, t) / M to destination cell j.
                Direction theta is sampled uniformly on [0, 2*pi).
              </p>
              <ul>
                <li>
                  <strong>Long-distance human transport (p_long, default 0.006):</strong> distance from truncated normal
                  N_+(300 km, 60²). Bypasses mountain ridges (G = 1), requires populated destination L(j, t) &gt; 0, with
                  acceptance probability f_land(j, t).
                </li>
                <li>
                  <strong>Medium-distance road transport (p_car, default 0.020):</strong> distance from N_+(150 km, 40²).
                  Also bypasses mountain ridges, requires L(j, t) &gt; 0, and has acceptance f_land(j, t).
                </li>
                <li>
                  <strong>Natural queen flight (1 - p_car - p_long):</strong> distance from a Rayleigh distribution with
                  mean d_mean = 55 km (sigma_R = d_mean * sqrt(2 / pi)). Along the straight segment from source to target
                  (sampled in max(|dx|, |dy|, 1) steps), the highest ridge point z_ridge is found. Any inactive
                  intermediate cell yields zero acceptance. For excess delta_z = max(0, z_ridge - max(z_i, z_j)),
                  permeability is G = g_z^(delta_z / 1000) and acceptance is G * f_land(j, t).
                </li>
              </ul>
              <div className="formula-box">
                sigma_R = d_mean * sqrt(2 / pi),   d = sigma_R * sqrt(-2 * ln(1 - u)),   u ~ U(0, 1)
                <br />
                x_j = round(x_i + d * cos(theta) / 10),   y_j = round(y_i + d * sin(theta) / 10)
                <br />
                G(i -&gt; j) = g_z ^ (max(0, z_ridge - max(z_i, z_j)) / 1000)
                <br />
                U(j, t) = sum over accepted trials [ F(i, t) / M ]
              </div>
              <p>
                If p_car + p_long &gt; 1, both probabilities are normalized proportionally to sum to 1. Trials landing
                outside the grid, on water, or outside the active mask are discarded.
              </p>

              <h3>Stage 5: Habitat suitability and climate multiplier</h3>
              <p>
                The 5 land-cover shares are normalized to 1, and habitat suitability H(j, t) is the weighted mean over
                land classes (urban normalized to w_city = 1.0, water w_water = 0.0). The climate multiplier uses 7
                bioclimatic indicators relative to the fixed 2004..2013 French reference mean (BIO_ref,m), bounded by a
                smooth Michaelis-Menten saturation cap C_max = 2.0:
              </p>
              <div className="formula-box">
                H(j, t) = (w_city*u_city + w_agri*u_agri + w_forest*u_forest + w_other*u_other) / f_land(j, t)
                <br />
                C_raw(j, t) = prod_(m=1..7) k_m ^ ((BIO_m(j, t) - BIO_ref,m) / delta_m)
                <br />
                C(j, t) = (C_max * C_raw(j, t)) / ((C_max - 1) + C_raw(j, t))
              </div>
              <p>
                Inactive variables (k_m = 1) contribute a factor of exactly 1. The saturation curve satisfies C(0) = 0,
                C(1) = 1 (preserving the French calibration reference), and approaches C_max = 2.0 asymptotically to
                prevent runaway exponential extrapolation in hot regions or late forecast years.
              </p>

              <table className="docs-table">
                <thead>
                  <tr>
                    <th>BIO Variable</th>
                    <th>Definition</th>
                    <th>Scale divisor delta_m</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td><strong>BIO1</strong></td><td>Annual mean air temperature (°C)</td><td>1.0 (°C)</td></tr>
                  <tr><td><strong>BIO3</strong></td><td>Isothermality: (BIO2 / BIO7) * 100 (%)</td><td>10.0 (p.p.)</td></tr>
                  <tr><td><strong>BIO4</strong></td><td>Temperature seasonality: 100 * SD of monthly temperatures</td><td>100.0</td></tr>
                  <tr><td><strong>BIO10</strong></td><td>Mean temperature of the warmest quarter (°C)</td><td>1.0 (°C)</td></tr>
                  <tr><td><strong>BIO12</strong></td><td>Annual precipitation (mm)</td><td>100.0 (mm)</td></tr>
                  <tr><td><strong>BIO15</strong></td><td>Precipitation seasonality (coefficient of variation, %)</td><td>10.0 (p.p.)</td></tr>
                  <tr><td><strong>BIO17</strong></td><td>Precipitation of the driest quarter (mm)</td><td>50.0 (mm)</td></tr>
                </tbody>
              </table>

              <h3>Stage 6: Carrying capacity K and averaged Poisson sampling</h3>
              <p>
                Raw expected arrivals after climate and habitat scaling undergo destination-side Beverton-Holt saturation
                with carrying capacity K(j, t) (K_max = 0.18 colonies/km², up to 18 colonies in an ideal 100 km² cell).
                Next-year colony counts average n_draws = 10 independent Poisson draws (Knuth algorithm for lambda &lt;
                30, PTRD algorithm for lambda &gt;= 30) with unbiased Bernoulli rounding:
              </p>
              <div className="formula-box">
                lambda_raw(j, t+1) = U(j, t) * C(j, t) * H(j, t)
                <br />
                K(j, t) = K_max * A_cell * f_land(j, t) * H(j, t)
                <br />
                lambda(j, t+1) = lambda_raw(j, t+1) / (1 + lambda_raw(j, t+1) / K(j, t))
                <br />
                avg = (1 / 10) * sum_(r=1..10) Poisson(lambda(j, t+1))
                <br />
                N(j, t+1) = floor(avg) + Bernoulli(avg - floor(avg))
              </div>
              <p>
                This preserves the exact expectation E[N(j, t+1)] = lambda(j, t+1) while dampening demographic noise in
                dense cells without suppressing stochastic extinction at the frontier. The C11 engine uses deterministic
                xoshiro256** seeded via splitmix64(seed) for exact run reproducibility.
              </p>
            </section>

            <section className="docs-card">
              <h2>4. Assumptions, simplifications, and limitations</h2>
              <ul>
                <li>
                  <strong>10 x 10 km environmental averaging:</strong> climate, land cover, and elevation are averaged
                  over each 100 km² square. In mountainous regions, cell-mean elevation can mask warmer river valleys
                  that act as local corridors.
                </li>
                <li>
                  <strong>Isotropic human-mediated transport:</strong> transport jumps (150 km and 300 km) do not follow
                  a vector road or river graph; they only require non-zero population in the destination cell.
                </li>
                <li>
                  <strong>Uniform control curve a(t):</strong> a single Europe-wide control efficacy curve is applied,
                  whereas actual eradication and management intensity differs by country.
                </li>
                <li>
                  <strong>Population-only detectability:</strong> L / (6366 + L) does not distinguish national
                  differences in citizen-science reporting, awareness campaigns, or apiary density.
                </li>
                <li>
                  <strong>Static non-climate layers after 2026:</strong> during 2027..2035 only annual CMIP6 SSP2-4.5
                  climate grids change; land cover and population remain fixed at their 2026 state.
                </li>
              </ul>
            </section>
          </>
        )}

        {subtab === 'params' && (
          <>
            <section className="docs-card">
              <h2>1. Calibrated parameters (GP genes) and Default values</h2>
              <p>
                In the <b>Default</b> preset, 4 of the 7 bioclimatic variables are active (BIO1, BIO10, BIO15, BIO17),
                reflecting preference for warmer temperatures (BIO1, BIO10 &gt; 1), wetter dry quarters (BIO17 &gt; 1),
                and lower precipitation seasonality (BIO15 &lt; 1).
              </p>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Parameter</th>
                    <th>GP range</th>
                    <th>Default value</th>
                    <th>Role in model</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td><strong>R0</strong></td><td>[1.5, 10.0]</td><td>8.1038</td><td>Baseline colony reproduction rate</td></tr>
                  <tr><td><strong>b</strong></td><td>[0.005, 0.25]</td><td>0.00728</td><td>Source density-dependence scale (col./km²)</td></tr>
                  <tr><td><strong>terrain_gz_per_1000m</strong></td><td>[0.01, 0.80]</td><td>0.0437</td><td>Mountain ridge permeability per 1000 m excess</td></tr>
                  <tr><td><strong>climate_k.BIO1</strong></td><td>[0.5, 2.2]</td><td>1.7876 (active)</td><td>Effect of annual mean temperature (per 1 °C)</td></tr>
                  <tr><td><strong>climate_k.BIO3</strong></td><td>[0.5, 2.0]</td><td>1.0000 (inactive)</td><td>Effect of isothermality (per 10 p.p.)</td></tr>
                  <tr><td><strong>climate_k.BIO4</strong></td><td>[0.5, 2.0]</td><td>1.0000 (inactive)</td><td>Effect of temperature seasonality (per 100)</td></tr>
                  <tr><td><strong>climate_k.BIO10</strong></td><td>[0.5, 2.2]</td><td>2.0382 (active)</td><td>Effect of warmest-quarter temperature (per 1 °C)</td></tr>
                  <tr><td><strong>climate_k.BIO12</strong></td><td>[0.5, 2.0]</td><td>1.0000 (inactive)</td><td>Effect of annual precipitation (per 100 mm)</td></tr>
                  <tr><td><strong>climate_k.BIO15</strong></td><td>[0.5, 2.0]</td><td>0.6725 (active)</td><td>Effect of precipitation seasonality (per 10 p.p.)</td></tr>
                  <tr><td><strong>climate_k.BIO17</strong></td><td>[0.5, 2.2]</td><td>1.7181 (active)</td><td>Effect of driest-quarter precipitation (per 50 mm)</td></tr>
                  <tr><td><strong>cover_weights.agriculture</strong></td><td>[0.2, 1.0]</td><td>0.9691</td><td>Agricultural land suitability (vs urban = 1.0)</td></tr>
                  <tr><td><strong>cover_weights.forest</strong></td><td>[0.05, 1.0]</td><td>0.7741</td><td>Forest suitability</td></tr>
                  <tr><td><strong>cover_weights.other</strong></td><td>[0.0, 0.8]</td><td>0.2991</td><td>Other land-cover suitability</td></tr>
                  <tr><td><strong>car_dispersal.probability</strong></td><td>[0.001, 0.03]</td><td>0.0200</td><td>Share of medium-range road jumps (~150 km)</td></tr>
                  <tr><td><strong>long_dispersal.probability</strong></td><td>[0.0, 0.01]</td><td>0.0060</td><td>Share of long-range freight jumps (~300 km)</td></tr>
                </tbody>
              </table>

              <h3>Biological, scenario, and numerical constants</h3>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Parameter</th>
                    <th>Default value</th>
                    <th>Meaning</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td><strong>mean_dispersal_km</strong></td><td>55.0 km</td><td>Mean natural queen flight distance (Rayleigh)</td></tr>
                  <tr><td><strong>car_dispersal (mean / std)</strong></td><td>150 km / 40 km</td><td>Distance distribution for road-transport jumps</td></tr>
                  <tr><td><strong>long_dispersal (mean / std)</strong></td><td>300 km / 60 km</td><td>Distance distribution for rare long-range freight jumps</td></tr>
                  <tr><td><strong>climate_cap (C_max)</strong></td><td>2.0</td><td>Upper asymptote of the climate multiplier</td></tr>
                  <tr><td><strong>carrying_capacity_per_km2</strong></td><td>0.18 col./km²</td><td>Maximum destination colony density in optimal habitat</td></tr>
                  <tr><td><strong>Detection constant</strong></td><td>6366 inhabitants</td><td>Cell population yielding 50% nest detection probability</td></tr>
                  <tr><td><strong>Removal schedule</strong></td><td>2005, 0.02 -&gt; 0.35, tau = 3.0</td><td>Exponential control efficacy ramp on detected nests</td></tr>
                  <tr><td><strong>colony_draws</strong></td><td>10</td><td>Number of averaged Poisson draws per destination cell</td></tr>
                  <tr><td><strong>dispersal_trials_per_source</strong></td><td>1200 (sim.) / 400 (GP)</td><td>Monte Carlo flight trials per occupied source cell</td></tr>
                </tbody>
              </table>
            </section>

            <section className="docs-card">
              <h2>2. Out-of-sample empirical validation (2014..2026)</h2>
              <p>
                Parameters were calibrated strictly on historical data up to 2013, then evaluated against independent
                first-detection dates across 13 European countries (<b>MAE = 1.77 years</b>) and observed ecological
                metrics.
              </p>
              <p>
                <em>Methodological note:</em> the reference validation table below comes from the historical benchmark
                run (cycling 2021..2025 climate for forecast years, reaching 78,066 colonies across 34 countries). The
                current C11 engine paired with CMIP6 SSP2-4.5 (2026..2035) and expanded Eastern European coverage yields
                a consistent Default (2004-2035) trajectory (75,437 colonies across 33 countries in 2035).
              </p>

              <h3>Country arrival chronology across Europe</h3>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Country</th>
                    <th>First observed year</th>
                    <th>Simulated year (N &gt; 0)</th>
                    <th>Difference (years)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td><strong>France (FRA)</strong></td><td>2004</td><td>2004</td><td>0</td></tr>
                  <tr><td><strong>Spain (ESP)</strong></td><td>2010</td><td>2008</td><td>-2</td></tr>
                  <tr><td><strong>Portugal (PRT)</strong></td><td>2011</td><td>2013</td><td>+2</td></tr>
                  <tr><td><strong>Belgium (BEL)</strong></td><td>2011</td><td>2016</td><td>+5</td></tr>
                  <tr><td><strong>Italy (ITA)</strong></td><td>2012 (nests 2013)</td><td>2013</td><td>0 (nests)</td></tr>
                  <tr><td><strong>Germany (DEU)</strong></td><td>2014</td><td>2016</td><td>+2</td></tr>
                  <tr><td><strong>United Kingdom (GBR)</strong></td><td>2016</td><td>2017</td><td>+1</td></tr>
                  <tr><td><strong>Netherlands (NLD)</strong></td><td>2017</td><td>2017</td><td>0</td></tr>
                  <tr><td><strong>Switzerland (CHE)</strong></td><td>2017</td><td>2015</td><td>-2</td></tr>
                  <tr><td><strong>Czechia (CZE)</strong></td><td>2023</td><td>2025</td><td>+2</td></tr>
                  <tr><td><strong>Hungary (HUN)</strong></td><td>2023</td><td>2024</td><td>+1</td></tr>
                  <tr><td><strong>Austria (AUT)</strong></td><td>2024</td><td>2021</td><td>-3</td></tr>
                  <tr><td><strong>Slovakia (SVK)</strong></td><td>2024</td><td>2025</td><td>+1</td></tr>
                  <tr><td><strong>Poland (POL)</strong></td><td>2026</td><td>2028</td><td>+2</td></tr>
                </tbody>
              </table>

              <h3>Agreement of ecological metrics with field observations</h3>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Metric</th>
                    <th>Observed field range</th>
                    <th>Model result</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td><strong>Invasion front speed</strong></td><td>75..82 km/yr (range 75..112)</td><td>72.6 km/yr (p95, 2013..2020)</td></tr>
                  <tr><td><strong>Active nest detectability (Y / N)</strong></td><td>21.2%..58.0% (mean 37.4%)</td><td>38.8%..44.2% (FR) / 36.3%..40.8% (EU)</td></tr>
                  <tr><td><strong>Long-distance jump scale</strong></td><td>140..270 km ahead of front</td><td>130..227 km (median..p95)</td></tr>
                  <tr><td><strong>Detected nest density</strong></td><td>approx. 0.06 nests/km²</td><td>0.04..0.07 nests/km²</td></tr>
                </tbody>
              </table>
            </section>
          </>
        )}

        {subtab === 'genetic' && (
          <>
            <section className="docs-card">
              <h2>1. Search space and evolutionary operators</h2>
              <p>
                Each genotype encodes <b>15 continuous parameters</b> plus <b>7 binary masks (0/1)</b> switching
                individual bioclimatic variables on or off (an inactive variable takes neutral k = 1.0):
              </p>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Group</th>
                    <th>Parameters</th>
                    <th>Role</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Demography &amp; terrain (3)</strong></td>
                    <td>R0, b, terrain_gz_per_1000m</td>
                    <td>Reproduction rate, competition scale, mountain ridge permeability</td>
                  </tr>
                  <tr>
                    <td><strong>Climate (7 + 7 masks)</strong></td>
                    <td>BIO1, BIO3, BIO4, BIO10, BIO12, BIO15, BIO17</td>
                    <td>Annual and summer temperature, seasonality, annual and dry-quarter rainfall</td>
                  </tr>
                  <tr>
                    <td><strong>Land cover (3)</strong></td>
                    <td>agriculture, forest, other</td>
                    <td>Habitat weights relative to urban (1.0) and water (0.0)</td>
                  </tr>
                  <tr>
                    <td><strong>Human dispersal (2)</strong></td>
                    <td>car_dispersal.probability, long_dispersal.probability</td>
                    <td>Probabilities of 150 km and 300 km transport jumps</td>
                  </tr>
                </tbody>
              </table>
              <p style={{ marginTop: 12 }}>
                Evolution uses tournament selection (k = 3), elitism (preserving top genotypes unchanged), extended
                linear crossover (alpha in [-0.15, 1.15]), Gaussian mutation scaled to each gene domain, and random bit
                flips on climate masks. Candidates exceeding safety-gate limits (default 50,000 colonies, 2,500 occupied
                cells, or 8,000 detected nests in France) are aborted immediately mid-run.
              </p>
            </section>

            <section className="docs-card">
              <h2>2. Five-component fitness function (RangeSpatialFitness)</h2>
              <p>
                Calibration is evaluated strictly on the historical <b>2005..2013</b> window. To avoid mixing confirmed
                nest counts with individual sightings, the objective separates France (75% weight: detected colonies Y vs
                GBIF nests) from all-Europe spatial extent (25% weight: occupied cells N &gt; 0 vs GBIF individual
                coordinates without comparing record counts).
              </p>
              <div className="formula-box">
                S(a, b)  = 1  (when a + b = 0),   otherwise  1 - |a - b| / (a + b)
                <br />
                BC(u, v) = 1 - sum_k |u_k - v_k| / sum_k (u_k + v_k)
              </div>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Component</th>
                    <th>Weight</th>
                    <th>Mathematical definition</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>1. Spatial range</strong></td>
                    <td>25%</td>
                    <td>
                      All Europe (N &gt; 0 vs GBIF sightings). Average of three sub-metrics relative to origin (275, 328)
                      at quantile q = 0.95: radial extent S(R_p95), 8-sector directional extent every 45° BC(v_8), and
                      interquantile span (2.5%..97.5%) along East-West and North-South axes.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>2. Density pattern</strong></td>
                    <td>25%</td>
                    <td>
                      France (Y &gt; 0 vs GBIF nests). Mean BC similarity of local occupied-cell fraction in square
                      windows of radius r = 2 (50 x 50 km) and r = 5 (110 x 110 km), normalized by land area.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>3. Cloud dispersion</strong></td>
                    <td>20%</td>
                    <td>
                      France. Mean of S(fill) and S(spread), where fill is average 8-cell Moore neighborhood (3 x 3)
                      occupancy and spread is standard distance (RMS from cloud centroid).
                    </td>
                  </tr>
                  <tr>
                    <td><strong>4. Occupied cells</strong></td>
                    <td>10%</td>
                    <td>France. S(occupied Y &gt; 0 cells in model, occupied cells in GBIF nest dataset).</td>
                  </tr>
                  <tr>
                    <td><strong>5. Nest abundance</strong></td>
                    <td>20%</td>
                    <td>
                      France. Mean of S(total Y, total GBIF nests) and BC similarity of regional mean density in r = 5
                      (110 x 110 km) windows normalized by land area.
                    </td>
                  </tr>
                </tbody>
              </table>
              <div className="formula-box" style={{ marginTop: 12 }}>
                F_t = 0.25*range + 0.25*pattern + 0.20*dispersion + 0.10*sparsity + 0.20*count
                <br />
                F^(r) = mean_t(F_t) - 0.02 * (sum(mask_m) / 7)
                <br />
                Fitness = mean_r(F^(r)) - 0.5 * sd_r(F^(r))
              </div>
            </section>
          </>
        )}

        {subtab === 'architecture' && (
          <>
            <section className="docs-card">
              <h2>1. Component architecture</h2>
              <div className="docs-grid-2">
                <div className="docs-mini-card">
                  <h4>Native numerical engine (C11)</h4>
                  <p>
                    All compute-heavy loops (xoshiro256** RNG, Monte Carlo dispersal, elevation ridge raymarching,
                    Knuth/PTRD Poisson sampling, and fitness primitives) compile into shared library{' '}
                    <code>libvespa_engine.so</code> invoked zero-copy from Python via <code>ctypes</code>.
                  </p>
                </div>
                <div className="docs-mini-card">
                  <h4>REST backend &amp; background jobs (FastAPI)</h4>
                  <p>
                    Runs in Docker, serves environmental layers from read-only SQLite databases, and executes simulations
                    asynchronously in a thread pool (C11 calls release the GIL), streaming live progress and yearly
                    frames to the results database.
                  </p>
                </div>
                <div className="docs-mini-card">
                  <h4>Presentation frontend (React + TypeScript)</h4>
                  <p>
                    Performs no model math. Renders Canvas 2D maps from decoded binary layers, polls background jobs,
                    draws interactive SVG charts, and exports CSV, JSON, SVG, and PNG files.
                  </p>
                </div>
                <div className="docs-mini-card">
                  <h4>Genetic calibration (Streamlit + CLI)</h4>
                  <p>
                    The <code>genetic/</code> module can be opened directly in a new browser tab from the simulator
                    drawer or launched natively outside Docker via CLI. Run outputs go to <code>genetic/runs/</code> and
                    approved sets to the shared results database.
                  </p>
                </div>
              </div>
            </section>

            <section className="docs-card">
              <h2>2. SQLite databases and input datasets</h2>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Database / Tables</th>
                    <th>Contents and format</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>vespa_environment.sqlite</strong> (read-only)</td>
                    <td>
                      <code>grid_meta</code> (EPSG:3035 geometry), <code>grid_layers</code> (land cover, population, DEM
                      elevation, <em>Apis mellifera</em> beehive density 2004..2025, country masks as zlib-compressed
                      float32/uint8 BLOBs), <code>countries</code> (57 ISO3 codes), <code>observations</code> (FR nests
                      + Europe-wide GBIF sightings), <code>provenance</code>.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>vespa_climate.sqlite</strong> (read-only)</td>
                    <td>
                      <code>grid_layers</code> for the 7 active model bioclimatic variables (<code>BIO1</code>,{' '}
                      <code>BIO3</code>, <code>BIO4</code>, <code>BIO10</code>, <code>BIO12</code>, <code>BIO15</code>,{' '}
                      <code>BIO17</code>) over 2004..2035 (E-OBS + CMIP6 SSP2-4.5).
                    </td>
                  </tr>
                  <tr>
                    <td><strong>vespa_climate_extra.sqlite</strong> (read-only)</td>
                    <td>
                      <code>grid_layers</code> for the remaining 12 archival E-OBS bioclimatic variables over 2004..2025.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>vespa_results.sqlite</strong> (read/write)</td>
                    <td>
                      <code>parameter_sets</code> (calibrated and default sets with simulator approval flag),{' '}
                      <code>simulations</code> (status, progress %, current year, summary),{' '}
                      <code>simulation_frames</code> (zlib-compressed sparse N/Y cells),{' '}
                      <code>simulation_country_stats</code> (annual per-country totals).
                    </td>
                  </tr>
                </tbody>
              </table>

              <h3>Input environmental layers and their role in the model</h3>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Years</th>
                    <th>Source and model role</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Historical climate</strong></td>
                    <td>2004..2025</td>
                    <td>E-OBS v33.0e daily temperature and precipitation aggregated into BIO1..BIO19 (model uses 7 selected BIO variables).</td>
                  </tr>
                  <tr>
                    <td><strong>Projected climate</strong></td>
                    <td>2026..2035</td>
                    <td>NEX-GDDP-CMIP6 (intermediate emissions scenario SSP2-4.5): annual 7 bioclimatic variables across the forecast period.</td>
                  </tr>
                  <tr>
                    <td><strong>Land cover</strong></td>
                    <td>2004..2026</td>
                    <td>Copernicus CORINE Land Cover (plus Copernicus Global Land Cover 100 m fill for Eastern Europe) aggregated into 5 classes: city, agriculture, forest, water, other. Held at 2026 levels for 2027..2035.</td>
                  </tr>
                  <tr>
                    <td><strong>Human population</strong></td>
                    <td>2004..2026</td>
                    <td>WorldPop (58 countries): total inhabitants L per 10 x 10 km cell, driving nest detectability and human-transport landing acceptance. Held at 2026 levels for 2027..2035.</td>
                  </tr>
                  <tr>
                    <td><strong>Elevation</strong></td>
                    <td>static</td>
                    <td>Copernicus DEM Europe (plus WorldClim 2.1 30s fill) aggregated to 10 km: mean elevation z (m a.s.l.) for mountain ridge barriers in natural flight.</td>
                  </tr>
                  <tr>
                    <td><strong>Country masks</strong></td>
                    <td>static</td>
                    <td>57 European countries for national statistics aggregation and the France (FRA) calibration mask.</td>
                  </tr>
                  <tr>
                    <td><strong>GBIF observations (FR nests)</strong></td>
                    <td>2004..2021</td>
                    <td>Confirmed nests in France used to calibrate density pattern, dispersion, occupied cells, and detected colony counts Y.</td>
                  </tr>
                  <tr>
                    <td><strong>GBIF observations (EU individuals)</strong></td>
                    <td>2004..2025</td>
                    <td>Individual sightings across Europe used to calibrate and validate spatial expansion front extent.</td>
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
