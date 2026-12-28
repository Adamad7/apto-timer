---
name: zepp-qa-audit
description: >-
  Testing, edge-case coverage, architectural boundary auditing, memory-leak
  inspection, and build/simulator verification for Apto-Timer. Use when writing
  unit tests, reviewing code, auditing lifecycle cleanup, or validating a Zepp OS
  build.
---

# Apto-Timer QA, Testing & Audit Runbook

## 1. Unit Testing (`zepp-timer-app/tests/`)
Run the suite from `zepp-timer-app/`:
```bash
npm test
```
(`node --test tests/*.test.js` — pure Node.js ESM, no emulator or SDK mocks required.)

### Required Coverage & Edge Cases
Cover all pure modules (`utils/timerEngine.js`, `utils/format.js`, `page/**/*.class.js`, and pure serialization helpers):
- **Boundary durations:** `0 ms`, negative inputs, very large durations (integer overflow / formatting).
- **State transitions:** Rapid `start`/`pause`/`resume`/`reset` toggling, invalid transitions from `IDLE`/`FINISHED`.
- **Precision & math:** Millisecond truncation/rounding (`Math.ceil(ms / 1000)`), progress clamping (`0.0`–`1.0`), arc angle bounds (`-90°` at 12:00 to `270°` full sweep).
- **Storage payloads:** Missing keys, malformed JSON, out-of-range preset values.

## 2. Architectural & Lifecycle Audit Checklist
Verify each item during code review or before release:
1. **Pure Core Isolation:** Confirm zero `@zos/*`, `@zeppos/*`, DOM, or mobile SDK imports in `utils/` and `page/**/*.class.js`.
2. **Resource Teardown (Anti-Leak):** Every `setInterval`/`setTimeout` handle, vibrator instance, crown/widget event listener (`offDigitalCrown`/`removeEventListener`), and display override (`resetPageBrightTime`, `setWakeUpRelaunch(false)`) in `*.page.js` is stopped/cleaned up in `onDestroy()` (and on pause/finish where applicable).
3. **Animation Loop Hygiene:** No widget recreation or avoidable object allocations inside 30–33 ms tick callbacks; updates use `setProperty(hmUI.prop.MORE, { ... })`.
4. **Geometry & Touch:** Round widgets centered on `(240, 240)` within `480×480`; no full-screen `alpha: 0` touch overlays.
5. **Localization:** All user-facing UI text externalized to `page/i18n/*.po`.
6. **Build Validation:** `zeus build` compiles cleanly with no missing target assets or packaging warnings.

## 3. Simulator Smoke Checklist (`Balance 2`, 480×480)
- Arc progress animates smoothly without framebuffer flicker or clipping.
- Touch targets respond accurately on start, pause, resume, and reset.
- Haptic feedback fires on state changes and stops cleanly on exit.
- Navigating away or exiting the app leaves no orphaned timers.
