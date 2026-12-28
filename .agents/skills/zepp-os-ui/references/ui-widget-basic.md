# @zos/ui — Basic Widgets Index

All basic widget types in `@zos/ui`. Each link leads to a dedicated reference file.

## Split Files

| Widget | Description | File |
|--------|-------------|------|
| `TEXT` | Text widget for displaying text, supports size, color, alignment, font, arc layout | [`ui-widget-text.md`](./ui-widget-text.md) |
| `IMG` | Image widget for displaying images with rotation support | see inline below |
| `BUTTON` | Tappable button with normal/pressed images and colors | [`ui-widget-button.md`](./ui-widget-button.md) |
| `FILL_RECT` | Solid color rectangular area | see inline below |
| `STROKE_RECT` | Stroked rectangle with configurable line width | see inline below |
| `CIRCLE` | Circle with color and transparency | see inline below |
| `ARC` | Arc progress with line width, color, start/end angle | see inline below |
| `IMG_ANIM` | Frame animation from pre-given images | [`ui-widget-img-anim.md`](./ui-widget-img-anim.md) |
| `QRCODE` | QR code display with background | see inline below |
| `DIALOG` | Dialog popup (discontinued; prefer `@zos/interaction createModal`) | see inline below |
| `HISTOGRAM` | Histogram chart | [`ui-widget-histogram.md`](./ui-widget-histogram.md) |
| `POLYLINE` | Polyline drawing for line graphs | [`ui-widget-polyline.md`](./ui-widget-polyline.md) |
| `CANVAS` | Freeform drawing: pixels, lines, shapes, text, images | [`ui-widget-canvas.md`](./ui-widget-canvas.md) |
| `PAGE_INDICATOR` | Swiper page indicator dots | see inline below |
| `PAGE_SCROLLBAR` | Page scrollbar | see inline below |
| `SPORT_DATA` | Workout data display for sport extensions | [`ui-widget-sport-data.md`](./ui-widget-sport-data.md) |

---
## IMG

### Import

```js
import { IMG } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).


The image widget is used to display images and supports image rotation.

> **💡 Tip**
>
> 1. Recommend using 24-bit or 32-bit png format images with RGB or RGBA color scheme.
>

## Create UI widget

```js

const img = createWidget(widget.IMG, Param)
```

## Type

### Param: object

| Properties         | Description                                                                                                                                                      | Required | Type      |
| ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | --------- |
| src                | The path of the image. Reference [folder-structure structure](https://docs.zepp.com/docs/guides/architecture/folder-structure)                                           | YES      | `string`  |
| w                  | The width of the widget.If not passed then set the width of the image itself                                                                                     | NO       | `number`  |
| h                  | The height of the widget.If not passed then set the height of the image itself                                                                                   | NO       | `number`  |
| x                  | The x-axis coordinate of the widget.                                                                                                                             | YES      | `number`  |
| y                  | The y-axis coordinate of the widget.                                                                                                                             | YES      | `number`  |
| pos_x              | Relative coordinates.Horizontal offset of the image relative to the widget coordinates.                                                                                               | NO       | `number`  |
| pos_y              | Relative coordinates.Vertical offset of the image relative to the widget coordinates.                                                                                                 | NO       | `number`  |
| angle              | The rotation angle of the picture (the 12-point direction is 0 degrees).                                                                                         | NO       | `number`  |
| center_x           | The rotation center of the picture.                                                                                                                              | NO       | `number`  |
| center_y           | The rotation center of the picture.                                                                                                                              | NO       | `number`  |
| alpha              | Transparency, 0 - 255, default value is 255 for opaque, 0 for full transparency                                                                                  | NO       | `number`  |
| auto_scale         | Whether the image scales with the widget width and height, the default image area size is the size of the resource file itself                                   | NO       | `boolean` |
| auto_scale_obj_fit | This field takes effect only when `auto_scale` is `true`, indicating whether the image fills the entire widget area (without maintaining the image aspect ratio) | NO       | `boolean` |

## Image example

> **⚠️ Caution**
>
> `w` and `h` are the width and height of the image widget, and the IMG area is the display boundary of the image resource



## Code example

```js

Page({
  build() {
    const img = createWidget(widget.IMG, {
      x: 125,
      y: 125,
      src: 'zeppos.png'
    })
    img.addEventListener(event.CLICK_DOWN, (info) => {
      img.setProperty(prop.MORE, {
        y: 200
      })
    })
  }
})
```

```js

Page({
  build() {
    const img_hour = createWidget(widget.IMG)
    img_hour.setProperty(prop.MORE, {
      x: 0,
      y: 0,
      w: 454,
      h: 454,
      pos_x: 454 / 2 - 27,
      pos_y: 50 + 50,
      center_x: 454 / 2,
      center_y: 454 / 2,
      src: 'hour.png',
      angle: 30
    })
  }
})
```

---


## FILL_RECT

### Import

```js
import { FILL_RECT } from '@zos/ui'
```

> Supported from API_LEVEL `2.0`. For API compatibility, please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).


The Fill Rectangle widget is used to draw a solid color rectangular area.

## Create UI Widget

```js

const fillRect = createWidget(widget.FILL_RECT, Param)
```

## Types

### Param: object

| Property    | Description                                                         | Required | Type     | API_LEVEL |
| ----------- | ------------------------------------------------------------------- | -------- | -------- | --------- |
| x           | The x-coordinate of the widget                                       | YES      | `number` | 2.0       |
| y           | The y-coordinate of the widget                                       | YES      | `number` | 2.0       |
| w           | The width of the widget                                             | YES      | `number` | 2.0       |
| h           | The height of the widget                                            | YES      | `number` | 2.0       |
| color       | The color of the widget                                             | YES      | `number` | 2.0       |
| radius      | The corner radius of the rectangle                                  | NO       | `number` | 2.0       |
| angle       | The rotation angle                                                  | NO       | `number` | 2.0       |
| alpha       | Opacity, value range 0-255, default 255 (opaque), 0 (transparent)   | NO       | `number` | 3.0       |
| pos_x       | Drawing area x offset (only works when angle%360!=0)                | NO       | `number` | 4.0       |
| pos_y       | Drawing area y offset (only works when angle%360!=0)                | NO       | `number` | 4.0       |
| rect_width  | Width of the drawing area (only works when angle%360!=0)            | NO       | `number` | 4.0       |
| rect_height | Height of the drawing area (only works when angle%360!=0)           | NO       | `number` | 4.0       |

## Property Access Support List

| Property    | setProperty | getProperty | [setter](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/gettersetter) | [getter](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/gettersetter) |
| ----------- | ----------- | ----------- | ----------------------------- | ----------------------------- |
| x           | Y           | Y           | Y                             | Y                             |
| y           | Y           | Y           | Y                             | Y                             |
| w           | Y           | Y           | Y                             | Y                             |
| h           | Y           | Y           | Y                             | Y                             |
| color       | Y           | Y           | Y                             | Y                             |
| radius      | Y           | Y           | Y                             | Y                             |
| angle       | Y           | Y           | Y                             | Y                             |
| pos_x       | N           | Y           | N                             | Y                             |
| pos_y       | N           | Y           | N                             | Y                             |
| rect_width  | N           | N           | N                             | Y                             |
| rect_height | N           | N           | N                             | Y                             |
| center_x    | Y           | Y           | Y                             | Y                             |
| center_y    | Y           | Y           | Y                             | Y                             |
| alpha       | Y           | Y           | Y                             | Y                             |

## Code Example

```js

Page({
  build() {
    const fill_rect = createWidget(widget.FILL_RECT, {
      x: 125,
      y: 125,
      w: 230,
      h: 150,
      radius: 20,
      color: 0xfc6950
    })

    fill_rect.addEventListener(event.CLICK_DOWN, (info) => {
      fill_rect.setProperty(prop.MORE, {
        x: 125,
        y: 200,
        w: 230,
        h: 150
      })
    })
  }
})
```

---


## STROKE_RECT

### Import

```js
import { STROKE_RECT } from '@zos/ui'
```

> Supported from API_LEVEL `2.0`. For API compatibility, please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).


The stroked rectangle widget adds a stroke on the basis of the filled rectangle widget.

## Create UI Widget

```js

const strokeRect = createWidget(widget.STROKE_RECT, Param)
```

## Type

### Param: object

| Property     | Description                                                  | Required | Type     | API_LEVEL |
| ------------ | ------------------------------------------------------------ | -------- | -------- | --------- |
| x            | The x-axis coordinate of the widget                          | YES      | `number` | 2.0       |
| y            | The y-axis coordinate of the widget                          | YES      | `number` | 2.0       |
| w            | The width of the widget                                      | YES      | `number` | 2.0       |
| h            | The height of the widget                                     | YES      | `number` | 2.0       |
| color        | The widget's color                                           | YES      | `number` | 2.0       |
| radius       | The rectangle's rounded corners                              | NO       | `number` | 2.0       |
| line_width   | The width of stroke                                          | NO       | `number` | 2.0       |
| angle        | Rotation angle                                               | NO       | `number` | 2.0       |
| pos_x        | Drawing area x offset (only effective when angle%360!=0)     | NO       | `number` | 4.0       |
| pos_y        | Drawing area y offset (only effective when angle%360!=0)     | NO       | `number` | 4.0       |
| rect_width   | Width of the drawing area (only effective when angle%360!=0) | NO       | `number` | 4.0       |
| rect_height  | Height of the drawing area (only effective when angle%360!=0) | NO       | `number` | 4.0       |

## Property Access Support List

| Property Name | setProperty | getProperty | [setter](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/gettersetter) | [getter](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/gettersetter) |
| ------------- | ----------- | ----------- | ---------------------------- | ---------------------------- |
| x             | Y           | Y           | Y                            | Y                            |
| y             | Y           | Y           | Y                            | Y                            |
| w             | Y           | Y           | Y                            | Y                            |
| h             | Y           | Y           | Y                            | Y                            |
| color         | Y           | Y           | Y                            | Y                            |
| radius        | Y           | Y           | Y                            | Y                            |
| line_width    | Y           | Y           | Y                            | Y                            |
| angle         | Y           | Y           | Y                            | Y                            |
| pos_x         | N           | Y           | N                            | Y                            |
| pos_y         | N           | Y           | N                            | Y                            |
| rect_width    | N           | N           | N                            | Y                            |
| rect_height   | N           | N           | N                            | Y                            |

## Code Example

```js

Page({
  build() {
    const strokeRect = createWidget(widget.STROKE_RECT, {
      x: 125,
      y: 125,
      w: 230,
      h: 150,
      radius: 20,
      line_width: 4,
      color: 0xfc6950
    })

    strokeRect.addEventListener(event.CLICK_DOWN, (info) => {
      strokeRect.setProperty(prop.MORE, {
        y: 200
      })
    })
  }
})
```

---


## CIRCLE

### Import

```js
import { CIRCLE } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).


Draws a circle with support for color, transparency, and other properties.

## Creating UI widgets

```js

const circle = createWidget(widget.CIRCLE, Param)
```

## Type

### Param: object

| Properties | Description                                  | Required | Type     |
| ---------- | -------------------------------------------- | -------- | -------- |
| center_x   | Center of circle x.                          | YES      | `number` |
| center_y   | Center of circle y.                          | YES      | `number` |
| radius     | Radius.                                      | YES      | `number` |
| color      | Color 16-increment value.                    | YES      | `number` |
| alpha      | Transparency.[0-255] 0 for full transparency | NO       | `number` |

## Supported Property Access List

| Property   | setProperty | getProperty | [setter](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/gettersetter) | [getter](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/gettersetter) |
|------------|-------------|-------------|-------------------------------|-------------------------------|
| center_x   | Y           | Y           | Y                             | Y                             |
| center_y   | Y           | Y           | Y                             | Y                             |
| radius     | Y           | Y           | Y                             | Y                             |
| color      | Y           | Y           | Y                             | Y                             |
| alpha      | Y           | Y           | Y                             | Y                             |

## Code example

```js

Page({
  build() {
    const circle = createWidget(widget.CIRCLE, {
      center_x: 240,
      center_y: 240,
      radius: 120,
      color: 0xfc6950,
      alpha: 200
    })
  }
})
```

---


## ARC

### Import

```js
import { ARC } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).


Arc widget to display arc progress. Support setting line width, color, start and end angle.

## Create UI widget

```js

const arc = createWidget(widget.ARC, Param)
```

## Type

### Param: object

| Properties        | Description                                                                                |  Required | Type     |
| ----------------- | ------------------------------------------------------------------------------------------ | --------- | -------- |
| x                 | The x-coordinate of widgets                                                             | YES       | `number` |
| y                 | The y-coordinate of widgets                                                             | YES       | `number` |
| w                 | The width of widgets                                                                    | YES       | `number` |
| h                 | The height of widgets                                                                   | YES       | `number` |
| radius            | Radius                                                                                     | YES       | `number` |
| start_angle       | The angle at the beginning of the arc. (0 degrees is the positive three o'clock direction) | YES       | `number` |
| end_angle         | The angle at the end of the arc. (0 degrees is the positive three o'clock direction)       | YES       | `number` |
| line_width        | Width of circular arc.                                                                     | YES       | `number` |
| color             | Color of circular arc.                                                                     | YES       | `number` |

> **ℹ️ Info**
>
> The `ARC` widget draws an ellipse within the boundaries of a rectangle of width `w` and height `h` with the (`x`,`y`) coordinates as the upper left corner, and then cuts it into an arc at a given angle

## Supported Property Access List

| Property | setProperty | getProperty | [setter](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/gettersetter) | [getter](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/gettersetter) |
|--------------|-------------|-------------|-------------------------------|-------------------------------|
| x           | Y           | Y           | Y                             | Y                             |
| y           | Y           | Y           | Y                             | Y                             |
| w           | Y           | Y           | Y                             | Y                             |
| h           | Y           | Y           | Y                             | Y                             |
| start_angle | Y           | Y           | Y                             | Y                             |
| end_angle   | Y           | Y           | Y                             | Y                             |
| line_width  | Y           | Y           | Y                             | Y                             |
| color       | Y           | Y           | Y                             | Y

## Code example

```js

Page({
  build() {
    const arc = createWidget(widget.ARC, {
      x: 100,
      y: 100,
      w: 250,
      h: 250,
      start_angle: -90,
      end_angle: 90,
      color: 0xfc6950,
      line_width: 20
    })

    arc.addEventListener(event.CLICK_DOWN, (info) => {
      arc.setProperty(prop.MORE, {
        y: 150
      })
    })
  }
})
```

---


## QRCODE

### Import

```js
import { QRCODE } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

The QRCODE widget consists of a QR code and a background (white).


## Create UI widget

```js

const qrcode = createWidget(widget.QRCODE, Param)
```

## Type

### Param: object

| Properties | Description                     | Required | Required | Version |
| ---------- | ------------------------------- | -------- | -------- | ------- |
| content    | QR code content                 | YES      | `string` | -       |
| x          | QR Code x Coordinate            | YES      | `number` | -       |
| y          | QR Code y Coordinate            | YES      | `number` | -       |
| w          | QR code width                   | YES      | `number` | -       |
| h          | QR code height                  | YES      | `number` | -       |
| bg_x       | Background x coordinates        | NO       | `number` | -       |
| bg_y       | Background y coordinates        | NO       | `number` | -       |
| bg_w       | Background width                | NO       | `number` | -       |
| bg_h       | Background height               | NO       | `number` | -       |
| bg_radius  | Background area rounding radius | NO       | `number` | 2.1     |

## Supported Property Access List

| Property | setProperty | getProperty | [setter](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/gettersetter) | [getter](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/gettersetter) |
| --------- | ----------- | ----------- | ----------------------------- | ----------------------------- |
| x         | Y           | Y           | Y                             | Y                             |
| y         | Y           | Y           | Y                             | Y                             |
| w         | N           | N           | N                             | N                             |
| h         | N           | N           | N                             | N                             |
| bg_x      | N           | N           | N                             | N                             |
| bg_y      | N           | N           | N                             | N                             |
| bg_w      | N           | N           | N                             | N                             |
| bg_h      | N           | N           | N                             | N                             |
| bg_radius | N           | N           | N                             | N                             |
| content   | N           | N           | N                             | N                             |

## Code example

```js

Page({
  build() {
    const qrcode = createWidget(widget.QRCODE, {
      content: 'Hello Zepp OS',
      x: 140,
      y: 140,
      w: 200,
      h: 200,
      bg_x: 120,
      bg_y: 120,
      bg_w: 240,
      bg_h: 240
    })
  }
})
```

---


## DIALOG

### Import

```js
import { DIALOG } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

> **⚠️ Caution**
>
> This widget has been discontinued. It is recommended to replace it with the more powerful [@zos/interaction createModal API](https://docs.zepp.com/docs/reference/device-app-api/newAPI/interaction/createModal)


Dialog popup consists of a piece of text and two buttons. The popup box disappears when the buttons are clicked.

## Create UI widget

```js

const dialog = createWidget(widget.DIALOG, Param)
```

## Type

### Param: object

| Properties           | Description                                            | Required | Type                       |
| -------------------- | ------------------------------------------------------ | -------- | -------------------------- |
| text                 | Contents of dialog.                                    | YES      | `string`                   |
| content_text_size    | The text size of the dialog content.                  | NO       | `number`                   |
| content_text_color   | The text color of the dialog content.                  | NO       | `number`                   |
| content_bg_color     | The background color of the dialog content.            | NO       | `number`                   |
| content_text_align_h | Alignment of dialog content text.(horizontal axis)     | NO       | `string`                   |
| content_text_align_v | Alignment of dialog content text.(vertical axis)       | NO       | `string`                   |
| ok_text              | Text on the confirmed button.                          | NO       | `string`                   |
| ok_text_color        | The color of the text on the confirmed button.         | NO       | `number`                   |
| ok_press_color       | The color when the confirmed button is pressed.        | NO       | `number`                   |
| ok_nomal_color       | The color when the confirmed button is normal.         | NO       | `number`                   |
| ok_press_src         | Background image when the confirmed button is pressed. | NO       | `string`                   |
| ok_nomal_src         | Background image when the confirmed button is normal.  | NO       | `string`                   |
| cancel_text          | Text on the canceled button.                           | NO       | `string`                   |
| cancel_text_color    | The color of the text on the canceled button.          | NO       | `number`                   |
| cancel_press_color   | The color when the canceled button is pressed.         | NO       | `number`                   |
| cancel_nomal_color   | The color when the canceled button is normal.          | NO       | `number`                   |
| cancel_press_src     | Background image when the canceled button is pressed.  | NO       | `string`                   |
| cancel_nomal_src     | Background image when the canceled button is normal.   | NO       | `string`                   |
| dialog_align_h       | The horizontal axis of the dialog.                     | NO       | `number`                   |
| dialog_align_v       | The vertical axis of the dialog.                       | NO       | `number`                   |
| ok_func              | Click the callback of the confirmed button.            | NO       | `(dialog: Dialog) => void` |
| cancel_func          | Click the callback of the canceled button.             | NO       | `(dialog: Dialog) => void` |

### Dialog: object

| Property    | Description                                             | Type     |
| ----------- | ------------------------------------------------------- | -------- |
| text        | The content of dialog.                                  | `string` |
| ... omitted | Refer to dialog related properties in the setting field |

### prop Properties

| Properties     | Support get/set | Type      | Notes                      |
| -------------- | --------------- | --------- | -------------------------- |
| prop.SHOW | set             | `boolean` | dialog whether to display. |

## Code example

```js

Page({
  build() {
    const dialog = createWidget(widget.DIALOG, {
      ok_text: 'OK',
      cancel_text: 'CANCEL'
    })
    dialog.setProperty(prop.MORE, {
      text: 'DIALOG',
      content_text_size: 40,
      content_bg_color: 0x000000,
      content_text_color: 0xffffff,
      dialog_align_h: align.CENTER_H,
      content_text_align_h: align.CENTER_H,
      content_text_align_v: align.CENTER_V,
      ok_func: () => {
        console.log('OK')
      },
      cancel_func: () => {
        console.log('CANCEL')
      }
    })
    dialog.setProperty(prop.SHOW, true)
  }
})
```

---


## PAGE_INDICATOR

### Import

```js
import { PAGE_INDICATOR } from '@zos/ui'
```

> Start from API_LEVEL `2.1` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

When a page is set to Swiper scroll mode using the `@zos/page setScrollMode` method, an indicator control is created on the page to indicate the total number of pages and to indicate which page is currently stopped.

## Create UI widget

```js

const pageIndicator = createWidget(widget.PAGE_INDICATOR, Param)
```

## Type

### Param: object

| Properties   | Description                                                                                                                                                  | Required | Type      | API_LEVEL |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------- | --------- | --------- |
| x            | The x-axis coordinate of the widget.                                                                                                                         | YES      | `number`  | 2.1       |
| y            | The y-axis coordinate of the widget.                                                                                                                         | YES      | `number`  | 2.1       |
| w            | The width of the widget.                                                                                                                                     | YES      | `number`  | 2.1       |
| h            | The height of the widget.                                                                                                                                    | YES      | `number`  | 2.1       |
| align_h      | The alignment of the horizontal axis (see ALIGN for values).                                                                                                 | NO       | `ALIGN`   | 2.1       |
| h_space      | Horizontal spacing                                                                                                                                           | NO       | `number`  | 2.1       |
| v_space      | Vertical spacing                                                                                                                                             | NO       | `number`  | 3.0       |
| select_src   | Indicator current page highlight image path, resource storage path reference [Folder Structure](https://docs.zepp.com/docs/guides/architecture/folder-structure)     | YES      | `string`  | 2.1       |
| unselect_src | Indicator non-current page highlight image path, resource storage path reference [Folder Structure](https://docs.zepp.com/docs/guides/architecture/folder-structure) | YES      | `string`  | 2.1       |
| horizontal   | Horizontal or not, default is `true`, set `false` for vertical layout                                                                                        | NO       | `boolean` | 3.0       |
| use_color    | Whether to use colors to configure indicator dots                             | NO       | `boolean` | 4.0       |
| select_color | Selected color configuration                                                  | NO       | `number`  | 4.0       |
| unselect_color | Unselected color configuration                                             | NO       | `number`  | 4.0       |
| element_height | Width of the page indicator element                                         | NO       | `number`  | 4.0       |
| element_radius | Height of the page indicator element                                        | NO       | `number`  | 4.0       |

### ALIGN alignment

| Value          | Description                   |
| -------------- | ----------------------------- |
| align.LEFT     | Horizontal axis-left aligned. |
| align.RIGHT    | Horizontal axis-align right.  |
| align.CENTER_H | Horizontal axis-centered.     |

## Code Example

```js

Page({
  build() {
    const itemCount = 10
    const pageSize = px(480)

    setScrollMode({
      mode: SCROLL_MODE_SWIPER_HORIZONTAL,
      options: {
        height: pageSize,
        count: itemCount
      }
    })

    const pageIndicator = createWidget(widget.PAGE_INDICATOR, {
      x: 0,
      y: px(470),
      w: px(480),
      h: px(10),
      align_h: align.CENTER_H,
      h_space: 8,
      select_src: 'images/test/select/select.png',
      unselect_src: 'images/test/select/unselect.png'
    })

    for (let i = 0; i < itemCount; i++) {
      let xPos = 0
      let yPos = px(400) + pageSize * i
      createWidget(widget.TEXT, {
        x: xPos,
        y: yPos,
        w: px(480),
        h: px(120),
        text_size: 35,
        color: 0xffffff,
        align_h: align.CENTER_H,
        text: `PAGE ${i}`
      })
    }
  }
})
```

---


## PAGE_SCROLLBAR

### Import

```js
import { PAGE_SCROLLBAR } from '@zos/ui'
```

> Start from API_LEVEL `3.0`. Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility)。

Page Scrollbar.

## Create UI widget

```js

const scrollBar = createWidget(widget.PAGE_SCROLLBAR, Param)
```

### Param: object

| Properties   | Description                                                 | Required | Type     |
| ------ | ---------------------------------------------------- | -------- | -------- |
| target | The `VIEW_CONTAINER` widget that needs to be bound is the whole page scroll bar by default, and the `VIEW_CONTAINER` scroll bar is passed in | NO       | `object` |

## Code example

```js

const scrollBar = createWidget(widget.PAGE_SCROLLBAR)
```

---

