# @zos/sensor — checkSensor

> Part of [`@zos/sensor`](./sensor.md) — back to sensor index.


### Import

```js
import { checkSensor } from '@zos/sensor'
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Check the availability of sensors on the current device.

# Type

```ts
function checkSensor(sensor: Sensor): Result
```

# Parameters

### Sensor

| Type                | Description                                                                                                             |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `object` | Sensor, such as checking if the positioning sensor is available, pass in the `Geolocation` sensor construction function |

### Result

| Type                 | Description                                                                    |
| -------------------- | ------------------------------------------------------------------------------ |
| `boolean` | `true` - auto-brightness is set to on, `false` - auto-brightness is set to off |

# Example

```js

const result = checkSensor(Geolocation)
let geolocation = null

if (result) {
  geolocation = new Geolocation()
}
```

---
