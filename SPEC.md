# Apto-Timer (Zepp OS 3.0) — Requirements Specification (`SPEC.md`)

## 1. Target Platform and Localization
- **Device:** Amazfit Balance (round 480×480 px AMOLED display).
- **OS:** Zepp OS 3.0 (API Level 3).
- **Languages:** English (`en-US.po`, default) and Polish (`pl-PL.po`).
- **Current time format:** adapts to the watch's system settings (12h / 24h).

---

## 2. Data Model (Single Timer Schema)
```json
{
  "id": "uuid-or-timestamp",
  "durationSec": 300,
  "keepScreenOn": true,
  "tickIntervalSec": 10,
  "lastUsedAt": 1735332540000
}
```
- `tickIntervalSec`: `0` indicates ticking is disabled (no `null` values). Allowed values when enabled: `1`, `5`, `10`, `15`, `30`, `60`.
- **Initial state (first launch):** 3 predefined timers: `30s` (`0:30`), `1m` (`1:00`), `5m` (`5:00`).
- **Limit:** maximum of **20 saved timers**.

---

## 3. Home Screen (Timer List / Picker)
- First view displayed immediately upon launching the app.
- **Vertical layout (scrollable list):**
  - **Top (above the most recently used timer):** two buttons side by side:
    1. **Add timer** — plus (`+`) icon, filled with a prominent accent color (from the active theme). Disabled / inactive once the 20-timer limit is reached.
    2. **Settings** — gear icon, standard/neutral color.
  - **Center (default / first position):** most recently used timer.
  - **Bottom (below it):** remaining saved timers.
- **Empty list:** when all timers are deleted, display an empty state with an icon indicating no timers.
- **Timer card appearance:**
  - Rounded rectangles.
  - Initially test a **2-per-row** layout (fallback: 1 per row if it proves more readable on the round 480×480 px screen).
- **Time formatting on cards:**
  - Minimum required information, without unnecessary leading zeros:
    - under 1 minute: e.g., `0:30`
    - minutes and seconds: e.g., `30:00`
    - hours, minutes, and seconds: e.g., `3:00:00`
- **Sorting:** descending by `lastUsedAt` (most recently used / launched timer is always first).
- **Feature indicators on list items:**
  - Icons for enabled options: **keep screen on** and **ticking (interval vibrations)**.
  - Icons must be identical to those on the timer creation screen.
  - If a feature is disabled, its icon is not displayed.
- **Running timers and interactions:**
  - A single tap on an **inactive** timer immediately starts it and opens its countdown screen.
  - Active timers on the list show a real-time decreasing countdown.
  - The background of a running timer card acts as a progress bar — shrinking from left to right as time passes.
  - Users can start another timer independently of those already running.
  - Tapping an already running timer opens its active countdown screen.
- **Deleting and editing timers:**
  - Long-pressing an **inactive** timer card on the list opens an **overlay with two buttons**:
    1. **Delete** — deletes the timer immediately on tap (no extra confirmation).
    2. **Edit** — opens the timer creation/edit screen pre-filled with its current values.
  - **Running timers cannot be edited or deleted** — tapping only opens their countdown screen.

---

## 4. Add / Edit Timer Screen
- Opens as a separate page after tapping `+` on the home screen (create mode) or **Edit** in the overlay (edit mode — pre-filled with the selected timer's values).
- **Vertical layout on the 480×480 round screen:**
  1. **Top (above time pickers):** larger **Keep screen on** pill with icon, short label, and animated ON/OFF switch.
  2. **Center (`y = 240`):** larger **time selection** columns dead-centered on the screen:
     - Three separate columns/fields: **hours** (`0–23`), **minutes** (`0–59`), **seconds** (`0–59`).
     - Maximum allowed duration: **23:59:59**.
     - Controlled vertical touch scrolling, tap stepping, and degree-accumulated digital crown scrolling (1 physical crown unit = 1 step) with ultra-light, rate-limited haptic ticks.
     - **Looped scrolling** (e.g., scrolling down from `0` minutes wraps to `59`).
  3. **Below time pickers:** larger **Ticking** pill with icon, short label, animated ON/OFF switch, and a dedicated **smoothly animated horizontal X-axis interval carousel** (`1`, `5`, `10`, `15`, `30`, `60` seconds).
  4. **Bottom (filling the entire bottom area of the screen):** two large side-by-side icon-only buttons (no text labels):
     - **Cancel** (X icon) — closes the screen without saving changes.
     - **OK** (checkmark icon) — saves the new or updated timer. Disabled when the selected time is `0:00:00`.

---

## 5. Active Timer Screen
- **Outer ring:** solid arc around the entire screen (480×480 px), initially full (360°), smoothly shrinking as time elapses.
- **Top of circle:** simple current time indicator (small text, format matching watch settings).
- **Center:**
  - Large countdown display with a smooth, satisfying digit-change animation.
  - Small text below the main countdown showing the original duration, formatted without leading zeros (e.g., `0:30`, `5:00`, `3:00:00`).
- **Bottom of circle:** two buttons side by side:
  1. **Cancel** — stops and resets the timer, then automatically navigates back to the timer list.
  2. **Pause / Resume** — pauses or resumes the countdown without losing remaining time (icon/label changes based on state).
- **Keep screen on:**
  - Active **only** when the user is directly on the screen of a timer with this option enabled.
  - When active, the normal timer screen remains visible continuously (no dedicated AOD view).
  - On all other screens and for timers without this option, screen timeout is not blocked.
- **Ticking (interval vibrations):**
  - Active **only** when the user is directly on that timer's screen (and the timer is actively counting down).
- **Background operation and exiting the app:**
  - Leaving the timer screen without canceling does not stop the countdown — the timer keeps running in the background and moves to the top of the list with a live countdown and shrinking background.
  - Timers continue running in the background **even after the app is completely closed** (countdown state should be restored using a saved timestamp / Zepp OS system alarm).
- **Countdown completion:**
  - When any timer finishes (including in the background or after exiting the app), the app brings the user to that timer's screen.
  - Triggers **3 distinct vibrations** in sequence.
  - After reaching zero, the timer continues counting into **negative values** (e.g., `-0:05`) until the **Cancel** button is pressed.

---

## 6. Settings Screen
- **App background:** pure black (`0x000000` / `#000000`) — optimal for the Amazfit Balance AMOLED display.
- Allows changing the app theme (accent) color to one of **10 predefined colors**.
- The selected color is persisted in storage and applied to the add-timer button, active countdown arc, and other accent elements.

### Predefined 10-Color Theme Palette (for Black AMOLED Background)

| # | Theme Name | HEX (CSS) | Zepp OS (`0xRRGGBB`) | Characteristics |
|---|---|---|---|---|
| 1 | Cyan (default) | `#00E5FF` | `0x00E5FF` | Crisp cool cyan, great contrast |
| 2 | Electric Blue | `#2979FF` | `0x2979FF` | Classic, legible blue |
| 3 | Mint Green | `#00E676` | `0x00E676` | Vibrant mint, fits time and sports |
| 4 | Lime Pulse | `#C6FF00` | `0xC6FF00` | Energetic lime, high visibility |
| 5 | Amber Gold | `#FFC400` | `0xFFC400` | Warm amber, easy on the eyes at night |
| 6 | Sunset Orange | `#FF6D00` | `0xFF6D00` | Bold orange, readable in sunlight |
| 7 | Coral Red | `#FF5252` | `0xFF5252` | Modern red (less harsh than `#FF0000`) |
| 8 | Hot Pink | `#FF4081` | `0xFF4081` | High-contrast vibrant pink |
| 9 | Soft Violet | `#B388FF` | `0xB388FF` | Pastel violet, clean on black |
| 10 | Pure Silver | `#E0E0E0` | `0xE0E0E0` | Minimalist, bright neutral accent |

```json
[
  { "id": "cyan",   "name": "Cyan",          "hex": 0x00E5FF },
  { "id": "blue",   "name": "Electric Blue", "hex": 0x2979FF },
  { "id": "mint",   "name": "Mint Green",    "hex": 0x00E676 },
  { "id": "lime",   "name": "Lime Pulse",    "hex": 0xC6FF00 },
  { "id": "amber",  "name": "Amber Gold",    "hex": 0xFFC400 },
  { "id": "orange", "name": "Sunset Orange", "hex": 0xFF6D00 },
  { "id": "coral",  "name": "Coral Red",     "hex": 0xFF5252 },
  { "id": "pink",   "name": "Hot Pink",      "hex": 0xFF4081 },
  { "id": "violet", "name": "Soft Violet",   "hex": 0xB388FF },
  { "id": "silver", "name": "Pure Silver",   "hex": 0xE0E0E0 }
]
```

---

## 7. Development Guidelines & Zepp OS Skills Compliance
- All contributors and AI agents working on the Zepp OS application **must** follow the platform guidelines, API compatibility rules (`API_LEVEL`), widget specifications, lifecycle patterns, and best practices defined in the workspace Zepp OS skills under `.agents/skills/`:
  - `zepp-os-fundamentals`, `zepp-os-navigation-lifecycle`, `zepp-os-ui`, `zepp-os-background-scheduling`, `zepp-os-settings-storage`, `zepp-os-device-system`, `zepp-os-sensors`, `zepp-os-app-control`, `zepp-os-best-practices`, `zeus-cli`, and `zepp-qa-audit`.
- Before implementing or modifying any Zepp OS feature, manifest (`app.json`), widget, service, or lifecycle hook, consult the corresponding skill and its reference documentation to ensure strict compliance with Zepp OS 3.0 (API Level 3).
