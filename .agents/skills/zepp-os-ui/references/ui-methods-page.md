# @zos/ui — Page Helpers

> Part of [`@zos/ui` methods](./ui-methods.md) — back to methods index.

## setStatusBarVisible

### Import

```js
import { setStatusBarVisible } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

This interface is only available on square screen devices, set the status bar visible or not.

For square screen title bar, refer to [Screen Adaptation](https://docs.zepp.com/docs/guides/best-practice/multi-screen-adaption).

## Type

```ts
(visible: boolean) => void
```

## Parameters

| parameter | description | type |
| ------- | --------------------------------------- | --------- |
| visible | `true`: show the status bar; `false`: hide the status bar | `boolean` |

## Code examples

```js

setStatusBarVisible(false)
```

---

## updateStatusBarTitle

### Import

```js
import { updateStatusBarTitle } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

This interface is only available on square screen devices, set the status bar to display text content.

For square screen title bar, refer to [Screen Adaptation](https://docs.zepp.com/docs/guides/best-practice/multi-screen-adaption).

## Type

```ts
(title: string) => void
```

## Parameters

| parameter | description | type |
| ----- | -------------- | -------- |
| title | Status bar display text | `string` |

## Code example

```js

const title = 'Mini Program Title'

updateStatusBarTitle(title)
```

---

## getTextLayout

### Import

```js
import { getTextLayout } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Calculate the height and width of the target text after the layout is completed, and does not actually render it, only performs the layout calculation.

Can be used to calculate the height of a multi-line text layout with a fixed width, or the width of a single-line text layout.

## Type

```ts
(text: string, options: object) => result
```

## Parameters

| Parameter | Description                                 | Required | Type      |
| --------- | ------------------------------------------- | -------- | --------- |
| text      | Text content of the layout to be calculated | YES      | `string`  |
| options   | Options                                     | YES      | `Options` |

### Options

| Properties | Description                                                                                                                                                                                            | Required | Type     | API_LEVEL |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | -------- | --------- |
| text_size  | Text size                                                                                                                                                                                              | YES      | `number` | 2.0       |
| text_width | Width of a single line of text                                                                                                                                                                         | YES      | `number` | 2.0       |
| wrapped    | whether the text is line feed, `0`: no line feed; `1`: line feed                                                                                                                                       | NO       | `number` | 2.0       |
| rows_max   | Limit the maximum number of lines (when the given text exceeds the maximum number of lines, it will be truncated and followed by an ellipsis). The default value is `0`, which means there is no limit | NO       | `number` | 3.0       |

### result: object

| Properties | Description                                                            | Type     | API_LEVEL |
| ---------- | ---------------------------------------------------------------------- | -------- | --------- |
| width      | Width pixel value                                                      | `number` | 2.0       |
| height     | Height pixel value                                                     | `number` | 2.0       |
| rows       | The text displays the number of lines. When the `wrapped` field is `false`, the value of `rows` is `1`.           | `number` | 2.0       |
| result     | Calculation result, `-1` - error, `0` - success, `1` - success, characters truncated and ellipses added | `number` | 2.0       |
| text       | When the calculation is successful, the truncated and ellipsed text content is returned, which can be used for the display of actual UI widgets | `string` | 2.0       |

## Code example

```js

const { width, height } = getTextLayout('turn right and go alone the road', {
  text_size: 30,
  text_width: 200
})

console.log('width', width)
console.log('height', height)
```

```js

const { width, height } = getTextLayout('turn right and go alone the road', {
  text_size: 30,
  text_width: 0,
  wrapped: 0
})

console.log('width', width)
console.log('height', height)
```

---

## getImageInfo

### Import

```js
import { getImageInfo } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Get information about the image resources in the `/assets` resource directory.

## Type

```ts
(img_path: string) => result
```

## Parameters

| Parameter | Description                                                              | Required | Type     |
| --------- | ------------------------------------------------------------------------ | -------- | -------- |
| img_path  | The path to the image file, relative to the `/assets` resource directory | YES      | `string` |

### result: object

| Parameter | Description        | Type     |
| --------- | ------------------ | -------- |
| width     | Image width value  | `number` |
| height    | Image height value | `number` |

## Code example

```js

getImageInfo('test.png')
```

---

## redraw

### Import

```js
import { redraw } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

In some boundary cases, after `deleteWidget`, the view may not be updated in time, need to call `redraw()` manually to update the view

## Type

```ts
() => undefined
```

## Code example

```js

redraw()
```

---

## setEnable

### Import

```js
import { setEnable } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Set whether the widget responds to screen gesture interaction events, the default is to respond.

If the widgets are stacked in the Z-axis direction, the widgets above the stack will block events and the widgets below will not receive events such as `CLICK_DOWN` and `CLICK_UP`. If you want the widgets below to receive gesture events, set `widget.setEnable(false)` for the widgets stacked above.

## Type

```ts
(response: boolean) => void
```

## Parameters

### response

| Description                                                                                          | Type      |
| ---------------------------------------------------------------------------------------------------- | --------- |
| Whether the widget responds to gesture interaction events, `true` responds, `false` does not respond | `boolean` |

---
