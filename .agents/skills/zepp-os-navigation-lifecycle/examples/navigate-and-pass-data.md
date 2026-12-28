# Navigate with params + share state back

## Forward: push params, read in onInit (as a string)

```js
// from: zeppos-docs best-practice/cross-page-communications
// pageA.js
import { push } from '@zos/router'
push({
  url: 'path/to/pageB',
  params: { id: '0', type: 'normal' },
})
```

```js
// pageB.js — onInit receives a STRING
Page({
  onInit(params) {
    const { id, type } = JSON.parse(params)
    console.log(id === '0')        // true
    console.log(type === 'normal') // true
  },
})
```

## Shared / backward: the global app object

`back()` can't pass params, so use `globalData`.

```js
// app.js
App({ globalData: { type: 'normal' } })
```

```js
// any page
Page({
  build() {
    const app = getApp()
    console.log(app._options.globalData.type) // 'normal'
    app._options.globalData.type = 'updated'  // visible to other pages
  },
})
```

## Lifecycle order (for reference)

```
App onCreate(params)   → init globalData only (no UI)
  Page onInit(params)  → params is a string from push/replace
  Page build()         → draw widgets here
  Page onDestroy()
App onDestroy()
```
