# Apto-Timer (Zepp OS 3.0) — Requirements Specification (`SPEC.md`)

## 1. Target Platform and Localization
- **Device:** Amazfit Balance (round 480×480 px AMOLED display).
- **OS:** Zepp OS 3.0 (API Level 3).
- **Languages:** English (`en-US.po`, default) and Polish (`pl-PL.po`).
- **Current time format:** adapts to the watch's system settings (12h / 24h).

---

## 2. Data Model
### Single Timer Schema
```json
{
  "id": "uuid-or-timestamp",
  "durationSec": 300,
  "lastUsedAt": 1735332540000
}
```
- **Initial state (first launch):** 3 predefined timers: `30s` (`0:30`), `1m` (`1:00`), `5m` (`5:00`).
- **Limit:** maximum of **20 saved timers**.

### Global App Settings Schema
```json
{
  "themeId": "cyan",
  "keepScreenOn": false,
  "keepOtherScreensOn": false,
  "tickIntervalSec": 0
}
```
- `keepScreenOn`: `boolean` — screen wake-lock setting applied while viewing the **Active Timer** screen (default `false`).
- `keepOtherScreensOn`: `boolean` — separate screen wake-lock setting applied across all **other screens** of the app (Timer List / Home, Add/Edit Timer, Settings including Ticking and Theme sub-views; default `false`).
- `tickIntervalSec`: `0` indicates ticking is disabled (no `null` values). Allowed values when enabled: `-1` (**Adaptive** mode — ticks at half of remaining time down to a 1-second minimum interval) or fixed intervals `1`, `5`, `10`, `15`, `30`, `60` seconds.
- `themeId`: active accent theme id from the 10-color AMOLED palette (default `"cyan"`).

---

## 3. Home Screen (Timer List / Picker)
- First view displayed immediately upon launching the app.
- **Vertical layout (scrollable list):**
  - **Top (above the most recently used timer):** two buttons side by side:
    1. **Settings** (left) — gear icon, standard/neutral color.
    2. **Add timer** (right) — plus (`+`) icon, filled with a prominent accent color (from the active theme). Disabled / inactive once the 20-timer limit is reached.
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
- **Running timers and interactions:**
  - A single tap on an **inactive** timer immediately starts it and opens its countdown screen.
  - Active timers on the list show a real-time decreasing countdown.
  - The background of a running timer card acts as a progress bar — shrinking from left to right as time passes.
  - Users can start another timer independently of those already running.
  - Tapping an already running timer opens its active countdown screen.
- **Deleting and editing timers:**
  - Long-pressing an **inactive** timer card on the list opens an **overlay with two action buttons** and a fixed full-width bottom **Back** button (`y = 382..480`, matching the Settings screens) to dismiss the overlay:
    1. **Delete** — deletes the timer immediately on tap (no extra confirmation).
    2. **Edit** — opens the timer creation/edit screen pre-filled with its current values.
  - **Running timers cannot be edited or deleted** — tapping only opens their countdown screen.

---

## 4. Add / Edit Timer Screen
- Opens as a separate page after tapping `+` on the home screen (create mode) or **Edit** in the overlay (edit mode — pre-filled with the selected timer's duration).
- **Vertical layout on the 480×480 round screen:**
  1. **Top:** screen title (`New Timer` / `Edit Timer`).
  2. **Center:** spacious **time selection** columns centered on the screen:
     - Three separate columns/fields: **hours** (`0–23`), **minutes** (`0–59`), **seconds** (`0–59`).
     - Maximum allowed duration: **23:59:59**.
     - Controlled vertical touch scrolling, tap stepping, and degree-accumulated digital crown scrolling (1 physical crown unit = 1 step; clockwise increments `+1`, counterclockwise decrements `-1`) with crisp, rate-limited physical-detent haptics on number changes.
     - **Looped scrolling** (e.g., scrolling down from `0` minutes wraps to `59`).
  3. **Bottom (filling the bottom cap of the screen):** two large side-by-side icon-only buttons with enlarged icons (48×48 px, no text labels):
     - **Cancel** (X icon) — closes the screen without saving changes.
     - **OK** (checkmark icon) — saves the new or updated timer. Disabled when the selected time is `0:00:00`.

---

## 5. Active Timer Screen
- **Outer ring:** solid native `widget.ARC` ring around the entire screen (480×480 px), initially full (360°), shrinking smoothly as time elapses with anti-aliased adaptive refresh cadence (`16–50 ms`).
- **Top of circle:** clear, enlarged current time indicator (format matching watch settings).
- **Center:**
  - Enlarged countdown display (up to `104 px`) updating directly without digit animation.
  - Small text below the main countdown showing the original duration, formatted without leading zeros (e.g., `0:30`, `5:00`, `3:00:00`).
- **Bottom of circle:** two enlarged buttons (`152×98 px`, `48×48 px` icons) side by side:
  1. **Cancel** (distinct gray pill background) — stops and resets the timer, then automatically navigates back to the timer list.
  2. **Pause / Resume / Restart** — pauses or resumes the countdown without losing remaining time while counting down; once the timer finishes (`remainingMs <= 0`), transforms into a **Restart** button (with a horizontally mirrored counter-clockwise arrow pointing left) that immediately restarts the countdown from the full original duration.
- **Keep screen on (split settings for Timer screen vs. Other screens):**
  - **Timer screen (`keepScreenOn`):** keeps the display awake while viewing an Active Timer screen (no dedicated AOD view). When disabled, normal system screen timeout applies and wake-up relaunch returns to the active timer.
  - **Other screens (`keepOtherScreensOn`):** independently keeps the display awake on all remaining screens of the app (Timer List / Home, Add/Edit Timer, and Settings including Ticking & Theme sub-views), taking effect immediately when toggled in Settings.
  - Display wake-locks are synchronized on every screen/view transition and released when disabled or when exiting the app.
- **Ticking (global interval / adaptive vibrations):**
  - Active **only** when the user is directly on an active timer screen, the timer is actively counting down (`remainingMs > 0`), and the global ticking mode is enabled (`tickIntervalSec !== 0`).
  - In **Adaptive** mode (`tickIntervalSec === -1`), ticks fire at half of the remaining time (`T/2, T/4, T/8, ...`), capped at a minimum 1-second interval (stopping once the next halving falls below 1 second — e.g. for a 1-minute timer: 30s, 15s, 7.5s, 3.75s, 1.875s, and no ticking below that).
- **Background operation and exiting the app:**
  - Leaving the timer screen without canceling does not stop the countdown — the timer keeps running in the background and moves to the top of the list with a live countdown and shrinking background.
  - Timers continue running in the background **even after the app is completely closed** (countdown state should be restored using a saved timestamp / Zepp OS system alarm).
- **Countdown completion:**
  - When any timer finishes (including in the background or after exiting the app), the app brings the user to that timer's screen.
  - Triggers **3 quick, crisp single vibrations** in sequence separated by clean pauses (~150–180 ms, no overlap).
  - After reaching zero, the timer continues counting into **negative values** (e.g., `-0:05`) until **Cancel** or **Restart** is pressed.

---

## 6. Settings Screen & Sub-Screens
- **App background:** pure black (`0x000000` / `#000000`) — optimal for the Amazfit Balance AMOLED display.
- **Main Settings screen** displays **4 scrollable rows** (inside a `VIEW_CONTAINER` above the fixed bottom Back button) with clear typography and a single medium-strong haptic confirmation on switch/option changes (soft haptic taps are used for general navigation/actions):
  1. **Timer screen — Keep screen on** (`keepScreenOn`) — ON/OFF toggle switch controlling screen wake-lock on the Active Timer screen (persisted in storage).
  2. **Other screens — Keep screen on** (`keepOtherScreensOn`) — ON/OFF toggle switch controlling screen wake-lock on all other app screens (persisted in storage; takes effect immediately on the Settings screen).
  3. **Ticking** — displays current selection (`Off`, `Adaptive`, or `<N>s`) and opens a scrollable **Ticking Interval Selection** sub-view listing `Off` (`0`), `Adaptive` (`-1`, first in the interval list), and all allowed fixed intervals (`1`, `5`, `10`, `15`, `30`, `60` seconds).
  4. **Theme** — displays the active accent color swatch and opens a scrollable **Theme Color Selection** sub-view listing all **10 predefined colors**.
- **Bottom Back Button on every Settings screen:** all three Settings screens (Main Settings, Ticking Selection, Theme Selection) include a fixed full-width **Back** button filling the entire bottom cap of the 480×480 round screen (`y = 382..480`), allowing one-tap navigation back without requiring a swipe gesture.
- All settings are persisted in storage; the selected accent color is applied to the add-timer button, active countdown arc, switches, and other accent elements.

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
