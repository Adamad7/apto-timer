# @zos/ui — Layout Helpers

> Part of [`@zos/ui` methods](./ui-methods.md) — back to methods index.

## setLayoutParent

### Import

```js
import { setLayoutParent } from '@zos/ui'
```

> Supported from API_LEVEL `4.0`. For API compatibility, please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Sets the parent node of the current node.

## Type

```ts
(parent: UIWidget) => void
```

## Parameters

| Parameter | Type      | Description                   |
| --------- | --------- | ----------------------------- |
| parent    | `UIWidget` | Widget instance object participating in layout |

## Example

```js
const container = hmUI.createWidget(hmUI.widget.VIRTUAL_CONTAINER, {
  x: 0,
  y: 0,
  w: 480,
  h: 480
})

const text = hmUI.createWidget(hmUI.widget.TEXT, {
  text: 'Hello Zepp OS'
})

// Set text widget as child node of container
text.setLayoutParent(container)
```

## Related References

- [Flex Layout Guide](https://docs.zepp.com/docs/guides/framework/device/layout)

---

## addLayoutChild

### Import

```js
import { addLayoutChild } from '@zos/ui'
```

> Supported from API_LEVEL `4.0`. For API compatibility, please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Adds a child node to the current widget.

## Type

```ts
(child: UIWidget, index?: number) => void
```

## Parameters

| Parameter | Type       | Required | Description                 |
| --------- | ---------- | -------- | --------------------------- |
| child     | `UIWidget` | Yes      | Child widget instance to add |
| index     | `number`   | No       | Insertion position index    |

## Example

```js

const container = createWidget(widget.VIRTUAL_CONTAINER)
const button = createWidget(widget.BUTTON)

// Add child node to the end of container
container.addLayoutChild(button)

// Add child node at specified position
container.addLayoutChild(button, 0)
```

## Related References

- [Widget layout property implements Flex layout](https://docs.zepp.com/docs/guides/framework/device/layout)

---

## removeLayoutChild

### Import

```js
import { removeLayoutChild } from '@zos/ui'
```

> Supported from API_LEVEL `4.0`. For API compatibility, please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Removes the specified child node from the current node.

## Type

```ts
(child: UIWidget) => void
```

## Parameters

| Parameter | Type      | Description                 |
| --------- | --------- | --------------------------- |
| child     | `UIWidget` | Child widget instance to remove |

## Example

```js
// Remove child widget from parent container
container.removeLayoutChild(button)
```

## Related References

- [Flex Layout Guide](https://docs.zepp.com/docs/guides/framework/device/layout)

---

## updateLayoutStyle

### Import

```js
import { updateLayoutStyle } from '@zos/ui'
```

> Supported from API_LEVEL `4.0`. For API compatibility, please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Updates the layout style of a widget node. For detailed `layout` object properties, please refer to [layout property configuration](https://docs.zepp.com/docs/guides/framework/device/layout#layout-properties).

## Type

```ts
(style: LayoutStyle) => void
```

## Parameters

| Parameter | Type          | Description               |
| --------- | ------------- | ------------------------- |
| style     | `LayoutStyle` | Object containing layout properties, the `layout` object |

## Example

```js

const container = createWidget(widget.VIRTUAL_CONTAINER)

// Update container layout style
container.updateLayoutStyle({
  display: 'flex',
  'flex-direction': 'row',
  'justify-content': 'space-between',
  'align-items': 'center',
  width: '100%',
  height: '200px'
})
```

## Related References

- [Widget layout properties for Flex layout](https://docs.zepp.com/docs/guides/framework/device/layout)

---

## updateLayout

### Import

```js
import { updateLayout } from '@zos/ui'
```

> Supported from API_LEVEL `4.0`. For API compatibility, please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Used to re-render the view after modifying the widget tree.

## Type

```ts
() => void
```

## Example

```js

const container = createWidget(widget.VIRTUAL_CONTAINER)
const button = createWidget(widget.BUTTON)

// Add child node
container.addLayoutChild(button)

// Update layout and re-render the view
updateLayout()
```

## Related References
- [Widget layout properties for Flex layout](https://docs.zepp.com/docs/guides/framework/device/layout)

---
