# Apto-Timer — Architektura Aplikacji (`ARCHITECTURE.md`)

> **Zasada żywej dokumentacji:** Pliki [`SPEC.md`](./SPEC.md) oraz `ARCHITECTURE.md` stanowią źródło prawdy o wymaganiach funkcjonalnych i architekturze projektu **Apto-Timer**. Każda przyszła zmiana funkcjonalności, modelu danych, przepływu ekranów lub architektury musi obejmować jednoczesną aktualizację odpowiednich sekcji w `SPEC.md` i `ARCHITECTURE.md`.

---

## 1. Cel i Platforma Docelowa

- **Urządzenie referencyjne:** Amazfit Balance (okrągły ekran AMOLED **480×480 px**, środek `(240, 240)`, czysto czarne tło `#000000` / `0x000000`).
- **System:** Zepp OS 3.0 (API Level 3, runtime QuickJS / MicroJS, moduły ESM `"type": "module"`).
- **Lokalizacja:** Angielski (`en-US.po`, domyślny) oraz Polski (`pl-PL.po`) przez `@zos/i18n`.
- **Format zegara systemowego:** Dynamicznie odczytywany z ustawień zegarka (12h / 24h) za pomocą `@zos/settings` oraz `@zos/sensor` (`Time`).
- **Uprawnienia (`app.json`):**
  - `data:os.device.info` (wymagane m.in. przez `px()` / informacje o ekranie urządzenia)
  - `device:os.local_storage` (trwałe przechowywanie timerów, aktywnych sesji i motywu)
  - `device:os.alarm` (budzenie aplikacji i otwieranie ekranu zakończonego timera również w tle / po zamknięciu aplikacji)

---

## 2. Niezmienniki Architektoniczne

1. **Izolacja Czystego Rdzenia (Pure Core Isolation):**
   Moduły w `zepp-timer-app/utils/` oraz klasy logiczne `zepp-timer-app/page/**/*.class.js` **nigdy** nie importują `@zos/*`, `@zeppos/*`, DOM ani API sprzętowych. Muszą uruchamiać się i być w 100% testowalne bezpośrednio w Node.js bez mocków SDK.
2. **Wzorzec Trójpodziału Ekranu (Screen Triad Pattern):**
   Każdy ekran w `page/gt/<ekran>/` składa się z trzech rozdzielonych plików:
   - `index.page.js` — kontroler cyklu życia Zepp OS (`Page(wrapPageLifecycle(...))`: `onInit`, `build`, `onDestroy` z przechwytywaniem i logowaniem stosu błędów), tworzenie i mutowanie widżetów (`setProperty`), obsługa zdarzeń dotykowych / koronki oraz timerów pętli UI.
   - `index.class.js` — czysta maszyna stanów ekranu, logika interakcji, walidacja i obliczenia projekcji widoku.
   - `index.style.js` — stałe geometryczne dla ekranu 480×480 px (`px()`), palety powierzchni i konfiguracje widżetów.
3. **Bezpieczeństwo Runtime Embedded:**
   - Standardowe timery JS (`setInterval`/`clearInterval`) na aktywnych ekranach (zgodnie ze specyfikacją Zepp OS 2.0/3.0 — dawny `createTimer` z Zepp OS 1.0 jest przestarzały, a `@zos/timer` `createSysTimer` wymaga API 4.0 i `app-service`); wybudzanie w tle i po zamknięciu aplikacji zapewnia `@zos/alarm`.
   - Współdzielony cache w pamięci w `App.globalData` (`storageCache`, `hapticProfile`, `is12HourFormat`, `pxScale`, `pendingRouteParams`) oraz pojedyncze instancje usług (`storage`, `timerManager`, `haptic`, `clockService`, `display`) hostowane raz w `app.js` (`globalData.services`) i udostępniane stronom przez lekki `services/runtime.js` + buforowane `services/px.js`. Eliminuje to duplikację bajtkodu usług między plikami `.page.bin`, skraca ładowanie stron, redukuje IPC `@zos/display` (blokady nadgarstka/dłoni ustawiane są raz na poziomie aplikacji) i usuwa zbędne `JSON.stringify`/`JSON.parse` oraz przedwczesne tworzenie loggerów podczas przejść.
   - Odroczony zapis flash i planowanie/anulowanie `@zos/alarm` na krytycznych ścieżkach nawigacji i interakcji (`deferIo: "on_exit"` podczas aktywnego odliczania na widoku timera: `startTimer`, `restartTimer`, `resumeTimer`, `markAlarmFired` wstrzymują synchroniczne operacje flash/alarm na czas animacji łuku i zapisują je dopiero po powrocie na `Home` przez `scheduleFlushIfPending()`, po zapauzowaniu albo synchronicznie w `HomePage.onDestroy()` / `App.onDestroy()`; pozostałe akcje jak `pauseTimer`, `cancelTimer`, `createTimer`, `editTimer`, `removeTimer` korzystają z `deferIo: true` po `120 ms`). Wybudzanie po zakończeniu innego timera w tle na wszystkich ekranach (`Home`, `Timer`, `Editor`, `Settings`) realizowane jest pojedynczym precyzyjnym `setTimeout` (`findNextDueDelayMs`) zamiast cyklicznego pollingu. Wszystkie adaptery usług tworzą logger `@zos/utils` leniwie dopiero w ścieżkach błędów.
   - Mutacja widżetów przez `widget.setProperty(hmUI.prop.MORE, { ... })` (z pełnymi współrzędnymi na `FILL_RECT`/`STROKE_RECT`, minimalnym `{ end_angle }` / `{ color }` na `ARC`, inicjalizacją widżetów docelowym stanem w `createWidget` oraz diffowaniem zmian) zamiast niszczenia i ponownego tworzenia w pętli odświeżania:
     - Aktywny timer: natywny pierścień `widget.ARC` (`bgArc` + `progressArc`) bez bufora bitmapowego `CANVAS`; adaptacyjny interwał `16–50 ms` (nadpróbkowanie min. 2× względem kroku `1°` w `computeAdaptiveFrameIntervalMs` eliminujące aliasing), `1 Hz` wyrównany do granicy sekundy w czasie ujemnym (`computeOverdueNextTickDelayMs`) oraz pojedyncze wybudzenie raz na minutę w stanie pauzy (tylko dla górnego zegara `HH:MM`, odczytywanego raz na minutę przez `clockService.getClockSnapshot()`).
     - Bezalokacyjna pętla odświeżania (`evaluateInto()`, pre-alokowane 1-polowe `bgArcColorProp` / `progressArcAngleProp`) wywołująca `progressArc.setProperty()` wyłącznie przy zmianie całkowitego stopnia (`toArcEndAngle`).
     - Reużywanie widżetów widoku aktywnego timera (`timerGroup` z `bgArc`, `progressArc`, tekstami i przyciskami tworzony raz przy pierwszym otwarciu i czysto ukrywany przez `prop.VISIBLE` przy powrocie na `Home`).
   - Po `hmUI.deleteWidget()` wywoływane jest `hmUI.redraw()` w celu uniknięcia artefaktów odświeżania.
   - Bezwzględne zwalnianie wszystkich timerów (`clearInterval`), wibracji, listenerów widżetów (`removeEventListener`), gestów/klawiszy (`offGesture`/`offKey`), koronki (`offDigitalCrown`), blokady wygaszania ekranu oraz `setWakeUpRelaunch(false)` w `onDestroy()`.
   - Przechwytywanie błędów cyklu życia (`wrapAppLifecycle` / `wrapPageLifecycle` w `services/safeLifecycle.js`, przekazywane bezpośrednio do top-level `App(...)` / `Page(...)`) logujące stack trace linia po linii.
   - Brak pełnoekranowych przezroczystych nakładek blokujących (`alpha: 0`); zdarzenia są przypinane do widocznych widżetów (`BUTTON` z `click_func`/`longpress_func` lub wyznaczonych stref z `setEnable(false)` na warstwach dekoracyjnych).

---

## 3. Struktura Katalogów

```text
apto-timer/
├── AGENTS.md                        # Reguły pracy agenta i niezmienniki projektu
├── SPEC.md                          # Specyfikacja wymagań funkcjonalnych
├── ARCHITECTURE.md                  # Ten dokument — główna architektura systemu
└── zepp-timer-app/
    ├── app.json                     # Manifest Zepp OS 3.0 (strony, uprawnienia, i18n)
    ├── app.js                       # Punkt wejścia aplikacji i obsługa wybudzenia z alarmu
    ├── assets/
    │   └── gt.r/                    # Ikony aplikacji i zasoby PNG (okrągły 480×480, profil st: "r")
    ├── utils/                       # Czysta logika domenowa (Pure JS, 0 importów @zos/*)
    │   ├── themes.js                # 10 predefiniowanych motywów AMOLED + kolor kontrastowy
    │   ├── format.js                # Formatowanie czasu (bez zbędnych zer, ujemne, 12h/24h)
    │   ├── timerEngine.js           # Postęp [0..1], kąty łuku (-90°..270°), pasek kart, animacja cyfr
    │   └── timerStore.js            # Schemat timera, presety, limit 20, sortowanie, aktywne sesje, serializacja
    ├── services/                    # Adaptery platformowe Zepp OS 3.0 (@zos/*), hostowane w app.js
    │   ├── safeLifecycle.js         # Wrappery wrapAppLifecycle/wrapPageLifecycle (przechwytywanie błędów cyklu życia)
    │   ├── appState.js              # Parsowanie parametrów nawigacji, dostęp do globalData i wybudzeń z alarmu
    │   ├── runtime.js               # Lekki accessor stron do globalData.services (bez duplikacji usług w *.page.bin)
    │   ├── px.js                    # Jednorazowo buforowany przelicznik skali px(480) / 480
    │   ├── storage.js               # Warstwa LocalStorage z cache w globalData i odroczonym flushPending()
    │   ├── alarm.js                 # Harmonogramowanie i anulowanie alarmów @zos/alarm
    │   ├── timerManager.js          # Orkiestracja cyklu życia wielu niezależnych timerów w tle + kolejka alarmów
    │   ├── haptic.js                # Leniwy Vibrator + cache profilu getType() i izolacja właściciela strony
    │   ├── display.js               # Zarządzanie utrzymaniem ekranu i wakeUpRelaunch (@zos/display)
    │   └── clock.js                 # Leniwy Time + cache formatu 12h/24h (@zos/sensor + @zos/settings)
    ├── page/
    │   ├── i18n/
    │   │   ├── en-US.po             # Tłumaczenia angielskie (domyślne)
    │   │   └── pl-PL.po             # Tłumaczenia polskie
    │   └── gt/
    │       ├── home/                # Strona 1: Zunifikowana Lista Timerów (VIEW_CONTAINER) + Aktywny Timer (0 ms przejścia)
    │       ├── timer/               # Logika (*.class.js) i style (*.style.js) widoku aktywnego odliczania 360°
    │       ├── editor/              # Strona 2: Dodawanie / Edycja timera (3 kolumny HH:MM:SS, Anuluj/OK)
    │       ├── settings/            # Strona 3: Zunifikowane Ustawienia (Main + leniwe pod-widoki Tykanie i Motyw)
    │       ├── settings-ticking/    # Logika (*.class.js) i style (*.style.js) pod-widoku interwału tykania
    │       └── settings-theme/      # Logika (*.class.js) i style (*.style.js) pod-widoku 10 kolorów AMOLED
    └── tests/                       # Testy jednostkowe Node.js (`npm test`)
```

---

## 4. Diagram Architektury i Przepływu Danych

```mermaid
flowchart TD
    subgraph UI["Ekrany Zepp OS (page/gt/*)"]
        HOME["home/index.page.js\n(Lista timerów + overlay)"]
        EDITOR["editor/index.page.js\n(Dodaj / Edytuj timer)"]
        TIMER["timer/index.page.js\n(Aktywny timer 360°)"]
        SETTINGS["settings/index.page.js\n(Ustawienia: 4 wiersze)"]
        SET_TICK["settings-ticking/index.page.js\n(Lista interwałów tykania)"]
        SET_THEME["settings-theme/index.page.js\n(Lista 10 kolorów motywu)"]
    end

    subgraph LOGIC["Czysta Logika Ekranów (*.class.js)"]
        HOME_C["HomeScreenLogic"]
        EDITOR_C["TimerEditorLogic"]
        TIMER_C["ActiveTimerLogic"]
        SETTINGS_C["SettingsScreenLogic"]
        SET_TICK_C["TickingSettingsLogic"]
        SET_THEME_C["ThemeSettingsLogic"]
    end

    subgraph CORE["Czysty Rdzeń (utils/)"]
        STORE["timerStore.js\n(model, walidacja, sesje)"]
        ENGINE["timerEngine.js\n(kąty, postęp, animacja)"]
        FORMAT["format.js\n(czas, ujemny, 12h/24h)"]
        THEMES["themes.js\n(10 motywów AMOLED)"]
    end

    subgraph SERVICES["Usługi Platformowe (services/)"]
        MGR["timerManager.js\n(wiele timerów + wykrywanie końca)"]
        STORAGE["storage.js (@zos/storage)"]
        ALARM["alarm.js (@zos/alarm)"]
        HAPTIC["haptic.js (@zos/sensor)"]
        DISPLAY["display.js (@zos/display)"]
        CLOCK["clock.js (@zos/sensor + @zos/settings)"]
    end

    HOME --> HOME_C
    EDITOR --> EDITOR_C
    TIMER --> TIMER_C
    SETTINGS --> SETTINGS_C
    SET_TICK --> SET_TICK_C
    SET_THEME --> SET_THEME_C

    HOME_C --> STORE
    HOME_C --> ENGINE
    HOME_C --> FORMAT
    EDITOR_C --> FORMAT
    TIMER_C --> STORE
    TIMER_C --> ENGINE
    TIMER_C --> FORMAT
    SETTINGS_C --> STORE
    SETTINGS_C --> THEMES
    SET_TICK_C --> STORE
    SET_THEME_C --> THEMES

    HOME --> MGR
    EDITOR --> MGR
    TIMER --> MGR
    SETTINGS --> STORAGE
    SET_TICK --> STORAGE
    SET_THEME --> STORAGE
    HOME --> DISPLAY
    EDITOR --> DISPLAY
    TIMER --> HAPTIC
    TIMER --> DISPLAY
    TIMER --> CLOCK
    SETTINGS --> DISPLAY
    SET_TICK --> DISPLAY
    SET_THEME --> DISPLAY

    MGR --> STORAGE
    MGR --> ALARM
    MGR --> STORE
```

---

## 5. Model Danych i Trwałość Stanu

### 5.1. Zapisane Timery (`apto_timers_v1` w `LocalStorage`)
Tablica obiektów (maksymalnie **20** elementów; przy pierwszym uruchomieniu inicjalizowana 3 presetami: `0:30`, `1:00`, `5:00`):
```json
{
  "id": "timer-1735332540000-1",
  "durationSec": 300,
  "lastUsedAt": 1735332540000
}
```
- `durationSec`: liczba całkowita z przedziału `1 .. 86399` (`0:00:01` – `23:59:59`).
- `lastUsedAt`: znacznik czasu UTC w milisekundach; lista jest zawsze sortowana malejąco po `lastUsedAt`.
- Ewentualne starsze pola per-timer (`keepScreenOn`, `tickIntervalSec`) są bezpiecznie pomijane przy wczytywaniu.

### 5.2. Aktywne Sesje Timerów (`apto_sessions_v1` w `LocalStorage`)
Obsługuje **wiele niezależnie działających timerów jednocześnie** oraz pełne odtworzenie stanu po wyjściu z ekranu lub całkowitym zamknięciu aplikacji:
```json
{
  "timerId": "timer-1735332540000-1",
  "state": "RUNNING",
  "durationSec": 300,
  "startedAt": 1735332540000,
  "endAt": 1735332840000,
  "pausedRemainingMs": 0,
  "alarmId": 12,
  "alarmFired": false
}
```
- **Obliczanie czasu pozostałego (`computeRemainingMs(session, nowMs)`):**
  - W stanie `RUNNING`: `endAt - nowMs`. Wartość dodatnia oznacza trwające odliczanie, wartość `<= 0` oznacza przekroczenie zera i liczenie w **wartościach ujemnych** (`-0:01`, `-0:05`, ...) aż do naciśnięcia **Anuluj**.
  - W stanie `PAUSED`: stała wartość `pausedRemainingMs`. Po wznowieniu (`resume`) wyliczane jest nowe `endAt = nowMs + pausedRemainingMs` i ponownie rejestrowany jest alarm systemowy.
- **Praca w tle i po zamknięciu aplikacji:**
  - Przy uruchomieniu/wznowieniu timera `services/alarm.js` rejestruje trwały alarm `@zos/alarm` (`store: true`, `url: "page/gt/timer/index.page"`, `param: JSON.stringify({ timerId, fromAlarm: true })`) z 1-sekundowym buforem (`ALARM_FOREGROUND_GRACE_SEC = 1`), dzięki czemu aktywne pętle pierwszoplanowe zawsze zdążą wyłapać osiągnięcie zera i odwołać alarm bez dublowania ekranu timera na stosie nawigacji, a przy wygaszonym ekranie lub zamkniętej aplikacji zegarek wybudza się zaraz po zakończeniu odliczania.
  - Przy pauzie lub anulowaniu alarm systemowy jest natychmiast odwoływany (`alarm.cancel`).
  - Gdy aplikacja działa na dowolnym innym ekranie (np. Home, Editor, Settings lub inny Timer), lekki kontroler w aktywnym ekranie cyklicznie odpytuje `timerManager.findAndClaimFinishedTimer(nowMs)`. Wykrycie zakończenia dowolnego timera oznacza `alarmFired = true`, odwołuje zbędny alarm systemowy i przechodzi bezpośrednio na ekran tego timera, uruchamiając sekwencję 3 wibracji.

### 5.3. Ustawienia Globalne Aplikacji (`apto_settings_v1` w `LocalStorage`)
```json
{
  "themeId": "cyan",
  "keepScreenOn": false,
  "keepOtherScreensOn": false,
  "tickIntervalSec": 0
}
```
- `themeId`: identyfikator aktywnego motywu (domyślnie `cyan` / `0x00E5FF`).
- `keepScreenOn`: `boolean` — blokada wygaszania ekranu na ekranie **aktywnego timera** (domyślnie `false`).
- `keepOtherScreensOn`: `boolean` — oddzielna blokada wygaszania dla **pozostałych ekranów** aplikacji (lista timerów, edytor, ustawienia; domyślnie `false`).
- `tickIntervalSec`: `0` (wyłączone, nigdy `null`), `-1` (tryb **Adaptacyjny** — tykanie w połowie pozostałego czasu z minimalnym krokiem 1 s) lub jedna z dozwolonych stałych wartości `[1, 5, 10, 15, 30, 60]` (domyślnie `0`).

---

## 6. Architektura Ekranów i Nawigacji

### 6.1. Graf Nawigacji
```text
app.js (onCreate — opcjonalny parametr wybudzenia z @zos/alarm)
  │
  ├──► Home (page/gt/home/index.page) [ekran startowy]
  │      ├── Tap "+" ──────────────────────────► Editor (mode: "create")
  │      ├── Tap "Ustawienia" ─────────────────► Settings (4 przewijane wiersze)
  │      │      ├── Tap "Ekran timera" ────────► przełącznik ON/OFF (`keepScreenOn`)
  │      │      ├── Tap "Pozostałe ekrany" ────► przełącznik ON/OFF (`keepOtherScreensOn`, natychmiastowy)
  │      │      ├── Tap "Tykanie" ─────────────► Settings Ticking (lista: Wyłączone, 1..60 s)
  │      │      └── Tap "Motyw" ───────────────► Settings Theme (lista 10 kolorów AMOLED)
  │      ├── Tap nieaktywnej karty ────────────► Start timera + Active Timer (timerId)
  │      ├── Tap aktywnej karty ───────────────► Active Timer (timerId)
  │      └── Long-press nieaktywnej karty ─────► Overlay (Usuń | Edytuj → Editor mode: "edit")
  │
  └──► Active Timer (page/gt/timer/index.page) [także bezpośrednie wybudzenie z @zos/alarm]
         ├── Tap "Anuluj" ─────────────────────► Stop + reset sesji → powrót do Home
         ├── Tap "Pauza / Wznów" ──────────────► Pauza / Wznów bez utraty czasu
         └── Gest wstecz / opuszczenie ekranu ─► Timer dalej biegnie w tle → powrót do Home
```

### 6.2. Szczegóły Ekranów

1. **Zunifikowany Ekran Główny + Aktywny Timer (`page/gt/home/` + `page/gt/timer/*.class.js|*.style.js`):**
   - Jedna strona routera hostuje zarówno przewijaną listę timerów (`VIEW_CONTAINER`, `scroll_enable: 1`, `z_index: 0`, zakres przewijania wyznaczony spacerem `1×1` bez pełnoekranowego overdraw `480×totalH`), jak i widok aktywnego odliczania — przejścia `Home ↔ Timer` odbywają się w obrębie tej samej strony bez `push`/`back` i bez ponownego ładowania `.page.bin`.
   - Góra (`y = 62`): przyciski **Ustawienia** (po lewej) oraz **Dodaj (`+`)** (po prawej, kolor akcentu motywu; nieaktywny przy 20 timerach).
   - Środek (`y = 154+`): siatka kart **2 w rzędzie** (`190×116 px`, zaokrąglenie `24 px`, odstęp `16 px`), posortowana malejąco po `lastUsedAt`.
   - Każda nieaktywna karta jest **pojedynczym widżetem `BUTTON`** (wbudowany tekst czasu, bez osobnych warstw `FILL_RECT`, `STROKE_RECT` ani `TEXT`). Aktywne karty dodają pasek postępu `FILL_RECT` kurczący się **od lewej do prawej**, akcentowane obramowanie `STROKE_RECT` oraz widżet `TEXT` z odliczaniem na żywo (odświeżane bezalokacyjnie przez `forEachActiveCard` + `calculateCardProgressRectInto` z adaptacyjnym interwałem `200–500 ms` dobranym do najkrótszego biegnącego timera, z cache'owaniem `secKey` i `lastVisible`, podczas gdy zakończenia w tle obsługuje pojedynczy `setTimeout`).
   - Long-press na nieaktywnej karcie ukrywa `homeContainer` (`z_index: 0`) i wyświetla leniwie tworzony, reużywany overlay w dedykowanym `VIEW_CONTAINER` (`z_index: 1`, `scroll_enable: 0`) z przyciskami **Usuń** (natychmiastowe usunięcie i przebudowa `homeContainer` w miejscu bez `replace()`), **Edytuj** oraz pełnoszerokościowym dolnym przyciskiem powrotu (`y = 382..480`, `ic_back_lg.png`, spójnym z ekranami Ustawień) — gwarantuje to poprawne warstwowanie nad siatką kafelków i brak ponownej alokacji widżetów.
   - **Widok aktywnego timera (tworzony raz przy pierwszym otwarciu i reużywany przez `prop.VISIBLE`):** `timerGroup` (`GROUP` mieszczący natywne `bgArc`, `progressArc`, teksty i przyciski) eliminuje ciężki bufor ramki `CANVAS` oraz ponowne tworzenie widżetów przy przełączaniu `Home ↔ Timer`, gwarantując czyste ukrywanie pierścienia przy anulowaniu i powrocie do listy. Zewnętrzny łuk aktualizowany jest pojedynczym natywnym `setProperty` (`{ end_angle }`) wyłącznie przy zmianie stopnia (`toArcEndAngle`), a pętla dostosowuje częstotliwość do stanu (`16–50 ms` running z nadpróbkowaniem 2×, `1 Hz` overdue, `1/min` paused; zegar `HH:MM` odpytywany raz na minutę). Restart pierwszego aktywnego timera nie wymusza przebudowy `homeContainer`. Alarm `@zos/alarm` budzi bezpośrednio `page/gt/home/index.page`, otwierając od razu widok zakończonego timera bez przekierowań.
   - **Gest wstecz (`GESTURE_RIGHT` / `KEY_BACK`):** z widoku timera wraca natychmiast do listy (timer biegnie w tle), z overlaya zamyka overlay, a z listy zamyka aplikację przez `exit()`.

2. **Ekran Dodawania / Edycji (`page/gt/editor/`):**
   - Zablokowany scroll strony (`setScrollLock({ lock: true })`), aby gesty przeciągania w pickerach działały płynnie i jednoznacznie.
   - **Góra:** nagłówek ekranu (`Nowy timer` / `Edytuj timer`).
   - **Środek ekranu:** powiększone 3 kolumny wyboru czasu (`HH : MM : SS`, szerokość `120×216 px`, cyfry `66 px`, zakresy `0–23`, `0–59`, `0–59`, maks. `23:59:59`) z zapętlonym przewijaniem (`looped scrolling`):
     - kontrolowane przeciąganie pionowe (`TOUCH_DRAG_STEP_Y_PX = 52 px`, ograniczenie skoku na zdarzenie) oraz kliknięcia w górną/dolną strefę kolumny,
     - akumulator obrotu koronki cyfrowej (`onDigitalCrown`, próg `22°` + cooldown `60 ms` i reset po zmianie kierunku / bezczynności) z odwróconym kierunkiem (zgodnie z ruchem wskazówek zegara `degree < 0` zwiększa wartość `+1`, przeciwnie `degree > 0` zmniejsza `-1`), gwarantujący 1 krok na 1 jednostkę obrotu,
     - wyczuwalne, symulujące fizyczne przełączanie wibracje przy zmianie liczby (`haptic.scrollTick()`, cooldown `75 ms`, `STRONG_CROWN` / `KEYCODE_CLICK` / `SPULSE_CROWN` na API 3.6+ oraz krótki 22 ms impuls `VIBRATOR_SCENE_SHORT_LIGHT` na API 3.0) bez kolejkowania.
   - **Dół ekranu (wypełniające dolną część okręgu):** powiększone, symetryczne przyciski z powiększonymi ikonami (`48×48 px`) — **Anuluj** (`ic_close_lg.png`) i **OK** (`ic_check_*_lg.png` — wyłączony dla `0:00:00` przez przełączanie `prop.VISIBLE` wariantów `okBtnEnabled`/`okBtnDisabled`).

3. **Ekran Aktywnego Timera (`page/gt/timer/*.class.js|*.style.js`, hostowany w `page/gt/home/index.page.js`):**
   - Zewnętrzny pełny łuk rysowany natywnie dwoma widżetami `widget.ARC` (`bgArc` dla tła ścieżki / koloru czerwonego overdue oraz `progressArc` dla postępu akcentu, `480×480`, `radius = 226 px`, `line_width = 14 px`) bez alokacji bufora bitmapowego `CANVAS`. Pętla odświeżania startuje po `16 ms` i adaptacyjnie dobiera interwał z nadpróbkowaniem 2× względem kroku `1°` (`16–50 ms` przez `computeAdaptiveFrameIntervalMs`, `1 Hz` w czasie ujemnym, `1/min` w pauzie), wywołując natywne `progressArc.setProperty` z pre-alokowanym `{ end_angle }` wyłącznie przy zmianie stopnia (`toArcEndAngle`).
   - Góra tarczy: powiększony wskaźnik aktualnej godziny systemowej (`34 px`, 12h/24h z buforowanym formatem w `services/clock.js`).
   - Środek: powiększony licznik czasu (do `104 px`) aktualizowany bezpośrednio (bez animacji cyfr) oraz mniejszy podpis z pierwotną długością timera bez wiodących zer (np. `0:30`, `5:00`, `3:00:00`).
   - Dół tarczy: dwa powiększone przyciski (`152×98 px`, ikony `48×48 px`) obok siebie — **Anuluj** (wyraźne szare tło `0x4a4a52`, `ic_close_lg.png`, zatrzymuje, resetuje i wraca do listy) oraz **Pauza / Wznów / Reset** (`ic_pause_*_lg.png` / `ic_play_*_lg.png`; po osiągnięciu zera zamienia się w przycisk **Reset** z odbitą w poziomie ikoną `ic_restart_*_lg.png` ze strzałką w lewo, który natychmiast uruchamia timer od nowa z pełnym czasem i ponownym uzbrojeniem alarmu).
   - **Keep screen on i wybudzanie:** blokada wygaszania ekranu jest rozdzielona na dwa niezależne ustawienia — `keepScreenOn` dla widoku **aktywnego timera** oraz `keepOtherScreensOn` dla **pozostałych ekranów** (`home`, `editor`, `settings` wraz z pod-widokami); `display.applyKeepScreenOn(...)` jest synchronizowane przy każdym wejściu na ekran/widok (`Home ↔ Timer`, `Editor`, `Settings`) oraz natychmiast po przełączeniu `keepOtherScreensOn` w Ustawieniach (z pełnym zwolnieniem w `App.onDestroy()`). Dodatkowo na widoku aktywnego timera przy wyłączonym `keepScreenOn` włączane jest `setWakeUpRelaunch({ relaunch: true })`, aby po zgaśnięciu ekranu ponowne wybudzenie zegarka wracało na aktywny licznik (resetowane przy zamknięciu widoku / w `onDestroy()`).
   - **Tykanie:** aktywne wyłącznie na tym ekranie podczas trwającego odliczania dodatniego (`remainingMs > 0`) i gdy globalne `settings.tickIntervalSec !== 0`; w trybie stałym wywołuje lekki impuls co `tickIntervalSec` sekund, a w trybie **Adaptacyjnym** (`-1`) w połowie pozostałego czasu (`T/2, T/4, ...`) aż do osiągnięcia progu 1 s (poniżej bez tykania).
   - **Zakończenie odliczania:** sekwencja **3 pełnych, szybkich pojedynczych wibracji bez nakładania** (na API 3.6+ pojedyncze wywołanie sprzętowej sekwencji `[CONTINUOUS 250 ms, PAUSE 150 ms, CONTINUOUS 250 ms, PAUSE 150 ms, CONTINUOUS 250 ms]`, na API 3.0 3× `VIBRATOR_SCENE_DURATION` (600 ms) co `750 ms` = `150 ms` czystej przerwy) realizowana przez `services/haptic.js` i kontynuacja liczenia w wartościach ujemnych (`-0:01`, `-0:05`...) do naciśnięcia **Anuluj** lub **Reset**.
   - **Ochrona przed ponownym uruchomieniem i duplikacją stosu:** `TimerPage.onInit()` zawsze konsumuje `globalData.alarmParam`, a `TimerPage.build()` nigdy nie uruchamia timera automatycznie przy braku aktywnej sesji (`resolveTimerEntryAction` przekierowuje natychmiast na `Home`). Dla ekranów wywołanych z `@zos/alarm` lub spoza `Home` (`returnToHome: true`) zarówno **Anuluj**, jak i gest wstecz (`GESTURE_RIGHT`) przenoszą bezpośrednio na `Home` przez `replace`.

4. **Zunifikowany Ekran Ustawień (`page/gt/settings/` + logika/style z `settings-ticking/` i `settings-theme/`):**
   - Czysto czarne tło AMOLED (`0x000000`), powiększona typografia (`32–34 px` nagłówki, `25–30 px` etykiety opcji) oraz **jedna strona routera** przełączająca natychmiast (~0 ms) między przewijanym głównym widokiem (`VIEW_CONTAINER`) a leniwie tworzonymi pod-widokami przewijanymi w `VIEW_CONTAINER` (`h = 382, scroll_enable = 1, modal = 0`).
   - Wspólny, pełnoszerokościowy dolny **przycisk powrotu** (`x = 0, y = 382, w = 480, h = 98`, ikona `ic_back_lg.png`) oraz przechwytywanie gestu `GESTURE_RIGHT`/`KEY_BACK` wraca z pod-widoku do głównych Ustawień lub z głównych Ustawień do `Home` (`back()`).
   - **Widok główny:** 4 przewijane wiersze (**Ekran timera — Nie usypiaj ekranu** z animowaną gałką dla `keepScreenOn`, **Pozostałe ekrany — Nie usypiaj ekranu** z animowaną gałką i natychmiastowym `display.applyKeepScreenOn` dla `keepOtherScreensOn`, **Tykanie**, **Motyw**).
   - **Pod-widok Tykanie (`settings-ticking/index.class.js` + `index.style.js`):** przewijana lista (`Wyłączone`, `Adaptacyjny`, `1 s`..`60 s`) ze współdzieloną ramką zaznaczenia i pojedynczą przesuwaną ikoną znacznika.
   - **Pod-widok Motyw (`settings-theme/index.class.js` + `index.style.js`):** przewijana lista 10 motywów AMOLED ze współdzieloną ramką zaznaczenia, pojedynczą przesuwaną ikoną znacznika i odroczoną synchronizacją kolorów akcentu w ukrytym widoku głównym / tykaniu dopiero przy powrocie do nich (`mainThemeDirty` / `tickingThemeDirty`).

---

## 7. Strategia Testowania i Weryfikacji

- **Testy jednostkowe (`zepp-timer-app/tests/*.test.js`):** uruchamiane poleceniem `npm test` (Node.js ESM bez emulatora). Pokrywają wszystkie moduły w `utils/` oraz klasy `*.class.js` wszystkich 6 ekranów:
  - formatowanie czasu dodatniego, zera, wartości ujemnych (`-0:05`), pełnego zakresu `0:00:01–23:59:59`, formatu 12h/24h,
  - matematykę łuku, paska postępu kurczącego się od lewej do prawej i animacji zmiany cyfry,
  - serializację i walidację uszkodzonego JSON, limity 20 timerów, brak `null` w `tickIntervalSec`, sortowanie `lastUsedAt`, migrację ze starszych danych per-timer,
  - wielozadaniowe sesje czasowe (start, pauza, wznowienie, anulowanie, odtworzenie po zamknięciu, wykrywanie zakończenia i przejścia w czas ujemny),
  - zapętlone przewijanie kolumn `HH/MM/SS`, odwrócony kierunek koronki cyfrowej oraz globalne ekrany ustawień (`settings`, `settings-ticking`, `settings-theme`),
  - wyzwalanie globalnego tykania wyłącznie na ekranie timera i w zakresie dodatnim.
- **Audyt jakości (`zepp-qa-audit`), zgodność ze skillami Zepp OS oraz budowanie pakietu (`zeus build`):** wszystkie zmiany w kodzie i konfiguracji muszą przestrzegać wytycznych ze skilli Zepp OS w `.agents/skills/` (`zepp-os-*`, `zepp-qa-audit`, `zeus-cli`), w tym kontroli czystości importów, czyszczenia zasobów w `onDestroy()` oraz poprawnej kompilacji paczki Zepp OS 3.0.
