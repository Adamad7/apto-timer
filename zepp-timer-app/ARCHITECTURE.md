# Architektura Subprojektu: `zepp-timer-app` (Zepp OS 3.0)

Pełna, aktualna dokumentacja architektury całej aplikacji znajduje się w głównym pliku [`../ARCHITECTURE.md`](../ARCHITECTURE.md) (obok [`../SPEC.md`](../SPEC.md)).

> **Zasada utrzymania:** Przy każdej zmianie funkcjonalności lub architektury subprojektu należy zaktualizować główny `ARCHITECTURE.md` oraz `SPEC.md`.

## Kluczowe skróty dla `zepp-timer-app`
- **Ekrany (Triad Pattern w `page/gt/`):**
  - `home/` — lista timerów (2 w rzędzie), przyciski `+` / Ustawienia, pasek postępu aktywnych kart, overlay `Edytuj / Usuń`.
  - `editor/` — tworzenie i edycja timera (3 zapętlone kolumny `HH:MM:SS`, `keepScreenOn`, poziomy wybór `tickIntervalSec`, ikony `Anuluj / OK`).
  - `timer/` — ekran aktywnego odliczania (łuk 360° w 30 FPS, zegar systemowy 12h/24h, animacja zmiany cyfr, ujemny czas, 3 wibracje końca, opcjonalne `keepScreenOn` i tykanie).
  - `settings/` — wybór jednego z 10 kolorów akcentu AMOLED na czysto czarnym tle `#000000`.
- **Czysty rdzeń (`utils/`):** `themes.js`, `format.js`, `timerEngine.js`, `timerStore.js` — zero importów `@zos/*`.
- **Usługi platformowe (`services/`):** `safeLifecycle.js`, `appState.js`, `storage.js`, `alarm.js`, `timerManager.js`, `haptic.js`, `display.js`, `clock.js`.
- **Testy i build:** `npm test` (`node --test tests/*.test.js`), `zeus build`.
