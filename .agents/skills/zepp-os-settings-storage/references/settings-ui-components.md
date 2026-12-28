---
title: Auth OAUTH
sidebar_label: Auth OAUTH
---

## Type

```ts
(props: Props) => result: RenderFunc
```

## Props: object

| Name            | Description                                                                                                                                                                                                                                     | Required | Type       | Default |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ---------- | ------- |
| title           | The title of the OAuth component                                                                                                                                                                                                                | NO       | `string`   | -       |
| label           | The label text of the OAuth component                                                                                                                                                                                                           | NO       | `string`   | -       |
| description     | The description of the OAuth component                                                                                                                                                                                                          | NO       | `string`   | -       |
| authorizeUrl    | Url for requesting user authorization for the Token                                                                                                                                                                                             | NO       | `string`   | -       |
| requestTokenUrl | Url to get the unauthorized Token                                                                                                                                                                                                               | NO       | `string`   | -       |
| clientId        | The client ID specified on the authorized provider account                                                                                                                                                                                      | NO       | `string`   | -       |
| clientSecret    | The password corresponding to the specified client ID on the authorized provider's account                                                                                                                                                      | NO       | `string`   | -       |
| scope           | the scope of the request being made                                                                                                                                                                                                             | NO       | `string`   | -       |
| pkce            | Protect authorization code authorization. This is actually a cryptographic means of ensuring that a malicious third party canNOt exchange Access Token to the authentication server even if they intercept the Authorization Code or other key. | NO       | `boolean`  | -       |
| onAccessToken   | A function that receives the accessToken and anything provided by OAuth (such as refresh tokens and expiration times)                                                                                                                           | NO       | `function` | -       |
| onReturn        | A function that receives an oauthCode                                                                                                                                                                                                           | NO       | `function` | -       |
---
title: Button
sidebar_label: Button
---

## Type

```ts
(props: Props) => result: RenderFunc
```

## Props: object

| Name    | Description                                                    | Required | Type         | Default   |
| ------- | -------------------------------------------------------------- | -------- | ------------ | --------- |
| color   | Set component color, support `default`, `primary`, `secondary` | NO       | `string`     | `default` |
| style   | Style properties, support for CSS attributes                   | NO       | `object`     | -         |
| label   | content on the button                                          | NO       | `string`     | -         |
| onClick | click button                                                   | NO       | `() => void` | -         |
---
title: Image
sidebar_label: Image
---

## Type

```ts
(props: Props) => result: RenderFunc
```

## Props: object

| Name   | Description                                         | Required | Type                 | Default |
| ------ | --------------------------------------------------- | -------- | -------------------- | ------- |
| style  | Style property, support for CSS attributes          | NO       | `object`             | -       |
| src    | Image URL or base64 string                          | YES      | `string`             | -       |
| alt    | Alternative text when the image cannot be displayed | NO       | `string`             | -       |
| width  | The width of the component                          | NO       | `string` or `number` | -       |
| height | The height of the component                         | NO       | `string` or `number` | -       |
---
title: Link
sidebar_label: Link
---

## Type

```ts
(props: Props, renderFuncArr?: RenderFunc | Array<RenderFunc>) => result: RenderFunc
```

## Props: object

| Name   | Description | Required | Type     | Default |
| ------ | ----------- | -------- | -------- | ------- |
| source | link        | NO       | `string` | -       |
---
title: Section
sidebar_label: Section
---

## Type

```ts
(props: Props, renderFuncArr?: RenderFunc | Array<RenderFunc>) => result: RenderFunc
```

## Props: object

| Name        | Description                                | Required | Type     | Default |
| ----------- | ------------------------------------------ | -------- | -------- | ------- |
| style       | style property, support for CSS attributes | NO       | `object` | -       |
| title       | title of the Section                       | NO       | `string` | -       |
| description | description of Section                     | NO       | `string` | -       |
---
title: Select
sidebar_label: Select
---

## Type

```ts
(props: Props) => result: RenderFunc
```

### Props: object

| Name     | Description                    | Required | Type                        | Default |
| -------- | ------------------------------ | -------- | --------------------------- | ------- |
| label    | select label                   | NO       | `string`                    | -       |
| options  | select options                 | NO       | `Array<SelectOption>`       | -       |
| multiple | multiple options               | NO       | `boolean`                   | `false` |
| value    | selectedValue                  | NO       | `string` or `Array<string>` | -       |
| onChange | `(value: SelectValue) => void` | NO       | `function`                  | -       |
| title    | title                          | NO       | `string`                    | -       |

### SelectOption: object

| Name  | Description  | Required | Type     | Default |
| ----- | ------------ | -------- | -------- | ------- |
| name  | option name  | NO       | `string` | -       |
| value | option value | NO       | `string` | -       |
---
title: Slider
sidebar_label: Slider
---

## Type

```ts
(props: Props) => result: RenderFunc
```

## Props: object

| Name        | Description                                            | Required | Type       | Default |
| ----------- | ------------------------------------------------------ | -------- | ---------- | ------- |
| label       | slider label text                                      | NO       | `string`   | -       |
| max         | maximum                                                | NO       | `number`   | -       |
| min         | min                                                    | NO       | `number`   | -       |
| step        | step                                                   | NO       | `number`   | -       |
| value       | value                                                  | NO       | `number`   | -       |
| onChange    | `(value: SelectValue) => void`                         | NO       | `function` | -       |
| settingsKey | the key for storing values in the Settings Storage API | NO       | `string`   | -       |
---
title: Text
sidebar_label: Text
---

## Type

```ts
(props: Props, renderFuncArr?: RenderFunc | Array<RenderFunc>) => result: RenderFunc
```

## Props: object

| Name      | Description                                             | Required | Type      | Default |
| --------- | ------------------------------------------------------- | -------- | --------- | ------- |
| style     | style property, support for CSS properties              | NO       | `object`  | -       |
| align     | Horizontal alignment, support `left`, `center`, `right` | NO       | `string`  | `left`  |
| bold      | bold                                                    | NO       | `boolean` | `false` |
| italic    | italic                                                  | NO       | `boolean` | `false` |
| paragraph | act as paragraph                                        | NO       | `boolean` | `false` |
---
title: TextImageRow 
sidebar_label: TextImageRow 
---

## Type

```ts
(props: Props) => result: RenderFunc
```

## Props: object

|    Name   |            Description        | Required |    Type    | Default |
| --------- | ----------------------------- | -------- | --------- | ------ |
|   label   | Primary text for TextImageRow | NO        | `string` | - |
| sublabel | gray text below label          | NO        | `string` | - |
|   icon   | the source of the icon         | NO        | `string` | - |
| iconColor | the color of the icon         | NO        | `string` | - |
| rounded   | If true, the icon is rounded. | NO        | `boolean` | - |
| iconRight | If true, the icon is on the right side. | NO | `boolean` | - |
---
title: TextInput 
sidebar_label: TextInput 
---

## Type

```ts
(props: Props) => result: RenderFunc
```

## Props: object

|    Name     |             Description             | Required |    Type     | Default |
| ----------- | ----------------------------------- |  ----    | ------------------------- | ------ |
|   label     |             text label              |   NO     | `string` | - |
|   disabled  |    whether to disable the input box |   NO     | `boolean` | - |
|   multiline |         whether multi-line          |    NO    | `boolean` | - |
|   placeholder | placeholder text for the input box |    NO   | `string` | - |
|      rows   |             number of rows           |   NO    | `number` | - |
|    bold     |             bold                     |   NO     | `boolean` | - |
|     value   |     the value of the text box        |    NO    | `string` | - |
|     rows    |             number of rows           |    NO     | `string` | - |
|   onChange |              input event              |     NO    | `(value: string) => void` | - |
| settingsKey | The key to store the value in the Settings Storage API | NO | `string` | - |
| labelStyle | The style of the text, supporting CSS properties | NO | `object` | - |
| subStyle | Style object for the bottom text, supports CSS properties | NO | `object` | - |
---
title: Toast 
sidebar_label: Toast 
---

## Type

```ts
(props: Props, renderFuncArr?: RenderFunc | Array<RenderFunc>) => result: RenderFunc
```

## Props: object

|    Name    |                       Description                           | Required |    Type    | Default |
| ---------- | ----------------------------------------------------------- |   ----   | ---------- | -------- |
|  duration  |               Duration of the popup prompt                  |    NO    |   number   | `2000` |
| horizontal |              Horizontal position of the Toast               |    NO    |  `string`  | `center` |
|   message  |                 The message to display                      |    NO    |  `string`  | - |
|   vertical |               The vertical position of the Toast            |    NO    |  `string`  | `top` |
|   visible  |               If true, the Toast is visible                 |    NO    |  `boolean` | - |
|   onClose  | Triggers a callback when the component requests to be closed |   NO    | `function` | - |
---
title: Toggle
sidebar_label: Toggle
---

## Type

```ts
(props: Props, renderFuncArr?: RenderFunc | Array<RenderFunc>) => result: RenderFunc
```

## Props: object

| Name        | Description                 | Required | Type                       | Default |
| ----------- | --------------------------- | -------- | -------------------------- | ------- |
| label       | label                       | NO       | `string`                   | -       |
| settingsKey | the key in Settings Storage | NO       | `string`                   | -       |
| value       | value                       | NO       | `boolean`                  | -       |
| onChange    | change event callback       | NO       | `(value: boolean) => void` | -       |
---
title: View 
sidebar_label: View 
---

The View container is analogous to the `div` in the Web standard.

## Type

```ts
(props: Props, renderFuncArr?: RenderFunc | Array<RenderFunc>) => result: RenderFunc
```

## Props: object

|   Name  |                           Description                        | Required |    Type    | Default |
| ------- | ------------------------------------------------------------ | -------- | ---------- | ------ |
|  style  |          Style property, support for CSS attributes          |    NO    |  `object`  | - |
| onClick | Triggers a callback when the component requests to be closed |    NO    | `function` | - |
