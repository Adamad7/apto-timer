# ZML request/response round-trip (API_LEVEL 4.0)

Device taps a button → asks the side service for data → side `fetch`es → device renders the result. Distilled from a real sample.

```js
// from: application/4.0/fetch-api/app.js (zepp-health/zeppos-samples)
import { BaseApp } from "@zeppos/zml/base-app";
App(BaseApp({
  globalData: {},
  onCreate() {},
  onDestroy() {},
}));
```

```js
// from: application/4.0/fetch-api/page/index/index.page.js
import * as hmUI from "@zos/ui";
import { BasePage } from "@zeppos/zml/base-page";

let textWidget;
Page(BasePage({
  build() {
    hmUI.createWidget(hmUI.widget.BUTTON, {
      ...FETCH_BUTTON,
      click_func: () => this.fetchData(),
    });
  },
  fetchData() {
    this.request({ method: "GET_DATA" })
      .then((data) => {
        const { result = {} } = data;
        const text = JSON.stringify(result);
        if (!textWidget) {
          textWidget = hmUI.createWidget(hmUI.widget.TEXT, { ...FETCH_RESULT_TEXT, text });
        } else {
          textWidget.setProperty(hmUI.prop.TEXT, text);
        }
      })
      .catch(() => {});
  },
}));
```

```js
// from: application/4.0/fetch-api/app-side/index.js
import { BaseSideService } from "@zeppos/zml/base-side";

async function fetchData(res) {
  try {
    const response = await fetch({
      url: "https://jsonplaceholder.typicode.com/todos/1",
      method: "GET",
    });
    // res.body may be a JSON string on some models — always guard:
    const resBody = typeof response.body === "string" ? JSON.parse(response.body) : response.body;
    res(null, { result: resBody });
  } catch (error) {
    res(null, { result: "ERROR" });
  }
}

AppSideService(BaseSideService({
  onInit() {},
  onRequest(req, res) {
    if (req.method === "GET_DATA") {
      fetchData(res);
    }
  },
  onRun() {},
  onDestroy() {},
}));
```

Key points:
- Same `method` string (`"GET_DATA"`) is the contract between `this.request()` and `onRequest`.
- The side replies with `res(null, data)`; an error is `res(errorObj)`.
- `fetch` runs on the side (phone), never on the device.
