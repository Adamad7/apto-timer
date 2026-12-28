# @zos/sensor — Step

> Part of [`@zos/sensor`](./sensor.md) — back to sensor index.


## Import

```js
import { Step } from '@zos/sensor'
```

## Typings

- Description: Step Sensor
- Permission: `data:user.hd.step`
- Example:

```js
import { Step } from '@zos/sensor'

const step = new Step()
const current = step.getCurrent()
const target = step.getTarget()
const callback = () => {
  console.log(step.getCurrent())
}

step.onChange(callback)

// When not needed for use
step.offChange(callback)
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Step Sensor.

> **ℹ️ Info**
>
> permission code: `data:user.hd.step`

# Methods

## getCurrent

Get the current step count

```ts
getCurrent(): number
```

## getTarget

Get step goal

```ts
getTarget(): number
```

## onChange

Register the step change event callback function

```ts
onChange(callback: () => void): void
```

## offChange

Cancel the step change event callback function

```ts
offChange(callback: () => void): void
```

# Example

```js

const step = new Step()
const current = step.getCurrent()
const target = step.getTarget()
const callback = () => {
  console.log(step.getCurrent())
}

step.onChange(callback)

// When not needed for use
step.offChange(callback)
```

---
