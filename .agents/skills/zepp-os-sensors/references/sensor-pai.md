# @zos/sensor — Pai

> Part of [`@zos/sensor`](./sensor.md) — back to sensor index.


## Import

```js
import { Pai } from '@zos/sensor'
```

## Typings

- Description: PAI Sensor
- Permission: `data:user.hd.pai`
- Example:

```js
import { Pai } from '@zos/sensor'

const pai = new Pai()
const total = pai.getTotal()
const today = pai.getToday()
const lastWeek = pai.getLastWeek()
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

PAI Sensor.

> **ℹ️ Info**
>
> permission code: `data:user.hd.pai`

# Methods

## getTotal

Get the current cumulative PAI value

```ts
getTotal(): number
```

## getToday

Get the PAI values obtained today

```ts
getToday(): number
```

## getLastWeek

Get the PAI data for the past 7 days, the return value is an array of length `7`, the position of index `0` is the PAI value of today, the position of index `1` is the PAI value of the previous day, and so on

```ts
getLastWeek(): Array<number>
```

# Example

```js

const pai = new Pai()
const total = pai.getTotal()
const today = pai.getToday()
const lastWeek = pai.getLastWeek()
```

---
