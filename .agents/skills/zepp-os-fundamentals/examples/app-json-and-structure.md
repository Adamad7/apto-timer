# Minimal app.json + structure (API_LEVEL 4.0)

```jsonc
// from: application/4.0/hello-world/app.json (zepp-health/zeppos-samples)
{
  "configVersion": "v3",
  "app": {
    "appId": 20001,
    "appName": "Hello World",
    "appType": "app",
    "version": { "code": 1, "name": "1.0.1" },
    "icon": "icon.png",
    "vender": "zepp",
    "description": "hello world app"
  },
  "permissions": ["data:os.device.info", "device:os.local_storage"],
  "runtime": {
    "apiVersion": { "compatible": "4.0", "target": "4.0", "minVersion": "4.0" }
  },
  "debug": false,
  "targets": {
    "gt": {
      "module": { "page": { "pages": ["page/gt/home/index.page"] } },
      "platforms": [{ "st": "r" }, { "st": "s" }],
      "designWidth": 480
    }
  },
  "i18n": {
    "en-US": { "appName": "Hello World" },
    "zh-CN": { "appName": "你好世界" }
  },
  "defaultLanguage": "en-US"
}
```

Matching layout (note real samples name per-screen layout files by `st`):

```
// from: application/4.0/hello-world/
app.js
app.json
page/gt/home/index.page.js              # behavior
page/gt/home/index.page.r.layout.js     # round-screen style  (st: "r")
page/gt/home/index.page.s.layout.js     # square-screen style (st: "s")
page/i18n/en-US.po  page/i18n/zh-CN.po
assets/gt.r/icon.png  assets/gt.r/image/logo.png
assets/gt.s/icon.png  assets/gt.s/image/logo.png
utils/index.js
```

Notes:
- One `targets` key (`gt`) covers both screen shapes via `platforms[].st` (`r` = round, `s` = square); assets split into `gt.r` / `gt.s`.
- `designWidth: 480` is the base the `px()` helper scales from.
