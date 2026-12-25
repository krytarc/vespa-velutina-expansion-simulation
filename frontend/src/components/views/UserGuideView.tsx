import React, { useState } from 'react';
import { useI18n } from '../../i18n/I18nContext';
import { UserGuideEn } from './UserGuideEn';

export const UserGuideView: React.FC = () => {
  const { lang } = useI18n();
  const [subtab, setSubtab] = useState<'simulator' | 'gp'>('simulator');

  if (lang === 'en') {
    return <UserGuideEn />;
  }

  return (
    <main className="docs-page">
      <div className="docs-container">
        <section className="docs-hero">
          <p className="docs-eyebrow">Instrukcja obsługi</p>
          <h1>Przewodnik użytkownika</h1>
          <p>
            Aplikacja pozwala symulować i analizować rozprzestrzenianie się inwazyjnego szerszenia żółtonogiego (Vespa
            velutina nigrithorax) w Europie na siatce 10 x 10 km od introdukcji we Francji w 2004 roku aż po prognozę
            do 2035 roku. Poniżej znajdziesz dokładny opis całego interfejsu, konkretne scenariusze pracy oraz instrukcję
            kalibracji parametrów metodą programowania genetycznego.
          </p>
        </section>

        <div className="docs-subtabs">
          <button
            type="button"
            className={`docs-subtab ${subtab === 'simulator' ? 'active' : ''}`}
            onClick={() => setSubtab('simulator')}
          >
            Obsługa symulatora
          </button>
          <button
            type="button"
            className={`docs-subtab ${subtab === 'gp' ? 'active' : ''}`}
            onClick={() => setSubtab('gp')}
          >
            Programowanie genetyczne i statystyki
          </button>
        </div>

        {subtab === 'simulator' && (
          <>
            <section className="docs-card">
              <h2>1. Układ ekranu: gdzie co się znajduje</h2>
              <p>Po otwarciu aplikacji ekran symulatora dzieli się na pięć głównych stref:</p>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Strefa</th>
                    <th>Położenie</th>
                    <th>Do czego służy</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Górny pasek nawigacji</strong></td>
                    <td>Góra ekranu</td>
                    <td>
                      Przełącza widok między zakładkami <b>Symulator</b>, <b>Przewodnik</b> i <b>Dokumentacja
                      techniczna</b>. Po prawej stronie znajdziesz przycisk z nazwą aktualnie wyświetlanej symulacji
                      (otwiera boczny panel zarządzania symulacjami i kalibracją) oraz przełącznik <b>Tryb jasny /
                      Tryb ciemny</b>.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Pasek narzędzi mapy</strong></td>
                    <td>Bezpośrednio nad mapą</td>
                    <td>
                      Przełącza układ między <b>1 mapą</b> a <b>2 mapami</b> (widok porównawczy obok siebie), steruje
                      powiększeniem (<b>-</b>, <b>+</b>, <b>Reset</b>) oraz pozwala ukryć lub pokazać prawy panel
                      statystyk, aby powiększyć samą mapę.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Obszar mapy (Mapa A / Mapa B)</strong></td>
                    <td>Lewa i centralna część</td>
                    <td>
                      Wyświetla mapę Europy z warstwami kolonii symulowanych, obserwacji GBIF i pokrycia terenu. Każda
                      mapa ma własny pasek kontrolek nad płótnem, dzięki czemu w trybie 2 map można niezależnie dobierać
                      warstwy.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Odtwarzacz osi czasu</strong></td>
                    <td>Dół pod mapą</td>
                    <td>
                      Przycisk <b>Odtwórz / Pauza</b> uruchamia animację rok po roku. Suwak pozwala ręcznie przejść do
                      dowolnego roku w zakresie wybranej symulacji, a lista prędkości (<b>Wolno</b>, <b>Normalnie</b>,{' '}
                      <b>Szybko</b>, <b>Bardzo szybko</b>) reguluje tempo animacji.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Prawy panel statystyk</strong></td>
                    <td>Prawa strona ekranu</td>
                    <td>
                      Zawiera trzy zakładki: <b>Przegląd</b> (wskaźniki i wykresy dla całej Europy), <b>Państwa</b>{' '}
                      (porównanie wybranych krajów i tabela roczna) oraz <b>Dane komórki</b> (szczegółowa inspekcja
                      jednego kwadratu 10 x 10 km klikniętego na mapie).
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="docs-card">
              <h2>2. Pierwsze kroki: trzy najczęstsze scenariusze pracy</h2>

              <h3>Scenariusz A: Uruchomienie nowej symulacji i praca w tle</h3>
              <ol>
                <li>
                  Kliknij przycisk z nazwą aktywnej symulacji w prawym górnym rogu ekranu (obok przycisku motywu).
                  Wysunie się panel <b>Symulacje i kalibracja</b>.
                </li>
                <li>
                  Kliknij <b>+ Nowa symulacja</b>. Otworzy się okno konfiguracji przebiegu.
                </li>
                <li>
                  Wybierz <b>Zestaw parametrów</b> (domyślnie dostępny jest zestaw <b>Default</b>; własne zestawy
                  pojawiają się tu po zatwierdzeniu ich w panelu kalibracji GP), wpisz własną nazwę i ustaw zakres lat
                  (dozwolony przedział to <b>2004..2035</b>).
                </li>
                <li>
                  Opcjonalnie zmień <b>Seed</b> (ziarno generatora liczb losowych: inne ziarno daje inną realizację
                  losową przy tych samych parametrach), <b>Próby dyspersji</b> (dokładność próbkowania lotów) lub punkt
                  startowy <b>Start X / Start Y</b> (domyślnie <b>275, 328</b>, czyli departament Lot-et-Garonne we
                  Francji).
                </li>
                <li>
                  Kliknij <b>Uruchom w tle</b>. Symulacja trafi do sekcji <b>Liczone w tle</b> z paskiem postępu i
                  bieżącym rokiem obliczeń. Możesz zamknąć panel i w tym czasie oglądać inną gotową symulację. Liczba
                  aktywnych zadań jest widoczna jako plakietka (np. <b>1 w tle</b>) na górnym pasku.
                </li>
                <li>
                  Po zakończeniu symulacja przeniesie się do sekcji <b>Gotowe symulacje</b>. Kliknij ją na liście, aby
                  wczytać jej mapę i statystyki na ekran.
                </li>
              </ol>

              <h3>Scenariusz B: Porównanie symulacji z obserwacjami GBIF w trybie 2 map</h3>
              <ol>
                <li>
                  Na pasku narzędzi nad mapą kliknij <b>2 mapy</b>. Ekran podzieli się na <b>Mapę A</b> i <b>Mapę B</b>{' '}
                  o zsynchronizowanym powiększeniu, przesunięciu i roku.
                </li>
                <li>
                  Na <b>Mapie A</b> ustaw tryb <b>Y</b> (wykryte kolonie), zostaw włączone <b>Symulacja</b> i{' '}
                  <b>GBIF gniazda</b>, a wyłącz <b>GBIF osobniki</b>.
                </li>
                <li>
                  Na <b>Mapie B</b> ustaw tryb <b>N</b> (wszystkie kolonie) i wybierz z listy filtr terenu, np.{' '}
                  <b>Lasy</b> lub <b>Wysokość n.p.m.</b>, a następnie wyreguluj jego intensywność suwakiem po prawej.
                </li>
                <li>
                  Przesuń oś czasu np. na rok <b>2015</b> albo <b>2020</b> i przybliż kółkiem myszy zachodnią Europę
                  (Francja, Hiszpania, Belgia, Włochy), aby ocenić zgodność frontu ekspansji z ukształtowaniem terenu i
                  danymi terenowymi.
                </li>
              </ol>

              <h3>Scenariusz C: Sprawdzenie konkretnego miejsca (komórki 10 x 10 km) i pobranie danych</h3>
              <ol>
                <li>
                  Przybliż mapę kółkiem myszy w interesujący region (przeciąganie lewym przyciskiem myszy przesuwa
                  widok).
                </li>
                <li>
                  Kliknij pojedynczy punkt na mapie bez przeciągania. Wybrany kwadrat zostanie obrysowany białą (w trybie
                  ciemnym) lub ciemną (w trybie jasnym) ramką, a prawy panel automatycznie przełączy się na zakładkę{' '}
                  <b>Dane komórki</b>.
                </li>
                <li>
                  Odczytaj państwo, wysokość n.p.m., populację ludzką, udział pokrycia terenu (miasta, rolnictwo, lasy,
                  wody, inne) oraz wykres liczby kolonii <b>N</b>, wykrytych <b>Y</b> i zgłoszeń GBIF w kolejnych
                  latach.
                </li>
                <li>
                  Kliknij <b>Pobierz statystyki</b> w nagłówku prawego panelu, wybierz zakres <b>Komórka</b>, zaznacz
                  interesujące kolumny (w tym dane środowiskowe i GBIF) oraz format <b>CSV</b> lub <b>JSON</b>.
                </li>
              </ol>
            </section>

            <section className="docs-card">
              <h2>3. Wszystkie kontrolki mapy i znaczenie warstw</h2>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Element</th>
                    <th>Działanie i interpretacja</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Przełącznik Y / N</strong></td>
                    <td>
                      <b>N (wszystkie kolonie)</b> pokazuje rzeczywistą liczbę aktywnych gniazd w modelu, także tych
                      ukrytych na terenach słabo zaludnionych. <b>Y (wykryte kolonie)</b> pokazuje podzbiór gniazd
                      zaobserwowanych przez ludzi (szansa wykrycia rośnie wraz z liczbą mieszkańców w komórce). Do
                      porównań z danymi GBIF zalecany jest tryb <b>Y</b>.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Symulacja (pomarańczowe punkty)</strong></td>
                    <td>
                      Komórki 10 x 10 km, w których w wybranym roku istnieje co najmniej jedna kolonia (N lub Y zależnie
                      od wybranego trybu).
                    </td>
                  </tr>
                  <tr>
                    <td><strong>GBIF gniazda (niebieskie punkty)</strong></td>
                    <td>
                      Rzeczywiste potwierdzone gniazda szerszenia z bazy GBIF na terenie Francji. Dane obejmują lata{' '}
                      <b>2004..2021</b>. W latach 2022..2035 na mapie pojawia się komunikat o braku danych dla tego roku.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>GBIF osobniki (żółte punkty)</strong></td>
                    <td>
                      Rzeczywiste obserwacje pojedynczych osobników z bazy GBIF dla całej Europy. Dane obejmują lata{' '}
                      <b>2004..2025</b>. Pozwalają śledzić kierunek i zasięg frontu poza Francją (Hiszpania, Portugalia,
                      Belgia, Niemcy, Włochy, Wielka Brytania, Europa Środkowa).
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Filtr terenu + suwak intensywności</strong></td>
                    <td>
                      Pozwala podświetlić na tle mapy wybraną warstwę środowiskową: <b>Teren bazowy</b> (dominujące
                      pokrycie), <b>Lasy</b>, <b>Rolnictwo</b>, <b>Miasta</b>, <b>Wody</b> lub <b>Wysokość n.p.m.</b>{' '}
                      Suwak obok (15%..100%) reguluje siłę podświetlenia filtra.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Nawigacja na mapie</strong></td>
                    <td>
                      Kółko myszy przybliża lub oddala mapę w miejscu kursora (od 1x do 12x). Przytrzymanie lewego
                      przycisku i przesunięcie przesuwa widok. Przycisk <b>Reset</b> na górnym pasku mapy przywraca
                      widok całej Europy.
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="docs-card">
              <h2>4. Parametry okna „Nowa symulacja” i ich limity</h2>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Pole</th>
                    <th>Dozwolony zakres</th>
                    <th>Znaczenie</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Zestaw parametrów</strong></td>
                    <td>Zatwierdzone zestawy</td>
                    <td>
                      Zbiór parametrów biologicznych i środowiskowych używanych przez model. Widoczne są tu tylko zestawy
                      oznaczone jako dozwolone w bazie wyników (startowo <b>Default</b> oraz zestawy zatwierdzone w
                      panelu GP).
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Rok startu / Rok końca</strong></td>
                    <td>2004..2034 oraz 2005..2035 (koniec &gt; start)</td>
                    <td>
                      Zakres ograniczony dostępnością danych klimatycznych w bazie: lata <b>2004..2025</b> korzystają z
                      historycznych pomiarów E-OBS, a lata <b>2026..2035</b> z projekcji klimatycznej CMIP6 SSP2-4.5.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Seed</strong></td>
                    <td>0..2 147 483 647</td>
                    <td>
                      Ziarno generatora losowego. Uruchomienie dwóch symulacji z tymi samymi parametrami i tym samym
                      seedem daje dokładnie identyczny wynik. Zmiana seeda pozwala ocenić zmienność losową ekspansji.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Próby dyspersji</strong></td>
                    <td>50..3000 (domyślnie 1200)</td>
                    <td>
                      Liczba losowych lotów próbkowanych z każdej zajętej komórki źródłowej w jednym roku. Wartości
                      1000..1500 dają bardzo stabilny obraz ekspansji; niższe wartości (np. 300..500) przyspieszają
                      szybkie eksperymenty.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Start X, Start Y</strong></td>
                    <td>0..705 oraz 0..545 (tylko ląd)</td>
                    <td>
                      Indeks komórki startowej na siatce Europy. Domyślne <b>(275, 328)</b> to historyczne ognisko
                      inwazji we Francji. System odrzuca punkty leżące na morzu lub poza aktywną maską lądową. Możesz
                      odczytać współrzędne dowolnego miasta, klikając je wcześniej na mapie i sprawdzając nagłówek w
                      zakładce <b>Dane komórki</b>.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Kolonie startowe</strong></td>
                    <td>1..1000 (domyślnie 1)</td>
                    <td>Liczba aktywnych gniazd umieszczonych w komórce startowej w roku początkowym.</td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="docs-card">
              <h2>5. Prawy panel statystyk, wykresy i eksport plików</h2>
              <div className="docs-grid-2">
                <div className="docs-mini-card">
                  <h4>Zakładka Przegląd</h4>
                  <p>
                    Pokazuje karty liczbowe dla bieżącego roku na osi czasu: łączne kolonie <b>N</b>, wykryte <b>Y</b>,
                    szacowaną liczbę usuniętych gniazd (z aktualnym odsetkiem likwidacji), liczbę zajętych komórek,
                    zasięg frontu <b>p95</b> (km od ogniska) oraz liczbę skolonizowanych państw. Poniżej znajdują się
                    wykresy dynamiki w Europie, porównania z GBIF oraz zasięgu p95.
                  </p>
                </div>
                <div className="docs-mini-card">
                  <h4>Zakładka Państwa</h4>
                  <p>
                    Zawiera wyszukiwarkę krajów po polskich nazwach oraz przyciski szybkiego wyboru (<b>Domyślne 5</b>,{' '}
                    <b>Top 8</b>, <b>Wyczyść</b>). Zaznaczone państwa rysują się na wspólnym wykresie porównawczym, a
                    poniżej wyświetlana jest tabela wszystkich skolonizowanych państw dla aktualnego roku.
                  </p>
                </div>
                <div className="docs-mini-card">
                  <h4>Powiększanie i pobieranie wykresów</h4>
                  <p>
                    W prawym górnym rogu każdej karty wykresu dostępne są trzy przyciski: <b>PNG</b> (pobiera obraz w
                    wysokiej rozdzielczości 2x), <b>SVG</b> (format wektorowy do publikacji i prezentacji) oraz{' '}
                    <b>Powiększ</b> (otwiera wykres w dużym oknie podglądu).
                  </p>
                </div>
                <div className="docs-mini-card">
                  <h4>Eksport dowolnych statystyk (CSV / JSON)</h4>
                  <p>
                    W nagłówku prawego panelu znajduje się jeden przycisk <b>Pobierz statystyki</b>. Pozwala wybrać
                    dowolny zakres (<b>Europa</b>, wybrane lub wszystkie <b>Państwa</b>, albo kliknięta <b>Komórka</b>),
                    przedział lat, konkretne kolumny statystyk do pobrania oraz format (<b>CSV</b> lub <b>JSON</b>).
                    Szerokość panelu bocznego można ręcznie regulować, przeciągając jego lewą krawędź.
                  </p>
                </div>
              </div>
            </section>

            <section className="docs-card">
              <h2>6. Najczęstsze pytania i komunikaty w aplikacji</h2>
              <ul>
                <li>
                  <strong>Dlaczego po 2021 roku pojawia się komunikat o braku danych „GBIF gniazda FR”?</strong>{' '}
                  Zestaw potwierdzonych gniazd we Francji kończy się na roku 2021. Dla późniejszych lat nadal możesz
                  porównywać zasięg z warstwą <b>GBIF osobniki</b> (dostępną do 2025 roku).
                </li>
                <li>
                  <strong>Dlaczego w latach 2027..2035 pojawia się informacja o danych zastępczych z 2026 roku?</strong>{' '}
                  Klimat na lata 2026..2035 pochodzi z prognozy CMIP6 SSP2-4.5 i zmienia się co roku, natomiast mapy
                  pokrycia terenu (CORINE) oraz gęstości zaludnienia (WorldPop) są dostępne do 2026 roku i dla kolejnych
                  lat prognozy utrzymywane są na poziomie z 2026 roku.
                </li>
                <li>
                  <strong>Dlaczego usunięcie symulacji nie działa, gdy jest liczona?</strong> Symulacje w trakcie
                  obliczeń (status <b>W kolejce</b> lub pasek postępu) są zabezpieczone przed usunięciem do chwili
                  zakończenia.
                </li>
                <li>
                  <strong>Dlaczego nowa symulacja ma dokładnie taki sam wynik jak Default?</strong> Jeśli nie zmienisz
                  zestawu parametrów, zakresu lat, punktu startowego ani pola <b>Seed</b>, deterministyczny generator
                  losowy odtworzy dokładnie ten sam przebieg. Zmień np. <b>Seed</b> (na inną liczbę), aby zobaczyć inną
                  realizację losową, albo wybierz zestaw parametrów wyhodowany w panelu kalibracji GP.
                </li>
              </ul>
            </section>
          </>
        )}

        {subtab === 'gp' && (
          <>
            <section className="docs-card">
              <h2>1. Po co kalibrujemy model i jak wygląda cały proces</h2>
              <p>
                Model ekspansji zawiera kilkanaście parametrów biologicznych i środowiskowych (m.in. tempo rozrodu,
                pojemność środowiska, wrażliwość na 7 zmiennych klimatycznych, opór gór oraz prawdopodobieństwo dalekiego
                transportu przez człowieka). Zamiast zgadywać te liczby ręcznie, panel kalibracji uruchamia algorytm
                genetyczny, który przez kolejne pokolenia testuje różne zestawy parametrów na danych historycznych z lat
                2004..2013 i wybiera te, które najlepiej odtwarzają rzeczywistą inwazję.
              </p>
              <h3>Przepływ pracy krok po kroku</h3>
              <ol>
                <li>
                  <strong>Uruchomienie panelu GP:</strong> panel kalibracji działa lokalnie poza Dockerem, aby
                  wykorzystać pełną moc procesora. Otwórz go przyciskiem <b>Panel kalibracji (GP)</b> w wysuwanym panelu
                  symulacji lub wpisz w terminalu projektu komendę:
                  <div className="formula-box">uv run streamlit run genetic/ui/app.py</div>
                </li>
                <li>
                  <strong>Konfiguracja w sekcji „Nowa kalibracja”:</strong> nadaj nazwę przebiegowi, wybierz rozmiar
                  populacji, liczbę pokoleń, liczbę rdzeni CPU oraz wagi oceny. Przed startem możesz też podejrzeć lub
                  zapisać ustawienia jako plik JSON.
                </li>
                <li>
                  <strong>Obserwacja na żywo w sekcji „Przebiegi i podgląd”:</strong> w trakcie hodowli na wykresie
                  pojawiają się krzywe najlepszego, średniego i najsłabszego osobnika oraz składowe dopasowania
                  (Zasięg, Wzorzec, Rozproszenie, Komórki, Liczebność). Wszystkie wyniki zapisują się automatycznie w
                  katalogu <code>genetic/runs/</code>.
                </li>
                <li>
                  <strong>Przekazanie do symulatora:</strong> po zakończeniu hodowli (albo w dowolnym momencie dla
                  zapisanego przebiegu) kliknij <b>Przekaż do symulatora</b>. W sekcji <b>Parametry symulatora</b>{' '}
                  możesz zarządzać listą wszystkich zapisanych zestawów i przełącznikiem <b>Dozwolony w symulatorze</b>{' '}
                  decydować, które zestawy mają być widoczne w oknie <b>+ Nowa symulacja</b>.
                </li>
              </ol>
            </section>

            <section className="docs-card">
              <h2>2. Ustawienia formularza „Nowa kalibracja”</h2>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Parametr konfiguracji</th>
                    <th>Co kontroluje i jak go dobrać</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Populacja</strong></td>
                    <td>
                      Liczba zestawów parametrów (osobników) ocenianych w jednym pokoleniu. Większa populacja (np.
                      24..40) dokładniej przeszukuje przestrzeń rozwiązań, ale trwa dłużej. Do szybkiego testu wystarczy
                      8..12 osobników.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Pokolenia</strong></td>
                    <td>
                      Maksymalna liczba cykli ewolucji (selekcja, krzyżowanie, mutacja). W praktyce 20..40 pokoleń
                      wystarcza, by krzywa dopasowania ustabilizowała się.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Elita</strong></td>
                    <td>
                      Liczba najlepszych osobników kopiowanych bez zmian do następnego pokolenia (zwykle 2..3). Gwarantuje,
                      że najlepsze znalezione rozwiązanie nigdy nie zostanie utracone przez mutację.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Krzyżowanie (p_cross)</strong></td>
                    <td>
                      Prawdopodobieństwo łączenia genów dwojga rodziców (domyślnie ok. 0.70). Pozwala łączyć dobre cechy
                      różnych zestawów parametrów.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Mutacja (p_mut) i Sigma</strong></td>
                    <td>
                      <b>p_mut</b> określa szansę losowej modyfikacji pojedynczego genu, a <b>Sigma</b> wielkość tej
                      zmiany (odchylenie standardowe). Zbyt mała sigma spowalnia ucieczkę z lokalnego optimum, zbyt duża
                      psuje dobre rozwiązania.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Early stop (patience)</strong></td>
                    <td>
                      Jeśli przez zadaną liczbę kolejnych pokoleń najlepszy wynik fitness nie poprawi się, algorytm
                      zakończy pracę wcześniej, oszczędzając czas.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Wątki CPU (workers)</strong></td>
                    <td>
                      Liczba równolegle ocenianych osobników. Ustaw wartość zbliżoną do liczby fizycznych rdzeni
                      procesora (np. 4..8).
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Ziarna replikacji</strong></td>
                    <td>
                      Zestaw seedów, na których oceniany jest każdy kandydat. Możesz przełączyć tryb między{' '}
                      <b>Początkowy seed + ilość</b> (automatycznie generuje kolejne liczby, np. od <code>101</code>) a{' '}
                      <b>Lista ręczna</b> (wartości oddzielone przecinkiem, np. <code>101, 202, 303</code>). Ocena{' '}
                      <code>średnia - 0.5 * odchylenie</code> eliminuje przypadkowo szczęśliwe trafienia.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Próby dyspersji (GP)</strong></td>
                    <td>
                      Liczba losowych lotów z każdej zajętej komórki podczas kalibracji (domyślnie 400). Mniejsza liczba
                      niż w finalnej symulacji (1200) przyspiesza hodowlę ok. trzykrotnie bez utraty jakości rankingu
                      osobników.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Próg bramki auto-stop</strong></td>
                    <td>
                      Mechanizm szybkiego odrzucania słabych kandydatów: jeżeli po wstępnych latach (np. 2005..2007)
                      zestaw kompletnie nie rozwija populacji albo daje skrajnie błędny zasięg, ocena jest przerywana
                      bez marnowania czasu na dalsze lata.
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="docs-card">
              <h2>3. Przyciski i kontrolki w panelu kalibracji GP</h2>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Przycisk / kontrolka</th>
                    <th>Gdzie się znajduje</th>
                    <th>Co robi</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Ustawienia</strong></td>
                    <td>Przebiegi i podgląd</td>
                    <td>
                      Otwiera okno podglądu pełnych ustawień wybranego przebiegu (algorytm, operatory, seedy replikacji,
                      wagi funkcji fitness oraz surowy JSON konfiguracji).
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Odśwież</strong></td>
                    <td>Przebiegi i podgląd</td>
                    <td>
                      Ponownie wczytuje z dysku bieżący status, wykres i logi przebiegu z katalogu{' '}
                      <code>genetic/runs/</code>. Nie uruchamia ponownie zakończonego ani błędnego przebiegu.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Auto-odświeżanie</strong></td>
                    <td>Przebiegi i podgląd (w trakcie)</td>
                    <td>
                      Automatycznie odświeża postęp pokoleń i wykres fitness co 3 sekundy w trakcie liczenia, bez
                      blokowania kliknięć w pozostałe przyciski.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Zatrzymaj</strong></td>
                    <td>Przebiegi i podgląd (w trakcie)</td>
                    <td>
                      Natychmiast przerywa obliczenia i kończy procesy robocze CPU. Wszystkie ukończone wcześniej
                      pokolenia (<code>checkpoint.json</code>, <code>history.json</code>, <code>best.json</code>)
                      pozostają bezpiecznie zapisane i gotowe do wznowienia.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Wznów / Ponów</strong></td>
                    <td>Przebiegi i podgląd (błąd / zatrzymany)</td>
                    <td>
                      Kontynuuje zatrzymany przebieg w tym samym katalogu dokładnie od kolejnego pokolenia na podstawie
                      zapisanego checkpointu populacji (<code>checkpoint.json</code>). Dla przebiegu przerwanego w
                      pokoleniu 0 uruchamia go ponownie w miejscu, bez tworzenia duplikatu.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Usuń</strong></td>
                    <td>Przebiegi i podgląd (zakończony / błąd / zatrzymany)</td>
                    <td>
                      Usuwa katalog wybranego przebiegu z <code>genetic/runs/</code>. Zestawy parametrów przekazane
                      wcześniej do bazy <code>vespa_results.sqlite</code> pozostają nienaruszone.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Przekaż do symulatora</strong></td>
                    <td>Przebiegi i podgląd</td>
                    <td>
                      Zapisuje najlepszy znaleziony zestaw parametrów do bazy <code>vespa_results.sqlite</code> i od
                      razu udostępnia go w oknie <b>+ Nowa symulacja</b>.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Zapisz jako domyślny JSON</strong></td>
                    <td>Nowa kalibracja</td>
                    <td>
                      Zapisuje bieżące ustawienia formularza do pliku <code>genetic/config.default.json</code>, dzięki
                      czemu zostaną wczytane jako domyślne przy kolejnym uruchomieniu.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Uruchom kalibrację</strong></td>
                    <td>Nowa kalibracja</td>
                    <td>
                      Tworzy nowy katalog w <code>genetic/runs/</code>, zapisuje konfigurację JSON i uruchamia proces
                      kalibracji w tle.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Dozwolony w symulatorze</strong></td>
                    <td>Parametry symulatora</td>
                    <td>
                      Przełącznik decydujący, czy dany zapisany zestaw parametrów ma być widoczny na liście wyboru w
                      symulatorze.
                    </td>
                  </tr>
                </tbody>
              </table>
            </section>

            <section className="docs-card">
              <h2>4. Jak czytać wyniki i składowe funkcji oceny (Fitness)</h2>
              <p>
                Całkowity wynik <b>Fitness</b> mieści się w przedziale <b>0.00..1.00</b> i powstaje jako ważona suma
                pięciu niezależnych kryteriów porównujących wykryte kolonie symulacji (<b>Y</b>) z danymi historycznymi
                GBIF (lata 2005..2013), pomniejszona o niewielką karę za nadmiar aktywnych zmiennych klimatycznych:
              </p>
              <table className="docs-table">
                <thead>
                  <tr>
                    <th>Składowa / metryka</th>
                    <th>Domyślna waga</th>
                    <th>Jak interpretować wynik</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Fitness całkowity</strong></td>
                    <td>100% (skala 0..1)</td>
                    <td>
                      Główny wskaźnik jakości zestawu. Ze względu na losowość dyspersji i niekompletność raportowania w
                      bazie GBIF bardzo dobre zestawy osiągają wyniki w okolicach <b>0.58..0.65</b>.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Zasięg</strong></td>
                    <td>25%</td>
                    <td>
                      Porównuje zasięg frontu inwazji w całej Europie z obserwacjami GBIF: odległość 95. percentyla od
                      ogniska, zasięg w 8 kierunkach świata (N, NE, E, SE, S, SW, W, NW) oraz rozpiętość wschód-zachód i
                      północ-południe.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Wzorzec</strong></td>
                    <td>25%</td>
                    <td>
                      Porównuje przestrzenny układ skupisk wykrytych gniazd we Francji metodą podobieństwa Braya-Curtisa
                      w dwóch skalach: lokalnej (okno 50 km) i regionalnej (okno 110 km). Chroni to model przed
                      niesprawiedliwą karą za przesunięcie gniazda o jedną komórkę 10 km.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Rozproszenie</strong></td>
                    <td>20%</td>
                    <td>
                      Sprawdza strukturę chmury zajętych komórek: średnie wypełnienie sąsiedztwa 3 x 3 oraz odległość
                      standardową wokół środka ciężkości. Zapobiega powstawaniu sztucznie zbitych, jednolitych plam.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Komórki</strong></td>
                    <td>10%</td>
                    <td>
                      Porównuje łączną liczbę zajętych komórek 10 x 10 km z wykrytymi gniazdami we Francji. Pilnuje, aby
                      model nie zajmował zbyt małego ani przesadnie dużego obszaru.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Liczebność</strong></td>
                    <td>20%</td>
                    <td>
                      Ocenia zgodność całkowitej liczby wykrytych gniazd oraz regionalnego zagęszczenia gniazd we
                      Francji rok po roku.
                    </td>
                  </tr>
                  <tr>
                    <td><strong>Wagi zmiennych BIO (climate_k)</strong></td>
                    <td>Wszystkie 7 aktywne</td>
                    <td>
                      Algorytm optymalizuje ciągłe wagi <code>climate_k</code> jednocześnie dla wszystkich 7 zmiennych
                      bioklimatycznych modelu (BIO1, BIO3, BIO4, BIO10, BIO12, BIO15, BIO17), bez wymuszania wartości
                      neutralnej 1.0 maską binarną.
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
