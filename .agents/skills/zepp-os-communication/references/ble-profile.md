# @zos/ble — Profile Management

> Part of [`@zos/ble`](./ble-device.md) — back to BLE index.

## mstBuildProfile

### Import

```js
import { mstBuildProfile } from '@zos/ble'
```

### Typings

- Description: Creating a Profile connection
- API_LEVEL: 3.0
- Example:

```js
import { mstGetConnIdByRemoteAddr } from '@zos/ble'

// ...
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Creating a Profile connection.

## Type

```ts
function mstBuildProfile(profile: ProfileObj): Result
```

## Parameters

### ProfileObj

| Property | Type                                    | Required | DefaultValue | Description                                                   | API_LEVEL |
| -------- | --------------------------------------- | -------- | ------------ | ------------------------------------------------------------- | --------- |
| pair     | `boolean`                    | Y        | -            | Whether to pair automatically                                 | 3.0       |
| id       | `number`                     | Y        | -            | Connection ID                                                 | 3.0       |
| profile  | `string`                     | Y        | -            | Profile Name                                                  | 3.0       |
| dev      | `ArrayBuffer`                | Y        | -            | Device MAC address, 6 bytes long, Uint8Array view recommended | 3.0       |
| len      | `number`                     | Y        | -            | `list` array length                                           | 3.0       |
| list     | `Array<ServicesObj>` | Y        | -            | Services list array                                           | 3.0       |

### ServicesObj

| Property | Type                                   | Required | DefaultValue | Description         | API_LEVEL |
| -------- | -------------------------------------- | -------- | ------------ | ------------------- | --------- |
| len      | `number`                    | Y        | -            | `list` array length | 3.0       |
| list     | `Array<ServiceObj>` | Y        | -            | Service array       | 3.0       |

### ServiceObj

| Property   | Type                                          | Required | DefaultValue   | Description                                | API_LEVEL |
| ---------- | --------------------------------------------- | -------- | -------------- | ------------------------------------------ | --------- |
| uuid       | `string`                           | Y        | -              | Service UUID                               | 3.0       |
| permission | `number`                           | N        | `0` | Permission control, default `0` No control | 3.0       |
| len1       | `number`                           | Y        | -              | Characteristic array length                | 3.0       |
| list       | `Array<CharacteristicObj>` | Y        | -              | Characteristic length                      | 3.0       |

### CharacteristicObj

| Property   | Type                                      | Required | DefaultValue   | Description                                | API_LEVEL |
| ---------- | ----------------------------------------- | -------- | -------------- | ------------------------------------------ | --------- |
| uuid       | `string`                       | Y        | -              | Characteristic UUID                        | 3.0       |
| permission | `number`                       | N        | `0` | Permission control, default `0` No control | 3.0       |
| len        | `number`                       | Y        | -              | Descriptor array length                    | 3.0       |
| list       | `Array<DescriptorObj>` | Y        | -              | Descriptor array                           | 3.0       |

### DescriptorObj

| Property   | Type                | Required | DefaultValue   | Description                                | API_LEVEL |
| ---------- | ------------------- | -------- | -------------- | ------------------------------------------ | --------- |
| uuid       | `string` | Y        | -              | Descriptor UUID                            | 3.0       |
| permission | `number` | N        | `0` | Permission control, default `0` No control | 3.0       |

### Result

| Type                 | Description                                                                  |
| -------------------- | ---------------------------------------------------------------------------- |
| `boolean` | The result of the function call, `true` means success, `false` means failure |

## Example

```js

// ...
```

---

## mstDestroyProfileInstance

### Import

```js
import { mstDestroyProfileInstance } from '@zos/ble'
```

### Typings

- Description: Destroy Profile
- API_LEVEL: 3.0
- Example:

```js
import { mstDestroyProfileInstance } from '@zos/ble'

mstDestroyProfileInstance()
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Destroy Profile.

## Type

```ts
function mstDestroyProfileInstance(profile: Profile): void
```

## Parameters

### Profile

| Type                | Description     |
| ------------------- | --------------- |
| `number` | Profile pointer |

## Example

```js

mstDestroyProfileInstance()
```

---

## mstGetProfileInstance

### Import

```js
import { mstGetProfileInstance } from '@zos/ble'
```

### Typings

- Description: Query Profile pointer based on Profile name and connection ID
- API_LEVEL: 3.0
- Example:

```js
import { mstGetProfileInstance } from '@zos/ble'

// ...
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Query Profile pointer based on Profile name and connection ID.

## Type

```ts
function mstGetProfileInstance(profileName: ProfileName, connectId: ConnectId): Result
```

## Parameters

### ProfileName

| Type                | Description  |
| ------------------- | ------------ |
| `string` | Profile name |

### ConnectId

| Type                | Description                                |
| ------------------- | ------------------------------------------ |
| `number` | The ID returned on a successful connection |

### Result

| Type                               | Description                                                                          |
| ---------------------------------- | ------------------------------------------------------------------------------------ |
| `number&#124;undefined` | A successful search returns the Profile pointer, a failed search returns `undefined` |

## Example

```js

// ...
```

---

## mstOnPrepare

### Import

```js
import { mstOnPrepare } from '@zos/ble'
```

### Typings

- Description: Register the prepare operation callback function
- API_LEVEL: 3.0
- Example:

```js
import { mstOnPrepare } from '@zos/ble'

// ...
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Register the prepare operation callback function.

## Type

```ts
function mstOnPrepare(callback: Callback): Result
```

## Parameters

### Callback

| Type                                                        | Description                                      |
| ----------------------------------------------------------- | ------------------------------------------------ |
| `(profile: Profile, status: Status) => void` | Listening to the prepare event callback function |

### Profile

| Type                | Description     |
| ------------------- | --------------- |
| `number` | Profile pointer |

### Status

| Type                | Description                   |
| ------------------- | ----------------------------- |
| `number` | Status, `0` indicates success |

### Result

| Type                 | Description                                                                  |
| -------------------- | ---------------------------------------------------------------------------- |
| `boolean` | The result of the function call, `true` means success, `false` means failure |

## Example

```js

// ...
```

---

## mstOnServiceChangeBegin

### Import

```js
import { mstOnServiceChangeBegin } from '@zos/ble'
```

### Typings

- Description: Register the Service start change callback function
- API_LEVEL: 3.0
- Example:

```js
import { mstOnServiceChangeBegin } from '@zos/ble'

// ...
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Register the Service start change callback function.

## Type

```ts
function mstOnServiceChangeBegin(callback: Callback): Result
```

## Parameters

### Callback

| Type                                        | Description                            |
| ------------------------------------------- | -------------------------------------- |
| `(profile: Profile) => void` | Service start change callback function |

### Profile

| Type                | Description     |
| ------------------- | --------------- |
| `number` | Profile pointer |

### Result

| Type                 | Description                                                                  |
| -------------------- | ---------------------------------------------------------------------------- |
| `boolean` | The result of the function call, `true` means success, `false` means failure |

## Example

```js

// ...
```

---

## mstOnServiceChangeEnd

### Import

```js
import { mstOnServiceChangeEnd } from '@zos/ble'
```

### Typings

- Description: Register the Service change end callback function
- API_LEVEL: 3.0
- Example:

```js
import { mstOnServiceChangeEnd } from '@zos/ble'

// ...
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Register the Service change end callback function.

## Type

```ts
function mstOnServiceChangeEnd(callback: Callback): Result
```

## Parameters

### Callback

| Type                                        | Description                          |
| ------------------------------------------- | ------------------------------------ |
| `(profile: Profile) => void` | Service change end callback function |

### Profile

| Type                | Description     |
| ------------------- | --------------- |
| `number` | Profile pointer |

### Result

| Type                 | Description                                                                  |
| -------------------- | ---------------------------------------------------------------------------- |
| `boolean` | The result of the function call, `true` means success, `false` means failure |

## Example

```js

// ...
```

---

## mstPrepare

### Import

```js
import { mstPrepare } from '@zos/ble'
```

### Typings

- Description: prepare interface
- API_LEVEL: 3.0
- Example:

```js
import { mstPrepare } from '@zos/ble'

// ...
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

prepare interface.

## Type

```ts
function mstPrepare(profile: Profile): void
```

## Parameters

### Profile

| Type                | Description                                         |
| ------------------- | --------------------------------------------------- |
| `number` | The `profile` pointer returned by `mstBuildProfile` |

## Example

```js

// ...
```

---
