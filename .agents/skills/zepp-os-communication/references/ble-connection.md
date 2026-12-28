# @zos/ble — Connection & Transport

> Part of [`@zos/ble`](./ble-device.md) — back to BLE index.

## addListener

### Import

```js
import { addListener } from '@zos/ble'
```

### Typings

- Description: Registering connection status listening callback function
- Example:

```js
import { addListener } from '@zos/ble'

// ...
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Registering connection status listening callback function.

## Type

```ts
function addListener(callback: Callback): void
```

## Parameters

### Callback

| Type                                        | Description                                              |
| ------------------------------------------- | -------------------------------------------------------- |
| `(status?: boolean) => void` | Connection callback function, `status` Connection status |

## Example

```js

// ...
```

---

## connectStatus

### Import

```js
import { connectStatus } from '@zos/ble'
```

### Typings

- Description: Query connection status, `true` means connected, `false` means not connected
- Example:

```js
import { connectStatus } from '@zos/ble'

// ...
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Query connection status, `true` means connected, `false` means not connected.

## Type

```ts
function connectStatus(): boolean
```

## Example

```js

// ...
```

---

## createConnect

### Import

```js
import { createConnect } from '@zos/ble'
```

### Typings

- Description: Create connection
- Example:

```js
import { createConnect } from '@zos/ble'

// ...
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Create connection.

## Type

```ts
function createConnect(callback: Callback): void
```

## Parameters

### Callback

| Type                                                                    | Description                                                                          |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `(index?: number, data?: object, size?: number) => void` | Connection callback function, `index` packet number, `data` data, `size` data length |

## Example

```js

// ...
```

---

## disConnect

### Import

```js
import { disConnect } from '@zos/ble'
```

### Typings

- Description: Disconnect
- Example:

```js
import { disConnect } from '@zos/ble'

// ...
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Disconnect.

## Type

```ts
function disConnect(): void
```

## Example

```js

// ...
```

---

## mstConnect

### Import

```js
import { mstConnect } from '@zos/ble'
```

### Typings

- Description: Connecting Devices
- API_LEVEL: 3.0
- Example:

```js
import { mstConnect } from '@zos/ble'

// ...
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Connecting Devices.

## Type

```ts
function mstConnect(deviceAddress: DeviceAddress, callback: Callback): Result
```

## Parameters

### DeviceAddress

| Type                     | Description                                                   |
| ------------------------ | ------------------------------------------------------------- |
| `ArrayBuffer` | Device MAC address, 6 bytes long, Uint8Array view recommended |

### Callback

| Type                                             | Description                         |
| ------------------------------------------------ | ----------------------------------- |
| `(result: ConnectResult) => void` | Connection result callback function |

### ConnectResult

| Property   | Type                     | Description                                                                                 | API_LEVEL |
| ---------- | ------------------------ | ------------------------------------------------------------------------------------------- | --------- |
| connected  | `number`      | Connection status, `0` - successful connection, `1` - failed connection, `2` - disconnected | 3.0       |
| connect_id | `number`      | The ID of the connection is returned when the connection is successful                      | 3.0       |
| dev_addr   | `ArrayBuffer` | Device MAC address, 6 bytes long, Uint8Array view recommended                               | 3.0       |

### Result

| Type                 | Description                                                                  |
| -------------------- | ---------------------------------------------------------------------------- |
| `boolean` | The result of the function call, `true` means success, `false` means failure |

## Example

```js

// ...
```

---

## mstDisconnect

### Import

```js
import { mstDisconnect } from '@zos/ble'
```

### Typings

- Description: Disconnecting devices
- API_LEVEL: 3.0
- Example:

```js
import { mstDisconnect } from '@zos/ble'

// ...
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Disconnecting devices.

## Type

```ts
function mstDisconnect(connectId: ConnectId): Result
```

## Parameters

### ConnectId

| Type                | Description                                                                             |
| ------------------- | --------------------------------------------------------------------------------------- |
| `number` | The connection ID returned when the connection is successful using the `mstConnect` API |

### Result

| Type                 | Description                                                                  |
| -------------------- | ---------------------------------------------------------------------------- |
| `boolean` | The result of the function call, `true` means success, `false` means failure |

## Example

```js

// ...
```

---

## mstGetConnIdByRemoteAddr

### Import

```js
import { mstGetConnIdByRemoteAddr } from '@zos/ble'
```

### Typings

- Description: Look up the connection Id based on the Peripheral MAC address
- API_LEVEL: 3.0
- Example:

```js
import { mstGetConnIdByRemoteAddr } from '@zos/ble'

// ...
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Look up the connection Id based on the Peripheral MAC address.

## Type

```ts
function mstGetConnIdByRemoteAddr(deviceAddress: DeviceAddress): Result
```

## Parameters

### DeviceAddress

| Type                     | Description                                                   |
| ------------------------ | ------------------------------------------------------------- |
| `ArrayBuffer` | Device MAC address, 6 bytes long, Uint8Array view recommended |

### Result

| Type                               | Description                                                                                                    |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `number&#124;undefined` | The result of the function call returns `connectId` for a successful query and `undefined` for a failed query. |

## Example

```js

// ...
```

---

## mstPair

### Import

```js
import { mstPair } from '@zos/ble'
```

### Typings

- Description: Pairing with devices via `connectId`
- API_LEVEL: 3.0
- Example:

```js
import { mstPair } from '@zos/ble'

// ...
```

> Start from API_LEVEL `3.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Pairing with devices via `connectId`.

## Type

```ts
function mstPair(connectId: ConnectId): Result
```

## Parameters

### ConnectId

| Type                | Description                                                                             |
| ------------------- | --------------------------------------------------------------------------------------- |
| `number` | The connection ID returned when the connection is successful using the `mstConnect` API |

### Result

| Type                 | Description                                                                  |
| -------------------- | ---------------------------------------------------------------------------- |
| `boolean` | The result of the function call, `true` means success, `false` means failure |

## Example

```js

// ...
```

---

## removeListener

### Import

```js
import { removeListener } from '@zos/ble'
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Cancel connection status listening callback function.

## Type

```ts
function removeListener(): void
```

## Example

```js

// ...
```

---

## send

### Import

```js
import { send } from '@zos/ble'
```

### Typings

- Description: Send message, `data` data to be sent, `size` length of data to be sent
- Example:

```js
import { send } from '@zos/ble'

// ...
```

> Start from API_LEVEL `2.0` . Please refer to [API_LEVEL](https://docs.zepp.com/docs/guides/framework/device/compatibility).

Send message, `data` data to be sent, `size` length of data to be sent.

## Type

```ts
function send(data: object, size: number): void
```

## Example

```js

// ...
```

---
