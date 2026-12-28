# Heart rate + calorie subscriptions

```js
// HeartRate — note the onCurrentChange naming (not onChange)
// from: zeppos-docs @zos/sensor reference
import { HeartRate } from '@zos/sensor'

const heartRate = new HeartRate()
const lastValue = heartRate.getLast()

const callback = () => {
  console.log(heartRate.getCurrent())
}
heartRate.onCurrentChange(callback)

// release when done (e.g. in page onDestroy)
heartRate.offCurrentChange(callback)
```

Requires in `app.json`: `"permissions": ["data:user.hd.heart_rate"]`.

```js
// Calorie — onChange/offChange naming (not onCurrentChange)
// adapted from the @zos/sensor Calorie reference; the samples also use getCurrent()
import { Calorie } from "@zos/sensor";

const calorie = new Calorie();
const onCalorie = () => {
  console.log(calorie.getCurrent());
};

calorie.onChange(onCalorie);
calorie.offChange(onCalorie);
```

Requires in `app.json`: `"permissions": ["data:user.hd.calorie"]`.

Note how the two sensors differ: `HeartRate` exposes `onCurrentChange`/`getLast`, while `Calorie` uses `onChange`/`offChange`. The instantiate→subscribe→read shape is shared; the method names are not.
