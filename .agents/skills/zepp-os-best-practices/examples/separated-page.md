# Separated page: structure / style / behavior

Split so logic is unit-testable without the simulator. Distilled from the docs' code-organization guide.

```js
// index.page.js — UI render + event dispatch only
import { createWidget, widget } from '@zos/ui'
import { TEXT_STYLE } from './page.styles.js'
import TextClass from './text.class.js'

Page({
  state: { textInstance: null },
  build() {
    this.state.textInstance = new TextClass()
    this.buildUI()
  },
  buildUI() {
    createWidget(widget.TEXT, {
      attr: { text: this.state.textInstance.getText() },
      styles: TEXT_STYLE,
    })
  },
})
```

```js
// text.class.js — pure logic, no @zos/* runtime dependency → Jest-testable
export default class TextClass {
  constructor() { this.text = 'Hello World' }
  getText() { return this.text }
}
```

```js
// page.styles.js — style objects, px()-scaled
import { align, text_style } from '@zos/ui'
import { px } from '@zos/utils'

export const TEXT_STYLE = {
  x: px(96), y: px(40), w: px(288), h: px(46),
  color: 0xffffff, text_size: px(36),
  align_h: align.CENTER_H, align_v: align.CENTER_V, text_style: text_style.WRAP,
}
```

Because `text.class.js` imports nothing from `@zos/*`, you can `import` it in a Jest test and assert `getText()` without a simulator.
