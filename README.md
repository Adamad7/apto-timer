# Apto Timer

**A fast, precision multi-timer smartwatch app built for Zepp OS 3.0 (Amazfit Balance).**

![Zepp OS](https://img.shields.io/badge/Zepp%20OS-3.0%20(API%203)-00E5FF?style=flat-square)
![Target Device](https://img.shields.io/badge/Device-Amazfit%20Balance%20(480%C3%97480%20AMOLED)-1A1A1D?style=flat-square)
![Tests](https://img.shields.io/badge/Node.js%20Tests-56%20Passing-00E676?style=flat-square)
![Languages](https://img.shields.io/badge/i18n-EN%20%7C%20PL-2979FF?style=flat-square)
![License](https://img.shields.io/badge/License-GPL--3.0-FFC400?style=flat-square)

Apto Timer is designed from the ground up for effortless one-handed watch use, pure-black AMOLED legibility, tactile haptic feedback, and zero-stutter performance on embedded smartwatch hardware. Run multiple independent timers simultaneously, feel adaptive interval ticks without looking at your wrist, and rely on persistent system alarms that wake the watch even after the app is closed.

---

## Screenshots

<table>
  <tr>
    <td align="center" width="25%">
      <img src="docs/screenshots/01-home-list.png" width="210" alt="Home Screen — Timer List" /><br />
      <sub><b>Timer List (Home)</b><br />2-column grid with live shrinking progress bars</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/screenshots/02-home-overlay.png" width="210" alt="Long-Press Overlay" /><br />
      <sub><b>Quick Actions Overlay</b><br />Long-press any idle timer to Edit or Delete</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/screenshots/03-timer-running.png" width="210" alt="Active Timer Screen" /><br />
      <sub><b>Active Countdown</b><br />360° native arc ring, system clock &amp; controls</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/screenshots/04-timer-overdue.png" width="210" alt="Overdue Timer Screen" /><br />
      <sub><b>Finished &amp; Overdue</b><br />Negative counting &amp; one-tap Restart</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="25%">
      <img src="docs/screenshots/05-editor.png" width="210" alt="Add / Edit Timer Screen" /><br />
      <sub><b>Add / Edit Timer</b><br />Looped HH:MM:SS picker with Digital Crown</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/screenshots/06-settings-main.png" width="210" alt="Main Settings Screen" /><br />
      <sub><b>Settings</b><br />Split Keep-Screen-On toggles, Ticking &amp; Theme</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/screenshots/07-settings-ticking.png" width="210" alt="Ticking Interval Settings" /><br />
      <sub><b>Ticking Intervals</b><br />Off, Adaptive (T/2), or 1s–60s fixed steps</sub>
    </td>
    <td align="center" width="25%">
      <img src="docs/screenshots/08-settings-theme.png" width="210" alt="AMOLED Theme Picker" /><br />
      <sub><b>AMOLED Themes</b><br />10 high-contrast accents on pure black</sub>
    </td>
  </tr>
</table>

---

## Key Features

### Multi-Timer Management & Background Continuity
- **Up to 20 saved timers**, initialized with 3 ready-to-use presets (`0:30`, `1:00`, `5:00`) and automatically sorted by most recently used (`lastUsedAt`).
- **Concurrent independent timers:** start any number of timers in parallel; active cards on the Home screen display a live countdown and a background progress bar shrinking smoothly from left to right.
- **Persistent background execution:** leaving the timer screen or closing the app completely never interrupts a running timer. Timestamps are persisted in `LocalStorage` and backed by `@zos/alarm` system wakeups so the watch automatically opens the finished timer when time is up.
- **Quick management:** long-press any inactive timer card to open the **Edit / Delete** overlay (running timers are protected from accidental edits or deletion).

### Precision Active Timer & Overdue Tracking
- **Full-screen 360° outer ring:** rendered natively with `widget.ARC` around the 480×480 round display.
- **Glanceable layout:** system current time (automatically adapting to the watch's **12h / 24h** setting) at the top, large centered countdown (up to `104 px`), original duration subtitle formatted without redundant leading zeros (`0:30`, `5:00`, `3:00:00`), and large bottom **Cancel** + **Pause / Resume** buttons.
- **Completion & Overdue mode:** reaching `0:00` triggers **3 quick, crisp, non-overlapping vibrations**, transitions into negative overdue counting (`-0:01`, `-0:05`, ...), and transforms the secondary button into a **Restart** action to relaunch the full duration in one tap.

### Adaptive & Interval Haptic Ticking
- Optional gentle haptic ticks while actively viewing a running countdown (`remainingMs > 0`):
  - **Adaptive mode (`T/2`):** ticks at half of the remaining time (`T/2, T/4, T/8, ...`) down to a 1-second minimum interval (e.g. for a 1-minute timer: `30s`, `15s`, `7.5s`, `3.75s`, `1.875s`, then stops below 1s).
  - **Fixed intervals:** `1 s`, `5 s`, `10 s`, `15 s`, `30 s`, or `60 s`.

### Independent Keep-Screen-On Controls
- Split into two separate, persistent global toggles in **Settings**:
  - **Timer screen (`keepScreenOn`):** keeps the display awake while viewing an active countdown. When disabled, normal system screen timeout applies and `setWakeUpRelaunch` brings you right back to the active timer on wake.
  - **Other screens (`keepOtherScreensOn`):** independently keeps the display awake across the Timer List, Editor, and Settings screens, taking effect immediately when toggled.

### Watch-First Timer Editor
- Three spacious, **looped** columns (`HH` `0–23`, `MM` `0–59`, `SS` `0–59`, up to `23:59:59`).
- **Digital Crown + Touch support:** degree-accumulated crown scrolling (1 physical unit = 1 step; clockwise `+1`, counterclockwise `-1`), controlled touch drag, and tap stepping — all paired with crisp, rate-limited physical-detent haptics.
- **Bottom-cap controls:** large icon-only **Cancel** and **OK** buttons (OK automatically disables at `0:00:00`).

### Pure Black AMOLED UI, 10 Themes & Localization
- Pure `#000000` background crafted for OLED power efficiency and high contrast in both sunlight and darkness.
- **Full-width bottom Back button** on every Settings view for effortless one-tap navigation without swipe gestures.
- **Localization:** English (`en-US`, default) and Polish (`pl-PL`) via `@zos/i18n`.

<details>
<summary><b>View all 10 curated AMOLED accent themes</b></summary>

| # | Theme Name | Hex | Zepp OS Constant | Character |
|---|---|---|---|---|
| 1 | **Cyan** *(default)* | `#00E5FF` | `0x00E5FF` | Crisp cool cyan, high contrast |
| 2 | **Electric Blue** | `#2979FF` | `0x2979FF` | Classic legible blue |
| 3 | **Mint Green** | `#00E676` | `0x00E676` | Vibrant mint for time & sports |
| 4 | **Lime Pulse** | `#C6FF00` | `0xC6FF00` | Energetic high-visibility lime |
| 5 | **Amber Gold** | `#FFC400` | `0xFFC400` | Warm amber, comfortable at night |
| 6 | **Sunset Orange** | `#FF6D00` | `0xFF6D00` | Bold orange, readable in sunlight |
| 7 | **Coral Red** | `#FF5252` | `0xFF5252` | Modern red, softer than `#FF0000` |
| 8 | **Hot Pink** | `#FF4081` | `0xFF4081` | High-contrast vibrant pink |
| 9 | **Soft Violet** | `#B388FF` | `0xB388FF` | Clean pastel violet on black |
| 10 | **Pure Silver** | `#E0E0E0` | `0xE0E0E0` | Minimalist bright neutral accent |

</details>

---

## Performance & Embedded Engineering

Smartwatch runtimes (QuickJS on Zepp OS 3.0) have tight CPU, memory, and flash I/O budgets. Apto Timer is engineered specifically to feel instantaneous on real hardware:

- **~0 ms Screen Transitions (Consolidated 3-Page Architecture):** Reduced router pages from 6 down to 3 (`home`, `editor`, `settings`). `Home ↔ Active Timer` and `Settings ↔ Ticking / Theme` switch instantaneously inside shared pages using lazily constructed `VIEW_CONTAINER`s and reusable widget groups (`prop.VISIBLE`), avoiding repeated `.page.bin` loads and widget teardown/recreation.
- **Shared Singleton Runtime & RAM Caching:** Platform services (`storage`, `timerManager`, `haptic`, `clockService`, `display`) are instantiated once in `app.js` (`App.globalData.services`) and consumed by pages through a lightweight `services/runtime.js` accessor. `LocalStorage` payloads, `px()` scaling (`services/px.js`), 12h/24h clock format, and haptic hardware profiles are cached in RAM to eliminate redundant flash reads, `JSON.parse`, and IPC overhead.
- **Zero-Stutter Deferred Flash & Alarm I/O (`deferIo: "on_exit"`):** While the Active Timer ring is animating, flash persistence and `@zos/alarm` writes are held in RAM and flushed automatically upon returning to Home, pausing, or in `onDestroy()`. Background timer completion checks use a single exact `setTimeout` (`findNextDueDelayMs`) instead of periodic polling loops.
- **Native `widget.ARC` & Zero-Allocation Render Loop:** Uses hardware-accelerated `widget.ARC` (no bitmap `CANVAS` frame buffer), pre-allocated property objects, and a zero-allocation `evaluateInto()` loop that only mutates the arc when the quantized integer degree changes (`toArcEndAngle`). Refresh cadence adapts dynamically: `16–50 ms` while running (≥2× Nyquist rate for 1° steps), exact `1 Hz` when overdue, and `1/min` when paused.
- **Lifecycle Resilience:** Top-level `App()` and `Page()` hooks are wrapped with `safeLifecycle.js` for full stack-trace logging, and every timer, listener, gesture, digital crown binding, vibration, and display lock is deterministically released in `onDestroy()`.

---

## Architecture & Project Structure

Apto Timer enforces two strict architectural invariants across the codebase:

1. **Pure Core Isolation:** All domain modules in `utils/` and screen state machines in `page/**/*.class.js` have **zero** `@zos/*`, `@zeppos/*`, or DOM imports. They execute and are unit-tested directly in Node.js without mocks or emulators.
2. **Screen Triad Pattern:** Every screen cleanly separates platform lifecycle & widgets (`index.page.js`), pure state & math (`index.class.js`), and 480×480 layout constants (`index.style.js`).

```text
apto-timer/
├── README.md                        # Project overview (this file)
├── SPEC.md                          # Authoritative functional requirements specification
├── ARCHITECTURE.md                  # Detailed system architecture & data flow documentation
├── AGENTS.md                        # Workspace engineering & Zepp OS compliance rules
└── zepp-timer-app/                  # Zepp OS 3.0 smartwatch application (ESM)
    ├── app.json                     # Zepp OS 3.0 manifest (3 pages, permissions, i18n)
    ├── app.js                       # App entry point, singleton services & alarm wakeup handling
    ├── assets/gt.r/                 # 480×480 round display icons & PNG assets
    ├── utils/                       # Pure JS domain core (0 @zos/* imports)
    │   ├── format.js                # Duration, overdue (-0:05) & 12h/24h time formatting
    │   ├── themes.js                # 10 AMOLED themes & contrast/dimming helpers
    │   ├── timerEngine.js           # Progress, arc quantization, adaptive cadence & card bars
    │   └── timerStore.js            # Validation, presets, 20-timer limit, multi-timer sessions
    ├── services/                    # Zepp OS 3.0 platform adapters (@zos/*)
    │   ├── runtime.js               # Lightweight page accessor to App.globalData.services
    │   ├── storage.js               # LocalStorage with in-memory cache & deferred flush
    │   ├── timerManager.js          # Multi-timer lifecycle orchestrator & alarm queue
    │   ├── alarm.js                 # @zos/alarm scheduling & cancellation
    │   ├── display.js               # Split keep-screen-on & setWakeUpRelaunch adapter
    │   ├── haptic.js                # Multi-profile Vibrator service (scroll, tap, toggle, tick, finish)
    │   ├── clock.js                 # System Time & cached 12h/24h format adapter
    │   ├── px.js                    # Cached screen scale helper
    │   ├── appState.js              # Route params & alarm wakeup state helpers
    │   └── safeLifecycle.js         # App/Page lifecycle error-capture wrappers
    ├── page/
    │   ├── i18n/                    # en-US.po & pl-PL.po translations
    │   └── gt/
    │       ├── home/                # Unified Home List + Active Timer page
    │       ├── timer/               # Active Timer pure logic & styles
    │       ├── editor/              # Add / Edit Timer page (HH:MM:SS + Digital Crown)
    │       ├── settings/            # Unified Settings page (Main + Ticking + Theme sub-views)
    │       ├── settings-ticking/    # Ticking selection pure logic & styles
    │       └── settings-theme/      # Theme selection pure logic & styles
    └── tests/                       # Node.js unit test suite (56 tests / 19 suites)
```

For full technical specifications and architecture diagrams, see [`SPEC.md`](./SPEC.md) and [`ARCHITECTURE.md`](./ARCHITECTURE.md).

---

## Getting Started

### Prerequisites
- **Node.js** `>= 18` (ESM support for running the built-in `node --test` runner)
- **Zeus CLI** (`@zeppos/zeus-cli`):
  ```bash
  npm install -g @zeppos/zeus-cli
  ```
- **Zepp OS Simulator** (for desktop testing) or an **Amazfit Balance** watch with **Developer Mode** enabled in the Zepp App.

### Run Unit Tests
All core math, formatting, session orchestration, and screen state machines run directly in Node.js with zero external test dependencies:

```bash
cd zepp-timer-app
npm test
```

### Live Preview in the Zepp OS Simulator
1. Launch the **Zepp OS Device Simulator** and select **Amazfit Balance** (480×480 round).
2. Run:
   ```bash
   cd zepp-timer-app
   zeus dev
   ```

### Install on a Physical Watch
Ensure you are logged in (`zeus login`) and Developer Mode is enabled in the Zepp phone app, then generate a QR code to install directly on your watch:

```bash
cd zepp-timer-app
zeus preview
```

### Build Production Package (`.zab`)
```bash
cd zepp-timer-app
zeus build
```
The compiled `.zab` package is generated in `zepp-timer-app/dist/`.

---

## Permissions

Declared in [`zepp-timer-app/app.json`](./zepp-timer-app/app.json):

| Permission | Purpose |
|---|---|
| `data:os.device.info` | Reads display dimensions for `px()` layout scaling. |
| `device:os.local_storage` | Persists saved timers, active timer sessions, and global settings across restarts. |
| `device:os.alarm` | Schedules system alarms to wake the watch and open finished timers in the background or after app exit. |

---

## Roadmap

- [ ] Additional Zepp OS round/square device targets
- [ ] Mobile companion apps (Android / iOS) sharing the pure JS core (`utils/`)

---

## License

This project is licensed under the **GNU General Public License v3.0** — see the [`LICENSE`](./LICENSE) file for details.
