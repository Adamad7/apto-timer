# @zos/ble — Descriptor Operations

> Part of [`@zos/ble`](./ble-device.md) — back to BLE index.

## mstOffAllCb

### Import

```js
import { mstOffAllCb } from '@zos/ble'
```

### Typings

- Description: Unregister of all registered Bluetooth-related callback functions
- API_LEVEL: 3.0
- Example:

```js
import { mstOffAllCb } from '@zos/ble'

mstOffAllCb()
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Unregister of all registered Bluetooth-related callback functions.

## Type

```ts
function mstOffAllCb(): void
```

## Example

```js

mstOffAllCb()
```

---

## mstOnDescValueArrived

### Import

```js
import { mstOnDescValueArrived } from '@zos/ble'
```

### Typings

- Description: Register the Read Descriptor data arrival callback function
- API_LEVEL: 3.0
- Example:

```js
import { mstOnDescValueArrived } from '@zos/ble'

// ...
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Register the Read Descriptor data arrival callback function.

## Type

```ts
function mstOnDescValueArrived(callback: Callback): Result
```

## Parameters

### Callback

| Type                                                                                                       | Description                                   |
| ---------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `( profile: Profile, uuid: UUID, descUUID: DescUUID, data: Data, status: Status, ) => void` | Read Descriptor data to the callback function |

### Profile

| Type                | Description     |
| ------------------- | --------------- |
| `number` | Profile pointer |

### UUID

| Type                | Description                |
| ------------------- | -------------------------- |
| `string` | Characteristic UUID string |

### DescUUID

| Type                | Description            |
| ------------------- | ---------------------- |
| `string` | Descriptor UUID string |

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

## mstOnDescWriteComplete

### Import

```js
import { mstOnDescWriteComplete } from '@zos/ble'
```

### Typings

- Description: Register Descriptor data write completion callback function
- API_LEVEL: 3.0
- Example:

```js
import { mstOnDescWriteComplete } from '@zos/ble'

// ...
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Register Descriptor data write completion callback function.

## Type

```ts
function mstOnDescWriteComplete(callback: Callback): Result
```

## Parameters

### Callback

| Type                                                                                        | Description                                        |
| ------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| `(profile: Profile, uuid: UUID, descUUID: DescUUID, status: Status) => void` | Descriptor Data write completion callback function |

### Profile

| Type                | Description     |
| ------------------- | --------------- |
| `number` | Profile pointer |

### UUID

| Type                | Description                |
| ------------------- | -------------------------- |
| `string` | Characteristic UUID string |

### DescUUID

| Type                | Description            |
| ------------------- | ---------------------- |
| `string` | Descriptor UUID string |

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

## mstReadDescriptor

### Import

```js
import { mstReadDescriptor } from '@zos/ble'
```

### Typings

- Description: Read descriptor information
- API_LEVEL: 3.0
- Example:

```js
import { mstReadDescriptor } from '@zos/ble'

// ...
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Write characteristic information.

## Type

```ts
function mstReadDescriptor(profile: Profile, uuid: UUID, descUUID: DescUUID): void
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

### DescUUID

| Type                | Description            |
| ------------------- | ---------------------- |
| `string` | Descriptor UUID string |

## Example

```js

// ...
```

---

## mstWriteDescriptor

### Import

```js
import { mstWriteDescriptor } from '@zos/ble'
```

### Typings

- Description: Write descriptor information
- API_LEVEL: 3.0
- Example:

```js
import { mstWriteDescriptor } from '@zos/ble'

// ...
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Write descriptor information.

## Type

```ts
function mstWriteDescriptor(
  profile: Profile,
  uuid: UUID,
  descUUID: DescUUID,
  data: Data,
  length: Length,
): Result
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

### DescUUID

| Type                | Description            |
| ------------------- | ---------------------- |
| `string` | Descriptor UUID string |

### Data

| Type                     | Description                              |
| ------------------------ | ---------------------------------------- |
| `ArrayBuffer` | Reads the data using the Uint8Array view |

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
