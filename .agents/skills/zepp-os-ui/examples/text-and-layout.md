# Text widget + per-shape layout (API_LEVEL 4.0)

The idiomatic split: **style in a `*.layout.js`** (wrapped in `px()`), **behavior in `*.page.js`**, joined with the `zosLoader:` import that auto-picks the right per-shape file.

```js
// from: application/4.0/hello-world/page/gt/home/index.page.r.layout.js
import * as hmUI from "@zos/ui";
import { getText } from "@zos/i18n";
import { getDeviceInfo } from "@zos/device";
import { px } from "@zos/utils";

export const { width: DEVICE_WIDTH, height: DEVICE_HEIGHT } = getDeviceInfo();

export const TEXT_STYLE = {
  text: getText("appName"),
  x: px(42),
  y: px(200),
  w: DEVICE_WIDTH - px(42) * 2,
  h: px(100),
  color: 0xffffff,
  text_size: px(36),
  align_h: hmUI.align.CENTER_H,
  align_v: hmUI.align.CENTER_V,
  text_style: hmUI.text_style.WRAP,
};
```

```js
// from: application/4.0/hello-world/page/gt/home/index.page.js
import * as hmUI from "@zos/ui";
// [pf] is replaced with the screen shape (r/s/b) at build time
import { TEXT_STYLE } from "zosLoader:./index.page.[pf].layout.js";

Page({
  onInit() {},
  build() {
    hmUI.createWidget(hmUI.widget.TEXT, TEXT_STYLE);
  },
  onDestroy() {},
});
```

Updating a widget later (keep the instance, don't recreate):

```js
// adapted from: application/4.0/fetch-api — button updates a text widget
const btn = hmUI.createWidget(hmUI.widget.BUTTON, {
  ...FETCH_BUTTON,
  click_func: () => {
    textWidget.setProperty(hmUI.prop.TEXT, "updated"); // 2.0–3.x
    // API_LEVEL 4.0+: textWidget.text = "updated";
  },
});
```

Notes:
- `import * as hmUI from "@zos/ui"` is the common alias; named imports (`createWidget`, `widget`, `prop`) work too.
- Every coordinate/size goes through `px()` so the same code fits round/square/band screens.
- `getDeviceInfo()` from `@zos/device` gives the real `width`/`height` for relative layout.
