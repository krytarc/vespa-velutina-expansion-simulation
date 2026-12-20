# Stan i braki w bazach danych (`data/vespa_environment.sqlite`, `vespa_climate*.sqlite`)

## 0. Nowo dodane i uzupełnione kraje (Europa Wschodnia, Rosja europejska, Kaukaz, Turcja)

Uzupełnienie pokrycia terenu (Copernicus Global Land Cover 100 m v3.0.1) oraz wysokości terenu (WorldClim 2.1 `30s`, ~1 km) odblokowało dla symulacji następujące kraje wcześniej wyłączone przez zasięg CORINE / Copernicus DEM:

- **Białoruś (`BLR`):** `1 908 / 1 911` aktywnych komórek (`99,8%`; dograno pokrycie terenu dla `1 896` komórek).
- **Mołdawia (`MDA`):** `268 / 268` aktywnych komórek (`100%`; dograno pokrycie terenu dla `263` komórek).
- **Ukraina (`UKR`):** `6 216 / 6 405` aktywnych komórek (`97,0%`; dograno pokrycie terenu dla `6 089` oraz wysokość dla `1 411` komórek na wschodzie kraju).
- **Rosja europejska (`RUS`):** `11 595` aktywnych komórek w zasięgu klimatu E-OBS (dograno pokrycie terenu dla `13 402` oraz wysokość dla `43 910` komórek).
- **Turcja (`TUR`, część wschodnia):** `8 137 / 8 262` aktywnych komórek (`98,5%`; dograno wysokość dla `4 017` komórek we wschodniej połowie kraju).
- **Gruzja (`GEO`):** `526 / 690` aktywnych komórek (`76,2%`; dograno pokrycie terenu dla `540` oraz wysokość dla `685` komórek).
- **Armenia (`ARM`):** `143 / 241` aktywnych komórek (`59,3%`; dograno pokrycie terenu dla `143` oraz wysokość dla `241` komórek).
- **Drobne uzupełnienia wysokości (DEM):** Cypr (`CYP`: `+44`), wyspy Hiszpanii (`ESP`: `+147`), wyspy Portugalii (`PRT`: `+78`), wyspy Grecji (`GRC`: `+21`), Azerbejdżan (`AZE`: `+944` wys., `+6` pokr.).

Łącznie aktywna domena symulacji wzrosła do **79 538** komórek (z identyczną maską dla `2025` i `2026..2035`).

---

## 1. Faktyczne braki danych (używanych przez model lub walidację)

### Geograficzne
- **Klimat poza zasięgiem E-OBS (~45°E):** brak danych klimatycznych dla Islandii (`ISL`), Svalbardu (`SJM`), Guernsey (`GGY`), części Kaukazu (`ARM`, `GEO`, `AZE`) oraz fragmentów Rosji położonych na wschód od granicy domeny E-OBS (~45°E).
- **Drobne komórki przybrzeżne i małe wyspy:** pojedyncze krawędziowe komórki wzdłuż wybrzeży i małych wysp (m.in. Wyspy Alandzkie, Wyspy Owcze, Jersey, wyspy Grecji, wybrzeża Norwegii, Szwecji, Danii, Chorwacji i Wielkiej Brytanii) nie mają pokrycia w siatce klimatycznej E-OBS.
- **Ludność w północno-wschodniej Rosji europejskiej:** brak/zerowe pokrycie WorldPop dla części słabo zaludnionych obszarów na północy europejskiej Rosji.

### Czasowe (w horyzoncie `2004..2035`)
- **Pokrycie terenu i ludność w latach `2027..2035`:** brak prognoz po 2026 roku (w symulacji powtarzany jest stan z 2026; dodatkowo ludność 2026 jest skopiowana z 2025, a uzupełnienie pokrycia dla Europy Wschodniej pochodzi z pojedynczego rocznika 2019).

### Obserwacje terenowe (GBIF)
- **Potwierdzone gniazda (`gbif_nests_fr`):** dostępne wyłącznie dla Francji i tylko do roku `2021` (brak lat `2022..2025` oraz baz gniazd dla innych krajów Europy).
- **Obserwacje pojedynczych osobników (`gbif_occurrences`):** dostępne do roku `2025` (brak rekordów za `2026`).

---

## 2. Dane nieużywane przez model lub celowo pominięte

- **12 pozostałych zmiennych BIO w latach `2026..2035`:** prognoza CMIP6 zawiera wyłącznie 7 zmiennych używanych przez model (`BIO1, BIO3, BIO4, BIO10, BIO12, BIO15, BIO17`); nie wyliczono nieużywanych `BIO2, BIO5..BIO9, BIO11, BIO13, BIO14, BIO16, BIO18, BIO19`.
- **Alternatywne scenariusze klimatyczne:** prognoza `2026..2035` obejmuje wyłącznie scenariusz SSP2-4.5 (brak np. SSP1-2.6 czy SSP5-8.5).
- **Zagęszczenie uli pszczoły miodnej (`bees/beehive_density`, lata `2004..2025`, 40 krajów):** dodane do `vespa_environment.sqlite` (nieużywane jeszcze przez obecny model symulacji), z następującymi znanymi brakami i ograniczeniami źródeł:
  - **Brak danych liczbowych (FAOSTAT / Eurostat):** Wielka Brytania (`GBR`), Irlandia (`IRL`), Holandia (`NLD`), Kosowo (`XKX`), Islandia (`ISL`) oraz mikropaństwa i terytoria (`AND`, `FRO`, `GIB`, `GGY`, `IMN`, `JEY`, `LIE`, `MCO`, `SJM`, `SMR`).
  - **Brak podziału regionalnego NUTS 2:** dla 14 krajów (`ALB`, `ARM`, `AZE`, `BIH`, `BLR`, `DEU`, `FIN`, `GEO`, `MDA`, `MKD`, `RUS`, `SWE`, `TUR`, `UKR`) rozkład opiera się wyłącznie na sumie krajowej FAOSTAT i wagach środowiskowych; poza zasięgiem rastra JRC KIP-INCA (Europa Wschodnia, Rosja, Kaukaz, Turcja) waga pożytkowa przyjmuje wartość neutralną `1`.
  - **Zaniżenia i specyfika serii źródłowych:** `DNK`, `NOR`, `MLT` pochodzą z fallbacku Eurostatu (w `DNK` wyłącznie gospodarstwa rolne bez pasiek hobbystycznych, ok. `6,6 tys.` uli); seria dla `BEL` kończy się w `2017` (lata `2018..2025` przeniesione); dla `RUS` sumę krajową przeskalowano przez udział powierzchni leżącej w siatce (`28,95%`); dla `UKR` skorygowano jednostkę FAOSTAT (surowe wartości podane w tysiącach pomnożono przez `1000`).
  - **Lata `2024..2035`:** statystyki FAOSTAT kończą się w `2023` (UE) lub `2024` (poza UE), więc rok `2025` (i częściowo `2024`) jest przeniesiony z ostatniego dostępnego roku; brak prognoz na lata `2026..2035`.
- **Wektorowa sieć dróg i szlaków transportowych:** nieużywana w obecnej wersji modelu (transport antropogeniczny korzysta z warstwy ludności WorldPop).
