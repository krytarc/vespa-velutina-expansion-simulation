# Dokumentacja matematyczna i merytoryczna modelu ekspansji *Vespa velutina nigrithorax*

Niniejszy dokument zbiera w jednym miejscu pełną specyfikację modelu symulacji ekspansji inwazyjnego szerszenia żółtonogiego (*Vespa velutina nigrithorax*) w Europie: geometrię siatki, słownik wszystkich oznaczeń matematycznych, źródła danych środowiskowych, równania rocznego cyklu populacyjnego (zgodne 1:1 z implementacją w C11 w `../engine/src/model6.c`), parametry biologiczne i kalibrowane, funkcję oceny programowania genetycznego (`engine/src/fitness.c`), weryfikację empiryczną, jawne ograniczenia modelu oraz bibliografię. Przy każdym elemencie wskazano wprost źródło literaturowe albo oznaczono go jako **konstrukcję własną**.

---

## 1. Cel, jednostka stanu i geometria siatki

Model prognozuje roczną dynamikę przestrzenną kolonii *Vespa velutina nigrithorax* w Europie w horyzoncie **2004..2035**.

- **Krok czasowy (1 rok, $t \in \{2004, \dots, 2035\}$):** zgodny z jednorocznym cyklem życiowym gatunku (**źródło: Rome i in. 2015**). Każdego roku stare gniazda zamierają zimą, a wiosną nowe kolonie zakładane są wyłącznie przez zapłodnione królowe pochodzące z gniazd z poprzedniego sezonu.
- **Jednostka stanu:** całkowita liczba aktywnych, efektywnych kolonii $N_{i,t} \in \mathbb{Z}_{\ge 0}$ w komórce $i$ w roku $t$ oraz liczba kolonii wykrytych przez ludzi $Y_{i,t} \in \{0, \dots, N_{i,t}\}$ (**źródło: adaptacja podziału stan rzeczywisty / wykryty z Franklin i in. 2017**).
- **Siatka przestrzenna (`10 x 10 km`):** regularna siatka równopowierzchniowa **EPSG:3035 (ETRS89 / LAEA Europe)** o wymiarach **546 wierszy x 706 kolumn** i boku komórki **10 km** (powierzchnia komórki $A_{\mathrm{cell}} = 100\ \mathrm{km}^2$; **źródło skali 10 km: Robinet i in. 2017**).
- **Domyślne ognisko początkowe:** komórka $(x, y) = (275, 328)$ w departamencie Lot-et-Garonne (południowo-zachodnia Francja), 1 kolonia w roku 2004 (**źródło: Robinet i in. 2017; Rome i in. 2015**).
- **Aktywność komórki (konstrukcja własna):** komórka $i$ jest aktywna w roku $t$ wtedy i tylko wtedy, gdy posiada skończone wartości wysokości n.p.m., populacji ludzkiej, wszystkich 5 klas pokrycia terenu oraz wszystkich 7 zmiennych bioklimatycznych, a jej udział lądu $f^{\mathrm{land}}_{i,t} > 0$. Komórki wodne i obszary poza maską nie przyjmują ani nie produkują kolonii ($N = 0$, $Y = 0$).

---

## 2. Słownik oznaczeń matematycznych

Poniższa tabela wyjaśnia znaczenie wszystkich symboli występujących w równaniach w dalszej części dokumentu:

| Symbol | Nazwa i znaczenie | Jednostka / zakres |
| --- | --- | --- |
| $i, j$ | Indeksy komórek siatki 10 x 10 km ($i$ = komórka źródłowa, $j$ = komórka docelowa) | współrzędne $(x, y)$ |
| $t$ | Rok kalendarzowy symulacji | lata (`2004..2035`) |
| $N_{i,t}$ | Rzeczywista liczba aktywnych kolonii (gniazd) w komórce $i$ w roku $t$ | liczba całkowita $\ge 0$ |
| $Y_{i,t}$ | Liczba kolonii wykrytych (zaobserwowanych) przez ludzi w komórce $i$ w roku $t$ | liczba całkowita $0 \dots N_{i,t}$ |
| $L_{i,t}$ | Liczba mieszkańców (populacja ludzka) w komórce $i$ w roku $t$ | osoby w komórce 100 km² |
| $p_{\mathrm{det}}(i,t)$ | Prawdopodobieństwo wykrycia pojedynczego gniazda przez ludzi | $[0, 1)$ |
| $a(t)$ | Odsetek wykrytych gniazd skutecznie zlikwidowanych w roku $t$ | $[0, 1]$ |
| $D_{i,t}$ | Oczekiwana liczba usuniętych kolonii w komórce $i$ w roku $t$ ($a(t) \cdot Y_{i,t}$) | $\ge 0$ |
| $S_{i,t}$ | Liczba kolonii przeżywających zwalczanie i zdolnych do rozrodu | $\ge 0$ |
| $A_{\mathrm{cell}},\, A^{\mathrm{land}}_{i,t}$ | Powierzchnia całej komórki (`100 km²`) oraz jej części lądowej ($A_{\mathrm{cell}} \cdot f^{\mathrm{land}}_{i,t}$) | $\mathrm{km}^2$ |
| $f^{\mathrm{land}}_{i,t}$ | Udział lądu w komórce ($1 - u^{\mathrm{water}}_{i,t}$) | $[0, 1]$ |
| $u^{c}_{j,t}$ | Znormalizowany udział klasy pokrycia terenu $c \in \{\mathrm{city, agri, forest, water, other}\}$ | $[0, 1]$, suma $= 1$ |
| $w_c$ | Waga przydatności siedliskowej dla klasy pokrycia terenu $c$ | $[0, 1]$ (`city = 1`, `water = 0`) |
| $H_{j,t}$ | Wskaźnik przydatności siedliskowej lądowej części komórki $j$ | $[0, 1]$ |
| $F_{i,t}$ | Oczekiwana liczba potencjalnych nowych kolonii (założycielek) ze źródła $i$ | $\ge 0$ |
| $R_0,\, b$ | Bazowe tempo produkcji nowych kolonii oraz skala konkurencji zagęszczeniowej u źródła | $R_0 > 0$, $b$ w kol./km² |
| $M$ | Liczba prób dyspersji Monte Carlo z każdej zajętej komórki źródłowej | liczba całkowita (`400` / `1200`) |
| $d,\, \theta$ | Wylosowana odległość przemieszczenia (km) i kąt lotu w radianach | $d > 0$, $\theta \in [0, 2\pi)$ |
| $\bar{d},\, \sigma_R$ | Średnia odległość naturalnego lotu królowej (`55 km`) i parametr skali rozkładu Rayleigha | km |
| $\mathcal{N}_+(\mu, \sigma^2)$ | Rozkład normalny o średniej $\mu$ i odchyleniu $\sigma$, obcięty do wartości dodatnich ($d > 0$) | km |
| $\mathcal{U}(a, b)$ | Ciągły rozkład jednostajny na przedziale $(a, b)$ | bezwymiarowy |
| $z_i,\, z_{\mathrm{ridge}},\, \Delta z$ | Wysokość n.p.m. komórki $i$, najwyższy punkt na trasie lotu oraz przewyższenie grzbietu ponad wyższy koniec trasy | m n.p.m. |
| $g_z,\, G(i \to j)$ | Przepuszczalność grzbietu na 1000 m przewyższenia oraz prawdopodobieństwo pokonania grzbietu na trasie $i \to j$ | $(0, 1]$ |
| $U_{j,t}$ | Łączny napływ potencjalnych kolonii docierających do komórki $j$ ze wszystkich źródeł | $\ge 0$ |
| $\mathrm{BIO}_{m,j,t}$ | Wartość $m$-tej zmiennej bioklimatycznej w komórce $j$ w roku $t$ | °C, mm lub % |
| $\overline{\mathrm{BIO}}_m$ | **Średnia referencyjna (tzw. BIO z kreską)** $m$-tej zmiennej klimatycznej, obliczona jako średnia arytmetyczna po wszystkich aktywnych lądowych komórkach Francji (`FRA`) w latach kalibracji `2004..2013` | jednostki danej zmiennej BIO |
| $\Delta_m$ | Stały dzielnik skali (krok jednostkowy) dla $m$-tej zmiennej bioklimatycznej | `1`, `10`, `50` lub `100` |
| $k_m$ | Mnożnik klimatyczny przypadający na wzrost $\mathrm{BIO}_m$ o jeden krok $\Delta_m$ ($k_m = 1$ oznacza zmienną wyłączoną) | $> 0$ |
| $C^{\mathrm{raw}}_{j,t},\, C_{j,t},\, C_{\max}$ | Surowy mnożnik klimatyczny, mnożnik po zastosowaniu miękkiego sufitu oraz asymptota górna (`2.0`) | $C_{j,t} \in [0, C_{\max})$ |
| $K_{\max},\, K_{j,t}$ | Maksymalne zagęszczenie docelowe (`0.18 kol./km²`) i lokalna pojemność siedliska w komórce $j$ | kol./km², kolonie |
| $\lambda^{\mathrm{raw}}_{j,t+1},\, \lambda_{j,t+1}$ | Surowa i nasycona (po uwzględnieniu $K_{j,t}$) wartość oczekiwana liczby nowych kolonii w roku $t+1$ | $\ge 0$ |
| $n_{\mathrm{draws}},\, \bar{X},\, \lfloor \bar{X} \rfloor$ | Liczba uśrednianych losowań Poissona (`10`), ich średnia arytmetyczna oraz część całkowita w dół (funkcja podłogi) | $\ge 0$ |
| $S(a, b),\, \mathrm{BC}(u, v)$ | Znormalizowane podobieństwo skalarne oraz podobieństwo wektorowe Braya-Curtisa | $[0, 1]$ |
| $Q_q(\cdot)$ | Kwantyl rzędu $q$ zbioru wartości (np. $Q_{0{,}95}$ to 95. percentyl) | odległość / współrzędna |
| $\mathrm{mask}_m$ | Binarny przełącznik aktywności $m$-tej zmiennej klimatycznej w genotypie GP (`1` = aktywna, `0` = wyłączona) | $\{0, 1\}$ |

---

## 3. Dane środowiskowe i obserwacyjne

Wszystkie warstwy wejściowe są ujednolicone do wspólnej siatki `546 x 706` (`EPSG:3035`, `10 km`) w rozdzielonych bazach SQLite w katalogu `../data/` (`vespa_environment.sqlite`, `vespa_climate.sqlite`, `vespa_climate_extra.sqlite`):

| Kategoria | Zakres lat | Źródło danych i uzasadnienie literaturowe |
| --- | --- | --- |
| **Klimat historyczny** | `2004..2025` | E-OBS (dzienne serie temperatury i opadów przeliczone na wskaźniki bioklimatyczne BIO1..BIO19; wybór 7 zmiennych: **Fournier i in. 2017**). |
| **Klimat prognostyczny** | `2026..2035` | NEX-GDDP-CMIP6 (scenariusz umiarkowanych emisji **SSP2-4.5**), 7 zmiennych bioklimatycznych dla każdego roku prognozy. |
| **Pokrycie terenu** | `2004..2026` | CORINE Land Cover zagregowane do 5 udziałów powierzchniowych: `city`, `agriculture`, `forest`, `water`, `other` (znaczenie klas pokrycia: **Keeling i in. 2017; Fournier i in. 2017**). Dla lat `2027..2035` utrzymywany jest stan z roku `2026`. |
| **Populacja ludzka** | `2004..2026` | WorldPop (58 państw, suma liczby mieszkańców $L_{i,t}$ w komórce 10 x 10 km; wykorzystanie zaludnienia do wykrywalności: **Robinet i in. 2017**). Dla lat `2027..2035` utrzymywany jest stan z roku `2026`. |
| **Wysokość terenu** | statyczna | Copernicus DEM (średnia wysokość $z_i$ w metrach n.p.m.; rola wysokości w rozmieszczeniu: **Lioy i in. 2019**). |
| **Maski państw** | statyczna | 57 państw europejskich do agregacji statystyk krajowych i maski Francji (`FRA`) w kalibracji. |
| **Obserwacje GBIF (gniazda FR)** | `2004..2021` | Potwierdzone gniazda *V. velutina* we Francji (GBIF / INPN), służące do kalibracji gęstości, rozproszenia i liczebności wykrytych kolonii $Y$. |
| **Obserwacje GBIF (osobniki EU)** | `2004..2025` | Zgłoszenia pojedynczych osobników w całej Europie (GBIF), służące do kalibracji i weryfikacji zasięgu przestrzennego frontu ekspansji. |

### Siedem zmiennych bioklimatycznych i klimat referencyjny $\overline{\mathrm{BIO}}_m$

- **Pochodzenie wyboru zmiennych:** zestaw 7 zmiennych bioklimatycznych pochodzi bezpośrednio z pracy **Fournier i in. (2017)** (wieloskalowe czynniki rozmieszczenia *V. velutina*).
- **Pochodzenie definicji wskaźników BIO:** oficjalna specyfikacja WorldClim 2.1.
- **Pochodzenie dzielników skali $\Delta_m$ i średniej referencyjnej $\overline{\mathrm{BIO}}_m$:** **konstrukcja własna**.

| Zmienna | Definicja | Dzielnik skali $\Delta_m$ | Źródło wyboru |
| --- | --- | :---: | --- |
| **BIO1** | Średnia roczna temperatura powietrza (°C) | `1.0` (°C) | Fournier i in. 2017 |
| **BIO3** | Izotermiczność: `(BIO2 / BIO7) * 100` (%) | `10.0` (p.p.) | Fournier i in. 2017 |
| **BIO4** | Sezonowość temperatury: `100 * SD` temperatur miesięcznych | `100.0` | Fournier i in. 2017 |
| **BIO10** | Średnia temperatura najcieplejszego kwartału (°C) | `1.0` (°C) | Fournier i in. 2017 |
| **BIO12** | Roczna suma opadów (mm) | `100.0` (mm) | Fournier i in. 2017 |
| **BIO15** | Sezonowość opadów (współczynnik zmienności, %) | `10.0` (p.p.) | Fournier i in. 2017 |
| **BIO17** | Suma opadów najsuchszego kwartału (mm) | `50.0` (mm) | Fournier i in. 2017 |

Dla każdej zmiennej $m$ wyznaczana jest stała wartość referencyjna $\overline{\mathrm{BIO}}_m$ (średnia arytmetyczna po wszystkich aktywnych lądowych komórkach Francji `FRA` w latach **2004..2013**, obliczona w `CleanDatabase.french_climate_reference()`). Zakotwiczenie punktu odniesienia we Francji w dekadzie kalibracji sprawia, że mnożnik klimatu jest równy $1$ w warunkach referencyjnych, a zmiany klimatu po 2013 roku oraz prognoza CMIP6 `2026..2035` działają względem niezmiennego wzorca.

---

## 4. Równania rocznego cyklu populacyjnego

W każdym kroku z roku $t$ do roku $t+1$ silnik C11 (`vespa_model6_step` w `../engine/src/model6.c`) wykonuje sześć kolejnych etapów obliczeniowych.

### Etap 1: Wykrywalność gniazd przez ludzi

- **Pochodzenie:** funkcja prawdopodobieństwa wykrycia ze stałą `6366` pochodzi z pracy **Robinet i in. (2017, s. 208)** (zależność wykrycia gniazda od gęstości zaludnienia w kratce 10 x 10 km); losowanie dwumianowe wykrytych gniazd z rzeczywistego stanu $N$ jest adaptacją schematu niepełnej wykrywalności z **Franklin i in. (2017)**.

Dla każdej zajętej komórki lądowej ($N_{i,t} > 0$) prawdopodobieństwo wykrycia pojedynczego aktywnego gniazda rośnie hiperbolicznie wraz z liczbą mieszkańców $L_{i,t}$ w komórce 10 x 10 km:

$$
p_{\mathrm{det}}(i, t) = \frac{L_{i,t}}{6366 + L_{i,t}}
$$

Liczba wykrytych gniazd $Y_{i,t}$ losowana jest z rozkładu dwumianowego:

$$
Y_{i,t} \sim \mathrm{Binomial}\!\left(N_{i,t},\; p_{\mathrm{det}}(i, t)\right)
$$

Jeśli $L_{i,t} \le 0$, to $p_{\mathrm{det}} = 0$ i $Y_{i,t} = 0$. W ostatnim roku symulacji $t_{\mathrm{end}}$ wykonywana jest końcowa obserwacja $Y_{i,t_{\mathrm{end}}}$ (`vespa_observe_state`) bez kolejnego kroku reprodukcji.

### Etap 2: Harmonogram likwidacji wykrytych gniazd

- **Pochodzenie:** koncepcja częściowej kontroli opartej na wykrytych koloniach nawiązuje do **Robinet i in. (2017)** i **Franklin i in. (2017)**; dokładna wykładnicza (lub opcjonalnie liniowa) krzywa narastania skuteczności $a(t)$ z parametrami $a_0, a_{\max}, \tau$ oraz przejście do wartości oczekiwanej $D_{i,t} = a(t) Y_{i,t}$ to **konstrukcja własna**.

Z wykrytych kolonii $Y_{i,t}$ usuwana jest część odpowiadająca skuteczności kontroli $a(t)$ narastającej wykładniczo (tryb domyślny `exponential`) od roku $t_{\mathrm{rem}}$:

$$
a(t) = \begin{cases}
a_0, & t \le t_{\mathrm{rem}}, \\
a_0 + (a_{\max} - a_0)\left(1 - \exp\!\left(-\dfrac{t - t_{\mathrm{rem}}}{\tau}\right)\right), & t > t_{\mathrm{rem}}.
\end{cases}
$$

*(Silnik obsługuje ponadto opcjonalny tryb liniowy `linear` narastający od $a_0$ w roku $t_{\mathrm{rem}}$ do $a_{\max}$ w roku $t_{\mathrm{full}}$.)*

Liczba kolonii usuniętych $D_{i,t}$ oraz przeżywających do końca sezonu $S_{i,t}$ wynosi:

$$
D_{i,t} = a(t) \cdot Y_{i,t}, \qquad S_{i,t} = \max\!\left(0,\; N_{i,t} - D_{i,t}\right)
$$

Domyślny harmonogram przyjmuje $t_{\mathrm{rem}} = 2005$, $a_0 = 0{,}02$, $a_{\max} = 0{,}35$, $\tau = 3{,}0$ roku (ok. 35% wykrytych gniazd skutecznie usuwanych w dojrzałej fazie zwalczania).

### Etap 3: Reprodukcja z konkurencją wewnątrzgatunkową (Beverton-Holt)

- **Pochodzenie:** roczna reprodukcja z hiperbolicznym ograniczeniem zagęszczeniowym Bevertona-Holta pochodzi z pracy **Franklin i in. (2017)** (adaptacja modelu gminnego na kratki o powierzchni lądowej $A^{\mathrm{land}}_{i,t}$). Wartości liczbowe $R_0$ i $b$ są dopasowywane przez GP (**konstrukcja własna**).

Z każdej komórki źródłowej o efektywnej powierzchni lądowej $A^{\mathrm{land}}_{i,t} = A_{\mathrm{cell}} \cdot f^{\mathrm{land}}_{i,t}$ przeżywające kolonie $S_{i,t}$ wytwarzają oczekiwaną liczbę potencjalnych nowych kolonii (założycielek) ograniczoną bieżącym zagęszczeniem $N_{i,t}$:

$$
F_{i,t} = \frac{R_0 \cdot S_{i,t}}{1 + \dfrac{N_{i,t}}{b \cdot A^{\mathrm{land}}_{i,t}}}
$$

### Etap 4: Trójpoziomowa dyspersja przestrzenna Monte Carlo i bariera górska

- **Pochodzenie poszczególnych składowych:**
  - *Naturalny lot królowej:* mechanizm rozprzestrzeniania na kratce z losowaniem odległości inspirowany **Keeling i in. (2017)** (tam średnia 28 km na siatce dla Wielkiej Brytanii; tutaj przyjęto rozkład Rayleigha o średniej $\bar{d} = 55\ \mathrm{km}$ w skali kontynentalnej jako **kalibrację własną**).
  - *Transport antropogeniczny (`car` i `long`):* rola skoków wspomaganych przez człowieka pochodzi z **Robinet i in. (2017)**, a empiryczna skala przeskoków rzędu `140..270 km` od frontu z **Lioy i in. (2019)**. Podział na dwa osobne kanały normalne (`150 ± 40 km` oraz `300 ± 60 km`) z losowaniem Monte Carlo to **konstrukcja własna**.
  - *Bariera grzbietu górskiego $G(i \to j)$:* samo ograniczenie ekspansji przez wysokość n.p.m. ma uzasadnienie w **Lioy i in. (2019)**, natomiast wzór wykładniczy na przepuszczalność grzbietu $g_z^{\Delta z / 1000}$ wzdłuż odcinka trasy jest **konstrukcją własną**.

Dla każdej aktywnej komórki źródłowej wykonywanych jest $M$ niezależnych losowych prób dyspersji (`dispersal_trials_per_source`, domyślnie $M = 1200$ w symulacji końcowej oraz $M = 400$ podczas kalibracji GP). Każda udana próba przekazuje do komórki docelowej $j$ ułamek $F_{i,t} / M$. Jeśli $p_{\mathrm{car}} + p_{\mathrm{long}} > 1$, oba prawdopodobieństwa są proporcjonalnie normalizowane do sumy $1$.

W każdej próbie losowany jest najpierw mechanizm przemieszczenia:

1. **Daleki transport antropogeniczny** z prawdopodobieństwem $p_{\mathrm{long}}$ (domyślnie `0.006`):
   - dystans $d \sim \mathcal{N}_+(\mu_{\mathrm{long}}, \sigma_{\mathrm{long}}^2)$ z obcięciem do wartości dodatnich (domyślnie $\mu_{\mathrm{long}} = 300\ \mathrm{km}$, $\sigma_{\mathrm{long}} = 60\ \mathrm{km}$),
   - reprezentuje rzadkie, dalekie przerzuty towarowe (np. transport drewna, donic, kontenerów; kontekst: **Robinet i in. 2017**).
2. **Średniodystansowy transport drogowy (samochodowy)** z prawdopodobieństwem $p_{\mathrm{car}}$ (domyślnie `0.02`):
   - dystans $d \sim \mathcal{N}_+(\mu_{\mathrm{car}}, \sigma_{\mathrm{car}}^2)$ (domyślnie $\mu_{\mathrm{car}} = 150\ \mathrm{km}$, $\sigma_{\mathrm{car}} = 40\ \mathrm{km}$),
   - reprezentuje przypadkowy transport królowych pojazdami (**Robinet i in. 2017; Lioy i in. 2019**).
3. **Naturalny lot królowej** z pozostałym prawdopodobieństwem $1 - p_{\mathrm{car}} - p_{\mathrm{long}}$:
   - dystans losowany z rozkładu Rayleigha o średniej $\bar{d}$ (domyślnie $\bar{d} = 55\ \mathrm{km}$):
     $$
     \sigma_R = \bar{d}\sqrt{\frac{2}{\pi}}, \qquad d = \sigma_R \sqrt{-2 \ln(1 - u)}, \quad u \sim \mathcal{U}(0, 1).
     $$

Kierunek lotu $\theta \sim \mathcal{U}(0, 2\pi)$ jest izotropowy, a współrzędne komórki docelowej wyznacza się przez zaokrąglenie do najbliższej kratki:

$$
x_j = \mathrm{round}\!\left(x_i + \frac{d \cos\theta}{10}\right), \qquad y_j = \mathrm{round}\!\left(y_i + \frac{d \sin\theta}{10}\right).
$$

Próba jest odrzucana, jeśli cel leży poza siatką, na wodzie lub poza aktywną maską. W przeciwnym razie losowana jest akceptacja lądowania:

- **Dla transportu antropogenicznego (`car` i `long`):** wymagane jest zaludnienie w celu ($L_{j,t} > 0$), a prawdopodobieństwo akceptacji wynosi $P_{\mathrm{acc}} = f^{\mathrm{land}}_{j,t}$. Transport drogowy nie podlega karze za przekraczanie grzbietów górskich (korytarze transportowe, tunele, doliny).
- **Dla lotu naturalnego:** wzdłuż odcinka łączącego $(x_i, y_i)$ i $(x_j, y_j)$ (próbkowanego w $s = \max(|x_j - x_i|, |y_j - y_i|, 1)$ krokach) sprawdzana jest ciągłość obszaru aktywnego oraz maksymalna wysokość grzbietu $z_{\mathrm{ridge}}$ na trasie. Jeśli dowolny punkt trasy jest nieaktywny (np. otwarte morze), przelot ma zerową akceptację. Dla nadwyżki wysokości ponad wyższy z końców $\Delta z = \max(0,\; z_{\mathrm{ridge}} - \max(z_i, z_j))$ wyznaczana jest przepuszczalność grzbietu:
  $$
  G(i \to j) = g_z^{\,\Delta z / 1000}, \qquad P_{\mathrm{acc}} = G(i \to j) \cdot f^{\mathrm{land}}_{j,t},
  $$
  gdzie $g_z \in (0, 1]$ oznacza ułamek przelotów pokonujących grzbiet o przewyższeniu `1000 m`.

Łączny napływ potencjalnych kolonii do komórki $j$ w roku $t$ to suma wszystkich zaakceptowanych trafień: $U_{j,t}$.

### Etap 5: Przydatność siedliska i mnożnik klimatyczny

#### Pokrycie terenu $H_{j,t}$

- **Pochodzenie:** ważenie klas pokrycia terenu jako wskaźnika przydatności siedliskowej jest adaptacją podejścia z **Keeling i in. (2017, tabela S2 materiałów dodatkowych)** oraz rozróżnienia klas pokrycia z **Fournier i in. (2017)**. Normalizacja przez udział lądu $f^{\mathrm{land}}_{j,t}$ oraz dokładne wartości wag $w_{\mathrm{agri}}, w_{\mathrm{forest}}, w_{\mathrm{other}}$ pochodzą z kalibracji GP (**konstrukcja własna**).

Udziały 5 klas pokrycia są normalizowane do sumy 1, a udział lądu wynosi $f^{\mathrm{land}}_{j,t} = 1 - u^{\mathrm{water}}_{j,t}$. Dla komórek lądowych ($f^{\mathrm{land}}_{j,t} > 0$) przydatność siedliskowa jest ważoną średnią po klasach lądowych:

$$
H_{j,t} = \frac{w_{\mathrm{city}} u^{\mathrm{city}}_{j,t} + w_{\mathrm{agri}} u^{\mathrm{agri}}_{j,t} + w_{\mathrm{forest}} u^{\mathrm{forest}}_{j,t} + w_{\mathrm{other}} u^{\mathrm{other}}_{j,t}}{f^{\mathrm{land}}_{j,t}},
$$

przy czym waga miast jest znormalizowana do $w_{\mathrm{city}} = 1{,}0$, a waga wody wynosi $w_{\mathrm{water}} = 0{,}0$.

#### Klimat $C_{j,t}$ z miękkim sufitem saturacji

- **Pochodzenie:** wybór 7 zmiennych bioklimatycznych pochodzi z **Fournier i in. (2017)** (wspierany też przez wyniki o roli temperatury w **Requier i in. 2024**). Natomiast potęgowa postać mnożnika $C^{\mathrm{raw}}$ względem średniej referencyjnej Francji $\overline{\mathrm{BIO}}_m$ oraz miękki sufit saturacji Michaelisa-Menten $C_{\max}$ to **konstrukcja własna** (żaden z cytowanych artykułów nie dostarcza gotowych współczynników $k_m$).

Surowy mnożnik klimatyczny ma postać wykładniczą względem odchylenia bieżącej wartości $\mathrm{BIO}_{m,j,t}$ od stałej średniej referencyjnej $\overline{\mathrm{BIO}}_m$ (Francja `2004..2013`):

$$
C^{\mathrm{raw}}_{j,t} = \prod_{m=1}^{7} k_m^{\,\left(\mathrm{BIO}_{m,j,t} - \overline{\mathrm{BIO}}_m\right) / \Delta_m}
$$

Dla zmiennej nieaktywnej ($k_m = 1$) jej czynnik wynosi dokładnie 1. Aby zapobiec nierealistycznemu, wykładniczemu wzrostowi $C^{\mathrm{raw}}$ w regionach skrajnie ciepłych (np. południe Hiszpanii lub Włoch, albo pod koniec prognozy 2035), stosowany jest gładki sufit saturacji typu Michaelisa-Menten o asymptocie $C_{\max}$ (domyślnie $C_{\max} = 2{,}0$):

$$
C_{j,t} = \frac{C_{\max} \cdot C^{\mathrm{raw}}_{j,t}}{(C_{\max} - 1) + C^{\mathrm{raw}}_{j,t}}
$$

Funkcja ta zachowuje kluczowe własności: $C(0) = 0$, $C(1) = 1$ (nie zniekształca punktu referencyjnego) oraz $\lim_{C^{\mathrm{raw}} \to \infty} C = C_{\max}$.

### Etap 6: Pojemność siedliska $K_{\max}$ i losowanie kolonii w kolejnym roku

- **Pochodzenie:** samo losowanie nowej liczby kolonii z rozkładu Poissona nawiązuje do rocznego modelu stochastycznego **Franklin i in. (2017)** oraz **Keeling i in. (2017)**. Natomiast połączenie iloczynu $U \cdot C \cdot H$ z docelową pojemnością siedliskową $K_{j,t}$ (Beverton-Holt po stronie docelowej) oraz uśrednianie $n_{\mathrm{draws}} = 10$ losowań Poissona z zaokrągleniem Bernoulliego to **konstrukcja własna**.

Surowa oczekiwana liczba nowych kolonii w komórce docelowej to:

$$
\lambda^{\mathrm{raw}}_{j,t+1} = U_{j,t} \cdot C_{j,t} \cdot H_{j,t}.
$$

Lokalna pojemność środowiska w komórce 10 x 10 km zależy od maksymalnego zagęszczenia $K_{\max}$ (domyślnie `0.18` kolonii/km², czyli maks. `18` kolonii w idealnej komórce lądowej o $H = 1$):

$$
K_{j,t} = K_{\max} \cdot A_{\mathrm{cell}} \cdot f^{\mathrm{land}}_{j,t} \cdot H_{j,t}.
$$

Efektywna średnia liczba kolonii podlega nasyceniu Bevertona-Holta po stronie docelowej:

$$
\lambda_{j,t+1} = \frac{\lambda^{\mathrm{raw}}_{j,t+1}}{1 + \dfrac{\lambda^{\mathrm{raw}}_{j,t+1}}{K_{j,t}}}.
$$

Nowy stan całkowitoliczbowy $N_{j,t+1}$ wyznaczany jest przez uśrednienie $n_{\mathrm{draws}}$ niezależnych losowań Poissona (domyślnie $n_{\mathrm{draws}} = 10$), a część ułamkowa średniej jest zaokrąglana stochastycznie metodą Bernoulliego:

$$
\bar{X} = \frac{1}{n_{\mathrm{draws}}} \sum_{r=1}^{n_{\mathrm{draws}}} X_r, \quad X_r \sim \mathrm{Poisson}(\lambda_{j,t+1}),
$$
$$
N_{j,t+1} = \lfloor \bar{X} \rfloor + \mathrm{Bernoulli}\!\left(\bar{X} - \lfloor \bar{X} \rfloor\right).
$$

Taka procedura zachowuje nieobciążoną wartość oczekiwaną $\mathbb{E}[N_{j,t+1}] = \lambda_{j,t+1}$, a jednocześnie redukuje nadmierny szum demograficzny w pojedynczych kratkach, nie tłumiąc przy tym stochastycznego wymierania na obrzeżach frontu. W silniku C11 (`../engine/src/rng.h`) generator losowy wykorzystuje deterministyczny algorytm `xoshiro256**` inicjalizowany przez `splitmix64(seed)`, natomiast losowanie Poissona realizowane jest algorytmem Knutha dla $\lambda < 30$ oraz algorytmem Hörmanna PTRD dla $\lambda \ge 30$ (zapobiegając niedomiarowi numerycznemu `exp(-lambda)`).

---

## 5. Zestawienie parametrów modelu (wartości domyślne `Default`)

### A. Parametry kalibrowane przez programowanie genetyczne (geny)

| Parametr | Symbol | Zakres w GP | Wartość `Default` | Pochodzenie koncepcji i wartości |
| --- | :---: | :---: | :---: | --- |
| `R0` | $R_0$ | `[1.5, 10.0]` | `8.1038` | Koncepcja: **Franklin i in. 2017**; wartość: kalibracja GP |
| `b` | $b$ | `[0.005, 0.25]` | `0.00728` | Koncepcja: **Franklin i in. 2017**; wartość: kalibracja GP |
| `terrain_gz_per_1000m` | $g_z$ | `[0.01, 0.80]` | `0.0437` | Motywacja wysokości: **Lioy i in. 2019**; wzór i wartość: **konstrukcja własna / GP** |
| `climate_k.BIO1` | $k_{\mathrm{BIO1}}$ | `[0.5, 2.2]` | `1.7876` (aktywna) | Zmienna: **Fournier i in. 2017**; wartość: kalibracja GP |
| `climate_k.BIO3` | $k_{\mathrm{BIO3}}$ | `[0.5, 2.0]` | `1.0000` (wyłączona) | Zmienna: **Fournier i in. 2017**; wyłączona przez GP |
| `climate_k.BIO4` | $k_{\mathrm{BIO4}}$ | `[0.5, 2.0]` | `1.0000` (wyłączona) | Zmienna: **Fournier i in. 2017**; wyłączona przez GP |
| `climate_k.BIO10` | $k_{\mathrm{BIO10}}$ | `[0.5, 2.2]` | `2.0382` (aktywna) | Zmienna: **Fournier i in. 2017**; wartość: kalibracja GP |
| `climate_k.BIO12` | $k_{\mathrm{BIO12}}$ | `[0.5, 2.0]` | `1.0000` (wyłączona) | Zmienna: **Fournier i in. 2017**; wyłączona przez GP |
| `climate_k.BIO15` | $k_{\mathrm{BIO15}}$ | `[0.5, 2.0]` | `0.6725` (aktywna) | Zmienna: **Fournier i in. 2017**; wartość: kalibracja GP |
| `climate_k.BIO17` | $k_{\mathrm{BIO17}}$ | `[0.5, 2.2]` | `1.7181` (aktywna) | Zmienna: **Fournier i in. 2017**; wartość: kalibracja GP |
| `cover_weights.agriculture` | $w_{\mathrm{agri}}$ | `[0.2, 1.0]` | `0.9691` | Schemat wag siedlisk: **Keeling i in. 2017 (tab. S2)**; wartość: kalibracja GP |
| `cover_weights.forest` | $w_{\mathrm{forest}}$ | `[0.05, 1.0]` | `0.7741` | Schemat wag siedlisk: **Keeling i in. 2017 (tab. S2)**; wartość: kalibracja GP |
| `cover_weights.other` | $w_{\mathrm{other}}$ | `[0.0, 0.8]` | `0.2991` | Schemat wag siedlisk: **Keeling i in. 2017 (tab. S2)**; wartość: kalibracja GP |
| `car_dispersal.probability` | $p_{\mathrm{car}}$ | `[0.001, 0.03]` | `0.0200` | Mechanizm: **Robinet i in. 2017; Lioy i in. 2019**; wartość: kalibracja GP |
| `long_dispersal.probability` | $p_{\mathrm{long}}$ | `[0.0, 0.01]` | `0.0060` | Mechanizm: **Robinet i in. 2017**; wartość: kalibracja GP |

W zestawie `Default` algorytm genetyczny aktywował 4 z 7 zmiennych klimatycznych (`BIO1`, `BIO10`, `BIO15`, `BIO17`), co oznacza preferencję gatunku dla cieplejszego klimatu (`BIO1`, `BIO10` > 1), wilgotniejszych okresów suchych (`BIO17` > 1) oraz mniejszej sezonowości opadów (`BIO15` < 1).

### B. Stałe biologiczne, scenariuszowe i numeryczne

| Parametr | Wartość domyślna | Pochodzenie i uzasadnienie |
| --- | :---: | --- |
| `mean_dispersal_km` ($\bar{d}$) | `55.0 km` | Koncepcja rozkładu dyspersji: **Keeling i in. 2017** (28 km w UK); skala 55 km na siatce europejskiej 10 km: **kalibracja własna** |
| `car_dispersal` ($\mu_{\mathrm{car}}, \sigma_{\mathrm{car}}$) | `150 km`, `40 km` | Zakres empiryczny `140..270 km`: **Lioy i in. 2019**; parametryzacja normalna: **konstrukcja własna** |
| `long_dispersal` ($\mu_{\mathrm{long}}, \sigma_{\mathrm{long}}$) | `300 km`, `60 km` | Dalekie przerzuty antropogeniczne: **Robinet i in. 2017**; parametryzacja normalna: **konstrukcja własna** |
| `climate_cap` ($C_{\max}$) | `2.0` | **Konstrukcja własna** (ochrona przed wykładniczą ekstrapolacją klimatu) |
| `carrying_capacity_per_km2` ($K_{\max}$) | `0.18 kol./km²` | **Konstrukcja własna** (spójna z rzędem wielkości maksymalnych zagęszczeń wykrytych ok. `0.06/km²` w **Robinet i in. 2017** przy wykrywalności ~35..40%) |
| Stała wykrywalności | `6366 osób` | Bezpośrednio z **Robinet i in. (2017, s. 208)** |
| Harmonogram usuwania | `2005`, `0.02 -> 0.35`, `tau = 3.0` | **Konstrukcja własna** (scenariusz narastającej kontroli inspirowany **Robinet i in. 2017**) |
| `colony_draws` | `10` | **Konstrukcja własna** (stabilizacja wariancji Poissona) |
| `dispersal_trials_per_source` | `1200` (sym.) / `400` (GP) | **Konstrukcja własna** (dokładność próbkowania Monte Carlo) |

---

## 6. Programowanie genetyczne i funkcja oceny (Fitness)

- **Pochodzenie protokołu walidacji:** podział na wcześniejsze okno uczenia (**2005..2013**) i niezależną weryfikację czasową na latach późniejszych (**2014..2026**) jest wzorowany na metodyce walidacji z pracy **Barbet-Massin i in. (2018)**.
- **Pochodzenie funkcji oceny `RangeSpatialFitness`:** **konstrukcja własna** projektu (oparta na klasycznych miarach ekologicznych: indeksie podobieństwa Braya-Curtisa, sąsiedztwie Moore'a i kwantylu p95; implementacja w `../engine/src/fitness.c` oraz `src/vespa_sim/fitness.py`).

Aby uniknąć mieszania zgłoszeń gniazd z obserwacjami pojedynczych osobników, funkcja oceny `RangeSpatialFitness` łączy dwa rozdzielone porównania:

1. **Teren Francji (75% wagi):** wykryte kolonie symulacji $Y_{i,t}$ kontra baza potwierdzonych gniazd GBIF we Francji (maska `FRA`).
2. **Cała Europa (25% wagi):** wyłącznie zasięg przestrzenny zajętych komórek $N_{i,t} > 0$ kontra współrzędne obserwacji osobników GBIF w Europie (bez porównywania liczebności rekordów).

### Funkcje podobieństwa

Dla dwóch skalarów nieujemnych $a, b \ge 0$ używane jest znormalizowane podobieństwo skalarne (odmiana indeksu Czekanowskiego / Braya-Curtisa dla skalarów):

$$
S(a, b) = \begin{cases}
1, & a + b = 0, \\
1 - \dfrac{|a - b|}{a + b}, & a + b > 0.
\end{cases}
$$

Dla dwóch nieujemnych wektorów $u, v$ używane jest podobieństwo Braya-Curtisa:

$$
\mathrm{BC}(u, v) = 1 - \frac{\sum_k |u_k - v_k|}{\sum_k (u_k + v_k)}.
$$

### Pięć składowych rocznej oceny $F_t \in [0, 1]$

1. **Zasięg przestrzenny (`range_weight = 0.25`, cała Europa):** średnia z trzech podmiar wyznaczanych względem ogniska $o = (275, 328)$ przy kwantylu $q = 0{,}95$ (odporność na pojedyncze błędne rekordy GPS):
   - zasięg radialny $s_{\mathrm{rad}} = S(R_{0{,}95}^{\mathrm{sim}}, R_{0{,}95}^{\mathrm{obs}})$,
   - zasięg kierunkowy $s_{\mathrm{dir}} = \mathrm{BC}(v^{\mathrm{sim}}, v^{\mathrm{obs}})$ w 8 sektorach co 45° (N, NE, E, SE, S, SW, W, NW),
   - rozpiętość międzykwantylowa ($Q_{0{,}975} - Q_{0{,}025}$) w osiach Wschód-Zachód i Północ-Południe $s_{\mathrm{bbox}}$.
2. **Wzorzec przestrzenny gęstości (`density_pattern_weight = 0.25`, Francja):** średnie podobieństwo $\mathrm{BC}$ lokalnego udziału zajętych komórek $Y > 0$ uśrednianego w oknach kwadratowych o promieniu $r = 2$ (`50 x 50 km`) oraz $r = 5$ (`110 x 110 km`), dzielonego przez liczbę aktywnych lądowych komórek okna.
3. **Rozproszenie chmury gniazd (`dispersion_weight = 0.20`, Francja):** średnia z podobieństwa średniego wypełnienia 8-elementowego sąsiedztwa Moore'a (3 x 3) oraz podobieństwa odległości standardowej (RMS od centroidu chmury).
4. **Liczba zajętych komórek (`cell_sparsity_weight = 0.10`, Francja):** $S(\text{zajęte komórki } Y^{\mathrm{sim}}, \text{zajęte komórki } Y^{\mathrm{obs}})$.
5. **Liczebność wykrytych gniazd (`count_weight = 0.20`, Francja):** średnia z podobieństwa łącznej sumy wykrytych gniazd $S(\sum Y^{\mathrm{sim}}, \sum Y^{\mathrm{obs}})$ oraz podobieństwa $\mathrm{BC}$ średniego zagęszczenia regionalnego (sumy wykrytych gniazd podzielonej przez powierzchnię lądową okna `110 x 110 km` o promieniu $r = 5$).

### Agregacja, kara za złożoność, replikacje i bramka bezpieczeństwa

Dla pojedynczej replikacji $r$ wynik roczny uśredniany jest po latach $T = \{2005, \dots, 2013\}$ i pomniejszany o karę za liczbę włączonych zmiennych bioklimatycznych (`complexity_weight = 0.02`):

$$
F^{(r)} = \left(\frac{1}{|T|} \sum_{t \in T} F_t^{(r)}\right) - 0{,}02 \cdot \frac{\sum_{m=1}^{7} \mathrm{mask}_m}{7}.
$$

Każdy osobnik oceniany jest na kilku niezależnych ziarnach losowych (domyślnie 3..5 replikacji), a ostateczna wartość fitness uwzględnia karę za wariancję między replikacjami (`noise_weight = 0.5`):

$$
\mathrm{Fitness} = \bar{F} - 0{,}5 \cdot \mathrm{sd}\!\left(F^{(1)}, \dots, F^{(R)}\right).
$$

Aby nie marnować czasu obliczeniowego na niestabilne zestawy parametrów, silnik sprawdza po każdym roku bramkę bezpieczeństwa (`population_gate`, domyślnie maks. `50 000` kolonii, `2 500` zajętych komórek lub `8 000` wykrytych gniazd we Francji) i natychmiast przerywa ocenę kandydata po przekroczeniu limitów.

---

## 7. Weryfikacja empiryczna

Model skalibrowany wyłącznie na danych do roku 2013 zweryfikowano na niezależnych obserwacjach historycznych z lat **2014..2026** (zgodnie ze schematem walidacji czasowej **Barbet-Massin i in. 2018**) oraz danych terenowych z literatury.

*Uwaga metodyczna:* poniższe zestawienie pochodzi z referencyjnego przebiegu walidacyjnego (`seed = 20261026`, generator Pythona, 5-letni cykl klimatu `2021..2025` dla prognozy `2026..2035`, wynik końcowy `N_2035 = 78 066`, `34` państwa). W bieżącej implementacji C11 (`xoshiro256**`) połączonej z prognozą klimatyczną **CMIP6 SSP2-4.5** na lata `2026..2035` domyślna symulacja `Default (2004-2035)` daje statystycznie spójną trajektorię (`N_2035 = 76 227`, `32` państwa).

### A. Zgodność chronologii pojawienia się w państwach Europy

W porównaniu z udokumentowanymi latami pierwszego stwierdzenia gatunku w 13 państwach Europy (poza ogniskiem startowym we Francji) średni błąd bezwzględny wynosi **MAE = 1,77 roku**:

| Państwo | Kod | Rok stwierdzenia w naturze | Rok w symulacji ($N > 0$) | Różnica (lata) | Źródło |
| --- | :---: | :---: | :---: | :---: | --- |
| Francja | `FRA` | `2004` | `2004` | `0` | Robinet i in. 2017 |
| Hiszpania | `ESP` | `2010` | `2008` | `-2` | Requier i in. 2024 |
| Portugalia | `PRT` | `2011` | `2013` | `+2` | Verdasca i in. 2022 |
| Belgia | `BEL` | `2011` | `2016` | `+5` | Purkart i in. 2025 |
| Włochy | `ITA` | `2012` (gniazda `2013`) | `2013` | `0` (gniazda) | Bertolino i in. 2016 |
| Niemcy | `DEU` | `2014` | `2016` | `+2` | Requier i in. 2024 |
| Wielka Brytania | `GBR` | `2016` | `2017` | `+1` | Dillane i in. 2022 |
| Holandia | `NLD` | `2017` | `2017` | `0` | Purkart i in. 2025 |
| Szwajcaria | `CHE` | `2017` | `2015` | `-2` | Purkart i in. 2025 |
| Czechy | `CZE` | `2023` | `2025` | `+2` | Walter i in. 2024 |
| Węgry | `HUN` | `2023` | `2024` | `+1` | Márta i in. 2023 |
| Austria | `AUT` | `2024` | `2021` | `-3` | Purkart i in. 2025 |
| Słowacja | `SVK` | `2024` | `2025` | `+1` | Purkart i in. 2025 |
| Polska | `POL` | `2026` | `2028` | `+2` | Pierwsze stwierdzenie (X 2026) |

### B. Zgodność parametrów ekologicznych z pomiarami terenowymi

| Wielkość mierzona | Przedział z badań terenowych | Wynik modelu | Źródło |
| --- | --- | :---: | --- |
| **Tempo przesuwania frontu** | `75..82 km/rok` (zakres `75..112`) | `72,6 km/rok` (p95, 2013..2020) | Robinet i in. 2017 |
| **Wykrywalność aktywnych gniazd (`Y / N`)** | `21,2%..58,0%` (średnio `37,4%`) | `38,8%..44,2%` (FR) / `36,3%..40,8%` (EU) | Franklin i in. 2017; Keeling i in. 2017 |
| **Skala dalekich przeskoków transportowych** | `140..270 km` od frontu | `130..227 km` (mediana..p95) | Lioy i in. 2019 |
| **Zagęszczenie wykrytych gniazd** | ok. `0,06 gniazda/km²` | `0,04..0,07 gniazda/km²` | Robinet i in. 2017 |

---

## 8. Jawne założenia, uproszczenia i ograniczenia modelu

1. **Średnie środowiskowe w skali 10 x 10 km:** klimat, pokrycie terenu i wysokość są uśrednione dla całego kwadratu 100 km². W terenach silnie urzeźbionych (Alpy, Pireneje, Karpaty) średnia wysokość komórki może maskować cieplejsze doliny rzeczne stanowiące lokalne korytarze migracyjne.
2. **Brak jawnej sieci drogowej i rzecznej:** transport antropogeniczny (`car`, `long`) jest izotropowy w przestrzeni z warunkiem lądowania w komórkach zamieszkanych ($L > 0$). Nie korzysta z wektorowej mapy autostrad ani szlaków towarowych.
3. **Jednolity harmonogram likwidacji $a(t)$:** w całej Europie zastosowano wspólną krzywą intensywności zwalczania. W rzeczywistości polityki zarządzania gatunkiem różnią się między państwami (np. rygorystyczna eradykacja w Wielkiej Brytanii vs rozproszone zwalczanie we Francji i Hiszpanii).
4. **Wykrywalność jako funkcja wyłącznie populacji ludzkiej:** model zakłada $p_{\mathrm{det}} = L / (6366 + L)$ bez rozróżnienia między intensywnością nauki obywatelskiej, świadomością społeczną czy gęstością pasiek w poszczególnych krajach.
5. **Stałe pokrycie terenu i zaludnienie po 2026 roku:** w latach prognozy `2027..2035` zmieniają się wyłącznie coroczne warstwy klimatu CMIP6 SSP2-4.5; warstwy CORINE i WorldPop utrzymywane są na poziomie roku 2026.
6. **Podsumowanie pochodzenia elementów modelu:**
   - **Z literatury:** jednoroczny cykl życiowy (**Rome i in. 2015**), roczna demografia Poissona z ograniczeniem Bevertona-Holta i niepełna wykrywalność (**Franklin i in. 2017**), skala 10 km, funkcja wykrywalności $L/(6366+L)$ i rola transportu antropogenicznego (**Robinet i in. 2017**), dyspersja i wagi klas pokrycia terenu (**Keeling i in. 2017**), wybór 7 zmiennych BIO (**Fournier i in. 2017**), rola wysokości i skala przeskoków `140..270 km` (**Lioy i in. 2019**), walidacja czasowa poza okresem kalibracji (**Barbet-Massin i in. 2018**).
   - **Konstrukcja własna projektu:** połączenie procesów w jeden silnik, klimat referencyjny Francji `2004..2013`, potęgowy mnożnik klimatu z miękkim sufitem saturacji $C_{\max}$, wykładnicza przepuszczalność grzbietów górskich $g_z^{\Delta z / 1000}$, wykładniczy harmonogram kontroli $a(t)$, trójpoziomowa dyspersja Monte Carlo, docelowa pojemność $K_{\max}$, uśrednianie 10 losowań Poissona z zaokrągleniem Bernoulliego oraz 5-składowa funkcja oceny `RangeSpatialFitness`.

---

## 9. Bibliografia

- **Barbet-Massin, M., Salles, J.-M., & Courchamp, F. (2018).** The economic cost of control of the invasive yellow-legged Asian hornet. *PLoS ONE*, 13(3), e0193085. DOI: `10.1371/journal.pone.0193085`
- **Bertolino, S., Lioy, S., Laurino, D., Manino, A., & Porporato, M. (2016).** Spread of the invasive yellow-legged hornet *Vespa velutina* in Italy. *Journal of Applied Entomology*, 140(10), 795–802.
- **Dillane, E., Hayden, R., O'Hanlon, A., Butler, F., & Harrison, S. (2022).** The first recorded occurrence of the Asian hornet (*Vespa velutina*) in Ireland, genetic evidence for a continued single introduction across Europe. *Journal of Hymenoptera Research*, 93, 131–138.
- **Fournier, A., Barbet-Massin, M., Rome, Q., & Courchamp, F. (2017).** Predicting species distribution combining multi-scale drivers. *Global Ecology and Conservation*, 12, 215–226. DOI: `10.1016/j.gecco.2017.11.002`
- **Franklin, D. N., Brown, M. A., Datta, S., Cuthbertson, A. G. S., Budge, G. E., & Keeling, M. J. (2017).** Invasion dynamics of Asian hornet, *Vespa velutina* (Hymenoptera: Vespidae): a case study of a commune in south-west France. *Applied Entomology and Zoology*, 52, 221–229. DOI: `10.1007/s13355-016-0470-z`
- **Keeling, M. J., Franklin, D. N., Datta, S., Brown, M. A., & Budge, G. E. (2017).** Predicting the spread of the Asian hornet (*Vespa velutina*) following its incursion into Great Britain. *Scientific Reports*, 7, 6240. DOI: `10.1038/s41598-017-06212-0`
- **Lioy, S., Manino, A., Porporato, M., Laurino, D., Romano, A., Capello, M., & Bertolino, S. (2019).** Establishing surveillance areas for tackling the invasion of *Vespa velutina* in outbreaks and over the border of its expanding range. *NeoBiota*, 46, 51–69. DOI: `10.3897/neobiota.46.33099`
- **Márta, T., & Vas, Z. (2023).** First record of *Vespa velutina* Lepeletier, 1836 from Hungary (Hymenoptera: Vespidae). *Folia Entomologica Hungarica*, 84, 105–108.
- **Purkart, A., i in. (2025).** Current distribution and expansion dynamics of *Vespa velutina* in Central Europe.
- **Requier, F., Rome, Q., Villemant, C., & Henry, M. (2024 / tom 2025).** A biodiversity-friendly method to mitigate the invasive Asian hornet's impact on European honey bees. *Journal of Pest Science*. DOI: `10.1007/s10340-024-01782-1`
- **Robinet, C., Suppo, C., & Darrouzet, E. (2017).** Rapid spread of the invasive yellow-legged hornet in France: the role of human-mediated dispersal and the effects of control measures. *Journal of Applied Ecology*, 54(1), 205–215. DOI: `10.1111/1365-2664.12724`
- **Rome, Q., Muller, F. J., Touret-Alby, A., Darrouzet, E., Perrard, A., & Villemant, C. (2015).** Caste differentiation and seasonal changes in *Vespa velutina* (Hym.: Vespidae) colonies in its introduced range. *Journal of Applied Entomology*, 139(10), 771–782. DOI: `10.1111/jen.12210`
- **Verdasca, M. J., Rebelo, H., Carvalheiro, L. G., & Rebelo, R. (2022).** Invasive hornets on the move: dispersal patterns and environmental drivers in Portugal.
- **Walter, J., i in. (2024).** First record of *Vespa velutina nigrithorax* in the Czech Republic.
