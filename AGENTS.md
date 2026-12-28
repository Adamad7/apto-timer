# Apto-Timer — Workspace Agent Rules

## Repository Map
- `zepp-timer-app/` — Amazfit Balance smartwatch app (Zepp OS 3.0 / API 3, 480×480 round AMOLED, ESM `"type": "module"`).
- *(Future)* Mobile companion apps sharing pure core logic.

## Architectural Invariants
1. **Pure Core Isolation:** Modules in `utils/` and `page/**/*.class.js` must NEVER import `@zos/*`, `@zeppos/*`, DOM, or mobile SDKs. They must run directly in Node.js without shims or mocks.
2. **Screen Triad Pattern:** Every Zepp OS screen splits into `*.page.js` (lifecycle, widgets, timers), `*.class.js` (pure state machine & math), and `*.style.js` (layout & geometry). Never embed timing math in UI callbacks.
3. **Embedded Runtime Safety:** Use `@zos/timer` (never `setInterval`/`setTimeout`), mutate widgets via `setProperty` instead of recreating them, and stop all timers/listeners in `onDestroy()`.
4. **Testability First:** Any change to timing math, angle mapping, formatting, or state transitions must include Node.js unit tests.
5. **Simplicity:** Favor small, single-purpose modules over unnecessary abstractions.
6. **Living Documentation:** `SPEC.md` and `ARCHITECTURE.md` are the authoritative specification and architecture documents. Any future change to functionality, data models, UI flows, or architecture MUST also update `SPEC.md` and/or `ARCHITECTURE.md` accordingly.

## Commands (`zepp-timer-app/`)
- Unit tests: `npm test` (`node --test tests/*.test.js`)
- Build bundle: `zeus build`

## On-Demand Skills & Token Efficiency
- Detailed platform rules and checklists live in `.agents/skills/` (loaded on demand):
  - `zepp-os-ui` — Zepp OS 3.0 widgets, geometry, timers, storage, routing, haptics, and i18n.
  - `zepp-qa-audit` — TDD edge-case matrix, architectural/memory-leak audit, and simulator/build verification.
- Respect `.agentignore` (skip `node_modules/`, `dist/`, lockfiles, binary assets). Prefer targeted file reads over broad scans.
