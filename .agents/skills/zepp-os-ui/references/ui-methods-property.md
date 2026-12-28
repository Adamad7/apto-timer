# @zos/ui — Property Access

> Part of [`@zos/ui` methods](./ui-methods.md) — back to methods index.

## setProperty

### Import

```js
import { setProperty } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Set the properties of the UI widget.

## Type

```ts
(propertyId: string, val: any) => void
```

## Parameters

| Parameter  | Description                                                                                                                             | Type         |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| propertyId | The property of ID.                                                                                                                     | `PropertyId` |
| val        | Set the value. (when property is `prop.MORE`, val is used in the same way as createWidget's option, which can set multiple parameters.) | `any`        |

### PropertyId

List the properties commonly supported by the widgets.

| Properties | Description                                                                                                                                                                                | Type      |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------- |
| x          | The x-axis coordinate of the widget.                                                                                                                                                    | `number`  |
| y          | The y-axis coordinate of the widget.                                                                                                                                                    | `number`  |
| w          | The width of the widget.                                                                                                                                                                | `number`  |
| h          | The height of the widget.                                                                                                                                                               | `number`  |
| VISIBLE    | Whether the widget is visible or not, `true` is visible, `false` is not, this property does not support `setProperty(prop.MORE, {})`, only `setProperty` sets the `VISIBLE` property alone | `boolean` |
| DATASET    | Developer-defined properties of the widget, obtained via `widget.getProperty(prop.DATASET)`                                                                                                | `any`     |

## Code example

```js

const button = createWidget(widget.BUTTON, Param)
button.setProperty(prop.VISIBLE, false)

const text = createWidget(widget.TEXT, Param)
text.setProperty(prop.MORE, {
  x: 0,
  y: 0,
  w: 200,
  h: 200,
  text: 'hello',
  color: 0x34e073,
  align_h: align.LEFT
})

text.setProperty(prop.DATASET, {
  name: 'text1'
})

const dataset = text.getProperty(prop.DATASET)
```

---

## getProperty

### Import

```js
import { getProperty } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Get the UI widget properties, use `widget.getProperty(prop.MORE, {})` to get all the properties of the widget.

## Type

```ts
(key: any) => result
```

## Parameters

| Parameter | Description            | Type |
| --------- | ---------------------- | ----- |
| key       | The value of property. | `any` |

## Code example

```js

const img_bkg = createWidget(widget.IMG)
const img_prop = img_bkg.getProperty(prop.MORE, {})
const { angle, w, h } = img_prop

const imgHeight = img_bkg.getProperty(prop.H)
```

> **⚠️ Caution**
>
> At this stage, some widgets do not support property acquisition, it is recommended to try to get first, if you can not get the value, you can refer to the following code snippet, manually maintain a variable in the current page to record the corresponding property changes

```js

Page({
  state: {
    buttonY: 0
  },
  build() {
    this.state.buttonY = 300

    createWidget(widget.BUTTON, {
      y: this.state.buttonY,
      // ...
    })

    showToast({
      text: this.state.buttonY
    })
  }
})
```

---

## getType

### Import

```js
import { getType } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Get the UI widget type.

## Type

```ts
() => result
```

## Parameters

### result

| Description            |   Type   |
| ---------------------- | -------- |
| The type of UI widget. Refer to `WIDGET_ID` in `createWidget`. | `number` |

---

## getId

### Import

```js
import { getId } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Get the unique ID of the widget.

## Type

```ts
() => result
```

## Parameters

### result

| Description |   Type   |
| ----------- | -------- |
| unique ID   | `number` |

---

## gettersetter

### Import

```js
import { gettersetter } from '@zos/ui'
```

> Supported since API_LEVEL `4.0`. For API compatibility, please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Starting from API_LEVEL 4.0, Zepp OS supports direct access and modification of widget properties through getter/setter features, making property read/write operations more concise and intuitive.

## Overview

Before API_LEVEL 4.0, we needed to use `getProperty` and `setProperty` methods to read and set widget properties. Now, we can directly use the `.` operator to access or set these properties, just like accessing regular JavaScript object properties.

## Usage

### Reading Properties (getter)

```js
// Old way
const textWidth = textWidget.getProperty(prop.W)

// New way (API_LEVEL 4.0+)
const textWidth = textWidget.w
```

### Setting Properties (setter)

```js
// Old way
textWidget.setProperty(prop.TEXT, 'Hello Zepp OS')

// New way (API_LEVEL 4.0+)
textWidget.text = 'Hello Zepp OS'
```

## Code Example

Here's a complete example demonstrating the getter/setter features using a TEXT widget:

```js

Page({
  build() {
    // Create TEXT widget
    const textWidget = createWidget(widget.TEXT, {
      x: 96,
      y: 120,
      w: 288,
      h: 46,
      color: 0xffffff,
      text: 'Hello Zepp OS',
      text_size: 36
    })

    // Using getter to read properties
    console.log('Text content:', textWidget.text)
    console.log('Text color:', textWidget.color)
    console.log('Text position:', textWidget.x, textWidget.y)

    // Using setter to set properties
    textWidget.text = 'Updated Text'
    textWidget.color = 0xff0000
    textWidget.x = 120
  }
})
```

Comparison with `getProperty` and `setProperty` methods

```js
// Reading properties
const oldText = textWidget.getProperty(prop.TEXT)
console.log('Old way - Text content:', oldText)

// Setting properties
textWidget.setProperty(prop.TEXT, 'Set by old method')
textWidget.setProperty(prop.MORE, {
  color: 0x00ff00,
  x: 150
})
```

## Property Access Support List

Different widgets may support different properties through getter/setter access. Please refer to the property support table in each widget's documentation.

Here's an example of the property list supported by the `TEXT` widget:

| Property Name | setProperty | setProperty | setter | getter |
| ----------- | ----------- | ----------- | ------ | ------ |
| x           | Y           | Y           | Y      | Y      |
| y           | Y           | Y           | Y      | Y      |
| w           | Y           | Y           | Y      | Y      |
| h           | Y           | Y           | Y      | Y      |
| color       | Y           | Y           | Y      | Y      |
| align_h     | Y           | Y           | Y      | Y      |
| align_v     | Y           | Y           | Y      | Y      |
| text        | Y           | Y           | Y      | Y      |
| text_size   | Y           | Y           | Y      | Y      |
| font        | Y           | Y           | Y      | Y      |
| text_style  | Y           | Y           | Y      | Y      |
| line_space  | Y           | Y           | Y      | Y      |
| char_space  | Y           | Y           | Y      | Y      |
| text_i18n   | N           | N           | Y      | Y      |
| start_angle | N           | N           | N      | N      |
| end_angle   | N           | N           | N      | N      |
| mode        | N           | N           | N      | N      |
| radius      | N           | N           | N      | N      |

- Y: Indicates the property access method is supported
- N: Indicates the property access method is not supported

## Related References

- [createWidget](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/createWidget)
- [setProperty](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/setProperty)
- [getProperty](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/getProperty)

---
