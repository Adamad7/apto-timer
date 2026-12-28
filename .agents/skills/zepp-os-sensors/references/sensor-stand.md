# @zos/sensor — Stand

> Part of [`@zos/sensor`](./sensor.md) — back to sensor index.


## Import

```js
import { Stand } from '@zos/sensor'
```

## Typings

- Description: Standing behavior Sensor
- Permission: `data:user.hd.stand`
- Example:

```js
import { Stand } from '@zos/sensor'

const stand = new Stand()
const current = stand.getCurrent()
const target = stand.getTarget()
const callback = () => {
  console.log(stand.getCurrent())
}

stand.onChange(callback)

// When not needed for use
stand.offChange(callback)
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Standing behavior Sensor.

> **ℹ️ Info**
>
> permission code: `data:user.hd.stand`

# Methods

## getCurrent

Get the current number of hours with standing behavior

```ts
getCurrent(): number
```

## getTarget

Get the number of hours with standing behavior targets

```ts
getTarget(): number
```

## onChange

Register a callback function to listen for changes in the number of hours of standing behavior

```ts
onChange(callback: () => void): void
```

## offChange

Cancel a callback function to listen for changes in the number of hours of standing behavior

```ts
offChange(callback: () => void): void
```

# Example

```js

const stand = new Stand()
const current = stand.getCurrent()
const target = stand.getTarget()
const callback = () => {
  console.log(stand.getCurrent())
}

stand.onChange(callback)

// When not needed for use
stand.offChange(callback)
```

---
