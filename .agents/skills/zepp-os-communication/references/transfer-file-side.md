---
title: TransferFile
sidebar_label: TransferFile
---

The `TransferFile` file transfer module can transfer files from the "Side Service" of the Mini Program to the "Device App".

## getOutbox

Returns an `Outbox` object for sending files.

### Types

```ts
() => Outbox
```

### Example

```js
const outbox = transferFile.getOutbox()
```

### `Outbox` object

#### enqueueFile

##### Types

```ts
(fileName: string, params: object) => FileObject
```

| Properties     | Description                     | Required | Type    |
| -------- | ------------------------ | -------- | -------- |
| fileName | File Path                 | NO       | `string` |
| params   | Parameters passed to Device App | NO       | `object` |

`FileObject` reference [`FileObject` Type definition](https://docs.zepp.com/docs/reference/device-app-api/newAPI/transfer-file/TransferFile#fileobject)

##### Example

```js
const fileObject = outbox.enqueueFile('data://download/test.png', { type: 'image', name: 'fdsa' })
```

## getInbox

Returns an `Inbox` object for receiving files.

### Types

```ts
() => Inbox
```

### Example

```js
const inbox = transferFile.getInbox()
```

#### `Inbox` Object

#### getNextFile

##### Types

```ts
() => FileObject
```

`FileObject` type reference [`FileObject` type definition](https://docs.zepp.com/docs/reference/device-app-api/newAPI/transfer-file/TransferFile#fileobject)

##### Code Example

```js
const fileObject = outbox.enqueueFile('data://download/test.png', { type: 'image', name: 'fdsa' })
```

## Full Example

```js
const outbox = transferFile.getOutbox()

AppSideService({
  onInit() {
    const fileObject = outbox.enqueueFile('data://download/1.png', {type: "image", name: "fdsa"})

    fileObject.on('progress', (event) => {
        console.log("progress total size",  event.data.fileSize)
        console.log("progress total size",  event.data.loadedSize)
    })

    fileObject.on('change', (event) => {
        if (event.data.readyState === 'transferred') {
          console.log('transfered file success')
        } else if (event.data.readyState === 'error') {
          console.log('error')
        }
    })
  }
})
```
