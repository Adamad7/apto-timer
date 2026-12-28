# Zeus CLI — full command & flag reference

Verified from the package source of `@zeppos/zeus-cli@1.9.1` (`bin/main.js`, `modules/yargsCmdBuilders.js`, `modules/bridge.js`). Binary: `zeus`. Engine: Node.js >= 14.

## Top-level commands (from `bin/main.js`)

| Command | Description (verbatim from source) |
|---|---|
| `create <projectName>` | "Named the `<projectName>` project and add to the current directory." |
| `init` | "Init a new project in current directory." |
| `dev` | "Run this project in development mode." (simulator + auto-refresh) |
| `preview` | "Preview this project in your device." (QR install on real device) |
| `build` | "Build this project for production." (→ `.zab` in `dist/`) |
| `prune` | "Prune the intermediate product in the build artifacts." |
| `bridge` | "Connect the online App or Simulator for development and debugging." |
| `cache` | "Clean or Update the Device caches." |
| `login` | "Login to your account." |
| `logout` | "Sign out of your account." |
| `status` | "View information such as login and emulator connection status." |
| `config` | "Operation config value." (`set`/`get`/`delete`/`list [--json]`) |

## Bridge REPL commands (from `modules/bridge.js`)

These commands are available **only inside** the `zeus bridge` REPL (`bridge$` prompt). They are NOT top-level shell commands — running `zeus connect` or `zeus screenshot` at the shell will fail.

| Bridge command | Description (verbatim from source) |
|---|---|
| `connect` | "Connect the online App or Simulator for debugging." |
| `install` | "Install applications or watch faces." |
| `uninstall [appid]` | "Uninstall applications or watch face." |
| `screenshot` | "Screenshot of the current watch device, devices with OS 2.0 and above are supported." |
| `exit` | Exit the bridge REPL |

## Flags per command (from `yargsCmdBuilders.js`)

### `create` / `init`
Both share the same options. Each flag, when supplied, skips its interactive prompt.

| Flag | Alias | Type | Notes |
|---|---|---|---|
| `--APILevel` | `--apilevel` | string | valid: `1.0`, `2.0`, `3.0`, `3.5`, `4.0` |
| `--appType` | `--apptype` | string | valid: `APP`, `WATCHFACE`, `WORKOUT_EXTENSION` |
| `--withAppSide` | `--withappside` | boolean | include app-side (side service) component |
| `--withSettings` | `--withsettings` | boolean | include settings component |
| `--template` | — | string | template name |
| `--shape` | — | string | screen shape |

### `dev`
| Flag | Alias | Type | Notes |
|---|---|---|---|
| `--target` | `-t` | string | set the preview target |

### `preview` / `build`
| Flag | Alias | Type | Default | Notes |
|---|---|---|---|---|
| `--target` | `-t` | string | — | set the target |
| `--select` | `-s` | boolean | `false` | enable device-selection mode |
| `--legacy-zpk-name` | — | boolean | `false` | use the legacy zpk naming convention |

### `config`
```
zeus config set <key>=<value> [<key>=<value> ...]
zeus config get <key> [<key> ...]
zeus config delete <key> [<key> ...]
zeus config list [--json]
```
Generic key/value store managed by the CLI (no fixed enum of keys).

## Notes
- Every command supports `-h` / `--help` (yargs `.help()`).
- Build artifact is a `.zab` (Zepp App Bundle) in `dist/` — 5 references in source; never `.zip`/`.zpk`.
- Dependencies of note: `qrcode-terminal` (preview QR), `get-port` (dev server), `socket.io-client`/`ws` (bridge/dev), `update-notifier` (version nudges).
