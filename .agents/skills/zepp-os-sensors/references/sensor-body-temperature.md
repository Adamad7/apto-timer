# @zos/sensor — BodyTemperature

> Part of [`@zos/sensor`](./sensor.md) — back to sensor index.


## Import

```js
import { BodyTemperature } from '@zos/sensor'
```

## Typings

- Description: Body surface temperature sensor
- API_LEVEL: 3.0
- Permission: `data:user.hd.body_temp`
- Example:

```js
import { BodyTemperature } from '@zos/sensor'

const bodyTemperature = new BodyTemperature()

bodyTemperature.getCurrent()
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Body surface temperature sensor.

> **ℹ️ Info**
>
> permission code: `data:user.hd.body_temp`

# Methods

## getCurrent

Get the latest measurement of body surface temperature

```ts
getCurrent(): Result
```

### Result

| Property     | Type                | Description                                                                                             | API_LEVEL |
| ------------ | ------------------- | ------------------------------------------------------------------------------------------------------- | --------- |
| current      | `number` | Latest body surface temperature measurement value (Celsius) | 3.0       |
| timeinterval | `number` | Measurement time interval / timestamp value returned with the latest body temperature reading | 3.0       |

## getToday

Get the body surface temperature measurement values for 24 hours a day. The array length is 24 \* 60 / 5 = 288, with an average measurement value every five minutes. The unit is Celsius, such as `35.2`. Data without measurement values is `-1000`

```ts
getToday(): Array<number>
```

# Example

```js

const bodyTemperature = new BodyTemperature()

bodyTemperature.getCurrent()
```

---
