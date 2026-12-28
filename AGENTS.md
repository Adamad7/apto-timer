# Apto-Timer — Workspace Agent Rules

## Repository Map
- `zepp-timer-app/` — Amazfit Balance smartwatch app (Zepp OS 3.0 / API 3, 480×480 round AMOLED, ESM `"type": "module"`).
- *(Future)* Mobile companion apps sharing pure core logic.

## Architectural Invariants
1. **Pure Core Isolation:** Modules in `utils/` and `page/**/*.class.js` must NEVER import `@zos/*`, `@zeppos/*`, DOM, or mobile SDKs. They must run directly in Node.js without shims or mocks.
2. **Screen Triad Pattern:** Every Zepp OS screen splits into `*.page.js` (lifecycle, widgets, timers), `*.class.js` (pure state machine & math), and `*.style.js` (layout & geometry). Never embed timing math in UI callbacks.
3. **Embedded Runtime Safety:** Use standard JS `setInterval`/`setTimeout` (with `clearInterval`/`clearTimeout`) in foreground pages, `@zos/alarm` for background wakeups across app exit (note: `@zos/timer` `createSysTimer` requires API Level 4.0 and `app-service`), mutate widgets via `setProperty` instead of recreating them, wrap `App`/`Page` lifecycle hooks for error capture, and clean up all timers/listeners in `onDestroy()`.
4. **Testability First:** Any change to timing math, angle mapping, formatting, or state transitions must include Node.js unit tests.
5. **Simplicity:** Favor small, single-purpose modules over unnecessary abstractions.
6. **Living Documentation:** `SPEC.md` and `ARCHITECTURE.md` are the authoritative specification and architecture documents. Any future change to functionality, data models, UI flows, or architecture MUST also update `SPEC.md` and/or `ARCHITECTURE.md` accordingly.

## Commands (`zepp-timer-app/`)
- Unit tests: `npm test` (`node --test tests/*.test.js`)
- Build bundle: `zeus build`

## On-Demand Skills & Zepp OS Compliance
- **Mandatory Zepp OS Skills Adherence:** All agents working on `zepp-timer-app/` **MUST** follow the guidelines, API rules (`API_LEVEL`), widget constraints, and best practices defined in the workspace Zepp OS skills under `.agents/skills/`:
  - `zepp-os-fundamentals` — `app.json` manifest, permissions, targets, `designWidth`, runtime contexts.
  - `zepp-os-navigation-lifecycle` — `App()`/`Page()` lifecycle, `@zos/router`, `@zos/page` scroll/swipe.
  - `zepp-os-ui` — `@zos/ui` widgets, `setProperty` constraints, `px()` screen adaptation, `redraw()`, events.
  - `zepp-os-background-scheduling` — foreground JS timers vs `@zos/alarm` vs `@zos/app-service` / `@zos/timer` (`API_LEVEL >= 4.0`).
  - `zepp-os-settings-storage` — `@zos/storage` `LocalStorage` / `@zos/fs`.
  - `zepp-os-device-system` — `@zos/display`, `@zos/interaction` (crown/keys/gestures), `@zos/settings`, `@zos/i18n`, `@zos/utils`.
  - `zepp-os-sensors` — `@zos/sensor` (`Vibrator`, `Time`, etc.).
  - `zepp-os-app-control` — `@zos/app` permissions and app controls.
  - `zepp-os-best-practices` — lifecycle error capture (`SafeApp`/`SafePage`), logging, i18n, modern `@zos/*` APIs.
  - `zeus-cli` & `zepp-qa-audit` — TDD edge-case matrix, architectural/memory-leak audit, and build/simulator verification.
- Respect `.agentignore` (skip `node_modules/`, `dist/`, lockfiles, binary assets). Prefer targeted file reads over broad scans.
