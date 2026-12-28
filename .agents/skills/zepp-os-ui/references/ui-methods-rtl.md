# @zos/ui — RTL Layout

> Part of [`@zos/ui` methods](./ui-methods.md) — back to methods index.

## getRtlLayout

### Import

```js
import { getRtlLayout } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Query whether the current system language setting is RTL language. Setting the language to Hebrew and Arabic will return `true`.

## Type

```ts
() => result
```

### result: boolean

| Description                                                                      | Type      |
| -------------------------------------------------------------------------------- | --------- |
| Query results, `true` indicates RTL language, `false` indicates non-RTL language | `boolean` |

## Code example

```js

const result = getRtlLayout()
console.log(result)
```

---

## relayoutRtl

### Import

```js
import { relayoutRtl } from '@zos/ui'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Apply RTL layout to the widget based on the current system language.

> **📝 Note**
>
> After calling this method, the current system language will be queried. If it is an RTL language, RTL layout adjustments will be made to all widgets on the current calling page. If there are widgets on the current page that do not need to be flipped, you need to organize the calling timing of `relayoutRtl()` and widget creation
>

Design specification reference [Design Specifications - Internationalization - Interface layouts](https://docs.zepp.com/docs/designs/internationalization/interface-layouts)

## Type

```ts
() => result
```

### result: boolean

| Description                     | Type      |
| ------------------------------- | --------- |
| Call result, `true` succeeds, `false` fails | `boolean` |

## 代码示例

```js

const result = relayoutRtl()
console.log(result)
```

---
