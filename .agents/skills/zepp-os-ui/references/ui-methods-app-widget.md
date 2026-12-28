# @zos/ui — App Widget Size

> Part of [`@zos/ui` methods](./ui-methods.md) — back to methods index.

## setAppWidgetSize

### Import

```js
import { setAppWidgetSize } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Set the size of the Shortcut cards, currently only height adjustment is supported.

## Type

```ts
(option: Option) => undefined
```

## Parameters

### Option: object

| Properties | Description          | Required | Type     |
| ---------- | -------------------- | -------- | -------- |
| h          | Shortcut card height | `YES`    | `number` |

## Code example

```js

setAppWidgetSize({ h: 100 })
```

---

## getAppWidgetSize

### Import

```js
import { getAppWidgetSize } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Get the system default shortcut card size for developers to layout the widget.

## Type

```ts
() => result
```

### result: object

| Parameter | Description                                             | Type     |
| --------- | ------------------------------------------------------- | -------- |
| w         | Shortcut card width                                     | `number` |
| h         | shortcut card height                                    | `number` |
| margin    | Margin of the shortcut card from the edge of the screen | `number` |
| radius    | Quick Card Rounded Corners                              | `number` |

## Code example

```js

const { w } = getAppWidgetSize()
```

---
