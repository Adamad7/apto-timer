# @zos/sensor — Index

All sensor classes in `@zos/sensor`. Each link leads to a dedicated reference file.

## Constants

| Constant | Description | API_LEVEL |
|----------|-------------|-----------|
| `VIBRATOR_SCENE_SHORT_LIGHT` | Light vibration intensity and short time (20ms) | — |
| `VIBRATOR_SCENE_SHORT_MIDDLE` | Medium vibration intensity, short time (20ms) | — |
| `VIBRATOR_SCENE_SHORT_STRONG` | High vibration intensity and short time (20ms) | — |
| `VIBRATOR_SCENE_DURATION` | High vibration intensity, lasting 600ms | — |
| `VIBRATOR_SCENE_DURATION_LONG` | High vibration intensity, lasting 1000ms | — |
| `VIBRATOR_SCENE_STRONG_REMINDER` | High vibration intensity, four vibrations in 1200ms, can be used for stronger reminders | — |
| `VIBRATOR_SCENE_NOTIFICATION` | Two short, continuous vibrations, consistent with the watch message notification vibration feedback | — |
| `VIBRATOR_SCENE_CALL` | High vibration intensity, single vibration twice in 500ms, continuous vibration, need to manually `stop`, consistent with the watch call vibration feedback | — |
| `VIBRATOR_SCENE_TIMER` | High vibration intensity, single long vibration 500ms, continuous vibration, need to manually `stop`, consistent with the watch alarm clock, countdown vibration feedback | — |
| `TIME_HOUR_FORMAT_12` | 12-hour format | 2.1 |
| `TIME_HOUR_FORMAT_24` | 24-hour format | 2.1 |
| `FREQ_MODE_LOW` | Low power mode with low trigger frequency | 3.0 |
| `FREQ_MODE_NORMAL` | Normal power consumption mode, medium trigger frequency | 3.0 |
| `FREQ_MODE_HIGH` | High power consumption mode with high trigger frequency | 3.0 |

## Sensor Classes

| Class | API_LEVEL | Permission | Brief |
|-------|-----------|------------|-------|
| [Accelerometer](./sensor-accelerometer.md) | 3.0 | `device:os.accelerometer` | Acceleration along three orthogonal axes (x, y, z) |
| [Barometer](./sensor-barometer.md) | 2.1 | `device:os.barometer` | Barometric pressure and altitude |
| [Battery](./sensor-battery.md) | — | — | Battery level and charging status |
| [BloodOxygen](./sensor-blood-oxygen.md) | — | `data:user.hd.spo2` | Blood oxygen (SpO2) |
| [BodyTemperature](./sensor-body-temperature.md) | 3.0 | `data:user.hd.body_temp` | Body surface temperature |
| [Buzzer](./sensor-buzzer.md) | 3.6 | — | Buzzer control |
| [Calorie](./sensor-calorie.md) | — | `data:user.hd.calorie` | Calorie expenditure |
| [Compass](./sensor-compass.md) | 3.0 | `device:os.compass` | Compass heading |
| [Distance](./sensor-distance.md) | — | `data:user.hd.distance` | Distance traveled |
| [FatBurning](./sensor-fat-burning.md) | — | `data:user.hd.fat_burning` | Fat burning minutes |
| [Geolocation](./sensor-geolocation.md) | 2.1 | `device:os.geolocation` | GPS/geolocation |
| [Gyroscope](./sensor-gyroscope.md) | 3.0 | `device:os.gyroscope` | Angular velocity along three axes |
| [HeartRate](./sensor-heart-rate.md) | — | `data:user.hd.heart_rate` | Heart rate |
| [Pai](./sensor-pai.md) | — | `data:user.hd.pai` | PAI (Personal Activity Intelligence) |
| [Screen](./sensor-screen.md) | 3.0 | — | Screen on/off status |
| [Sleep](./sensor-sleep.md) | — | `data:user.hd.sleep` | Sleep stages and info |
| [Stand](./sensor-stand.md) | — | `data:user.hd.stand` | Standing behavior |
| [Step](./sensor-step.md) | — | `data:user.hd.step` | Step count |
| [Stress](./sensor-stress.md) | — | `data:user.hd.stress` | Stress level |
| [SystemSounds](./sensor-system-sounds.md) | 3.6 | — | System sound playback |
| [Time](./sensor-time.md) | — | — | Time and date |
| [Vibrator](./sensor-vibrator.md) | — | — | Vibration motor control |
| [Wear](./sensor-wear.md) | — | — | Wearing status |
| [Weather](./sensor-weather.md) | — | — | Weather forecasts |
| [Workout](./sensor-workout.md) | 3.0 | `data:user.hd.workout` | Workout state tracking |
| [WorldClock](./sensor-world-clock.md) | 3.0 | — | World clock time zones |

## Utility

| API | Description | File |
|-----|-------------|------|
| `checkSensor` | Check whether a sensor is available on the current device | [`sensor-check-sensor.md`](./sensor-check-sensor.md) |
| Constants | `VIBRATOR_SCENE_*`, `TIME_HOUR_FORMAT_*`, `FREQ_MODE_*` constants | Inline above |
