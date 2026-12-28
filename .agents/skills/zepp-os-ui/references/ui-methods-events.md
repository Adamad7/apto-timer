# @zos/ui — Events

> Part of [`@zos/ui` methods](./ui-methods.md) — back to methods index.

## addEventListener

### Import

```js
import { addEventListener } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Register a listener to the UI widget and the given callback function will be executed when the specified event is triggered.

## Type

```ts
(eventId: EventId, callback: (event: Event) => void) => void
```

## Parameters

| Parameter | Description                                         |   Type    |
| --------- | --------------------------------------------------- | --------- |
| eventId   | Event type. (e.g., `event.MOVE`, `event.CLICK_DOWN`, etc.) | `EventId` |
| event     | Event details, refer to different events.           | `object` |

### EventId

| Value                   | Description |
| ----------------------- | ----------- |
| `event.MOVE`       | Slide       |
| `event.CLICK_DOWN` | Press       |
| `event.CLICK_UP`   | Lift up     |
| `event.MOVE_IN`    | Move in     |
| `event.MOVE_OUT`   | Move out    |

## Code example

```js

const img_bkg = createWidget(widget.IMG)

img_bkg.addEventListener(event.CLICK_DOWN, function (info) {
  //Registering event listeners.
  console.log(info.x)
})
```

---

## removeEventListener

### Import

```js
import { removeEventListener } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Remove event listeners registered by the UI widget using the `widget.addEventListener` method.

## Type

```ts
(eventId: EventId, callback) => void
```

## Parameters

| Parameter | Description                                |    Type    |
| --------- | ------------------------------------------ | ---------- |
| eventId   | Event type (e.g., swipe, press, lift, etc.)| `number` |
| callback  | The callback function to register.         | `function` |

### EventId

Refer to the `EventId` of `addEventListener`.

## Code example

```js

const img_bkg = createWidget(widget.IMG)
const listenerFunc = (info) => {
  console.log(info.x)
}

img_bkg.addEventListener(event.CLICK_DOWN, listenerFunc)
img_bkg.removeEventListener(event.CLICK_DOWN, listenerFunc)
```

---
