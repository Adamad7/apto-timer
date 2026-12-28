# @zos/ui — Widget Lifecycle

> Part of [`@zos/ui` methods](./ui-methods.md) — back to methods index.

## setAlpha

### Import

```js
import { setAlpha } from '@zos/ui'
```

> Start from API_LEVEL `2.1` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Set the opacity of the widget.

> **ℹ️ Info**
>
> For widgets that do not support the `alpha` property, use `widget.setAlpha` to set opacity.

## Type

```ts
(val: any) => void
```

### val

| Description                                          | Type     |
| --------------------------------------------- | -------- |
| Transparency, 0 - 255, default value is 255 for opaque, 0 for full | `number` |

## Code example

```js

const text = createWidget(widget.TEXT, {
  x: 96,
  y: 120,
  w: 288,
  h: 46,
  color: 0xffffff,
  text_size: 36,
  align_h: align.CENTER_H,
  align_v: align.CENTER_V,
  text_style: text_style.NONE,
  text: 'HELLO ZEPPOS'
})

text.setAlpha(80)
```

---

## createWidget

### Import

```js
import { createWidget } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Create UI widgets.

## Type

```ts
(widgetId: WIDGET_ID, option?: Option) => widget: WIDGET
```

## Parameters

| Parameter | Description                                               | Required | Type |
| --------- | --------------------------------------------------------- | -------- | ---- |
| widgetId  | The ID of the widget to be created. (Reference WIDGET_ID) | YES      | -    |
| option    | Parameters.                                               | NO       | -    |
| widget    | The instance of widget.                                   | -        | -    |

### WIDGET_ID

| Value           | Description                                                             |
| --------------- | ----------------------------------------------------------------------- |
| `widget.BUTTON` | Button widget ID.                                                       |
| IMG`            | Image widget ID.                                                        |
| ...             | The rest of the values are not listed, refer to the `widget` directory. |

### WIDGET

| Description   | Type     |
| ------------- | -------- |
| Widget object | `object` |

## Code examples

> Reference to a widget example.

```js

Page({
  build() {
    const textWidget = createWidget(widget.TEXT, {
      x: 96,
      y: 120,
      w: 288,
      h: 46,
      color: 0xffffff,
      text_size: 36,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
      text_style: text_style.NONE,
      text: 'HELLO ZEPPOS'
    })
  }
})
```

---

## deleteWidget

### Import

```js
import { deleteWidget } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Delete the UI widget.

## Type

```ts
(widget: WIDGET) => void
```

## Parameters

### WIDGET

| Description                            | Type |
| -------------------------------------- | -------- |
| widget object, returned by `createWidget`  | `number` |

## Code Example

```js

Page({
  build() {
    const textWidget = createWidget(widget.TEXT, {
      x: 96,
      y: 120,
      w: 288,
      h: 46,
      color: 0xffffff,
      text_size: 36,
      align_h: align.CENTER_H,
      align_v: align.CENTER_V,
      text_style: text_style.NONE,
      text: 'HELLO ZEPPOS'
    })

    deleteWidget(textWidget)
  }
})
```

---
