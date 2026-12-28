# Apto-Timer — Architektura Aplikacji (`ARCHITECTURE.md`)

> **Zasada żywej dokumentacji:** Pliki [`SPEC.md`](./SPEC.md) oraz `ARCHITECTURE.md` stanowią źródło prawdy o wymaganiach funkcjonalnych i architekturze projektu **Apto-Timer**. Każda przyszła zmiana funkcjonalności, modelu danych, przepływu ekranów lub architektury musi obejmować jednoczesną aktualizację odpowiednich sekcji w `SPEC.md` i `ARCHITECTURE.md`.

---

## 1. Cel i Platforma Docelowa

- **Urządzenie referencyjne:** Amazfit Balance (okrągły ekran AMOLED **480×480 px**, środek `(240, 240)`, czysto czarne tło `#000000` / `0x000000`).
- **System:** Zepp OS 3.0 (API Level 3, runtime QuickJS / MicroJS, moduły ESM `"type": "module"`).
- **Lokalizacja:** Angielski (`en-US.po`, domyślny) oraz Polski (`pl-PL.po`) przez `@zos/i18n`.
- **Format zegara systemowego:** Dynamicznie odczytywany z ustawień zegarka (12h / 24h) za pomocą `@zos/settings` oraz `@zos/sensor` (`Time`).
- **Uprawnienia (`app.json`):**
  - `device:os.local_storage` (trwałe przechowywanie timerów, aktywnych sesji i motywu)
  - `device:os.alarm` (budzenie aplikacji i otwieranie ekranu zakończonego timera również w tle / po zamknięciu aplikacji)

---

## 2. Niezmienniki Architektoniczne

1. **Izolacja Czystego Rdzenia (Pure Core Isolation):**
   Moduły w `zepp-timer-app/utils/` oraz klasy logiczne `zepp-timer-app/page/**/*.class.js` **nigdy** nie importują `@zos/*`, `@zeppos/*`, DOM ani API sprzętowych. Muszą uruchamiać się i być w 100% testowalne bezpośrednio w Node.js bez mocków SDK.
2. **Wzorzec Trójpodziału Ekranu (Screen Triad Pattern):**
   Każdy ekran w `page/gt/<ekran>/` składa się z trzech rozdzielonych plików:
   - `index.page.js` — kontroler cyklu życia Zepp OS (`SafePage`: `onInit`, `build`, `onDestroy` z przechwytywaniem i logowaniem stosu błędów), tworzenie i mutowanie widżetów (`setProperty`), obsługa zdarzeń dotykowych / koronki oraz timerów pętli UI.
   - `index.class.js` — czysta maszyna stanów ekranu, logika interakcji, walidacja i obliczenia projekcji widoku.
   - `index.style.js` — stałe geometryczne dla ekranu 480×480 px (`px()`), palety powierzchni i konfiguracje widżetów.
3. **Bezpieczeństwo Runtime Embedded:**
   - Standardowe timery JS (`setInterval`/`clearInterval`) na aktywnych ekranach (zgodnie ze specyfikacją Zepp OS 2.0/3.0 — dawny `createTimer` z Zepp OS 1.0 jest przestarzały, a `@zos/timer` `createSysTimer` wymaga API 4.0 i `app-service`); wybudzanie w tle i po zamknięciu aplikacji zapewnia `@zos/alarm`.
   - Mutacja widżetów przez `widget.setProperty(hmUI.prop.MORE, { ... })` (z pełnymi współrzędnymi na `FILL_RECT`/`STROKE_RECT` oraz przełączaniem `prop.VISIBLE` zamiast nieobsługiwanych pól `BUTTON`) zamiast niszczenia i ponownego tworzenia w pętli odświeżania (~30 FPS / 33 ms).
   - Po `hmUI.deleteWidget()` wywoływane jest `hmUI.redraw()` w celu uniknięcia artefaktów odświeżania.
   - Bezwzględne zwalnianie wszystkich timerów (`clearInterval`), wibracji, listenerów widżetów (`removeEventListener`), koronki (`offDigitalCrown`), blokady wygaszania ekranu oraz `setWakeUpRelaunch(false)` w `onDestroy()`.
   - Przechwytywanie błędów cyklu życia (`SafeApp` / `SafePage` w `services/safeLifecycle.js`) logujące stack trace linia po linii.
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
    │   ├── safeLifecycle.js         # Wrappery SafeApp/SafePage (przechwytywanie błędów cyklu życia)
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
    │       ├── editor/              # Ekran 2: Dodawanie / Edycja timera (3 kolumny, opcje, scroll poziomy)
    │       ├── timer/               # Ekran 3: Aktywne odliczanie (łuk 360°, animacja cyfr, ujemny czas)
    │       └── settings/            # Ekran 4: Wybór 1 z 10 kolorów akcentu AMOLED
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
        SETTINGS["settings/index.page.js\n(Wybór motywu)"]
    end

    subgraph LOGIC["Czysta Logika Ekranów (*.class.js)"]
        HOME_C["HomeScreenLogic"]
        EDITOR_C["TimerEditorLogic"]
        TIMER_C["ActiveTimerLogic"]
        SETTINGS_C["SettingsScreenLogic"]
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

    HOME_C --> STORE
    HOME_C --> ENGINE
    HOME_C --> FORMAT
    EDITOR_C --> STORE
    TIMER_C --> STORE
    TIMER_C --> ENGINE
    TIMER_C --> FORMAT
    SETTINGS_C --> THEMES

    HOME --> MGR
    EDITOR --> MGR
    TIMER --> MGR
    SETTINGS --> STORAGE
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
  "keepScreenOn": true,
  "tickIntervalSec": 10,
  "lastUsedAt": 1735332540000
}
```
- `durationSec`: liczba całkowita z przedziału `1 .. 86399` (`0:00:01` – `23:59:59`).
- `keepScreenOn`: `boolean`.
- `tickIntervalSec`: `0` (wyłączone, nigdy `null`) lub jedna z dozwolonych wartości `[1, 5, 10, 15, 30, 60]`.
- `lastUsedAt`: znacznik czasu UTC w milisekundach; lista jest zawsze sortowana malejąco po `lastUsedAt`.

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
  - Przy uruchomieniu/wznowieniu timera `services/alarm.js` rejestruje trwały alarm `@zos/alarm` (`store: true`, `url: "page/gt/timer/index.page"`, `param: JSON.stringify({ timerId, fromAlarm: true })`).
  - Przy pauzie lub anulowaniu alarm systemowy jest natychmiast odwoływany (`alarm.cancel`).
  - Gdy aplikacja działa na dowolnym innym ekranie (np. Home, Editor, Settings lub inny Timer), lekki kontroler w aktywnym ekranie cyklicznie odpytuje `timerManager.findNewlyFinishedTimer(nowMs)`. Wykrycie zakończenia dowolnego timera oznacza `alarmFired = true`, odwołuje zbędny alarm systemowy i przechodzi bezpośrednio na ekran tego timera, uruchamiając sekwencję 3 wibracji.

### 5.3. Ustawienia Motywu (`apto_settings_v1` w `LocalStorage`)
```json
{
  "themeId": "cyan"
}
```
Domyślny motyw to `cyan` (`0x00E5FF`).

---

## 6. Architektura Ekranów i Nawigacji

### 6.1. Graf Nawigacji
```text
app.js (onCreate — opcjonalny parametr wybudzenia z @zos/alarm)
  │
  ├──► Home (page/gt/home/index.page) [ekran startowy]
  │      ├── Tap "+" ──────────────────────────► Editor (mode: "create")
  │      ├── Tap "Ustawienia" ─────────────────► Settings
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
   - Góra (`y = 66`): przyciski **Dodaj (`+`)** w kolorze akcentu motywu (nieaktywny i wyszarzony przy 20 timerach) oraz **Ustawienia** (neutralny ciemny kolor).
   - Środek (`y = 160+`): siatka kart **2 w rzędzie** (`190×116 px`, zaokrąglenie `24 px`, odstęp `16 px`), posortowana malejąco po `lastUsedAt`.
   - Każda karta zbudowana jest z widocznego `BUTTON` (obsługującego `click_func` oraz `longpress_func`) oraz nieprzechwytujących dotyku (`setEnable(false)`) warstw:
     - paska postępu `FILL_RECT` kurczącego się **od lewej do prawej** wraz z upływem czasu (`calculateCardProgressRect`),
     - obramowania `STROKE_RECT`,
     - sformatowanego tekstu czasu (lub bieżącego odliczania w czasie rzeczywistym dla aktywnych timerów),
     - ikon aktywnych funkcji (**utrzymanie ekranu**, **tykanie**) — identycznych z ikonami na ekranie edycji i ukrytych, gdy opcja jest wyłączona.
   - Pusty stan (`0` timerów): wycentrowana ikona braku timerów i etykieta zlokalizowana.
   - Long-press na nieaktywnej karcie blokuje scroll (`setScrollLock`) i wyświetla overlay na bieżącej pozycji scrolla (`y = -getScrollTop()`) z przyciskami **Usuń** (natychmiastowe usunięcie) i **Edytuj**. Aktywne timery ignorują long-press.

2. **Ekran Dodawania / Edycji (`page/gt/editor/`):**
   - Zablokowany scroll strony (`setScrollLock({ lock: true })`), aby gesty przeciągania w pickerach działały płynnie i jednoznacznie.
   - **Góra (nad wskaźnikami czasu):** powiększony przełącznik **Ekran wł. (`keepScreenOn`)** z ikoną, etykietą i płynnie animowaną gałką opartą o `FILL_RECT` (z pełnymi współrzędnymi w `setProperty(hmUI.prop.MORE, ...)`).
   - **Dokładny środek ekranu (`y = 240`):** powiększone 3 kolumny wyboru czasu (`HH : MM : SS`, szerokość `124×164 px`, cyfry `60 px`, zakresy `0–23`, `0–59`, `0–59`, maks. `23:59:59`) z zapętlonym przewijaniem (`looped scrolling`):
     - kontrolowane przeciąganie pionowe (`TOUCH_DRAG_STEP_Y_PX = 52 px`, ograniczenie skoku na zdarzenie),
     - akumulator obrotu koronki cyfrowej (`onDigitalCrown`, próg `22°` + cooldown `60 ms` i reset po zmianie kierunku / bezczynności) gwarantujący 1 krok na 1 jednostkę obrotu,
     - bardzo lekkie, dławione wibracje (`haptic.scrollTick()`, cooldown `75 ms`, preferowane `SPULSE_CROWN` / `VIBRATOR_SCENE_SHORT_LIGHT`) bez opóźnień i kolejkowania.
   - **Pod wskaźnikami czasu:** powiększona karta **Tykanie (`tickIntervalSec`)** łącząca przełącznik ON/OFF (animowany `FILL_RECT`) z dedykowaną poziomą karuzelą interwałów (`1`, `5`, `10`, `15`, `30`, `60` s) animowaną w 30 FPS (`setInterval`, 33 ms) z płynnym śledzeniem palca, wygaszaniem krawędzi i sprężystym docelowym wyrównaniem.
   - **Dół ekranu (wypełniające całą dolną przestrzeń):** powiększone, symetryczne przyciski tylko z ikonami — **Anuluj** (`X`) i **OK** (ptaszek — wyłączony dla `0:00:00` przez przełączanie `prop.VISIBLE` wariantów `okBtnEnabled`/`okBtnDisabled`).

3. **Ekran Aktywnego Timera (`page/gt/timer/`):**
   - Zewnętrzny pełny łuk `ARC` (`480×480`, `x: 0, y: 0`, promień `226`, szerokość `14`) w kolorze motywu, płynnie kurczący się od `270°` do `-90°` w cyklu `33 ms` (~30 FPS).
   - Góra tarczy: wskaźnik aktualnej godziny systemowej (12h/24h).
   - Środek: duży licznik czasu z płynną animacją zmiany cyfry (interpolacja przesunięcia pionowego i podbicia koloru w pętli `33 ms`, bez alokacji nowych widżetów) oraz mniejszy podpis z pierwotną długością timera bez wiodących zer (np. `0:30`, `5:00`, `3:00:00`).
   - Dół tarczy: dwa przyciski obok siebie — **Anuluj** (zatrzymuje, resetuje i wraca do listy) oraz **Pauza / Wznów** (zmienia stan i ikonę bez utraty czasu).
   - **Keep screen on i wybudzanie:** `keepScreenOn` aktywne wyłącznie na tym ekranie i tylko dla timera z `keepScreenOn === true` (przywracane w `onDestroy()`); dla timerów bez `keepScreenOn` włączane jest `setWakeUpRelaunch({ relaunch: true })`, aby po zgaśnięciu ekranu ponowne wybudzenie zegarka wracało na aktywny licznik (resetowane przy anulowaniu / w `onDestroy()`).
   - **Tykanie:** aktywne wyłącznie na tym ekranie podczas trwającego odliczania dodatniego (`remainingMs > 0`); wywołuje lekki impuls co `tickIntervalSec` sekund.
   - **Zakończenie odliczania:** sekwencja **3 wyraźnych pojedynczych wibracji** (`VIBRATOR_SCENE_DURATION` co 850 ms) realizowana przez `services/haptic.js` i kontynuacja liczenia w wartościach ujemnych (`-0:01`, `-0:05`...) do naciśnięcia **Anuluj**.

4. **Ekran Ustawień (`page/gt/settings/`):**
   - Czysto czarne tło AMOLED (`0x000000`).
   - Przewijana lista 10 predefiniowanych motywów kolorystycznych z podglądem koloru, nazwą i zaznaczeniem aktywnego motywu.
   - Natychmiastowy zapis do `LocalStorage` oraz odświeżenie zaznaczenia przez `setProperty`.

---

## 7. Strategia Testowania i Weryfikacji

- **Testy jednostkowe (`zepp-timer-app/tests/*.test.js`):** uruchamiane poleceniem `npm test` (Node.js ESM bez emulatora). Pokrywają wszystkie moduły w `utils/` oraz klasy `*.class.js` wszystkich 4 ekranów:
  - formatowanie czasu dodatniego, zera, wartości ujemnych (`-0:05`), pełnego zakresu `0:00:01–23:59:59`, formatu 12h/24h,
  - matematykę łuku, paska postępu kurczącego się od lewej do prawej i animacji zmiany cyfry,
  - serializację i walidację uszkodzonego JSON, limity 20 timerów, brak `null` w `tickIntervalSec`, sortowanie `lastUsedAt`,
  - wielozadaniowe sesje czasowe (start, pauza, wznowienie, anulowanie, odtworzenie po zamknięciu, wykrywanie zakończenia i przejścia w czas ujemny),
  - zapętlone przewijanie kolumn `HH/MM/SS` i poziomy wybór interwałów tykania,
  - wyzwalanie tykania wyłącznie na ekranie timera i w zakresie dodatnim.
- **Audyt jakości (`zepp-qa-audit`), zgodność ze skillami Zepp OS oraz budowanie pakietu (`zeus build`):** wszystkie zmiany w kodzie i konfiguracji muszą przestrzegać wytycznych ze skilli Zepp OS w `.agents/skills/` (`zepp-os-*`, `zepp-qa-audit`, `zeus-cli`), w tym kontroli czystości importów, czyszczenia zasobów w `onDestroy()` oraz poprawnej kompilacji paczki Zepp OS 3.0.
