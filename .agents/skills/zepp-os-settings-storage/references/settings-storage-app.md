# Settings Storage API

The Settings App receives `settingsStorage` through `AppSettingsPage` `props`. It is the same persistent Zepp App store used by the Side Service.

## setItem

Store a string value by key.

```ts
(key: string, value: string) => void
```

```js
props.settingsStorage.setItem('key', 'Hello World')
```

## getItem

Read a stored string value by key.

```ts
(key: string) => string
```

```js
const result = props.settingsStorage.getItem('key')
```

## removeItem / clear / toObject / length

The Settings App can remove keys, clear storage, read all values as an object, and inspect `length` with the same API shape as the Side Service.

## Change handling

Do not add a `change` listener in the Settings App. The Settings App is reactive: changing `settingsStorage` triggers the `build` lifecycle to redraw UI. Use `addListener('change', ...)` only in the Side Service.
