import React, { useState } from 'react';
import { useI18n } from '../../i18n/I18nContext';
import { TechnicalDocsEn } from './TechnicalDocsEn';

type TechSubtab = 'model' | 'params' | 'genetic' | 'architecture';

export const TechnicalDocsView: React.FC = () => {
  const { lang } = useI18n();
  const [subtab, setSubtab] = useState<TechSubtab>('model');

  if (lang === 'en') {
    return <TechnicalDocsEn />;
  }

  return (
    <main className="docs-page">
      <div className="docs-container">
        <section className="docs-hero">
          <p className="docs-eyebrow">Specyfikacja naukowa i inżynierska</p>
          <h1>Dokumentacja techniczna</h1>
          <p>
            Pełna specyfikacja modelu ekspansji inwazyjnego szerszenia żółtonogiego (Vespa velutina nigrithorax) w
            Europie: geometria siatki, słownik oznaczeń matematycznych, równania rocznego cyklu populacyjnego, zestaw
            parametrów, weryfikacja empiryczna, kalibracja genetyczna oraz architektura danych i silnika.
          </p>
        </section>

        <div className="docs-subtabs">
          <button
            type="button"
            className={`docs-subtab ${subtab === 'model' ? 'active' : ''}`}
            onClick={() => setSubtab('model')}
          >
            Model matematyczny
          </button>
          <button
            type="button"
            className={`docs-subtab ${subtab === 'params' ? 'active' : ''}`}
            onClick={() => setSubtab('params')}
          >
            Parametry i weryfikacja
          </button>
          <button
            type="button"
            className={`docs-subtab ${subtab === 'genetic' ? 'active' : ''}`}
            onClick={() => setSubtab('genetic')}
          >
            Programowanie genetyczne i fitness
          </button>
          <button
            type="button"
            className={`docs-subtab ${subtab === 'architecture' ? 'active' : ''}`}
            onClick={() => setSubtab('architecture')}
          >
            Architektura i dane
          </button>
        </div>

        {subtab === 'model' && (
          <>
            <section className="docs-card">
              <h2>1. Domena przestrzenna, jednostka stanu i cykl roczny</h2>
              <ul>
                <li>
                  <strong>Krok czasowy (1 rok, t = 2004..2035):</strong> odpowiada jednorocznemu cyklowi życiowemu
                  kolonii. Każdej zimy stare gniazda zamierają, a wiosną nowe kolonie zakładają wyłącznie zapłodnione
                  królowe z poprzedniego sezonu.
                </li>
                <li>
                  <strong>Jednostka stanu:</strong> rzeczywista liczba aktywnych kolonii <b>N(i, t)</b> (liczba całkowita
                  &gt;= 0) w komórce i w roku t oraz liczba kolonii wykrytych przez ludzi <b>Y(i, t)</b> (0..N).
                </li>
                <li>
                  <strong>Siatka przestrzenna:</strong> regularna siatka równopowierzchniowa <b>EPSG:3035</b> (ETRS89 /
                  LAEA Europe) o wymiarach <b>546 wierszy x 706 kolumn</b> i boku komórki <b>10 km</b> (powierzchnia
                  komórki A_cell = 100 km²).
                </li>
                <li>
                  <strong>Domyślne ognisko początkowe:</strong> komórka <b>(275, 328)</b> w departamencie Lot-et-Garonne
                  w południowo-zachodniej Francji (1 kolonia w roku 2004).
                </li>
                <li>
                  <strong>Aktywność komórki:</strong> komórka jest aktywna w roku t wtedy i tylko wtedy, gdy posiada
                  skończone wartości wysokości n.p.m., populacji ludzkiej, wszystkich 5 klas pokrycia terenu oraz
                  wszystkich 7 zmiennych bioklimatycznych, a jej udział lądu f_land &gt; 0. Komórki wodne i obszary poza
                  maską mają stale N = 0 oraz Y = 0.
                </li>
              </ul>
            </section>

            <section className="docs-card">
              <h2>2. Słownik oznaczeń matematycznych</h2>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Symbol</th>
                    <th>Znaczenie</th>
                    <th>Jednostka / zakres</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>i, j</strong></td>
                    <td>Indeksy komórek siatki 10 x 10 km (i = źródło, j = cel)</td>
                    <td>współrzędne (x, y)</td>
                  </tr>
                  <tr>
                    <td><strong>t</strong></td>
                    <td>Rok kalendarzowy symulacji</td>
                    <td>2004..2035</td>
                  </tr>
                  <tr>
                    <td><strong>N(i, t), Y(i, t)</strong></td>
                    <td>Rzeczywista liczba kolonii oraz liczba kolonii wykrytych przez ludzi w komórce i</td>
                    <td>liczby całkowite &gt;= 0</td>
                  </tr>
                  <tr>
                    <td><strong>L(i, t)</strong></td>
                    <td>Liczba mieszkańców (populacja ludzka) w komórce 10 x 10 km</td>
                    <td>osoby / 100 km²</td>
                  </tr>
                  <tr>
                    <td><strong>p_det(i, t)</strong></td>
                    <td>Prawdopodobieństwo wykrycia pojedynczego aktywnego gniazda</td>
                    <td>[0, 1)</td>
                  </tr>
                  <tr>
                    <td><strong>a(t), D(i, t), S(i, t)</strong></td>
                    <td>Skuteczność kontroli, liczba usuniętych kolonii (a * Y) oraz kolonie przeżywające (N - D)</td>
                    <td>a w [0, 1], D, S &gt;= 0</td>
                  </tr>
                  <tr>
                    <td><strong>A_cell, f_land, A_land</strong></td>
                    <td>Powierzchnia komórki (100 km²), udział lądu (1 - u_water) i powierzchnia lądowa (A_cell * f_land)</td>
                    <td>km², [0, 1], km²</td>
                  </tr>
                  <tr>
                    <td><strong>u_c, w_c, H(j, t)</strong></td>
                    <td>Znormalizowany udział klasy pokrycia terenu c, jej waga siedliskowa oraz wypadkowa przydatność siedliska</td>
                    <td>[0, 1]</td>
                  </tr>
                  <tr>
                    <td><strong>F(i, t), R_0, b</strong></td>
                    <td>Liczba potencjalnych nowych kolonii ze źródła, bazowe tempo rozrodu oraz skala konkurencji u źródła</td>
                    <td>F &gt;= 0, R_0 &gt; 0, b [kol./km²]</td>
                  </tr>
                  <tr>
                    <td><strong>M, d, theta</strong></td>
                    <td>Liczba prób dyspersji na źródło, wylosowana odległość lotu (km) i kąt lotu w radianach</td>
                    <td>M = 400 / 1200, d &gt; 0, [0, 2*pi)</td>
                  </tr>
                  <tr>
                    <td><strong>d_sr, sigma_R</strong></td>
                    <td>Średnia odległość naturalnego lotu (55 km) i parametr skali rozkładu Rayleigha</td>
                    <td>km</td>
                  </tr>
                  <tr>
                    <td><strong>N_+(mu, sigma²)</strong></td>
                    <td>Rozkład normalny o średniej mu i odchyleniu sigma, obcięty do wartości dodatnich (d &gt; 0)</td>
                    <td>km</td>
                  </tr>
                  <tr>
                    <td><strong>z_i, z_ridge, delta_z</strong></td>
                    <td>Wysokość n.p.m. komórki, najwyższy punkt na trasie lotu oraz przewyższenie grzbietu nad wyższy koniec trasy</td>
                    <td>m n.p.m.</td>
                  </tr>
                  <tr>
                    <td><strong>g_z, G(i -&gt; j)</strong></td>
                    <td>Przepuszczalność grzbietu na 1000 m przewyższenia oraz prawdopodobieństwo pokonania grzbietu na trasie</td>
                    <td>(0, 1]</td>
                  </tr>
                  <tr>
                    <td><strong>U(j, t)</strong></td>
                    <td>Łączny napływ potencjalnych kolonii docierających do komórki j ze wszystkich źródeł</td>
                    <td>&gt;= 0</td>
                  </tr>
                  <tr>
                    <td><strong>BIO_m(j, t)</strong></td>
                    <td>Wartość m-tej zmiennej bioklimatycznej w komórce j w roku t</td>
                    <td>°C, mm lub %</td>
                  </tr>
                  <tr>
                    <td><strong>BIO_ref,m (średnia referencyjna)</strong></td>
                    <td>Stała średnia arytmetyczna m-tej zmiennej BIO po aktywnych lądowych komórkach Francji z lat 2004..2013</td>
                    <td>jednostki BIO_m</td>
                  </tr>
                  <tr>
                    <td><strong>delta_m, k_m</strong></td>
                    <td>Dzielnik skali (krok jednostkowy) oraz mnożnik klimatyczny dla m-tej zmiennej (k_m = 1 oznacza zmienną nieaktywną)</td>
                    <td>k_m &gt; 0</td>
                  </tr>
                  <tr>
                    <td><strong>C_raw, C, C_max</strong></td>
                    <td>Surowy mnożnik klimatu, mnożnik z miękkim sufitem saturacji oraz górna asymptota (2.0)</td>
                    <td>[0, C_max)</td>
                  </tr>
                  <tr>
                    <td><strong>K_max, K(j, t)</strong></td>
                    <td>Maksymalne zagęszczenie docelowe (0.18 kol./km²) i lokalna pojemność siedliskowa komórki j</td>
                    <td>kol./km², kolonie</td>
                  </tr>
                  <tr>
                    <td><strong>lambda_raw, lambda</strong></td>
                    <td>Surowa i nasycona (po uwzględnieniu pojemności K) oczekiwana liczba kolonii w kolejnym roku</td>
                    <td>&gt;= 0</td>
                  </tr>
                  <tr>
                    <td><strong>n_draws, avg, floor(avg)</strong></td>
                    <td>Liczba uśrednianych losowań Poissona (10), ich średnia oraz część całkowita w dół</td>
                    <td>&gt;= 0</td>
                  </tr>
                  <tr>
                    <td><strong>S(a, b), BC(u, v)</strong></td>
                    <td>Znormalizowane podobieństwo skalarne oraz wektorowe podobieństwo Braya-Curtisa</td>
                    <td>[0, 1]</td>
                  </tr>
                  <tr>
                    <td><strong>Q_q, mask_m</strong></td>
                    <td>Kwantyl rzędu q (np. Q_0.95 = 95. percentyl) oraz przełącznik aktywności zmiennej BIO w GP</td>
                    <td>[0, 1], &#123;0, 1&#125;</td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="docs-card">
              <h2>3. Sześć etapów rocznego cyklu populacyjnego (rok t do t + 1)</h2>

              <h3>Etap 1: Wykrywalność gniazd przez ludzi</h3>
              <p>
                Dla każdej zajętej komórki lądowej (N &gt; 0) szansa wykrycia pojedynczego gniazda rośnie hiperbolicznie
                wraz z liczbą mieszkańców L(i, t) w komórce 10 x 10 km (stała półnasycenia 6366 osób). Liczba wykrytych
                gniazd Y losowana jest z rozkładu dwumianowego. W ostatnim roku symulacji wykonywana jest końcowa
                obserwacja Y bez kolejnego kroku rozrodu.
              </p>
              <div className="formula-box">
                p_det(i, t) = L(i, t) / (6366 + L(i, t))
                <br />
                Y(i, t) ~ Binomial(N(i, t), p_det(i, t))
              </div>
              <p>
                Jeśli L(i, t) &lt;= 0, to p_det = 0 oraz Y(i, t) = 0. W ostatnim roku symulacji (t_end) wykonywana jest
                końcowa obserwacja Y bez kolejnego kroku rozrodu.
              </p>

              <h3>Etap 2: Harmonogram likwidacji wykrytych gniazd</h3>
              <p>
                Z wykrytych gniazd Y usuwana jest część odpowiadająca skuteczności kontroli a(t), narastającej wykładniczo
                od roku startowego t_rem (domyślnie t_rem = 2005, a_0 = 0.02, a_max = 0.35, tau = 3.0 lata). Silnik
                obsługuje również opcjonalny tryb liniowy narastający do roku t_full.
              </p>
              <div className="formula-box">
                a(t) = a_0                                                        dla t &lt;= t_rem
                <br />
                a(t) = a_0 + (a_max - a_0) * (1 - exp(-(t - t_rem) / tau))        dla t &gt; t_rem
                <br />
                D(i, t) = a(t) * Y(i, t)
                <br />
                S(i, t) = max(0, N(i, t) - D(i, t))
              </div>

              <h3>Etap 3: Reprodukcja z konkurencją wewnątrzgatunkową (Beverton-Holt)</h3>
              <p>
                Przeżywające kolonie S(i, t) w komórce o powierzchni lądowej A_land = A_cell * f_land produkują oczekiwaną
                liczbę potencjalnych nowych kolonii (założycielek) ograniczoną bieżącym zagęszczeniem N(i, t):
              </p>
              <div className="formula-box">
                F(i, t) = R_0 * S(i, t) / (1 + N(i, t) / (b * A_land(i, t)))
              </div>

              <h3>Etap 4: Trójpoziomowa dyspersja Monte Carlo i bariera górska</h3>
              <p>
                Z każdej aktywnej komórki źródłowej wykonywanych jest M niezależnych losowych prób przemieszczenia
                (domyślnie M = 1200 w symulacji, M = 400 w kalibracji GP). Każda zaakceptowana próba przekazuje do
                komórki docelowej j ułamek F(i, t) / M. Kierunek lotu theta losowany jest jednorodnie z [0, 2*pi).
              </p>
              <ul>
                <li>
                  <strong>Daleki transport antropogeniczny (p_long, domyślnie 0.006):</strong> dystans z dodatnio
                  obciętego rozkładu normalnego N_+(300 km, 60²). Omija bariery górskie (G = 1), wymaga zaludnienia w
                  celu L(j, t) &gt; 0, a prawdopodobieństwo akceptacji wynosi f_land(j, t).
                </li>
                <li>
                  <strong>Transport drogowy / samochodowy (p_car, domyślnie 0.020):</strong> dystans z N_+(150 km, 40²).
                  Podobnie omija grzbiety górskie, wymaga L(j, t) &gt; 0 i ma akceptację f_land(j, t).
                </li>
                <li>
                  <strong>Naturalny lot królowej (1 - p_car - p_long):</strong> dystans z rozkładu Rayleigha o średniej
                  d_sr = 55 km (sigma_R = d_sr * sqrt(2 / pi)). Wzdłuż odcinka łączącego źródło z celem (próbkowanego w
                  max(|dx|, |dy|, 1) krokach) wyznaczany jest najwyższy punkt grzbietu z_ridge. Przelot przez dowolną
                  komórkę nieaktywną jest odrzucany (akceptacja 0). Dla przewyższenia delta_z = max(0, z_ridge -
                  max(z_i, z_j)) przepuszczalność wynosi G = g_z^(delta_z / 1000), a akceptacja to G * f_land(j, t).
                </li>
              </ul>
              <div className="formula-box">
                sigma_R = d_sr * sqrt(2 / pi),   d = sigma_R * sqrt(-2 * ln(1 - u)),   u ~ U(0, 1)
                <br />
                x_j = round(x_i + d * cos(theta) / 10),   y_j = round(y_i + d * sin(theta) / 10)
                <br />
                G(i -&gt; j) = g_z ^ (max(0, z_ridge - max(z_i, z_j)) / 1000)
                <br />
                U(j, t) = suma po zaakceptowanych próbach [ F(i, t) / M ]
              </div>
              <p>
                Jeśli suma prawdopodobieństw transportu p_car + p_long przekracza 1, oba prawdopodobieństwa są
                proporcjonalnie normalizowane do sumy 1. Próba lądująca poza siatką, na wodzie lub poza aktywną maską
                jest odrzucana i nie przenosi kolonii na inne komórki (traci się ją w dyspersji).
              </p>

              <h3>Etap 5: Przydatność siedliska i mnożnik klimatyczny</h3>
              <p>
                Udziały 5 klas pokrycia normalizowane są do 1, a przydatność siedliskowa H(j, t) to ważona średnia po
                klasach lądowych (miasta znormalizowane do w_city = 1.0, woda w_water = 0.0). Mnożnik klimatyczny bazuje
                na 7 wskaźnikach bioklimatycznych względem stałej średniej referencyjnej Francji z lat 2004..2013
                (BIO_ref,m) i podlega miękkiemu sufitowi saturacji Michaelisa-Menten C_max = 2.0 (zachowującemu C(1) = 1
                oraz asymptotę C_max):
              </p>
              <div className="formula-box">
                H(j, t) = (w_city*u_city + w_agri*u_agri + w_forest*u_forest + w_other*u_other) / f_land(j, t)
                <br />
                C_raw(j, t) = prod_(m=1..7) k_m ^ ((BIO_m(j, t) - BIO_ref,m) / delta_m)
                <br />
                C(j, t) = (C_max * C_raw(j, t)) / ((C_max - 1) + C_raw(j, t))
              </div>
              <p>
                Dla zmiennej nieaktywnej (k_m = 1) jej czynnik w iloczynie wynosi dokładnie 1. Funkcja saturacji C(j, t)
                spełnia własności C(0) = 0, C(1) = 1 (nie zniekształca warunków referencyjnych Francji 2004..2013) oraz
                dąży asymptotycznie do C_max = 2.0, co zapobiega nierealistycznej ekstrapolacji w najcieplejszych
                regionach Europy oraz pod koniec prognozy 2035.
              </p>

              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Zmienna BIO</th>
                    <th>Definicja</th>
                    <th>Dzielnik skali delta_m</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td><strong>BIO1</strong></td><td>Średnia roczna temperatura powietrza (°C)</td><td>1.0 (°C)</td></tr>
                  <tr><td><strong>BIO3</strong></td><td>Izotermiczność: (BIO2 / BIO7) * 100 (%)</td><td>10.0 (p.p.)</td></tr>
                  <tr><td><strong>BIO4</strong></td><td>Sezonowość temperatury: 100 * SD temperatur miesięcznych</td><td>100.0</td></tr>
                  <tr><td><strong>BIO10</strong></td><td>Średnia temperatura najcieplejszego kwartału (°C)</td><td>1.0 (°C)</td></tr>
                  <tr><td><strong>BIO12</strong></td><td>Roczna suma opadów (mm)</td><td>100.0 (mm)</td></tr>
                  <tr><td><strong>BIO15</strong></td><td>Sezonowość opadów (współczynnik zmienności, %)</td><td>10.0 (p.p.)</td></tr>
                  <tr><td><strong>BIO17</strong></td><td>Suma opadów najsuchszego kwartału (mm)</td><td>50.0 (mm)</td></tr>
                </tbody>
              </table>

              <h3>Etap 6: Pojemność siedliska K i uśrednione losowanie Poissona</h3>
              <p>
                Surowa średnia napływu po uwzględnieniu klimatu i siedliska podlega nasyceniu pojemnością środowiska
                K(j, t) po stronie docelowej (K_max = 0.18 kolonii/km², czyli maks. 18 kolonii w idealnej komórce
                100 km²). Liczba kolonii w kolejnym roku wyznaczana jest przez uśrednienie n_draws = 10 niezależnych
                losowań Poissona (algorytm Knutha dla lambda &lt; 30 oraz algorytm Hörmanna PTRD dla lambda &gt;= 30) z
                nieobciążonym stochastycznym zaokrągleniem części ułamkowej:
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
                Procedura ta zachowuje nieobciążoną wartość oczekiwaną E[N(j, t+1)] = lambda(j, t+1), a jednocześnie
                zmniejsza szum demograficzny w gęsto zasiedlonych kratkach bez tłumienia losowego wymierania na obrzeżach
                frontu. Deterministyczny generator losowy silnika C11 wykorzystuje algorytm xoshiro256** inicjalizowany
                przez splitmix64(seed), gwarantując pełną powtarzalność przebiegów dla tego samego ziarna.
              </p>
            </section>

            <section className="docs-card">
              <h2>4. Założenia, uproszczenia i ograniczenia modelu</h2>
              <ul>
                <li>
                  <strong>Średnie środowiskowe w skali 10 x 10 km:</strong> klimat, pokrycie i wysokość są uśrednione dla
                  kwadratu 100 km². W górach średnia wysokość komórki może maskować cieplejsze doliny stanowiące lokalne
                  korytarze migracyjne.
                </li>
                <li>
                  <strong>Izotropowy transport antropogeniczny:</strong> skoki transportowe (150 km i 300 km) nie używają
                  wektorowej mapy autostrad ani rzek; wymagają jedynie niezerowego zaludnienia w komórce docelowej.
                </li>
                <li>
                  <strong>Wspólny harmonogram kontroli a(t):</strong> dla całej Europy przyjęto jednolitą krzywą
                  skuteczności likwidacji wykrytych gniazd, podczas gdy rzeczywista polityka zwalczania różni się między
                  krajami.
                </li>
                <li>
                  <strong>Wykrywalność zależna wyłącznie od ludności:</strong> funkcja L / (6366 + L) nie różnicuje
                  krajów pod względem aktywności nauki obywatelskiej, kampanii informacyjnych czy gęstości pasiek.
                </li>
                <li>
                  <strong>Horyzont danych środowiskowych po 2026 roku:</strong> w latach prognozy 2027..2035 zmieniają
                  się co roku wyłącznie warstwy klimatu (CMIP6 SSP2-4.5), natomiast mapy pokrycia terenu i ludności
                  utrzymywane są na poziomie roku 2026.
                </li>
              </ul>
            </section>
          </>
        )}

        {subtab === 'params' && (
          <>
            <section className="docs-card">
              <h2>1. Parametry kalibrowane (geny GP) i wartości domyślne Default</h2>
              <p>
                W zestawie domyślnym <b>Default</b> aktywne są 4 z 7 zmiennych klimatycznych (BIO1, BIO10, BIO15, BIO17),
                co odpowiada preferencji gatunku dla wyższych temperatur (BIO1, BIO10 &gt; 1), wilgotniejszych okresów
                suchych (BIO17 &gt; 1) oraz mniejszej sezonowości opadów (BIO15 &lt; 1).
              </p>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Parametr</th>
                    <th>Zakres w GP</th>
                    <th>Wartość Default</th>
                    <th>Rola w modelu</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td><strong>R0</strong></td><td>[1.5, 10.0]</td><td>8.1038</td><td>Bazowe tempo produkcji nowych kolonii</td></tr>
                  <tr><td><strong>b</strong></td><td>[0.005, 0.25]</td><td>0.00728</td><td>Skala konkurencji zagęszczeniowej u źródła (kol./km²)</td></tr>
                  <tr><td><strong>terrain_gz_per_1000m</strong></td><td>[0.01, 0.80]</td><td>0.0437</td><td>Przepuszczalność grzbietu górskiego na 1000 m przewyższenia</td></tr>
                  <tr><td><strong>climate_k.BIO1</strong></td><td>[0.5, 2.2]</td><td>1.7876 (aktywna)</td><td>Wpływ średniej rocznej temperatury (na 1 °C)</td></tr>
                  <tr><td><strong>climate_k.BIO3</strong></td><td>[0.5, 2.0]</td><td>1.0000 (wyłączona)</td><td>Wpływ izotermiczności (na 10 p.p.)</td></tr>
                  <tr><td><strong>climate_k.BIO4</strong></td><td>[0.5, 2.0]</td><td>1.0000 (wyłączona)</td><td>Wpływ sezonowości temperatury (na 100)</td></tr>
                  <tr><td><strong>climate_k.BIO10</strong></td><td>[0.5, 2.2]</td><td>2.0382 (aktywna)</td><td>Wpływ temp. najcieplejszego kwartału (na 1 °C)</td></tr>
                  <tr><td><strong>climate_k.BIO12</strong></td><td>[0.5, 2.0]</td><td>1.0000 (wyłączona)</td><td>Wpływ rocznej sumy opadów (na 100 mm)</td></tr>
                  <tr><td><strong>climate_k.BIO15</strong></td><td>[0.5, 2.0]</td><td>0.6725 (aktywna)</td><td>Wpływ sezonowości opadów (na 10 p.p.)</td></tr>
                  <tr><td><strong>climate_k.BIO17</strong></td><td>[0.5, 2.2]</td><td>1.7181 (aktywna)</td><td>Wpływ opadów najsuchszego kwartału (na 50 mm)</td></tr>
                  <tr><td><strong>cover_weights.agriculture</strong></td><td>[0.2, 1.0]</td><td>0.9691</td><td>Przydatność terenów rolniczych (względem city = 1.0)</td></tr>
                  <tr><td><strong>cover_weights.forest</strong></td><td>[0.05, 1.0]</td><td>0.7741</td><td>Przydatność lasów</td></tr>
                  <tr><td><strong>cover_weights.other</strong></td><td>[0.0, 0.8]</td><td>0.2991</td><td>Przydatność pozostałych terenów lądowych</td></tr>
                  <tr><td><strong>car_dispersal.probability</strong></td><td>[0.001, 0.03]</td><td>0.0200</td><td>Udział transportu średniodystansowego (~150 km)</td></tr>
                  <tr><td><strong>long_dispersal.probability</strong></td><td>[0.0, 0.01]</td><td>0.0060</td><td>Udział dalekich przerzutów transportowych (~300 km)</td></tr>
                </tbody>
              </table>

              <h3>Stałe biologiczne, scenariuszowe i numeryczne</h3>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Parametr</th>
                    <th>Wartość domyślna</th>
                    <th>Znaczenie</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td><strong>mean_dispersal_km</strong></td><td>55.0 km</td><td>Średnia odległość naturalnego lotu królowej (rozkład Rayleigha)</td></tr>
                  <tr><td><strong>car_dispersal (mean / std)</strong></td><td>150 km / 40 km</td><td>Rozkład odległości skoków transportowych wzdłuż sieci dróg</td></tr>
                  <tr><td><strong>long_dispersal (mean / std)</strong></td><td>300 km / 60 km</td><td>Rozkład odległości rzadkich dalekich przerzutów towarowych</td></tr>
                  <tr><td><strong>climate_cap (C_max)</strong></td><td>2.0</td><td>Górny sufit mnożnika klimatycznego</td></tr>
                  <tr><td><strong>carrying_capacity_per_km2</strong></td><td>0.18 kol./km²</td><td>Maksymalne docelowe zagęszczenie kolonii w optymalnym siedlisku</td></tr>
                  <tr><td><strong>Stała wykrywalności</strong></td><td>6366 osób</td><td>Liczba mieszkańców w komórce dająca 50% szansy wykrycia gniazda</td></tr>
                  <tr><td><strong>Harmonogram usuwania</strong></td><td>2005, 0.02 -&gt; 0.35, tau = 3.0</td><td>Wykładniczy rozwój skuteczności zwalczania wykrytych gniazd</td></tr>
                  <tr><td><strong>colony_draws</strong></td><td>10</td><td>Liczba uśrednianych losowań Poissona w komórce docelowej</td></tr>
                  <tr><td><strong>dispersal_trials_per_source</strong></td><td>1200 (sym.) / 400 (GP)</td><td>Liczba prób Monte Carlo na jedną zajętą komórkę źródłową</td></tr>
                </tbody>
              </table>
            </section>

            <section className="docs-card">
              <h2>2. Weryfikacja empiryczna poza okresem kalibracji (2014..2026)</h2>
              <p>
                Parametry skalibrowano wyłącznie na danych historycznych do roku 2013, a następnie porównano przebieg
                ekspansji z udokumentowanymi datami pojawienia się gatunku w państwach Europy (średni błąd bezwzględny na
                13 krajach: <b>MAE = 1,77 roku</b>) oraz z przedziałami obserwowanymi w pomiarach terenowych.
              </p>
              <p>
                <em>Uwaga metodyczna:</em> poniższa tabela pochodzi z referencyjnej walidacji historycznej (cykl klimatu
                2021..2025 dla lat prognozy, wynik końcowy 78 066 kolonii w 34 państwach). W bieżącej wersji z prognozą
                klimatyczną CMIP6 SSP2-4.5 na lata 2026..2035 domyślny przebieg Default (2004-2035) generuje spójną
                trajektorię (76 227 kolonii w 32 państwach w roku 2035).
              </p>

              <h3>Chronologia dotarcia do państw Europy</h3>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Państwo</th>
                    <th>Rok stwierdzenia w naturze</th>
                    <th>Rok w symulacji (N &gt; 0)</th>
                    <th>Różnica (lata)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td><strong>Francja (FRA)</strong></td><td>2004</td><td>2004</td><td>0</td></tr>
                  <tr><td><strong>Hiszpania (ESP)</strong></td><td>2010</td><td>2008</td><td>-2</td></tr>
                  <tr><td><strong>Portugalia (PRT)</strong></td><td>2011</td><td>2013</td><td>+2</td></tr>
                  <tr><td><strong>Belgia (BEL)</strong></td><td>2011</td><td>2016</td><td>+5</td></tr>
                  <tr><td><strong>Włochy (ITA)</strong></td><td>2012 (gniazda 2013)</td><td>2013</td><td>0 (gniazda)</td></tr>
                  <tr><td><strong>Niemcy (DEU)</strong></td><td>2014</td><td>2016</td><td>+2</td></tr>
                  <tr><td><strong>Wielka Brytania (GBR)</strong></td><td>2016</td><td>2017</td><td>+1</td></tr>
                  <tr><td><strong>Holandia (NLD)</strong></td><td>2017</td><td>2017</td><td>0</td></tr>
                  <tr><td><strong>Szwajcaria (CHE)</strong></td><td>2017</td><td>2015</td><td>-2</td></tr>
                  <tr><td><strong>Czechy (CZE)</strong></td><td>2023</td><td>2025</td><td>+2</td></tr>
                  <tr><td><strong>Węgry (HUN)</strong></td><td>2023</td><td>2024</td><td>+1</td></tr>
                  <tr><td><strong>Austria (AUT)</strong></td><td>2024</td><td>2021</td><td>-3</td></tr>
                  <tr><td><strong>Słowacja (SVK)</strong></td><td>2024</td><td>2025</td><td>+1</td></tr>
                  <tr><td><strong>Polska (POL)</strong></td><td>2026</td><td>2028</td><td>+2</td></tr>
                </tbody>
              </table>

              <h3>Zgodność parametrów ekologicznych z pomiarami terenowymi</h3>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Wielkość mierzona</th>
                    <th>Przedział z obserwacji terenowych</th>
                    <th>Wynik modelu</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td><strong>Tempo przesuwania frontu</strong></td><td>75..82 km/rok (zakres 75..112)</td><td>72,6 km/rok (p95, 2013..2020)</td></tr>
                  <tr><td><strong>Wykrywalność aktywnych gniazd (Y / N)</strong></td><td>21,2%..58,0% (średnio 37,4%)</td><td>38,8%..44,2% (FR) / 36,3%..40,8% (EU)</td></tr>
                  <tr><td><strong>Skala dalekich przeskoków transportowych</strong></td><td>140..270 km od frontu</td><td>130..227 km (mediana..p95)</td></tr>
                  <tr><td><strong>Zagęszczenie wykrytych gniazd</strong></td><td>ok. 0,06 gniazda/km²</td><td>0,04..0,07 gniazda/km²</td></tr>
                </tbody>
              </table>
            </section>
          </>
        )}

        {subtab === 'genetic' && (
          <>
            <section className="docs-card">
              <h2>1. Przestrzeń poszukiwań i operatory ewolucyjne</h2>
              <p>
                Osobnik algorytmu genetycznego koduje <b>15 parametrów ciągłych</b> oraz <b>7 binarnych masek (0/1)</b>{' '}
                sterujących aktywacją poszczególnych zmiennych bioklimatycznych (wyłączona zmienna przyjmuje neutralne
                k = 1.0):
              </p>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Grupa</th>
                    <th>Parametry</th>
                    <th>Rola</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Demografia i teren (3)</strong></td>
                    <td>R0, b, terrain_gz_per_1000m</td>
                    <td>Tempo rozrodu, skala konkurencji, przepuszczalność gór</td>
                  </tr>
                  <tr>
                    <td><strong>Klimat (7 + 7 masek)</strong></td>
                    <td>BIO1, BIO3, BIO4, BIO10, BIO12, BIO15, BIO17</td>
                    <td>Temperatura roczna i lata, sezonowość, opady roczne i najsuchszego kwartału</td>
                  </tr>
                  <tr>
                    <td><strong>Pokrycie terenu (3)</strong></td>
                    <td>agriculture, forest, other</td>
                    <td>Wagi siedliskowe względem miast (1.0) i wody (0.0)</td>
                  </tr>
                  <tr>
                    <td><strong>Dyspersja ludzka (2)</strong></td>
                    <td>car_dispersal.probability, long_dispersal.probability</td>
                    <td>Prawdopodobieństwa skoków transportowych 150 km i 300 km</td>
                  </tr>
                </tbody>
              </table>
              <p style={{ marginTop: 12 }}>
                Ewolucja wykorzystuje selekcję turniejową (k = 3), elitaryzm (kopiowanie najlepszych osobników bez zmian),
                krzyżowanie liniowe z rozszerzeniem zakresu (alpha z [-0.15, 1.15]), mutację Gaussa skalowaną szerokością
                dziedziny genu oraz losowe przełączanie masek bitowych. Kandydaci przekraczający progi bramki
                bezpieczeństwa (domyślnie 50 000 kolonii, 2 500 zajętych komórek lub 8 000 wykrytych gniazd we Francji) są
                natychmiast przerywani w trakcie symulacji.
              </p>
            </section>

            <section className="docs-card">
              <h2>2. Pięcioskładowa funkcja oceny (RangeSpatialFitness)</h2>
              <p>
                Kalibracja oceniana jest wyłącznie na historycznym oknie <b>2005..2013</b>. Aby nie mieszać zgłoszeń
                gniazd z obserwacjami pojedynczych osobników, ocena rozdziela dwa porównania: teren Francji (75% wagi,
                wykryte kolonie Y vs baza gniazd GBIF) oraz całą Europę (25% wagi, wyłącznie zasięg przestrzenny N &gt; 0
                vs współrzędne obserwacji GBIF bez liczenia liczby rekordów).
              </p>
              <div className="formula-box">
                S(a, b)  = 1  (gdy a + b = 0),   w przeciwnym razie  1 - |a - b| / (a + b)
                <br />
                BC(u, v) = 1 - sum_k |u_k - v_k| / sum_k (u_k + v_k)
              </div>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Składowa</th>
                    <th>Waga</th>
                    <th>Definicja matematyczna</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>1. Zasięg przestrzenny</strong></td>
                    <td>25%</td>
                    <td>
                      Cała Europa (N &gt; 0 vs obserwacje GBIF). Średnia trzech podmiar względem ogniska (275, 328) dla
                      kwantyla q = 0.95: zasięg radialny S(R_p95), 8-sektorowy zasięg kierunkowy co 45° BC(v_8) oraz
                      rozpiętość międzykwantylowa (2.5%..97.5%) w osiach Wschód-Zachód i Północ-Południe.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>2. Wzorzec gęstości</strong></td>
                    <td>25%</td>
                    <td>
                      Francja (Y &gt; 0 vs gniazda GBIF). Średnia z BC dla lokalnego udziału zajętych komórek w oknach
                      kwadratowych r = 2 (50 x 50 km) i r = 5 (110 x 110 km), znormalizowanych powierzchnią lądową okna.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>3. Rozproszenie chmury</strong></td>
                    <td>20%</td>
                    <td>
                      Francja. Średnia z S(fill) i S(spread), gdzie fill to średnie wypełnienie 8-elementowego sąsiedztwa
                      Moore&apos;a (3 x 3), a spread to odległość standardowa (RMS od środka ciężkości chmury).
                    </td>
                  </tr>
                  <tr>
                    <td><strong>4. Zajęte komórki</strong></td>
                    <td>10%</td>
                    <td>Francja. S(liczba zajętych komórek Y &gt; 0 w modelu, liczba komórek w bazie gniazd GBIF).</td>
                  </tr>
                  <tr>
                    <td><strong>5. Liczebność gniazd</strong></td>
                    <td>20%</td>
                    <td>
                      Francja. Średnia z S(łączna suma Y, łączna suma gniazd) oraz BC średniego zagęszczenia regionalnego
                      w oknie r = 5 (110 x 110 km, podzielonego przez powierzchnię lądową okna).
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
              <h2>1. Architektura komponentów</h2>
              <div className="docs-grid-2">
                <div className="docs-mini-card">
                  <h4>Natywny silnik obliczeniowy (C11)</h4>
                  <p>
                    Wszystkie pętle numeryczne (generator xoshiro256**, dyspersja Monte Carlo, analiza wysokościowa trasy,
                    próbnik Poissona Knutha/PTRD oraz prymitywy funkcji fitness) skompilowano do biblioteki współdzielonej{' '}
                    <code>libvespa_engine.so</code> wywoływanej z Pythona przez <code>ctypes</code> bez kopiowania
                    tablic.
                  </p>
                </div>
                <div className="docs-mini-card">
                  <h4>Backend REST i symulacje w tle (FastAPI)</h4>
                  <p>
                    Serwis API działa w kontenerze Docker, udostępnia warstwy środowiskowe z bazy czystej oraz zarządza
                    kolejką symulacji w puli wątków (wywołania C zwalniają GIL). Postęp i klatki roczne zapisywane są na
                    bieżąco do bazy wyników.
                  </p>
                </div>
                <div className="docs-mini-card">
                  <h4>Frontend prezentacyjny (React + TypeScript)</h4>
                  <p>
                    Warstwa UI nie wykonuje obliczeń modelu. Renderuje mapy na Canvas 2D z dekodowanych warstw binarnych,
                    odpytuje status zadań w tle, rysuje wykresy SVG i obsługuje eksport CSV, JSON, SVG oraz PNG.
                  </p>
                </div>
                <div className="docs-mini-card">
                  <h4>Kalibracja genetyczna (Streamlit + CLI)</h4>
                  <p>
                    Moduł <code>genetic/</code> można uruchamiać zarówno bezpośrednio z nowej karty przeglądarki
                    (przycisk w panelu symulacji), jak i natywnie z wiersza poleceń poza Dockerem. Wyniki trafiają do{' '}
                    <code>genetic/runs/</code>, a zatwierdzone zestawy do wspólnej bazy wyników.
                  </p>
                </div>
              </div>
            </section>

            <section className="docs-card">
              <h2>2. Dwie bazy danych SQLite i źródła danych</h2>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Baza / Tabela</th>
                    <th>Zawartość i format</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>vespa_environment.sqlite</strong> (tylko odczyt)</td>
                    <td>
                      <code>grid_meta</code> (geometria EPSG:3035), <code>grid_layers</code> (pokrycie terenu,
                      ludność, wysokość DEM, zagęszczenie uli <em>Apis mellifera</em> 2004..2025, maski państw jako
                      skompresowane BLOB float32/uint8 + zlib),{' '}
                      <code>countries</code> (57 kodów ISO3), <code>observations</code> (gniazda FR + wystąpienia
                      GBIF dla całej Europy), <code>provenance</code>.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>vespa_climate.sqlite</strong> (tylko odczyt)</td>
                    <td>
                      <code>grid_layers</code> dla 7 aktywnych zmiennych bioklimatycznych modelu (<code>BIO1</code>,{' '}
                      <code>BIO3</code>, <code>BIO4</code>, <code>BIO10</code>, <code>BIO12</code>, <code>BIO15</code>,{' '}
                      <code>BIO17</code>) w latach 2004..2035 (E-OBS + CMIP6 SSP2-4.5).
                    </td>
                  </tr>
                  <tr>
                    <td><strong>vespa_climate_extra.sqlite</strong> (tylko odczyt)</td>
                    <td>
                      <code>grid_layers</code> dla pozostałych 12 archiwalnych zmiennych bioklimatycznych E-OBS w
                      latach 2004..2025.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>vespa_results.sqlite</strong> (odczyt/zapis)</td>
                    <td>
                      <code>parameter_sets</code> (wyhodowane i domyślne parametry z flagą dopuszczenia do symulacji),{' '}
                      <code>simulations</code> (status, postęp %, bieżący rok, podsumowanie),{' '}
                      <code>simulation_frames</code> (rzadkie komórki N/Y spakowane zlib),{' '}
                      <code>simulation_country_stats</code> (zestawienia roczne per państwo).
                    </td>
                  </tr>
                </tbody>
              </table>

              <h3>Warstwy danych wejściowych i ich rola w modelu</h3>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Kategoria</th>
                    <th>Zakres lat</th>
                    <th>Źródło i rola w modelu</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Klimat historyczny</strong></td>
                    <td>2004..2025</td>
                    <td>E-OBS v33.0e: dzienne serie temperatury i opadów przeliczone na wskaźniki BIO1..BIO19 (model używa 7 wybranych zmiennych BIO).</td>
                  </tr>
                  <tr>
                    <td><strong>Klimat prognostyczny</strong></td>
                    <td>2026..2035</td>
                    <td>NEX-GDDP-CMIP6 (scenariusz umiarkowanych emisji SSP2-4.5): coroczne 7 zmiennych bioklimatycznych na okres prognozy.</td>
                  </tr>
                  <tr>
                    <td><strong>Pokrycie terenu</strong></td>
                    <td>2004..2026</td>
                    <td>Copernicus CORINE Land Cover zagregowane do 5 klas: city, agriculture, forest, water, other. Dla lat 2027..2035 utrzymywany jest stan z roku 2026.</td>
                  </tr>
                  <tr>
                    <td><strong>Populacja ludzka</strong></td>
                    <td>2004..2026</td>
                    <td>WorldPop (58 państw): suma liczby mieszkańców L w komórce 10 x 10 km, sterująca wykrywalnością gniazd i lądowaniem skoków transportowych. Dla lat 2027..2035 utrzymywany jest stan z roku 2026.</td>
                  </tr>
                  <tr>
                    <td><strong>Wysokość terenu</strong></td>
                    <td>statyczna</td>
                    <td>Copernicus DEM Europe zagregowany do 10 km: średnia wysokość z (m n.p.m.) do wyznaczania barier górskich w locie naturalnym.</td>
                  </tr>
                  <tr>
                    <td><strong>Maski państw</strong></td>
                    <td>statyczna</td>
                    <td>57 państw europejskich do agregacji statystyk krajowych oraz definicji maski Francji (FRA) w kalibracji.</td>
                  </tr>
                  <tr>
                    <td><strong>Obserwacje GBIF (gniazda FR)</strong></td>
                    <td>2004..2021</td>
                    <td>Potwierdzone gniazda we Francji, służące do kalibracji wzorca gęstości, rozproszenia, liczby zajętych komórek i liczebności wykrytych kolonii Y.</td>
                  </tr>
                  <tr>
                    <td><strong>Obserwacje GBIF (osobniki EU)</strong></td>
                    <td>2004..2025</td>
                    <td>Zgłoszenia pojedynczych osobników w całej Europie, służące do kalibracji i weryfikacji przestrzennego zasięgu frontu ekspansji.</td>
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
