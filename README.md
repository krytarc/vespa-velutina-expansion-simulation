# Vespa velutina: Expansion Simulation Platform

Platforma do symulacji, kalibracji i analizy przestrzennej ekspansji inwazyjnego szerszenia żółtonogiego (*Vespa velutina nigrithorax*) w Europie w latach 2004..2035 na siatce 10 x 10 km (`EPSG:3035`, `546 x 706` komórek).

Pełna specyfikacja matematyczna modelu, słownik oznaczeń, parametry, weryfikacja empiryczna i bibliografia znajdują się w pliku [docs/MODEL_DOCUMENTATION.md](docs/MODEL_DOCUMENTATION.md) (wersja angielska: [docs/MODEL_DOCUMENTATION_EN.md](docs/MODEL_DOCUMENTATION_EN.md)).

---

## Struktura repozytorium

```text
vespa-velutina-expansion-simulation/
├── engine/                     # Natywny silnik obliczeniowy w języku C11
│   ├── include/                # Nagłówki API biblioteki współdzielonej
│   ├── src/                    # Krok roczny modelu, generator losowy, metryki fitness
│   ├── Makefile                # Kompilacja libvespa_engine.so (-O3 -std=c11)
│   └── CMakeLists.txt
├── src/vespa_sim/              # Warstwa Python łącząca C11 z bazami SQLite
│   ├── c_engine.py             # Powiązania ctypes do libvespa_engine.so
│   ├── clean_db.py             # Loader czystej bazy środowiskowej i obserwacji GBIF
│   ├── results_db.py           # Obsługa bazy parametrów i wyników symulacji
│   ├── model.py                # Uruchamianie pełnych przebiegów wieloletnich
│   ├── fitness.py              # 5-składowa funkcja oceny RangeSpatialFitness
│   └── seed_defaults.py        # Inicjalizacja domyślnego zestawu Default i symulacji startowej
├── genetic/                    # Moduł kalibracji metodą programowania genetycznego
│   ├── config.default.json     # Domyślna konfiguracja algorytmu i granic genów
│   ├── algorithm.py            # Pętla ewolucyjna (selekcja, krzyżowanie, mutacja, elita)
│   ├── runner.py               # Uruchamianie kalibracji z linii poleceń (vespa-gp)
│   ├── ui/app.py               # Webowy interfejs kalibracji w Streamlit
│   └── runs/                   # Zapisane przebiegi kalibracji (historia, wykresy, best.json)
├── backend/                    # Serwer REST API i kolejka symulacji w tle
│   ├── app.py                  # Aplikacja FastAPI (warstwy, symulacje, parametry, start GP)
│   ├── worker.py               # Asynchroniczny worker wykonujący symulacje w tle
│   └── Dockerfile
├── frontend/                   # Webowy symulator mapowy (React + TypeScript + Vite)
│   ├── src/
│   │   ├── api/                # Klient REST i dekodowanie warstw binarnych
│   │   ├── components/         # Mapa 2D, tryb 2 map, oś czasu, wykresy, panel symulacji, dokumentacja
│   │   ├── styles/             # Motyw ciemny i jasny, układ aplikacji
│   │   └── utils/              # Eksport CSV/JSON/PNG/SVG i renderowanie Canvas
│   ├── nginx.conf              # Reverse proxy (/api/ oraz /gp/) i serwowanie aplikacji SPA
│   └── Dockerfile
├── data/                       # Rozdzielone bazy SQLite (każda < 100 MiB)
│   ├── vespa_environment.sqlite   # Teren, ludność, DEM, ule Apis mellifera, maski, GBIF (~43 MiB)
│   ├── vespa_climate.sqlite       # 7 zmiennych klimatu BIO używanych w modelu 2004..2035 (~54 MiB)
│   ├── vespa_climate_extra.sqlite # 12 dodatkowych zmiennych klimatu BIO 2004..2025 (~62 MiB)
│   └── vespa_results.sqlite       # Zestawy parametrów (zatwierdzone/robocze) i wyniki symulacji
├── docs/
│   ├── MODEL_DOCUMENTATION.md     # Zbiorcza dokumentacja matematyczna i merytoryczna modelu (PL)
│   ├── MODEL_DOCUMENTATION_EN.md  # Mathematical and scientific model documentation (EN)
│   └── MISSING_DATA.md            # Stan pokrycia danych i znane braki w bazach wejściowych
├── tests/
│   └── test_suite.py           # Testy silnika C11, fitnessu, kalibracji GP i API
├── docker-compose.yml          # Orkiestracja kontenerów backend + frontend
└── pyproject.toml              # Zależności Python i punkty wejścia CLI (uv)
```

---

## Opis komponentów

### Silnik obliczeniowy (`engine/`, C11)
Wszystkie kosztowne obliczenia numeryczne zostały przepisane na język C11 i kompilują się do biblioteki współdzielonej `libvespa_engine.so`. Silnik realizuje roczny krok modelu (wykrywalność dwumianową, harmonogram likwidacji gniazd, konkurencję Bevertona-Holta, trójpoziomową dyspersję Monte Carlo 55 / 150 / 300 km z analizą grzbietów górskich, wpływ klimatu z miękkim sufitem, pojemność siedliskową i uśrednione losowania Poissona) oraz prymitywy metryk przestrzennych (tablice sum częściowych 2D, podobieństwo Braya-Curtisa, rozproszenie Moore'a i 8-sektorowy zasięg p95). Korzysta z deterministycznego generatora `xoshiro256**`, co zapewnia powtarzalność wyników dla zadanego ziarna `seed`.

### Warstwa rdzenia Python i bazy SQLite (`src/vespa_sim/`, `data/`)
Pakiet `vespa_sim` stanowi cienki interfejs między silnikiem C11 (wywoływanym przez `ctypes` bez kopiowania tablic NumPy) a bazami SQLite w katalogu `data/`. Warstwy wejściowe (tylko do odczytu) są podzielone na trzy tematyczne bazy poniżej limitu 100 MiB GitHuba: `vespa_environment.sqlite` (pokrycie terenu CORINE + CGLS, populacja WorldPop, wysokość Copernicus DEM + WorldClim, zagęszczenie uli *Apis mellifera* FAOSTAT/Eurostat/JRC 2004..2025, maski 57 państw, obserwacje GBIF), `vespa_climate.sqlite` (7 zmiennych bioklimatycznych modelu na lata 2004..2035: E-OBS + CMIP6 SSP2-4.5) oraz `vespa_climate_extra.sqlite` (12 dodatkowych archiwalnych zmiennych BIO z lat 2004..2025). Osobna baza `vespa_results.sqlite` gromadzi wyhodowane i domyślne zestawy parametrów (z flagą dopuszczenia do symulacji) oraz kompletne przebiegi symulacji wraz z klatkami rocznymi i statystykami krajowymi.

### Backend (`backend/`, FastAPI)
Backend w FastAPI odpowiada za całą logikę aplikacyjną symulatora i udostępnia REST API pod prefiksem `/api/`. Serwuje warstwy mapowe (pokrycie terenu, wysokość, obserwacje GBIF), waliduje konfigurację nowych symulacji (zakres lat 2004..2035, granice siatki, aktywność lądową punktu startowego), zarządza listą dopuszczonych zestawów parametrów oraz kolejkuje obliczenia w puli wątków w tle (`worker.py`). Ponieważ wywołania biblioteki C11 zwalniają GIL, symulacje liczą się równolegle i raportują na bieżąco postęp procentowy oraz ukończone lata do bazy wyników. Backend obsługuje także uruchamianie panelu kalibracji GP na żądanie z interfejsu symulatora.

### Frontend (`frontend/`, React + TypeScript)
Aplikacja webowa odpowiada wyłącznie za prezentację danych, interakcję z użytkownikiem i wizualizację. Udostępnia interaktywną mapę Europy renderowaną na Canvas 2D (tryb 1 lub 2 zsynchronizowanych map, przełączanie kolonii wszystkich `N` i wykrytych `Y`, nakładanie obserwacji GBIF, filtry pokrycia terenu i wysokości, powiększanie i przesuwanie, odtwarzacz osi czasu). Prawy panel prezentuje statystyki ogólnoeuropejskie, porównanie wybranych państw po polskich nazwach oraz inspekcję dowolnej komórki 10 x 10 km wraz z eksportem danych (CSV, JSON) i wykresów (PNG, SVG). Z poziomu wysuwanego panelu symulacji można przełączać gotowe przebiegi, zlecać nowe zadania w tle z paskiem postępu oraz otworzyć w nowej karcie panel kalibracji GP.

### Programowanie genetyczne (`genetic/`, Python + Streamlit)
Moduł służy do automatycznej kalibracji 15 parametrów ciągłych modelu oraz 7 masek aktywności zmiennych bioklimatycznych na oknie historycznym 2005..2013 z użyciem 5-składowej funkcji oceny `RangeSpatialFitness` i bramki bezpieczeństwa populacji. Można go uruchamiać natywnie poza Dockerem z linii poleceń (`vespa-gp`) albo przez webowy interfejs w Streamlit (`genetic/ui/app.py`), który pozwala edytować konfigurację JSON, śledzić krzywe zbieżności na żywo, przeglądać zapisane eksperymenty z `genetic/runs/` oraz zatwierdzać wybrane zestawy parametrów do użycia w symulatorze.

---

## Jak uruchomić projekt

### 1. Symulator webowy (Docker Compose, zalecane)

```bash
docker compose up --build
```

Po starcie kontenerów dostępne są:
- **Symulator (React + TypeScript):** `http://localhost:5173`
- **Panel kalibracji GP (otwierany także przyciskiem w UI symulatora):** `http://localhost:5173/gp/`
- **Backend API (FastAPI + Swagger):** `http://localhost:8000/docs`

Kontener `frontend` startuje automatycznie po przejściu testu gotowości (`healthcheck`) przez `backend`. Dane wyników (`./data`) oraz katalog przebiegów kalibracji (`./genetic/runs`) są zamontowane z hosta, więc wyniki nie znikają po restarcie kontenerów.

### 2. Instalacja lokalna i kompilacja silnika C11 (do pracy bez Dockera i CLI)

Wymagany jest kompilator `gcc` / `make` oraz menedżer `uv` (Python >= 3.12):

```bash
make -C engine
uv sync --extra dev
uv run vespa-seed
```

Polecenie `vespa-seed` zapisuje w `data/vespa_results.sqlite` domyślny zestaw parametrów `Default` oraz bazową symulację `Default (2004-2035)`.

### 3. Programowanie genetyczne (natywnie, bez Dockera)

Uruchomienie kalibracji bezpośrednio z wiersza poleceń:

```bash
uv run vespa-gp --config genetic/config.default.json --name "Eksperyment 1"
```

Uruchomienie natywnego interfejsu webowego Streamlit (na porcie `8501`):

```bash
uv run streamlit run genetic/ui/app.py
```

Jeśli natywny panel Streamlit działa już na porcie `8501`, kliknięcie przycisku **Panel kalibracji (GP)** w symulatorze automatycznie otworzy właśnie tę lokalną instancję.

### 4. Tryb deweloperski symulatora bez Dockera

W dwóch osobnych terminalach:

```bash
uv run uvicorn backend.app:app --reload
```

```bash
cd frontend
npm install
npm run dev
```

### 5. Testy

```bash
uv run pytest
```
