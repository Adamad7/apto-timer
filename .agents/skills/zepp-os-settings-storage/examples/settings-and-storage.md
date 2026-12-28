# Settings App write + Side Service listen + device storage

## Settings App writes a setting (strings, JSON.stringify for objects)

```js
// from: application/4.0/todo-list/setting/index.js (zepp-health/zeppos-samples)
import { gettext } from 'i18n'

AppSettingsPage({
  state: { todoList: [], props: {} },
  setItem() {
    const newString = JSON.stringify(this.state.todoList)        // objects → string
    this.state.props.settingsStorage.setItem('todoList', newString)
  },
  setState(props) {
    this.state.props = props
    const raw = props.settingsStorage.getItem('todoList')
    this.state.todoList = raw ? JSON.parse(raw) : []             // string → objects
  },
  build(props) {
    this.setState(props)
    return View({ style: { padding: '0 15px' } }, [
      TextInput({
        label: gettext('addTodo'),
        onChange: (val) => {
          this.state.todoList = [...this.state.todoList, val]
          this.setItem()
        },
      }),
    ])
  },
})
```

## Side Service reacts to the edit

```js
// side service — only this side needs the listener; the Settings App is reactive
settings.settingsStorage.addListener('change', ({ key, newValue, oldValue }) => {
  if (key === 'todoList') {
    // forward newValue to the device app via messaging (see zepp-os-communication)
  }
})
```

## Device persists locally

```js
// device app (watch) — survives until the Mini Program is uninstalled
import { LocalStorage } from '@zos/storage'   // [≥3.0], needs device:os.local_storage
const ls = new LocalStorage()
ls.setItem('todoList', receivedString)
const saved = ls.getItem('todoList', '[]')
```

Flow: **Settings UI → `settingsStorage` (phone) → Side Service `change` → messaging → `@zos/storage` (watch)**. The two stores never sync by themselves.
