# @zos/sensor — FatBurning

> Part of [`@zos/sensor`](./sensor.md) — back to sensor index.


## Import

```js
import { FatBurning } from '@zos/sensor'
```

## Typings

- Description: FatBurning Sensor
- Permission: `data:user.hd.fat_burning`
- Example:

```js
import { FatBurning } from '@zos/sensor'

const fatBurning = new FatBurning()
const current = fatBurning.getCurrent()
const target = fatBurning.getTarget()
const callback = () => {
  console.log(fatBurning.getCurrent())
}

fatBurning.onChange(callback)

// When not needed for use
fatBurning.offChange(callback)
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

FatBurning Sensor.

> **ℹ️ Info**
>
> permission code: `data:user.hd.fat_burning`

# Methods

## getCurrent

Get current fat burning minutes

```ts
getCurrent(): number
```

## getTarget

Get current fat burning target minutes

```ts
getTarget(): number
```

## onChange

Register a callback function to listen to the fat burning minutes change event

```ts
onChange(callback: () => void): void
```

## offChange

Cancel a callback function to listen to the fat burning minutes change event

```ts
offChange(callback: () => void): void
```

# Example

```js

const fatBurning = new FatBurning()
const current = fatBurning.getCurrent()
const target = fatBurning.getTarget()
const callback = () => {
  console.log(fatBurning.getCurrent())
}

fatBurning.onChange(callback)

// When not needed for use
fatBurning.offChange(callback)
```

---
