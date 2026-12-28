# @zeppos/zml communication helpers

ZML wraps the Device App ↔ Side Service BLE transport with request/response and one-way call helpers.

## Request/response

- Device App / page sends: `this.request(payload)`
- Side Service handles: `onRequest(req, res) { res(err, data) }`

## One-way call

- Side Service sends: `this.call(data)`
- Device App / page receives: `this.onCall(data)`

Source: Zepp OS Overall Architecture documents `this.request`/`onRequest` and `this.call`/`onCall`; `@zeppos/zml` examples use the same method names.
