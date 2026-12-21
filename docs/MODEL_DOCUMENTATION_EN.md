# Mathematical and Scientific Documentation of the *Vespa velutina nigrithorax* Expansion Model

This document provides a complete specification of the spatial expansion simulation model for the invasive yellow-legged Asian hornet (*Vespa velutina nigrithorax*) in Europe: grid geometry, a complete glossary of mathematical symbols, environmental data sources, annual population cycle equations (matching the C11 implementation in `../engine/src/model.c` 1:1), biological and calibrated parameters, the genetic programming fitness function (`../engine/src/fitness.c`), empirical validation, explicit model limitations, and bibliography. Each component is explicitly attributed to its literature source or marked as an **original design**.

---

## 1. Objective, State Unit, and Grid Geometry

The model forecasts the annual spatial dynamics of *Vespa velutina nigrithorax* colonies across Europe over the **2004..2035** horizon.

- **Time step (1 year, $t \in \{2004, \dots, 2035\}$):** aligned with the annual life cycle of the species (**source: Rome et al. 2015**). Old nests die out each winter, and new colonies are founded in spring exclusively by mated queens produced by nests from the preceding season.
- **State unit:** total number of active, effective colonies $N_{i,t} \in \mathbb{Z}_{\ge 0}$ in cell $i$ during year $t$, together with the number of human-detected colonies $Y_{i,t} \in \{0, \dots, N_{i,t}\}$ (**source: adapted from the latent/detected state split in Franklin et al. 2017**).
- **Spatial grid (`10 x 10 km`):** regular equal-area **EPSG:3035 (ETRS89 / LAEA Europe)** grid with **546 rows x 706 columns** and a **10 km** cell side (cell area $A_{\mathrm{cell}} = 100\ \mathrm{km}^2$; **10 km scale source: Robinet et al. 2017**).
- **Default introduction origin:** cell $(x, y) = (275, 328)$ in the Lot-et-Garonne department (south-western France), initialized with 1 colony in 2004 (**source: Robinet et al. 2017; Rome et al. 2015**).
- **Cell activity mask (original design):** cell $i$ is active in year $t$ if and only if it has finite values for elevation, human population, all 5 land-cover classes, and all 7 bioclimatic variables, with land fraction $f^{\mathrm{land}}_{i,t} > 0$. Pure-water cells and cells outside the active mask neither receive nor produce colonies ($N = 0$, $Y = 0$).

---

## 2. Mathematical Symbol Glossary

The table below defines every symbol used in the equations throughout this document:

| Symbol | Name and Meaning | Unit / Domain |
| --- | --- | --- |
| $i, j$ | Indices of 10 x 10 km grid cells ($i$ = source cell, $j$ = destination cell) | coordinates $(x, y)$ |
| $t$ | Calendar year of the simulation | years (`2004..2035`) |
| $N_{i,t}$ | True number of active colonies (nests) in cell $i$ in year $t$ | integer $\ge 0$ |
| $Y_{i,t}$ | Number of colonies detected (observed) by humans in cell $i$ in year $t$ | integer $0 \dots N_{i,t}$ |
| $L_{i,t}$ | Human population count in cell $i$ in year $t$ | inhabitants per 100 km² cell |
| $p_{\mathrm{det}}(i,t)$ | Probability that an individual active nest is detected by humans | $[0, 1)$ |
| $a(t)$ | Fraction of detected nests successfully destroyed in year $t$ | $[0, 1]$ |
| $D_{i,t}$ | Expected number of removed colonies in cell $i$ in year $t$ ($a(t) \cdot Y_{i,t}$) | $\ge 0$ |
| $S_{i,t}$ | Number of colonies surviving control and able to reproduce | $\ge 0$ |
| $A_{\mathrm{cell}},\, A^{\mathrm{land}}_{i,t}$ | Full cell area (`100 km²`) and its land area ($A_{\mathrm{cell}} \cdot f^{\mathrm{land}}_{i,t}$) | $\mathrm{km}^2$ |
| $f^{\mathrm{land}}_{i,t}$ | Land fraction of a cell ($1 - u^{\mathrm{water}}_{i,t}$) | $[0, 1]$ |
| $u^{c}_{j,t}$ | Normalized share of land-cover class $c \in \{\mathrm{city, agri, forest, water, other}\}$ | $[0, 1]$, sum $= 1$ |
| $w_c$ | Habitat suitability weight for land-cover class $c$ | $[0, 1]$ (`city = 1`, `water = 0`) |
| $H_{j,t}$ | Habitat suitability index of the land portion of cell $j$ | $[0, 1]$ |
| $F_{i,t}$ | Expected number of potential new colonies (foundresses) produced by source $i$ | $\ge 0$ |
| $R_0,\, b$ | Baseline colony reproduction rate and source density-dependence scale | $R_0 > 0$, $b$ in col./km² |
| $M$ | Number of Monte Carlo dispersal trials per occupied source cell | integer (`400` / `1200`) |
| $d,\, \theta$ | Sampled dispersal distance (km) and flight azimuth in radians | $d > 0$, $\theta \in [0, 2\pi)$ |
| $\bar{d},\, \sigma_R$ | Mean natural queen flight distance (`55 km`) and Rayleigh scale parameter | km |
| $\mathcal{N}_+(\mu, \sigma^2)$ | Normal distribution with mean $\mu$ and standard deviation $\sigma$, truncated to positive values ($d > 0$) | km |
| $\mathcal{U}(a, b)$ | Continuous uniform distribution on $(a, b)$ | dimensionless |
| $z_i,\, z_{\mathrm{ridge}},\, \Delta z$ | Elevation of cell $i$, maximum elevation along the flight path, and ridge excess above the higher endpoint | m a.s.l. |
| $g_z,\, G(i \to j)$ | Ridge permeability per 1000 m of excess elevation and barrier crossing probability on path $i \to j$ | $(0, 1]$ |
| $U_{j,t}$ | Total inflow of potential colonies arriving in cell $j$ from all sources | $\ge 0$ |
| $\mathrm{BIO}_{m,j,t}$ | Value of the $m$-th bioclimatic variable in cell $j$ in year $t$ | °C, mm, or % |
| $\overline{\mathrm{BIO}}_m$ | **Reference mean (BIO-bar)** of the $m$-th climatic variable, computed as the arithmetic mean over all active land cells in France (`FRA`) across the calibration years `2004..2013` | units of the given BIO variable |
| $\Delta_m$ | Fixed scaling divisor (unit step) for the $m$-th bioclimatic variable | `1`, `10`, `50`, or `100` |
| $k_m$ | Climate multiplier per one $\Delta_m$ increase in $\mathrm{BIO}_m$ ($k_m = 1$ disables the variable) | $> 0$ |
| $C^{\mathrm{raw}}_{j,t},\, C_{j,t},\, C_{\max}$ | Raw climate multiplier, soft-capped multiplier, and upper asymptote (`2.0`) | $C_{j,t} \in [0, C_{\max})$ |
| $K_{\max},\, K_{j,t}$ | Maximum destination colony density (`0.18 col./km²`) and local carrying capacity of cell $j$ | col./km², colonies |
| $\lambda^{\mathrm{raw}}_{j,t+1},\, \lambda_{j,t+1}$ | Raw and saturated (after applying $K_{j,t}$) expected number of new colonies in year $t+1$ | $\ge 0$ |
| $n_{\mathrm{draws}},\, \bar{X},\, \lfloor \bar{X} \rfloor$ | Number of averaged Poisson draws (`10`), their arithmetic mean, and floor value | $\ge 0$ |
| $S(a, b),\, \mathrm{BC}(u, v)$ | Normalized scalar similarity and Bray-Curtis vector similarity | $[0, 1]$ |
| $Q_q(\cdot)$ | Quantile of order $q$ of a sample (e.g., $Q_{0.95}$ is the 95th percentile) | distance / coordinate |
| $\mathrm{mask}_m$ | Binary activity switch for the $m$-th climate variable in the GP genotype (`1` = active, `0` = disabled) | $\{0, 1\}$ |

---

## 3. Environmental and Observational Data

All input layers are harmonized onto the common `546 x 706` (`EPSG:3035`, `10 km`) grid across the split read-only SQLite databases in `../data/` (`vespa_environment.sqlite`, `vespa_climate.sqlite`, `vespa_climate_extra.sqlite`):

| Category | Year Range | Data Source and Literature Rationale |
| --- | --- | --- |
| **Historical climate** | `2004..2025` | E-OBS daily temperature and precipitation series aggregated into bioclimatic indicators BIO1..BIO19 (selection of 7 variables: **Fournier et al. 2017**). |
| **Projected climate** | `2026..2035` | NEX-GDDP-CMIP6 (intermediate emissions scenario **SSP2-4.5**), 7 bioclimatic variables for each forecast year. |
| **Land cover** | `2004..2026` | CORINE Land Cover (supplemented in Eastern Europe, European Russia, and the Caucasus with Copernicus Global Land Cover 100 m v3.0.1) aggregated into 5 area shares: `city`, `agriculture`, `forest`, `water`, `other` (habitat class role: **Keeling et al. 2017; Fournier et al. 2017**). Years `2027..2035` reuse the `2026` state. |
| **Human population** | `2004..2026` | WorldPop (58 countries, total residents $L_{i,t}$ per 10 x 10 km cell; human population as detection driver: **Robinet et al. 2017**). Years `2027..2035` reuse the `2026` state. |
| **Elevation** | static | Copernicus DEM (supplemented outside Copernicus DEM extent with WorldClim 2.1 `30s` elevation; mean elevation $z_i$ in m a.s.l.; elevation role in spread: **Lioy et al. 2019**). |
| **Country masks** | static | 57 European countries for per-country statistics aggregation and the France (`FRA`) calibration mask. |
| **GBIF observations (FR nests)** | `2004..2021` | Confirmed *V. velutina* nests in France (GBIF / INPN), used to calibrate density, dispersion, and counts of detected colonies $Y$. |
| **GBIF observations (EU individuals)** | `2004..2025` | Individual hornet sightings across Europe (GBIF), used to calibrate and validate spatial expansion range. |

### Seven Bioclimatic Variables and Reference Climate $\overline{\mathrm{BIO}}_m$

- **Variable selection provenance:** the set of 7 bioclimatic variables comes directly from **Fournier et al. (2017)** (multi-scale drivers of *V. velutina* distribution).
- **Indicator definitions provenance:** official WorldClim 2.1 specification.
- **Scaling divisors $\Delta_m$ and reference means $\overline{\mathrm{BIO}}_m$:** **original design**.

| Variable | Definition | Scaling Divisor $\Delta_m$ | Selection Source |
| --- | --- | :---: | --- |
| **BIO1** | Annual mean air temperature (°C) | `1.0` (°C) | Fournier et al. 2017 |
| **BIO3** | Isothermality: `(BIO2 / BIO7) * 100` (%) | `10.0` (p.p.) | Fournier et al. 2017 |
| **BIO4** | Temperature seasonality: `100 * SD` of monthly temperatures | `100.0` | Fournier et al. 2017 |
| **BIO10** | Mean temperature of the warmest quarter (°C) | `1.0` (°C) | Fournier et al. 2017 |
| **BIO12** | Annual precipitation (mm) | `100.0` (mm) | Fournier et al. 2017 |
| **BIO15** | Precipitation seasonality (coefficient of variation, %) | `10.0` (p.p.) | Fournier et al. 2017 |
| **BIO17** | Precipitation of the driest quarter (mm) | `50.0` (mm) | Fournier et al. 2017 |

For each variable $m$, a fixed reference value $\overline{\mathrm{BIO}}_m$ is computed as the arithmetic mean over all active land cells in France (`FRA`) across **2004..2013** (implemented in `CleanDatabase.french_climate_reference()`). Anchoring the reference baseline to France during the calibration decade ensures the climate multiplier equals $1$ under reference conditions, while post-2013 climate shifts and the `2026..2035` CMIP6 forecast operate relative to a fixed baseline.

---

## 4. Annual Population Cycle Equations

At each annual step from year $t$ to year $t+1$, the C11 engine (`vespa_model_step` in `../engine/src/model.c`) executes six sequential stages.

### Stage 1: Human Nest Detection

- **Provenance:** the detection probability function with half-saturation constant `6366` comes from **Robinet et al. (2017, p. 208)** (nest detection as a function of human population in a 10 x 10 km cell); binomial sampling of detected nests from the true count $N$ adapts the imperfect-detection scheme of **Franklin et al. (2017)**.

For every occupied land cell ($N_{i,t} > 0$), the probability that a single active nest is detected increases hyperbolically with the human population $L_{i,t}$ in the 10 x 10 km cell:

$$
p_{\mathrm{det}}(i, t) = \frac{L_{i,t}}{6366 + L_{i,t}}
$$

The number of detected nests $Y_{i,t}$ is drawn from a binomial distribution:

$$
Y_{i,t} \sim \mathrm{Binomial}\!\left(N_{i,t},\; p_{\mathrm{det}}(i, t)\right)
$$

If $L_{i,t} \le 0$, then $p_{\mathrm{det}} = 0$ and $Y_{i,t} = 0$. In the final simulation year $t_{\mathrm{end}}$, a terminal observation step $Y_{i,t_{\mathrm{end}}}$ (`vespa_observe_state`) is executed without another reproduction cycle.

### Stage 2: Detected Nest Removal Schedule

- **Provenance:** partial control acting on detected colonies draws on **Robinet et al. (2017)** and **Franklin et al. (2017)**; the specific exponential (or optional linear) control ramp $a(t)$ parameterized by $a_0, a_{\max}, \tau$ and expected removal $D_{i,t} = a(t) Y_{i,t}$ are an **original design**.

A fraction $a(t)$ of detected colonies $Y_{i,t}$ is removed according to an exponentially ramping control efficacy curve (default mode `exponential`) starting in year $t_{\mathrm{rem}}$:

$$
a(t) = \begin{cases}
a_0, & t \le t_{\mathrm{rem}}, \\
a_0 + (a_{\max} - a_0)\left(1 - \exp\!\left(-\dfrac{t - t_{\mathrm{rem}}}{\tau}\right)\right), & t > t_{\mathrm{rem}}.
\end{cases}
$$

*(The engine also supports an optional `linear` mode ramping linearly from $a_0$ at $t_{\mathrm{rem}}$ to $a_{\max}$ at $t_{\mathrm{full}}$.)*

The expected number of removed colonies $D_{i,t}$ and colonies surviving to reproduce $S_{i,t}$ are:

$$
D_{i,t} = a(t) \cdot Y_{i,t}, \qquad S_{i,t} = \max\!\left(0,\; N_{i,t} - D_{i,t}\right)
$$

The default schedule sets $t_{\mathrm{rem}} = 2005$, $a_0 = 0.02$, $a_{\max} = 0.35$, and $\tau = 3.0$ years (approximately 35% of detected nests effectively removed during the mature control phase).

### Stage 3: Reproduction with Intraspecific Competition (Beverton-Holt)

- **Provenance:** annual reproduction with hyperbolic Beverton-Holt density dependence comes from **Franklin et al. (2017)** (adapted from commune level to grid cells with land area $A^{\mathrm{land}}_{i,t}$). Numerical values of $R_0$ and $b$ are calibrated via GP (**original design**).

In each source cell with effective land area $A^{\mathrm{land}}_{i,t} = A_{\mathrm{cell}} \cdot f^{\mathrm{land}}_{i,t}$, surviving colonies $S_{i,t}$ produce an expected number of potential new colonies (foundresses) damped by current local density $N_{i,t}$:

$$
F_{i,t} = \frac{R_0 \cdot S_{i,t}}{1 + \dfrac{N_{i,t}}{b \cdot A^{\mathrm{land}}_{i,t}}}
$$

### Stage 4: Three-Tier Monte Carlo Spatial Dispersal and Mountain Barrier

- **Component provenance:**
  - *Natural queen flight:* grid-based dispersal with stochastic distance sampling is inspired by **Keeling et al. (2017)** (28 km mean on a UK grid); here a Rayleigh distribution with mean $\bar{d} = 55\ \mathrm{km}$ at continental scale is used as an **original calibration**.
  - *Human-mediated transport (`car` and `long`):* the role of human-assisted jumps comes from **Robinet et al. (2017)**, and empirical jump distances of `140..270 km` ahead of the invasion front come from **Lioy et al. (2019)**. Splitting transport into two truncated normal channels (`150 ± 40 km` and `300 ± 60 km`) sampled via Monte Carlo is an **original design**.
  - *Mountain ridge barrier $G(i \to j)$:* elevation limitation of expansion is grounded in **Lioy et al. (2019)**, while the exponential ridge permeability formula $g_z^{\Delta z / 1000}$ evaluated along the flight segment is an **original design**.

For every occupied source cell, $M$ independent dispersal trials are drawn (`dispersal_trials_per_source`, default $M = 1200$ for full simulations and $M = 400$ during GP calibration). Each accepted trial transfers a weight of $F_{i,t} / M$ to destination cell $j$. If $p_{\mathrm{car}} + p_{\mathrm{long}} > 1$, both probabilities are proportionally normalized so their sum equals $1$.

Each trial first samples the dispersal channel:

1. **Long-distance human-mediated transport** with probability $p_{\mathrm{long}}$ (default `0.006`):
   - distance $d \sim \mathcal{N}_+(\mu_{\mathrm{long}}, \sigma_{\mathrm{long}}^2)$ truncated to positive values (default $\mu_{\mathrm{long}} = 300\ \mathrm{km}$, $\sigma_{\mathrm{long}} = 60\ \mathrm{km}$),
   - represents rare long-haul freight jumps (e.g., timber, potted plants, containers; context: **Robinet et al. 2017**).
2. **Medium-distance road (car) transport** with probability $p_{\mathrm{car}}$ (default `0.02`):
   - distance $d \sim \mathcal{N}_+(\mu_{\mathrm{car}}, \sigma_{\mathrm{car}}^2)$ (default $\mu_{\mathrm{car}} = 150\ \mathrm{km}$, $\sigma_{\mathrm{car}} = 40\ \mathrm{km}$),
   - represents accidental transport of queens by vehicles (**Robinet et al. 2017; Lioy et al. 2019**).
3. **Natural queen flight** with remaining probability $1 - p_{\mathrm{car}} - p_{\mathrm{long}}$:
   - distance sampled from a Rayleigh distribution with mean $\bar{d}$ (default $\bar{d} = 55\ \mathrm{km}$):
     $$
     \sigma_R = \bar{d}\sqrt{\frac{2}{\pi}}, \qquad d = \sigma_R \sqrt{-2 \ln(1 - u)}, \quad u \sim \mathcal{U}(0, 1).
     $$

Flight azimuth $\theta \sim \mathcal{U}(0, 2\pi)$ is isotropic, and target cell coordinates are obtained by rounding to the nearest grid cell:

$$
x_j = \mathrm{round}\!\left(x_i + \frac{d \cos\theta}{10}\right), \qquad y_j = \mathrm{round}\!\left(y_i + \frac{d \sin\theta}{10}\right).
$$

A trial is rejected if the destination lies outside the grid, on water, or outside the active mask. Otherwise, landing acceptance is tested stochastically:

- **Human-mediated transport (`car` and `long`):** requires a populated destination ($L_{j,t} > 0$), with acceptance probability $P_{\mathrm{acc}} = f^{\mathrm{land}}_{j,t}$. Road transport bypasses the mountain ridge penalty (transport corridors, tunnels, and valleys).
- **Natural flight:** along the line segment connecting $(x_i, y_i)$ and $(x_j, y_j)$ (sampled at $s = \max(|x_j - x_i|, |y_j - y_i|, 1)$ steps), continuity of the active domain and maximum ridge elevation $z_{\mathrm{ridge}}$ are evaluated. If any intermediate point is inactive (e.g., open sea), acceptance is zero. For ridge excess above the higher endpoint $\Delta z = \max(0,\; z_{\mathrm{ridge}} - \max(z_i, z_j))$, ridge permeability is:
  $$
  G(i \to j) = g_z^{\,\Delta z / 1000}, \qquad P_{\mathrm{acc}} = G(i \to j) \cdot f^{\mathrm{land}}_{j,t},
  $$
  where $g_z \in (0, 1]$ is the fraction of flights crossing a ridge with `1000 m` of excess elevation.

Summing all accepted arrivals into cell $j$ in year $t$ gives total inflow $U_{j,t}$.

### Stage 5: Habitat Suitability and Climate Multiplier

#### Land-Cover Habitat Suitability $H_{j,t}$

- **Provenance:** weighting land-cover classes into a habitat suitability score adapts **Keeling et al. (2017, Supplementary Table S2)** and land-cover distinctions from **Fournier et al. (2017)**. Normalization by land fraction $f^{\mathrm{land}}_{j,t}$ and the calibrated weights $w_{\mathrm{agri}}, w_{\mathrm{forest}}, w_{\mathrm{other}}$ come from GP calibration (**original design**).

The 5 land-cover shares are normalized to sum to 1, giving land fraction $f^{\mathrm{land}}_{j,t} = 1 - u^{\mathrm{water}}_{j,t}$. For land cells ($f^{\mathrm{land}}_{j,t} > 0$), habitat suitability is the weighted mean over land classes:

$$
H_{j,t} = \frac{w_{\mathrm{city}} u^{\mathrm{city}}_{j,t} + w_{\mathrm{agri}} u^{\mathrm{agri}}_{j,t} + w_{\mathrm{forest}} u^{\mathrm{forest}}_{j,t} + w_{\mathrm{other}} u^{\mathrm{other}}_{j,t}}{f^{\mathrm{land}}_{j,t}},
$$

with urban weight fixed at $w_{\mathrm{city}} = 1.0$ and water weight fixed at $w_{\mathrm{water}} = 0.0$.

#### Climate Multiplier $C_{j,t}$ with Soft Saturation Cap

- **Provenance:** the 7 bioclimatic variables are taken from **Fournier et al. (2017)** (consistent with temperature effects reported in **Requier et al. 2024**). The exponential-power form $C^{\mathrm{raw}}$ relative to the French reference mean $\overline{\mathrm{BIO}}_m$ and the Michaelis-Menten soft saturation cap $C_{\max}$ are an **original design** (none of the cited studies provide ready-to-use $k_m$ coefficients).

The raw climate multiplier scales multiplicatively with deviations of $\mathrm{BIO}_{m,j,t}$ from the fixed French reference mean $\overline{\mathrm{BIO}}_m$ (`2004..2013`):

$$
C^{\mathrm{raw}}_{j,t} = \prod_{m=1}^{7} k_m^{\,\left(\mathrm{BIO}_{m,j,t} - \overline{\mathrm{BIO}}_m\right) / \Delta_m}
$$

An inactive variable ($k_m = 1$) contributes a factor of exactly 1. To prevent unrealistic exponential blow-up of $C^{\mathrm{raw}}$ in very warm regions (such as southern Spain or Italy, or late in the 2035 forecast), a smooth Michaelis-Menten saturation cap with upper asymptote $C_{\max}$ (default $C_{\max} = 2.0$) is applied:

$$
C_{j,t} = \frac{C_{\max} \cdot C^{\mathrm{raw}}_{j,t}}{(C_{\max} - 1) + C^{\mathrm{raw}}_{j,t}}
$$

This mapping preserves key properties: $C(0) = 0$, $C(1) = 1$ (no distortion at the reference baseline), and $\lim_{C^{\mathrm{raw}} \to \infty} C = C_{\max}$.

### Stage 6: Carrying Capacity $K_{\max}$ and Next-Year Colony Sampling

- **Provenance:** drawing next-year colony counts from a Poisson distribution follows the stochastic annual formulations of **Franklin et al. (2017)** and **Keeling et al. (2017)**. Combining $U \cdot C \cdot H$ with destination-side Beverton-Holt carrying capacity $K_{j,t}$ and averaging $n_{\mathrm{draws}} = 10$ Poisson draws with Bernoulli stochastic rounding is an **original design**.

The raw expected number of new colonies in destination cell $j$ is:

$$
\lambda^{\mathrm{raw}}_{j,t+1} = U_{j,t} \cdot C_{j,t} \cdot H_{j,t}.
$$

Local carrying capacity in a 10 x 10 km cell depends on the maximum density $K_{\max}$ (default `0.18` colonies/km², i.e., up to `18` colonies in an ideal pure-land cell with $H = 1$):

$$
K_{j,t} = K_{\max} \cdot A_{\mathrm{cell}} \cdot f^{\mathrm{land}}_{j,t} \cdot H_{j,t}.
$$

The effective expected colony count undergoes destination-side Beverton-Holt saturation:

$$
\lambda_{j,t+1} = \frac{\lambda^{\mathrm{raw}}_{j,t+1}}{1 + \dfrac{\lambda^{\mathrm{raw}}_{j,t+1}}{K_{j,t}}}.
$$

The integer colony count $N_{j,t+1}$ is obtained by averaging $n_{\mathrm{draws}}$ independent Poisson draws (default $n_{\mathrm{draws}} = 10$) and applying unbiased stochastic Bernoulli rounding to the fractional remainder:

$$
\bar{X} = \frac{1}{n_{\mathrm{draws}}} \sum_{r=1}^{n_{\mathrm{draws}}} X_r, \quad X_r \sim \mathrm{Poisson}(\lambda_{j,t+1}),
$$
$$
N_{j,t+1} = \lfloor \bar{X} \rfloor + \mathrm{Bernoulli}\!\left(\bar{X} - \lfloor \bar{X} \rfloor\right).
$$

This procedure preserves the unbiased expectation $\mathbb{E}[N_{j,t+1}] = \lambda_{j,t+1}$ while damping excessive demographic noise in dense cells without suppressing stochastic extinction at the invasion frontier. In the C11 engine (`../engine/src/rng.h`), random numbers are generated with deterministic `xoshiro256**` seeded via `splitmix64(seed)`, and Poisson sampling uses Knuth's algorithm for $\lambda < 30$ and Hörmann's PTRD algorithm for $\lambda \ge 30$ (avoiding `exp(-lambda)` underflow).

---

## 5. Model Parameters (`Default` Preset)

### A. Parameters Calibrated via Genetic Programming (Genes)

| Parameter | Symbol | GP Range | `Default` Value | Concept and Value Provenance |
| --- | :---: | :---: | :---: | --- |
| `R0` | $R_0$ | `[1.5, 10.0]` | `8.1038` | Concept: **Franklin et al. 2017**; value: GP calibration |
| `b` | $b$ | `[0.005, 0.25]` | `0.00728` | Concept: **Franklin et al. 2017**; value: GP calibration |
| `terrain_gz_per_1000m` | $g_z$ | `[0.01, 0.80]` | `0.0437` | Elevation rationale: **Lioy et al. 2019**; formula & value: **original design / GP** |
| `climate_k.BIO1` | $k_{\mathrm{BIO1}}$ | `[0.5, 2.2]` | `1.7876` (active) | Variable: **Fournier et al. 2017**; value: GP calibration |
| `climate_k.BIO3` | $k_{\mathrm{BIO3}}$ | `[0.5, 2.0]` | `1.0000` (inactive) | Variable: **Fournier et al. 2017**; disabled by GP |
| `climate_k.BIO4` | $k_{\mathrm{BIO4}}$ | `[0.5, 2.0]` | `1.0000` (inactive) | Variable: **Fournier et al. 2017**; disabled by GP |
| `climate_k.BIO10` | $k_{\mathrm{BIO10}}$ | `[0.5, 2.2]` | `2.0382` (active) | Variable: **Fournier et al. 2017**; value: GP calibration |
| `climate_k.BIO12` | $k_{\mathrm{BIO12}}$ | `[0.5, 2.0]` | `1.0000` (inactive) | Variable: **Fournier et al. 2017**; disabled by GP |
| `climate_k.BIO15` | $k_{\mathrm{BIO15}}$ | `[0.5, 2.0]` | `0.6725` (active) | Variable: **Fournier et al. 2017**; value: GP calibration |
| `climate_k.BIO17` | $k_{\mathrm{BIO17}}$ | `[0.5, 2.2]` | `1.7181` (active) | Variable: **Fournier et al. 2017**; value: GP calibration |
| `cover_weights.agriculture` | $w_{\mathrm{agri}}$ | `[0.2, 1.0]` | `0.9691` | Habitat weight scheme: **Keeling et al. 2017 (Table S2)**; value: GP calibration |
| `cover_weights.forest` | $w_{\mathrm{forest}}$ | `[0.05, 1.0]` | `0.7741` | Habitat weight scheme: **Keeling et al. 2017 (Table S2)**; value: GP calibration |
| `cover_weights.other` | $w_{\mathrm{other}}$ | `[0.0, 0.8]` | `0.2991` | Habitat weight scheme: **Keeling et al. 2017 (Table S2)**; value: GP calibration |
| `car_dispersal.probability` | $p_{\mathrm{car}}$ | `[0.001, 0.03]` | `0.0200` | Mechanism: **Robinet et al. 2017; Lioy et al. 2019**; value: GP calibration |
| `long_dispersal.probability` | $p_{\mathrm{long}}$ | `[0.0, 0.01]` | `0.0060` | Mechanism: **Robinet et al. 2017**; value: GP calibration |

In the `Default` preset, the genetic algorithm activated 4 of the 7 bioclimatic variables (`BIO1`, `BIO10`, `BIO15`, `BIO17`), indicating species preference for warmer climates (`BIO1`, `BIO10` > 1), wetter dry quarters (`BIO17` > 1), and lower precipitation seasonality (`BIO15` < 1).

### B. Biological, Scenario, and Numerical Constants

| Parameter | Default Value | Provenance and Rationale |
| --- | :---: | --- |
| `mean_dispersal_km` ($\bar{d}$) | `55.0 km` | Dispersal distribution concept: **Keeling et al. 2017** (28 km in UK); 55 km scale on 10 km European grid: **original calibration** |
| `car_dispersal` ($\mu_{\mathrm{car}}, \sigma_{\mathrm{car}}$) | `150 km`, `40 km` | Empirical range `140..270 km`: **Lioy et al. 2019**; normal parameterization: **original design** |
| `long_dispersal` ($\mu_{\mathrm{long}}, \sigma_{\mathrm{long}}$) | `300 km`, `60 km` | Long-range human jumps: **Robinet et al. 2017**; normal parameterization: **original design** |
| `climate_cap` ($C_{\max}$) | `2.0` | **Original design** (guard against exponential climate extrapolation) |
| `carrying_capacity_per_km2` ($K_{\max}$) | `0.18 col./km²` | **Original design** (consistent with maximum detected densities around `0.06/km²` in **Robinet et al. 2017** at ~35..40% detection) |
| Detection constant | `6366 inhabitants` | Directly from **Robinet et al. (2017, p. 208)** |
| Removal schedule | `2005`, `0.02 -> 0.35`, `tau = 3.0` | **Original design** (ramping control scenario inspired by **Robinet et al. 2017**) |
| `colony_draws` | `10` | **Original design** (Poisson variance stabilization) |
| `dispersal_trials_per_source` | `1200` (sim.) / `400` (GP) | **Original design** (Monte Carlo sampling resolution) |

---

## 6. Genetic Programming and Fitness Function

- **Validation protocol provenance:** splitting the timeline into an early calibration window (**2005..2013**) and an independent temporal validation window (**2014..2026**) follows the temporal validation methodology of **Barbet-Massin et al. (2018)**.
- **`RangeSpatialFitness` provenance:** **original design** built from standard ecological metrics (Bray-Curtis similarity, Moore neighborhood fill, and p95 quantile range; implemented in `../engine/src/fitness.c` and `../src/vespa_sim/fitness.py`).

To avoid conflating confirmed nest records with individual hornet sightings, `RangeSpatialFitness` combines two cleanly separated comparisons:

1. **France domain (75% weight):** simulated detected colonies $Y_{i,t}$ versus the GBIF confirmed nest dataset in France (`FRA` mask).
2. **All-Europe domain (25% weight):** spatial extent of occupied cells $N_{i,t} > 0$ versus coordinates of GBIF individual sightings across Europe (without comparing record counts).

### Similarity Functions

For two non-negative scalars $a, b \ge 0$, normalized scalar similarity (the scalar form of the Czekanowski / Bray-Curtis index) is used:

$$
S(a, b) = \begin{cases}
1, & a + b = 0, \\
1 - \dfrac{|a - b|}{a + b}, & a + b > 0.
\end{cases}
$$

For two non-negative vectors $u, v$, Bray-Curtis similarity is used:

$$
\mathrm{BC}(u, v) = 1 - \frac{\sum_k |u_k - v_k|}{\sum_k (u_k + v_k)}.
$$

### Five Annual Fitness Components $F_t \in [0, 1]$

1. **Spatial range (`range_weight = 0.25`, all Europe):** mean of three sub-metrics evaluated relative to origin $o = (275, 328)$ at quantile $q = 0.95$ (robust to isolated erroneous GPS records):
   - radial extent $s_{\mathrm{rad}} = S(R_{0.95}^{\mathrm{sim}}, R_{0.95}^{\mathrm{obs}})$,
   - directional extent $s_{\mathrm{dir}} = \mathrm{BC}(v^{\mathrm{sim}}, v^{\mathrm{obs}})$ across 8 octants of 45° (N, NE, E, SE, S, SW, W, NW),
   - interquantile span ($Q_{0.975} - Q_{0.025}$) along East-West and North-South axes $s_{\mathrm{bbox}}$.
2. **Spatial density pattern (`density_pattern_weight = 0.25`, France):** mean $\mathrm{BC}$ similarity of local occupied-cell fraction ($Y > 0$) averaged over square windows of radius $r = 2$ (`50 x 50 km`) and $r = 5$ (`110 x 110 km`), normalized by the number of active land cells in each window.
3. **Nest cloud dispersion (`dispersion_weight = 0.20`, France):** mean of the similarity of average 8-cell Moore neighborhood (3 x 3) occupancy and the similarity of standard distance (RMS distance from the cloud centroid).
4. **Occupied cell count (`cell_sparsity_weight = 0.10`, France):** $S(\text{occupied cells } Y^{\mathrm{sim}}, \text{occupied cells } Y^{\mathrm{obs}})$.
5. **Detected nest abundance (`count_weight = 0.20`, France):** mean of total detected nest count similarity $S(\sum Y^{\mathrm{sim}}, \sum Y^{\mathrm{obs}})$ and $\mathrm{BC}$ similarity of regional mean nest density (sum of detected nests divided by land area inside `110 x 110 km` windows of radius $r = 5$).

### Aggregation, Complexity Penalty, Replications, and Safety Gate

For a single replication $r$, annual scores are averaged across $T = \{2005, \dots, 2013\}$ and penalized for the fraction of active bioclimatic variables (`complexity_weight = 0.02`):

$$
F^{(r)} = \left(\frac{1}{|T|} \sum_{t \in T} F_t^{(r)}\right) - 0.02 \cdot \frac{\sum_{m=1}^{7} \mathrm{mask}_m}{7}.
$$

Each candidate genotype is evaluated across multiple independent random seeds (default 3..5 replications), and the final fitness penalizes inter-replication standard deviation (`noise_weight = 0.5`):

$$
\mathrm{Fitness} = \bar{F} - 0.5 \cdot \mathrm{sd}\!\left(F^{(1)}, \dots, F^{(R)}\right).
$$

To avoid wasting compute on explosive parameter sets, the engine checks a safety gate (`population_gate`, default max `50,000` colonies, `2,500` occupied cells, or `8,000` detected nests in France) after every year and aborts evaluation immediately if any threshold is exceeded.

---

## 7. Empirical Verification

Calibrated exclusively on data up to 2013, the model was verified against independent historical observations from **2014..2026** (following the temporal validation scheme of **Barbet-Massin et al. 2018**) and field studies from the literature.

*Methodological note:* the table below reports the reference validation run (`seed = 20261026`, Python RNG, 5-year cycling of `2021..2025` climate for `2026..2035`, final result `N_2035 = 78,066`, `34` countries). In the current C11 engine (`xoshiro256**`) coupled with the **CMIP6 SSP2-4.5** `2026..2035` climate forecast and expanded Eastern European coverage, the default `Default (2004-2035)` simulation yields a statistically consistent trajectory (`N_2035 = 75,437`, `33` countries).

### A. Agreement with First-Detection Chronology Across European Countries

Compared against documented first-record years across 13 European countries (excluding the introduction origin in France), the mean absolute error is **MAE = 1.77 years**:

| Country | Code | First Observed Year | Simulated Year ($N > 0$) | Difference (years) | Source |
| --- | :---: | :---: | :---: | :---: | --- |
| France | `FRA` | `2004` | `2004` | `0` | Robinet et al. 2017 |
| Spain | `ESP` | `2010` | `2008` | `-2` | Requier et al. 2024 |
| Portugal | `PRT` | `2011` | `2013` | `+2` | Verdasca et al. 2022 |
| Belgium | `BEL` | `2011` | `2016` | `+5` | Purkart et al. 2025 |
| Italy | `ITA` | `2012` (nests `2013`) | `2013` | `0` (nests) | Bertolino et al. 2016 |
| Germany | `DEU` | `2014` | `2016` | `+2` | Requier et al. 2024 |
| United Kingdom | `GBR` | `2016` | `2017` | `+1` | Dillane et al. 2022 |
| Netherlands | `NLD` | `2017` | `2017` | `0` | Purkart et al. 2025 |
| Switzerland | `CHE` | `2017` | `2015` | `-2` | Purkart et al. 2025 |
| Czechia | `CZE` | `2023` | `2025` | `+2` | Walter et al. 2024 |
| Hungary | `HUN` | `2023` | `2024` | `+1` | Márta et al. 2023 |
| Austria | `AUT` | `2024` | `2021` | `-3` | Purkart et al. 2025 |
| Slovakia | `SVK` | `2024` | `2025` | `+1` | Purkart et al. 2025 |
| Poland | `POL` | `2026` | `2028` | `+2` | First record (Oct 2026) |

### B. Agreement of Ecological Metrics with Field Measurements

| Measured Quantity | Field Study Range | Model Output | Source |
| --- | --- | :---: | --- |
| **Invasion front speed** | `75..82 km/year` (range `75..112`) | `72.6 km/year` (p95, 2013..2020) | Robinet et al. 2017 |
| **Active nest detectability (`Y / N`)** | `21.2%..58.0%` (mean `37.4%`) | `38.8%..44.2%` (FR) / `36.3%..40.8%` (EU) | Franklin et al. 2017; Keeling et al. 2017 |
| **Long-distance transport jump scale** | `140..270 km` ahead of front | `130..227 km` (median..p95) | Lioy et al. 2019 |
| **Detected nest density** | approx. `0.06 nests/km²` | `0.04..0.07 nests/km²` | Robinet et al. 2017 |

---

## 8. Explicit Assumptions, Simplifications, and Limitations

1. **10 x 10 km environmental averaging:** climate, land cover, and elevation are averaged across each 100 km² cell. In steep mountain ranges (Alps, Pyrenees, Carpathians), cell-mean elevation can obscure warmer river valleys that act as local migration corridors.
2. **No explicit road or river network:** human-mediated transport (`car`, `long`) is spatially isotropic subject to landing in populated cells ($L > 0$). It does not use a vector highway or freight-corridor graph.
3. **Uniform removal schedule $a(t)$:** a single Europe-wide control efficacy curve is applied. In practice, management policies vary widely by country (e.g., aggressive eradication in the United Kingdom versus decentralized control in France and Spain).
4. **Detection solely as a function of human population:** the model assumes $p_{\mathrm{det}} = L / (6366 + L)$ without differentiating citizen-science intensity, public awareness, or apiary density across countries.
5. **Static land cover and population after 2026:** during `2027..2035`, only the annual CMIP6 SSP2-4.5 climate layers evolve; land cover and WorldPop layers are held constant at their 2026 values.
6. **Summary of component provenance:**
   - **From literature:** annual life cycle (**Rome et al. 2015**), annual Poisson demography with Beverton-Holt competition and imperfect detection (**Franklin et al. 2017**), 10 km grid scale, $L/(6366+L)$ detection curve, and human-mediated jumps (**Robinet et al. 2017**), grid dispersal and habitat class weights (**Keeling et al. 2017**), selection of 7 BIO variables (**Fournier et al. 2017**), elevation role and `140..270 km` jump scale (**Lioy et al. 2019**), out-of-sample temporal validation (**Barbet-Massin et al. 2018**).
   - **Original project design:** integrated single-engine formulation, fixed 2004..2013 French climate reference, multiplicative climate response with Michaelis-Menten soft saturation cap $C_{\max}$, exponential mountain ridge permeability $g_z^{\Delta z / 1000}$, exponential control ramp $a(t)$, three-tier Monte Carlo dispersal, destination carrying capacity $K_{\max}$, 10-draw averaged Poisson sampling with Bernoulli rounding, and the 5-component `RangeSpatialFitness` metric.

---

## 9. Bibliography

- **Barbet-Massin, M., Salles, J.-M., & Courchamp, F. (2018).** The economic cost of control of the invasive yellow-legged Asian hornet. *PLoS ONE*, 13(3), e0193085. DOI: `10.1371/journal.pone.0193085`
- **Bertolino, S., Lioy, S., Laurino, D., Manino, A., & Porporato, M. (2016).** Spread of the invasive yellow-legged hornet *Vespa velutina* in Italy. *Journal of Applied Entomology*, 140(10), 795-802.
- **Dillane, E., Hayden, R., O'Hanlon, A., Butler, F., & Harrison, S. (2022).** The first recorded occurrence of the Asian hornet (*Vespa velutina*) in Ireland, genetic evidence for a continued single introduction across Europe. *Journal of Hymenoptera Research*, 93, 131-138.
- **Fournier, A., Barbet-Massin, M., Rome, Q., & Courchamp, F. (2017).** Predicting species distribution combining multi-scale drivers. *Global Ecology and Conservation*, 12, 215-226. DOI: `10.1016/j.gecco.2017.11.002`
- **Franklin, D. N., Brown, M. A., Datta, S., Cuthbertson, A. G. S., Budge, G. E., & Keeling, M. J. (2017).** Invasion dynamics of Asian hornet, *Vespa velutina* (Hymenoptera: Vespidae): a case study of a commune in south-west France. *Applied Entomology and Zoology*, 52, 221-229. DOI: `10.1007/s13355-016-0470-z`
- **Keeling, M. J., Franklin, D. N., Datta, S., Brown, M. A., & Budge, G. E. (2017).** Predicting the spread of the Asian hornet (*Vespa velutina*) following its incursion into Great Britain. *Scientific Reports*, 7, 6240. DOI: `10.1038/s41598-017-06212-0`
- **Lioy, S., Manino, A., Porporato, M., Laurino, D., Romano, A., Capello, M., & Bertolino, S. (2019).** Establishing surveillance areas for tackling the invasion of *Vespa velutina* in outbreaks and over the border of its expanding range. *NeoBiota*, 46, 51-69. DOI: `10.3897/neobiota.46.33099`
- **Márta, T., & Vas, Z. (2023).** First record of *Vespa velutina* Lepeletier, 1836 from Hungary (Hymenoptera: Vespidae). *Folia Entomologica Hungarica*, 84, 105-108.
- **Purkart, A., et al. (2025).** Current distribution and expansion dynamics of *Vespa velutina* in Central Europe.
- **Requier, F., Rome, Q., Villemant, C., & Henry, M. (2024 / vol. 2025).** A biodiversity-friendly method to mitigate the invasive Asian hornet's impact on European honey bees. *Journal of Pest Science*. DOI: `10.1007/s10340-024-01782-1`
- **Robinet, C., Suppo, C., & Darrouzet, E. (2017).** Rapid spread of the invasive yellow-legged hornet in France: the role of human-mediated dispersal and the effects of control measures. *Journal of Applied Ecology*, 54(1), 205-215. DOI: `10.1111/1365-2664.12724`
- **Rome, Q., Muller, F. J., Touret-Alby, A., Darrouzet, E., Perrard, A., & Villemant, C. (2015).** Caste differentiation and seasonal changes in *Vespa velutina* (Hym.: Vespidae) colonies in its introduced range. *Journal of Applied Entomology*, 139(10), 771-782. DOI: `10.1111/jen.12210`
- **Verdasca, M. J., Rebelo, H., Carvalheiro, L. G., & Rebelo, R. (2022).** Invasive hornets on the move: dispersal patterns and environmental drivers in Portugal.
- **Walter, J., et al. (2024).** First record of *Vespa velutina nigrithorax* in the Czech Republic.
