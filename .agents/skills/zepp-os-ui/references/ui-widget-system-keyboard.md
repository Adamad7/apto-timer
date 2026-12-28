# @zos/ui — SYSTEM_KEYBOARD

> Part of [`@zos/ui` form widgets](./ui-widget-form.md) — back to form widget index.


## Import

```js
import { SYSTEM_KEYBOARD } from '@zos/ui'
```

> Start from API_LEVEL `4.0`. Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).


Create a system-level input keyboard that supports multiple input modes.

# Create Keyboard Widget

```js

const keyboard = createKeyboard({
  // Required parameters
  inputType: inputType.NUM,
  onComplete: (keyboardWidget, result) => {
    /* Handle input completion */
  },
  onCancel: (keyboardWidget, result) => {
    /* Handle input cancellation */
  },

  // Optional parameters
  text: 'Initial text'
})
```

# Type Definitions

## Param: object

| Property   | Description                                            | Required | Type       | Version |
| ---------- | ------------------------------------------------------ | -------- | ---------- | ------- |
| inputType  | Input type, refer to `inputType` enum                  | YES      | `number`   | 4.0     |
| onComplete | Callback when user confirms input                      | YES      | `function` | 4.0     |
| onCancel   | Callback when user swipes right or presses back button | YES      | `function` | 4.0     |
| text       | Initial text for editing                               | NO       | `string`   | 4.0     |
| onClick    | Click event callback (Not available yet)               | NO       | `function` | 4.0     |
| selection  | Quick reply options (Not available yet)                | NO       | `array`    | 4.0     |

## `inputType` Enum

| Value           | Description        | API_LEVEL |
| --------------- | ------------------ | --------- |
| inputType.EMOJI | Emoji keyboard     | 4.0       |
| inputType.NUM   | Number keyboard    | 4.0       |
| inputType.CHAR  | Character keyboard | 4.0       |
| inputType.VOICE | Voice input        | 4.0       |
| inputType.JSKB  | Custom Keyboard Widget  | 4.2       |

# Methods

## deleteKeyboard()

Exit and destroy the current keyboard input interface

```js

deleteKeyboard()
```

# Code Example

```js

Page({
  onInit() {
    this.createKeyboard()
  },

  createKeyboard() {
    createKeyboard({
      inputType: inputType.NUM,
      onComplete: (_, result) => {
        console.log('Input content:', result.data)
        this.destroyKeyboard()
      },
      onCancel: (_, result) => {
        console.log('Input cancelled')
        this.destroyKeyboard()
      },
      text: '100' // Initial text
    })
  },

  destroyKeyboard() {
    deleteKeyboard()
    // Execute subsequent operations like page navigation...
  }
})
```

---

