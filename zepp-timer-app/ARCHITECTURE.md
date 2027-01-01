# Architektura Subprojektu: `zepp-timer-app` (Zepp OS 3.0)

Pełna, aktualna dokumentacja architektury całej aplikacji znajduje się w głównym pliku [`../ARCHITECTURE.md`](../ARCHITECTURE.md) (obok [`../SPEC.md`](../SPEC.md)).

> **Zasada utrzymania:** Przy każdej zmianie funkcjonalności lub architektury subprojektu należy zaktualizować główny `ARCHITECTURE.md` oraz `SPEC.md`.

## Kluczowe skróty dla `zepp-timer-app`
- **Ekrany (3 strony routera w `app.json`, wzorzec Triad w `page/gt/`):**
  - `home/` + `timer/` (`*.class.js` / `*.style.js`) — zunifikowana strona listy timerów (`VIEW_CONTAINER`, 1 `BUTTON` na nieaktywną kartę, adaptacyjne bezalokacyjne odświeżanie `200–500 ms` + `setTimeout` tła, overlay `Edytuj / Usuń` bez `replace()`) oraz reużywanego widoku aktywnego odliczania (`timerGroup` z natywnymi `widget.ARC`, adaptacyjny interwał `16–50 ms` z nadpróbkowaniem 2× / `1 Hz` overdue / `1/min` paused, zegar 12h/24h odświeżany co minutę, ujemny czas, 3 wibracje końca, tykanie stałe/adaptacyjne) z natychmiastowym przełączaniem `Home ↔ Timer` bez routera.
  - `editor/` — tworzenie i edycja timera (3 zapętlone kolumny `HH:MM:SS`, odwrócony kierunek koronki, delikatna haptyka, ikony `Anuluj / OK`, pojedynczy `setTimeout` monitora tła).
  - `settings/` + `settings-ticking/` + `settings-theme/` — zunifikowany ekran ustawień globalnych (przewijany widok główny `VIEW_CONTAINER` z osobnymi przełącznikami nieusypiania ekranu timera i pozostałych ekranów + leniwe pod-widoki `VIEW_CONTAINER` dla Tykania i Motywu + wspólny pełnoszerokościowy dolny przycisk powrotu).
- **Czysty rdzeń (`utils/`):** `themes.js`, `format.js`, `timerEngine.js`, `timerStore.js` — zero importów `@zos/*`.
- **Usługi platformowe (`services/`):** `safeLifecycle.js`, `appState.js`, `runtime.js`, `px.js`, `storage.js`, `alarm.js`, `timerManager.js`, `haptic.js`, `display.js`, `clock.js` (singletony hostowane raz w `app.js` `globalData.services`).
- **Testy i build:** `npm test` (`node --test tests/*.test.js`), `zeus build`.
