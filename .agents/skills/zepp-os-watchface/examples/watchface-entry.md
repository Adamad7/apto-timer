# Watchface app.json + WatchFace entry (API_LEVEL 2.0+)

## app.json — `module.watchface`, `appType: "watchface"`

```jsonc
// from: watchface/3.0/timer/app.json (zepp-health/zeppos-samples)
{
  "configVersion": "v3",
  "app": { "appId": 20001, "appName": "Timer", "appType": "watchface",
           "version": { "code": 2, "name": "2.0.0" }, "vender": "zepp",
           "description": "timer watchface", "icon": "images/preview.png" },
  "permissions": [],
  "runtime": { "apiVersion": { "compatible": "2.0", "target": "2.0", "minVersion": "2.0" } },
  "targets": {
    "gtr-3-pro": {
      "module": {
        "watchface": {
          "path": "watchface/gtr-3-pro/index",
          "main": 1, "editable": 1, "lockscreen": 1
        }
      },
      "platforms": [{ "st": "r" }],
      "designWidth": 480
    }
  },
  "i18n": { "en-US": { "name": "Timer" } },
  "defaultLanguage": "en-US"
}
```

## Entry — `WatchFace()` with `@zos/ui` and AOD awareness

The sample's configured `watchface/gtr-3-pro/index` re-exports the shared `watchface/round/index.js`, so the path in `app.json` and the source path below intentionally differ.

```js
// from: watchface/3.0/timer/watchface/round/index.js (structure)
import ui from '@zos/ui'
import { getScene, SCENE_AOD } from '@zos/app'

WatchFace({
  initView() {
    // create time/date/complication widgets once with ui.createWidget(...)
    if (getScene() === SCENE_AOD) {
      // minimal, low-power layout while dimmed
    }
  },
  build() {
    this.initView()
  },
  onInit() {},
  onDestroy() {},
})
```

Key differences from an app:
- `appType: "watchface"` and `module.watchface` (with `main`/`editable`/`lockscreen`), not `module.page`.
- Entry is `WatchFace({ … })`, a single render surface — no pages, no router.
- Widgets/sensors are the same `@zos/*` modules used in apps (`zepp-os-ui`, `zepp-os-sensors`).
