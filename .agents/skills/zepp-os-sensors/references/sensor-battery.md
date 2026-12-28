# @zos/sensor — Battery

> Part of [`@zos/sensor`](./sensor.md) — back to sensor index.


## Import

```js
import { Battery } from '@zos/sensor'
```

## Typings

- Description: Battery Sensor
- Example:

```js
import { Battery } from '@zos/sensor'

const battery = new Battery()
const current = battery.getCurrent()

const callback = () => {
  console.log(battery.getCurrent())
}

battery.onChange(callback)

// When not needed for use
battery.offChange(callback)
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Battery Sensor.

# Methods

## getCurrent

Get the current device power percentage, range 0 - 100

```ts
getCurrent(): number
```

## onChange

Register the power change event callback function

```ts
onChange(callback: () => void): void
```

## offChange

Cancel the power change event callback function

```ts
offChange(callback: () => void): void
```

# Example

```js

const battery = new Battery()
const current = battery.getCurrent()

const callback = () => {
  console.log(battery.getCurrent())
}

battery.onChange(callback)

// When not needed for use
battery.offChange(callback)
```

---
