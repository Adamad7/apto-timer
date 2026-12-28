# @zos/sensor — Screen

> Part of [`@zos/sensor`](./sensor.md) — back to sensor index.


## Import

```js
import { Screen } from '@zos/sensor'
```

## Typings

- Description: Screen Status Sensor
- API_LEVEL: 3.0
- Example:

```js
import { Screen } from '@zos/sensor'

const screen = new Screen()
const status = screen.getStatus()
const callback = () => {
  console.log(screen.getStatus())
}

screen.onChange(callback)

// When not needed for use
screen.offChange(callback)
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Screen Status Sensor.

# Methods

## getStatus

Get the screen status, `1`: On, `2`: Off

```ts
getStatus(): number
```

## getAodMode

Whether to turn on the AOD rest screen display function

```ts
getAodMode(): boolean
```

## getLight

> Start from API_LEVEL `3.6`

Light intensity, unit lux

```ts
getLight(): number
```

## onChange

Register a callback function to listen to screen display change events

```ts
onChange(callback: (status: number) => void): void
```

## offChange

Cancel a callback function to listen to screen display change events

```ts
offChange(callback: (status: number) => void): void
```

# Example

```js

const screen = new Screen()
const status = screen.getStatus()
const callback = () => {
  console.log(screen.getStatus())
}

screen.onChange(callback)

// When not needed for use
screen.offChange(callback)
```

---
