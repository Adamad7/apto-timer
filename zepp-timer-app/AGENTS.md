# zepp-timer-app — Subproject Rules

Inherits root `AGENTS.md` invariants. Subproject-specific constraints:

- **Target:** Amazfit Balance (Zepp OS 3.0, 480×480 round AMOLED, center `(240, 240)`, QuickJS runtime — no DOM, no Node globals).
- **Commands:** Run `npm test` (`node --test tests/*.test.js`) after any logic change; run `zeus build` to verify packaging.
- **Localization:** Externalize user-facing strings to `page/i18n/*.po`.
- **Deep Reference:** Load workspace skill `zepp-os-ui` before editing `page/`, `services/`, or `app.json`; load `zepp-qa-audit` when writing tests, auditing, or preparing a release. See `ARCHITECTURE.md` for the Polish architectural overview.
