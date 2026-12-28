# @zos/ui — BUTTON

> Part of [`@zos/ui` basic widgets](./ui-widget-basic.md) — back to widget index.


## Import

```js
import { BUTTON } from '@zos/ui'
```

> Supported from API_LEVEL `2.0`. For API compatibility, please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).


The button widget supports setting images and colors for normal and pressed states.

# Create UI Widget

```js

const button = createWidget(widget.BUTTON, Param)
```

# Types

## Param: object

| Properties     | Description                                                                                              | Required | Type        | API_LEVEL |
| -------------- | -------------------------------------------------------------------------------------------------------- | -------- | ----------- | --------- |
| x              | The x-coordinate of the widget                                                                            | YES      | `number`    | 2.0       |
| y              | The y-coordinate of the widget                                                                            | YES      | `number`    | 2.0       |
| w              | The width of the widget. Note: If set to -1, it will prioritize adapting to normal_src size, default is 100 | YES      | `number`    | 2.0       |
| h              | The height of the widget. Note: If set to -1, it will prioritize adapting to normal_src size, default is 40  | YES      | `number`    | 2.0       |
| text           | Text displayed on the button                                                                               | NO       | `string`    | 2.0       |
| color          | Text color                                                                                                | NO       | `number`    | 2.0       |
| text_size      | Text font size                                                                                            | NO       | `number`    | 2.0       |
| normal_color   | Background color in normal state, must be set together with `press_color` to take effect                   | NO       | `number`    | 2.0       |
| press_color    | Background color when pressed, must be set together with `normal_color` to take effect                     | NO       | `number`    | 2.0       |
| radius         | Corner radius when using color as button background                                                        | NO       | `number`    | 2.0       |
| normal_src     | Background image in normal state, must be set together with `press_src` to take effect                     | NO       | `string`    | 2.0       |
| press_src      | Background image when pressed, must be set together with `normal_src` to take effect                       | NO       | `string`    | 2.0       |
| click_func     | Button click callback                                                                                      | NO       | `ClickFunc` | 2.0       |
| longpress_func | Long press (700ms) button callback                                                                          | NO       | `ClickFunc` | 2.0       |
| font           | Font path, refer to [Directory Structure](https://docs.zepp.com/docs/guides/architecture/folder-structure)           | NO       | `string`    | 3.6       |
| text_w         | Button text width                                                                                          | NO       | `number`    | 3.6       |

> **⚠️ Caution**
>
> - When neither background nor color is set for the button, it will use the default click state background color (normal black, clicked gray)
> - When both background and color are set for the button, background color takes precedence over background image
> - The radius field only works after setting the background color
> - Background color `normal_color` and pressed color `press_color` must be set together to take effect
> - Background image `normal_src` and pressed image `press_src` must be set together to take effect
> - When using [`widget.setProperty`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/setProperty) API to modify BUTTON widget properties, you must pass in the required fields `x`, `y`, `w`, `h` (refer to code example)

## ClickFunc

```js
(button: Button) => void
```

The `button` instance created by the `createWidget` method

# Property Access Support List

| Property Name  | setProperty | getProperty | [setter](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/gettersetter) | [getter](https://docs.zepp.com/docs/reference/device-app-api/newAPI/ui/gettersetter) |
| -------------- | ----------- | ----------- | ----------------------------- | ----------------------------- |
| x              | Y           | Y           | Y                             | Y                             |
| y              | Y           | Y           | Y                             | Y                             |
| w              | Y           | Y           | Y                             | Y                             |
| h              | Y           | Y           | Y                             | Y                             |
| text           | Y           | Y           | Y                             | Y                             |
| color          | Y           | Y           | Y                             | Y                             |
| text_size      | Y           | Y           | Y                             | Y                             |
| font           | Y           | Y           | Y                             | Y                             |
| press_src      | N           | N           | Y                             | Y                             |
| normal_src     | N           | N           | Y                             | Y                             |
| press_color    | N           | N           | Y                             | Y                             |
| normal_color   | N           | N           | Y                             | Y                             |
| radius         | Y           | Y           | Y                             | Y                             |
| click_func     | N           | N           | Y                             | Y                             |
| longpress_func | N           | N           | Y                             | Y                             |
| text_w         | N           | N           | Y                             | Y                             |

# Code Example

> **💡 Tip**
>
> Please refer to [Design Resources](https://docs.zepp.com/docs/reference/related-resources/design-resources) for the image resources in the code example

```js

Page({
  build() {
    const img_button = createWidget(widget.BUTTON, {
      x: (480 - 96) / 2,
      y: 120,
      text: 'Hello',
      w: -1,
      h: -1,
      normal_src: 'button_normal.png',
      press_src: 'button_press.png',
      click_func: () => {
        console.log('button click')
      }
    })

    createWidget(widget.BUTTON, {
      x: (480 - 400) / 2,
      y: 240,
      w: 400,
      h: 100,
      radius: 12,
      normal_color: 0xfc6950,
      press_color: 0xfeb4a8,
      text: 'Hello',
      click_func: (button_widget) => {
        button_widget.setProperty(prop.MORE, {
          x: (480 - 400) / 2,
          y: 300,
          w: 400,
          h: 100
        })
      }
    })
  }
})
```

---
