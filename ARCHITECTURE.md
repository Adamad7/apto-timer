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
   - Mutacja widżetów przez `widget.setProperty(hmUI.prop.MORE, { ... })` (z pełnymi współrzędnymi na `FILL_RECT`/`STROKE_RECT` oraz przełączaniem `prop.VISIBLE` zamiast nieobsługiwanych pól `BUTTON`) zamiast niszczenia i ponownego tworzenia w pętli odświeżania (~60 FPS / 16 ms na ekranie aktywnego timera).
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
    ├── services/                    # Adaptery platformowe Zepp OS 3.0 (@zos/*)
    │   ├── safeLifecycle.js         # Wrappery wrapAppLifecycle/wrapPageLifecycle (przechwytywanie błędów cyklu życia)
    │   ├── appState.js              # Parsowanie parametrów nawigacji i wybudzeń z alarmu
    │   ├── storage.js               # Warstwa LocalStorage (timery, aktywne sesje, motyw)
    │   ├── alarm.js                 # Harmonogramowanie i anulowanie alarmów @zos/alarm
    │   ├── timerManager.js          # Orkiestracja cyklu życia wielu niezależnych timerów w tle
    │   ├── haptic.js                # Wibracje: tap, delikatne tykanie, sekwencja 3 wibracji końca
    │   ├── display.js               # Zarządzanie utrzymaniem ekranu i wakeUpRelaunch (@zos/display)
    │   └── clock.js                 # Odczyt aktualnej godziny i formatu 12h/24h (@zos/sensor + @zos/settings)
    ├── page/
    │   ├── i18n/
    │   │   ├── en-US.po             # Tłumaczenia angielskie (domyślne)
    │   │   └── pl-PL.po             # Tłumaczenia polskie
    │   └── gt/
    │       ├── home/                # Ekran 1: Lista timerów, przyciski +/Ustawienia, overlay Edytuj/Usuń
    │       ├── editor/              # Ekran 2: Dodawanie / Edycja timera (3 kolumny HH:MM:SS, Anuluj/OK)
    │       ├── timer/               # Ekran 3: Aktywne odliczanie (łuk 360°, animacja cyfr, ujemny czas)
    │       ├── settings/            # Ekran 4: Ustawienia globalne (3 przyciski: Ekran wł., Tykanie, Motyw)
    │       ├── settings-ticking/    # Ekran 4a: Lista wyboru interwału tykania (Wył., 1..60 s)
    │       └── settings-theme/      # Ekran 4b: Lista wyboru 1 z 10 kolorów akcentu AMOLED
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
        SETTINGS["settings/index.page.js\n(Ustawienia: 3 przyciski)"]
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
    TIMER --> HAPTIC
    TIMER --> DISPLAY
    TIMER --> CLOCK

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
  "tickIntervalSec": 0
}
```
- `themeId`: identyfikator aktywnego motywu (domyślnie `cyan` / `0x00E5FF`).
- `keepScreenOn`: `boolean` — globalna blokada wygaszania ekranu aktywowana wyłącznie na ekranie aktywnego timera (domyślnie `false`).
- `tickIntervalSec`: `0` (wyłączone, nigdy `null`), `-1` (tryb **Adaptacyjny** — tykanie w połowie pozostałego czasu z minimalnym krokiem 1 s) lub jedna z dozwolonych stałych wartości `[1, 5, 10, 15, 30, 60]` (domyślnie `0`).

---

## 6. Architektura Ekranów i Nawigacji

### 6.1. Graf Nawigacji
```text
app.js (onCreate — opcjonalny parametr wybudzenia z @zos/alarm)
  │
  ├──► Home (page/gt/home/index.page) [ekran startowy]
  │      ├── Tap "+" ──────────────────────────► Editor (mode: "create")
  │      ├── Tap "Ustawienia" ─────────────────► Settings (3 przyciski globalne)
  │      │      ├── Tap "Blokada ekranu" ──────► przełącznik ON/OFF (zapis natychmiastowy)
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

1. **Ekran Główny (`page/gt/home/`):**
   - Pionowy scroll natywny (`SCROLL_MODE_FREE`) z marginesem dolnym pozwalającym wycentrować ostatni wiersz na okrągłym ekranie 480×480.
   - Góra (`y = 62`): przyciski **Ustawienia** (po lewej, neutralny ciemny kolor) oraz **Dodaj (`+`)** (po prawej, w kolorze akcentu motywu; nieaktywny i wyszarzony przy 20 timerach).
   - Środek (`y = 160+`): siatka kart **2 w rzędzie** (`190×116 px`, zaokrąglenie `24 px`, odstęp `16 px`), posortowana malejąco po `lastUsedAt`.
   - Każda karta zbudowana jest z widocznego `BUTTON` (obsługującego `click_func` oraz `longpress_func`) oraz nieprzechwytujących dotyku (`setEnable(false)`) warstw:
     - paska postępu `FILL_RECT` kurczącego się **od lewej do prawej** wraz z upływem czasu (`calculateCardProgressRect`),
     - obramowania `STROKE_RECT`,
     - wycentrowanego sformatowanego tekstu czasu (lub bieżącego odliczania w czasie rzeczywistym dla aktywnych timerów).
   - Pusty stan (`0` timerów): wycentrowana ikona braku timerów i etykieta zlokalizowana.
   - Long-press na nieaktywnej karcie blokuje scroll (`setScrollLock`) i wyświetla overlay na bieżącej pozycji scrolla (`y = -getScrollTop()`) z przyciskami **Usuń** (natychmiastowe usunięcie) i **Edytuj**. Aktywne timery ignorują long-press.
   - **Obsługa gestu wstecz na ekranie głównym:** `Home` jest zawsze ekranem bazowym aplikacji — przechwytuje `GESTURE_RIGHT` (oraz opcjonalnie `KEY_BACK`) przez `@zos/interaction`: gdy otwarty jest overlay Edytuj/Usuń, zamyka overlay; w przeciwnym razie wywołuje `exit()` z `@zos/router`, zamykając aplikację czysto bez powrotu do starych ekranów timera pozostałych na natywnym stosie po wybudzeniu z `@zos/alarm`. Przed nawigacją do innych ekranów i w `onDestroy()` handlery są zwalniane (`offGesture`/`offKey`).

2. **Ekran Dodawania / Edycji (`page/gt/editor/`):**
   - Zablokowany scroll strony (`setScrollLock({ lock: true })`), aby gesty przeciągania w pickerach działały płynnie i jednoznacznie.
   - **Góra:** nagłówek ekranu (`Nowy timer` / `Edytuj timer`).
   - **Środek ekranu:** powiększone 3 kolumny wyboru czasu (`HH : MM : SS`, szerokość `120×216 px`, cyfry `66 px`, zakresy `0–23`, `0–59`, `0–59`, maks. `23:59:59`) z zapętlonym przewijaniem (`looped scrolling`):
     - kontrolowane przeciąganie pionowe (`TOUCH_DRAG_STEP_Y_PX = 52 px`, ograniczenie skoku na zdarzenie) oraz kliknięcia w górną/dolną strefę kolumny,
     - akumulator obrotu koronki cyfrowej (`onDigitalCrown`, próg `22°` + cooldown `60 ms` i reset po zmianie kierunku / bezczynności) z odwróconym kierunkiem (zgodnie z ruchem wskazówek zegara `degree < 0` zwiększa wartość `+1`, przeciwnie `degree > 0` zmniejsza `-1`), gwarantujący 1 krok na 1 jednostkę obrotu,
     - wyczuwalne, symulujące fizyczne przełączanie wibracje przy zmianie liczby (`haptic.scrollTick()`, cooldown `75 ms`, `STRONG_CROWN` / `KEYCODE_CLICK` / `SPULSE_CROWN` na API 3.6+ oraz krótki 22 ms impuls `VIBRATOR_SCENE_SHORT_LIGHT` na API 3.0) bez kolejkowania.
   - **Dół ekranu (wypełniające dolną część okręgu):** powiększone, symetryczne przyciski z powiększonymi ikonami (`48×48 px`) — **Anuluj** (`ic_close_lg.png`) i **OK** (`ic_check_*_lg.png` — wyłączony dla `0:00:00` przez przełączanie `prop.VISIBLE` wariantów `okBtnEnabled`/`okBtnDisabled`).

3. **Ekran Aktywnego Timera (`page/gt/timer/`):**
   - Zewnętrzny pełny łuk rysowany subpikselowo na `widget.CANVAS` (`480×480`, środek `(240, 240)`, pierścień `r = 223..237 px`, grubość `14 px`, fallback na `widget.ARC`), aktualizowany przyrostowo co `0.20°` (~0,8 px) bez alokacji obiektów i bez czyszczenia całego ekranu — eliminuje schodkowanie `1°` (~4 px) widoczne przy długich timerach (2 min, 5 min+), zachowując płynność ~60 FPS (`16 ms`) i brak odczytów `LocalStorage` w pętli, gdy nie działa inny timer.
   - Góra tarczy: powiększony wskaźnik aktualnej godziny systemowej (`34 px`, 12h/24h z buforowanym formatem w `services/clock.js`).
   - Środek: powiększony licznik czasu (do `104 px`) aktualizowany bezpośrednio (bez animacji cyfr) oraz mniejszy podpis z pierwotną długością timera bez wiodących zer (np. `0:30`, `5:00`, `3:00:00`).
   - Dół tarczy: dwa powiększone przyciski (`152×98 px`, ikony `48×48 px`) obok siebie — **Anuluj** (wyraźne szare tło `0x4a4a52`, `ic_close_lg.png`, zatrzymuje, resetuje i wraca do listy) oraz **Pauza / Wznów / Reset** (`ic_pause_*_lg.png` / `ic_play_*_lg.png`; po osiągnięciu zera zamienia się w przycisk **Reset** z odbitą w poziomie ikoną `ic_restart_*_lg.png` ze strzałką w lewo, który natychmiast uruchamia timer od nowa z pełnym czasem i ponownym uzbrojeniem alarmu).
   - **Keep screen on i wybudzanie:** globalne ustawienie `keepScreenOn` aktywne wyłącznie na tym ekranie, gdy `settings.keepScreenOn === true` (przywracane w `onDestroy()`); przy wyłączonej blokadzie włączane jest `setWakeUpRelaunch({ relaunch: true })`, aby po zgaśnięciu ekranu ponowne wybudzenie zegarka wracało na aktywny licznik (resetowane przy anulowaniu / w `onDestroy()`).
   - **Tykanie:** aktywne wyłącznie na tym ekranie podczas trwającego odliczania dodatniego (`remainingMs > 0`) i gdy globalne `settings.tickIntervalSec !== 0`; w trybie stałym wywołuje lekki impuls co `tickIntervalSec` sekund, a w trybie **Adaptacyjnym** (`-1`) w połowie pozostałego czasu (`T/2, T/4, ...`) aż do osiągnięcia progu 1 s (poniżej bez tykania).
   - **Zakończenie odliczania:** sekwencja **3 pełnych, szybkich pojedynczych wibracji bez nakładania** (na API 3.6+ pojedyncze wywołanie sprzętowej sekwencji `[CONTINUOUS 250 ms, PAUSE 150 ms, CONTINUOUS 250 ms, PAUSE 150 ms, CONTINUOUS 250 ms]`, na API 3.0 3× `VIBRATOR_SCENE_DURATION` (600 ms) co `750 ms` = `150 ms` czystej przerwy) realizowana przez `services/haptic.js` i kontynuacja liczenia w wartościach ujemnych (`-0:01`, `-0:05`...) do naciśnięcia **Anuluj** lub **Reset**.
   - **Ochrona przed ponownym uruchomieniem i duplikacją stosu:** `TimerPage.onInit()` zawsze konsumuje `globalData.alarmParam`, a `TimerPage.build()` nigdy nie uruchamia timera automatycznie przy braku aktywnej sesji (`resolveTimerEntryAction` przekierowuje natychmiast na `Home`). Dla ekranów wywołanych z `@zos/alarm` lub spoza `Home` (`returnToHome: true`) zarówno **Anuluj**, jak i gest wstecz (`GESTURE_RIGHT`) przenoszą bezpośrednio na `Home` przez `replace`.

4. **Ekran Ustawień (`page/gt/settings/`) i Ekrany Podrzędne:**
   - Czysto czarne tło AMOLED (`0x000000`) i powiększona typografia (`32–34 px` nagłówki, `28–30 px` etykiety opcji).
   - Każdy z 3 ekranów ustawień posiada stały, pełnoszerokościowy **przycisk powrotu** wypełniający całą dolną część ekranu (`x = 0, y = 382, w = 480, h = 98`, ikona `ic_back_lg.png`, wywołujący `back()` z `@zos/router`), dzięki czemu powrót nie wymaga gestu przesunięcia. Na pod-ekranach przewijanych lista znajduje się w `VIEW_CONTAINER` (`h = 382, scroll_enable = 1, modal = 0`) nad przypiętym dolnym przyciskiem powrotu.
   - **Główny ekran Ustawień (`page/gt/settings/`):** zablokowany scroll, 3 symetryczne przyciski dopasowane do okrągłego ekranu 480×480 oraz dolny przycisk powrotu:
     1. **Blokada ekranu** — przełącznik ON/OFF z płynną animacją gałki (`FILL_RECT`), pojedynczą średnio-silną haptyką (`haptic.toggle()`) i natychmiastowym zapisem w `LocalStorage`.
     2. **Tykanie** — wyświetla aktualną wartość (`Wył.`, `Adaptacyjny` lub `<N>s`) i przechodzi do `page/gt/settings-ticking/`.
     3. **Motyw** — wyświetla podgląd aktywnego koloru i przechodzi do `page/gt/settings-theme/`.
   - **Wybór interwału tykania (`page/gt/settings-ticking/`):** przewijana w `VIEW_CONTAINER` lista wartości (`Wyłączone`, `Adaptacyjny`, `1 s`, `5 s`, `10 s`, `15 s`, `30 s`, `60 s`) z natychmiastowym zapisem, pojedynczą średnio-silną haptyką (`haptic.toggle()`), zaznaczeniem przez `setProperty` i dolnym przyciskiem powrotu.
   - **Wybór motywu (`page/gt/settings-theme/`):** przewijana w `VIEW_CONTAINER` lista 10 predefiniowanych motywów kolorystycznych AMOLED z podglądem koloru, nazwą, pojedynczą średnio-silną haptyką (`haptic.toggle()`), zaznaczeniem aktywnego motywu i dolnym przyciskiem powrotu.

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
