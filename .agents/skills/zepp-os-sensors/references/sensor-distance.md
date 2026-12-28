# @zos/sensor — Distance

> Part of [`@zos/sensor`](./sensor.md) — back to sensor index.


## Import

```js
import { Distance } from '@zos/sensor'
```

## Typings

- Description: Distance Sensor
- Permission: `data:user.hd.distance`
- Example:

```js
import { Distance } from '@zos/sensor'

const distance = new Distance()
const current = distance.getCurrent()
const callback = () => {
  console.log(distance.getCurrent())
}

distance.onChange(callback)

// When not needed for use
distance.offChange(callback)
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Distance Sensor.

> **ℹ️ Info**
>
> permission code: `data:user.hd.distance`

# Methods

## getCurrent

Get the current distance

```ts
getCurrent(): number
```

## onChange

Register the distance change event callback function

```ts
onChange(callback: () => void): void
```

## offChange

Cancel the distance change event callback function

```ts
offChange(callback: () => void): void
```

# Example

```js

const distance = new Distance()
const current = distance.getCurrent()
const callback = () => {
  console.log(distance.getCurrent())
}

distance.onChange(callback)

// When not needed for use
distance.offChange(callback)
```

---
