# @zos/sensor — Calorie

> Part of [`@zos/sensor`](./sensor.md) — back to sensor index.


## Import

```js
import { Calorie } from '@zos/sensor'
```

## Typings

- Description: Calorie Sensor
- Permission: `data:user.hd.calorie`
- Example:

```js
import { Calorie } from '@zos/sensor'

const calorie = new Calorie()
const current = calorie.getCurrent()
const target = calorie.getTarget()
const callback = () => {
  console.log(calorie.getCurrent())
}

calorie.onChange(callback)

// When not needed for use
calorie.offChange(callback)
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Calorie Sensor.

> **ℹ️ Info**
>
> permission code: `data:user.hd.calorie`

# Methods

## getCurrent

Get the current calorie consumption in kcal

```ts
getCurrent(): number
```

## getTarget

Get the target calorie consumption in kcal

```ts
getTarget(): number
```

## onChange

Register the calories change event callback function

```ts
onChange(callback: () => void): void
```

## offChange

Cancel the calories change event callback function

```ts
offChange(callback: () => void): void
```

# Example

```js

const calorie = new Calorie()
const current = calorie.getCurrent()
const target = calorie.getTarget()
const callback = () => {
  console.log(calorie.getCurrent())
}

calorie.onChange(callback)

// When not needed for use
calorie.offChange(callback)
```

---
