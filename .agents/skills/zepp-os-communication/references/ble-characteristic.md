# @zos/ble — Characteristic Operations

> Part of [`@zos/ble`](./ble-device.md) — back to BLE index.

## mstOnCharaNotification

### Import

```js
import { mstOnCharaNotification } from '@zos/ble'
```

### Typings

- Description: Register Characteristic Notification to reach the callback function
- API_LEVEL: 3.0
- Example:

```js
import { mstOnCharaNotification } from '@zos/ble'

// ...
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Register Characteristic Notification to reach the callback function.

## Type

```ts
function mstOnCharaNotification(callback: Callback): Result
```

## Parameters

### Callback

| Type                                                                                | Description                                                  |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| `(profile: Profile, uuid: UUID, data: Data, length: Length) => void` | Characteristic Notification arrives at the callback function |

### Profile

| Type                | Description     |
| ------------------- | --------------- |
| `number` | Profile pointer |

### UUID

| Type                | Description                |
| ------------------- | -------------------------- |
| `string` | Characteristic UUID string |

### Data

| Type                     | Description                                                   |
| ------------------------ | ------------------------------------------------------------- |
| `ArrayBuffer` | It is recommended to use the Uint8Array view to read the data |

### Length

| Type                | Description |
| ------------------- | ----------- |
| `number` | Data length |

### Result

| Type                 | Description                                                                  |
| -------------------- | ---------------------------------------------------------------------------- |
| `boolean` | The result of the function call, `true` means success, `false` means failure |

## Example

```js

// ...
```

---

## mstOnCharaReadComplete

### Import

```js
import { mstOnCharaReadComplete } from '@zos/ble'
```

### Typings

- Description: Register the read Characteristic completion callback function
- API_LEVEL: 3.0
- Example:

```js
import { mstOnCharaReadComplete } from '@zos/ble'

// ...
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Register the read Characteristic completion callback function.

## Type

```ts
function mstOnCharaReadComplete(callback: Callback): Result
```

## Parameters

### Callback

| Type                                                                    | Description                                      |
| ----------------------------------------------------------------------- | ------------------------------------------------ |
| `(profile: Profile, uuid: UUID, status: Status) => void` | Read Characteristic Completion Callback Function |

### Profile

| Type                | Description     |
| ------------------- | --------------- |
| `number` | Profile pointer |

### UUID

| Type                | Description                |
| ------------------- | -------------------------- |
| `string` | Characteristic UUID string |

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

## mstOnCharaValueArrived

### Import

```js
import { mstOnCharaValueArrived } from '@zos/ble'
```

### Typings

- Description: Register to read Characteristic data to the callback function
- API_LEVEL: 3.0
- Example:

```js
import { mstOnCharaValueArrived } from '@zos/ble'

// ...
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Register to read Characteristic data to the callback function.

## Type

```ts
function mstOnCharaValueArrived(callback: Callback): Result
```

## Parameters

### Callback

| Type                                                                                | Description                                       |
| ----------------------------------------------------------------------------------- | ------------------------------------------------- |
| `(profile: Profile, uuid: UUID, data: Data, status: Status) => void` | Read Characteristic data to the callback function |

### Profile

| Type                | Description     |
| ------------------- | --------------- |
| `number` | Profile pointer |

### UUID

| Type                | Description                |
| ------------------- | -------------------------- |
| `string` | Characteristic UUID string |

### Data

| Type                     | Description                              |
| ------------------------ | ---------------------------------------- |
| `ArrayBuffer` | Reads the data using the Uint8Array view |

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

## mstOnCharaWriteComplete

### Import

```js
import { mstOnCharaWriteComplete } from '@zos/ble'
```

### Typings

- Description: Register the Write Characteristic data completion callback function
- API_LEVEL: 3.0
- Example:

```js
import { mstOnCharaWriteComplete } from '@zos/ble'

// ...
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Register the Write Characteristic data completion callback function.

## Type

```ts
function mstOnCharaWriteComplete(callback: Callback): Result
```

## Parameters

### Callback

| Type                                                                    | Description                                            |
| ----------------------------------------------------------------------- | ------------------------------------------------------ |
| `(profile: Profile, uuid: UUID, status: Status) => void` | Write Characteristic Data Completion Callback Function |

### Profile

| Type                | Description     |
| ------------------- | --------------- |
| `number` | Profile pointer |

### UUID

| Type                | Description                |
| ------------------- | -------------------------- |
| `string` | Characteristic UUID string |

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

## mstReadCharacteristic

### Import

```js
import { mstReadCharacteristic } from '@zos/ble'
```

### Typings

- Description: Read Characteristic information
- API_LEVEL: 3.0
- Example:

```js
import { mstReadCharacteristic } from '@zos/ble'

// ...
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Read Characteristic information.

## Type

```ts
function mstReadCharacteristic(profile: Profile, uuid: UUID): void
```

## Parameters

### Profile

| Type                | Description     |
| ------------------- | --------------- |
| `number` | Profile pointer |

### UUID

| Type                | Description                |
| ------------------- | -------------------------- |
| `string` | Characteristic UUID string |

## Example

```js

// ...
```

---

## mstWriteCharacteristic

### Import

```js
import { mstWriteCharacteristic } from '@zos/ble'
```

### Typings

- Description: Write Characteristic information
- API_LEVEL: 3.0
- Example:

```js
import { mstWriteCharacteristic } from '@zos/ble'

// ...
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Write Characteristic information.

## Type

```ts
function mstWriteCharacteristic(profile: Profile, uuid: UUID, data: Data, length: Length): void
```

## Parameters

### Profile

| Type                | Description     |
| ------------------- | --------------- |
| `number` | Profile pointer |

### UUID

| Type                | Description                |
| ------------------- | -------------------------- |
| `string` | Characteristic UUID string |

### Data

| Type                     | Description                              |
| ------------------------ | ---------------------------------------- |
| `ArrayBuffer` | Reads the data using the Uint8Array view |

### Length

| Type                | Description |
| ------------------- | ----------- |
| `number` | Data length |

## Example

```js

// ...
```

---
