# @zos/ble — Index

Full BLE API reference, split by topic.

| Topic | APIs | File |
|-------|------|------|
| Connection & Transport | `addListener`, `connectStatus`, `createConnect`, `disConnect`, `removeListener`, `send`, `mstConnect`, `mstDisconnect`, `mstPair`, `mstGetConnIdByRemoteAddr` | [`ble-connection.md`](./ble-connection.md) |
| Scanning | `mstStartScan`, `mstStopScan` | [`ble-scan.md`](./ble-scan.md) |
| Profile Management | `mstBuildProfile`, `mstGetProfileInstance`, `mstDestroyProfileInstance`, `mstPrepare`, `mstOnPrepare`, `mstOnServiceChangeBegin`, `mstOnServiceChangeEnd` | [`ble-profile.md`](./ble-profile.md) |
| Characteristic Operations | `mstReadCharacteristic`, `mstWriteCharacteristic`, `mstOnCharaNotification`, `mstOnCharaReadComplete`, `mstOnCharaValueArrived`, `mstOnCharaWriteComplete` | [`ble-characteristic.md`](./ble-characteristic.md) |
| Descriptor Operations | `mstReadDescriptor`, `mstWriteDescriptor`, `mstOnDescValueArrived`, `mstOnDescWriteComplete`, `mstOffAllCb` | [`ble-descriptor.md`](./ble-descriptor.md) |
