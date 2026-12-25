# Stan i braki w bazach danych (`data/vespa_environment.sqlite`, `vespa_climate*.sqlite`)

## 0. Nowo dodane i uzupełnione kraje (Europa Wschodnia, Rosja, Kaukaz, Turcja, Islandia i wyspy)

Wszystkie warstwy używane przez model (`elevation`, `landcover`, `population`, `climate` 7 BIO) mają komplet danych dla wszystkich 32 roczników `2004..2035` (`123 776` aktywnych komórek; Kazachstan `KAZ` i Svalbard `SJM` są celowo pominięte):

- **Rosja (`RUS`, cały zasięg siatki do ~80,4°E):** `49 762 / 49 762` aktywnych komórek (`100%`).
- **Turcja (`TUR`):** `8 256 / 8 256` aktywnych komórek (`100%`).
- **Ukraina (`UKR`):** `6 402 / 6 402` aktywnych komórek (`100%`).
- **Wielka Brytania (`GBR`):** `2 997 / 2 997` aktywnych komórek (`100%`).
- **Białoruś (`BLR`):** `1 911 / 1 911` aktywnych komórek (`100%`).
- **Islandia (`ISL`):** `1 232 / 1 232` aktywnych komórek (`100%`).
- **Azerbejdżan (`AZE`):** `944 / 944` aktywnych komórek (`100%`).
- **Gruzja (`GEO`):** `685 / 685` aktywnych komórek (`100%`).
- **Mołdawia (`MDA`):** `268 / 268` aktywnych komórek (`100%`).
- **Armenia (`ARM`):** `241 / 241` aktywnych komórek (`100%`).
- **Wyspy i wybrzeża Europy:** uzupełniono luki klimatyczne E-OBS m.in. w Grecji, Norwegii, Szwecji, Włoszech, Finlandii, Hiszpanii (z Wyspami Kanaryjskimi), Chorwacji, Francji, Portugalii (z Azorami), Danii, Irlandii, Estonii, Niemczech, Wyspach Alandzkich, Cyprze, Wyspach Owczych, Guernsey, Jersey i Malcie.

---

## 1. Faktyczne braki danych (walidacja terenowa)

Warstwy środowiskowe i klimatyczne modelu (`2004..2035`) nie mają już braków. Pozostałe braki dotyczą wyłącznie obserwacji terenowych GBIF:

- **Potwierdzone gniazda (`gbif_nests_fr`):** dostępne wyłącznie dla Francji i tylko do roku `2021` (brak lat `2022..2025` oraz baz gniazd dla innych krajów Europy).
- **Obserwacje pojedynczych osobników (`gbif_occurrences`):** dostępne do roku `2025` (brak rekordów za `2026`).

---

## 2. Dane nieużywane przez model lub celowo pominięte

- **12 pozostałych zmiennych BIO (`vespa_climate_extra.sqlite`):** prognoza CMIP6 oraz uzupełnienia luk klimatycznych obejmują wyłącznie 7 zmiennych używanych przez model (`BIO1, BIO3, BIO4, BIO10, BIO12, BIO15, BIO17`); nie wyliczono nieużywanych `BIO2, BIO5..BIO9, BIO11, BIO13, BIO14, BIO16, BIO18, BIO19`.
- **Alternatywne scenariusze klimatyczne:** prognoza `2026..2035` obejmuje wyłącznie scenariusz SSP2-4.5 (brak np. SSP1-2.6 czy SSP5-8.5).
- **Zagęszczenie uli pszczoły miodnej (`bees/beehive_density`, lata `2004..2025`, 40 krajów):** dodane do `vespa_environment.sqlite` (nieużywane jeszcze przez obecny model symulacji), z następującymi brakami i ograniczeniami źródeł:
  - **Brak danych liczbowych (FAOSTAT / Eurostat):** Wielka Brytania (`GBR`), Irlandia (`IRL`), Holandia (`NLD`), Kosowo (`XKX`), Islandia (`ISL`) oraz mikropaństwa i terytoria (`AND`, `FRO`, `GIB`, `GGY`, `IMN`, `JEY`, `LIE`, `MCO`, `SJM`, `SMR`).
  - **Brak podziału regionalnego NUTS 2:** dla 14 krajów (`ALB`, `ARM`, `AZE`, `BIH`, `BLR`, `DEU`, `FIN`, `GEO`, `MDA`, `MKD`, `RUS`, `SWE`, `TUR`, `UKR`) rozkład opiera się wyłącznie na sumie krajowej FAOSTAT i wagach środowiskowych; poza zasięgiem rastra JRC KIP-INCA (Europa Wschodnia, Rosja, Kaukaz, Turcja) waga pożytkowa przyjmuje wartość neutralną `1`.
  - **Zaniżenia i specyfika serii źródłowych:** `DNK`, `NOR`, `MLT` pochodzą z fallbacku Eurostatu (w `DNK` wyłącznie gospodarstwa rolne bez pasiek hobbystycznych, ok. `6,6 tys.` uli); seria dla `BEL` kończy się w `2017` (lata `2018..2025` przeniesione); dla `RUS` sumę krajową przeskalowano przez udział powierzchni leżącej w siatce (`28,95%`); dla `UKR` skorygowano jednostkę FAOSTAT (surowe wartości podane w tysiącach pomnożono przez `1000`).
  - **Lata `2024..2035`:** statystyki FAOSTAT kończą się w `2023` (UE) lub `2024` (poza UE), więc rok `2025` (i częściowo `2024`) jest przeniesiony z ostatniego dostępnego roku; brak prognoz na lata `2026..2035`.
- **Wektorowa sieć dróg i szlaków transportowych:** nieużywana w obecnej wersji modelu (transport antropogeniczny korzysta z warstwy ludności WorldPop).
