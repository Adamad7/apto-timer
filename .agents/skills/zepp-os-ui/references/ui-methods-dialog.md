# @zos/ui — Dialog & Toast

> Part of [`@zos/ui` methods](./ui-methods.md) — back to methods index.

## createDialog

### Import

```js
import { createDialog } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).


Create a Dialog.

## Type

```ts
(option: Option) => result
```

## Parameters

### Option: object

| Properties    | Description                                                                                    | Required | Type                       |
| ------------- | ---------------------------------------------------------------------------------------------- | -------- | -------------------------- |
| title         | The title of the widget.                                                                    | YES      | `string`                   |
| show          | Whether to display Dialog immediately after the creation is completed, default `false`.         | NO       | `boolean`                  |
| click_listener | Callback function, type: 0 click to cancel, type: 1 click to confirm.                          | YES      | `({type: number}) => void` |
| auto_hide     | Whether the dialog disappears after clicking the "Confirm" or "Cancel" button, default `true`. | NO       | `boolean`                  |

> **⚠️ Caution**
>
> Setting `auto_hide` to `false` allows the Dialog to be shown and hidden manually through the `show` API via the Dialog instance method.
>
> If you need to call routing-related APIs like `back` in the popup callback function, it is recommended to set `auto_hide` to `false` to make the page jump smoother. Otherwise, when the page is switched, the Dialog popup will be destroyed first, and then the page will be jumped, which will make the page feel switched once more.

### dialog instance

#### dialog.show()

```ts
(isShow: boolean) => void
```

| `isShow` | Description |
| -------- | ----------- |
| `true`   | show        |
| `false`  | hide        |

## Code examples

```js

Page({
  build() {
    const dialog = createDialog({
      title: 'HELLO ZEPP OS',
      auto_hide: false,
      click_listener: ({ type }) => {
        dialog.show(false)
        console.log('type', type)
        console.log('click dialog')
      }
    })

    dialog.show(true)
  }
})
```

---

## showToast

### Import

```js
import { showToast } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).


Show Toast with `\n` text line feed support.

## Type

```ts
(option: Option) => void
```

## Parameters

### Option: object

| Properties | Description                |   Type   |
| ---------- | -------------------------- | -------- |
|    text    | The text content of toast. | `string` |

## Code examples

```js

Page({
  build() {
    showToast({
      text: 'Hello\nZepp OS'
    })
  }
})
```

---
