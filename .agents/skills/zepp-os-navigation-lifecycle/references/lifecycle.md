---
title: Life Cycle
sidebar_label: Life Cycle
---

As shown in the picture：


## Description

- App onCreate
  - Initialize the app global data for use by all pages. (Note: You can't draw the UI here, you haven't loaded the page yet)
  - Function signature `(params: string) => void`, where `params` is passed by the `params` parameter in [`launchApp`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/router/launchApp)
- Page onInit
  - page Initialization
  - Function signature `(params: string) => void`, where `params` is passed by the `params` parameter in [`push`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/router/push) or [`replace`](https://docs.zepp.com/docs/reference/device-app-api/newAPI/router/replace)
- Page build
  - Drawing UI
  - Function signature `() => void`
- Page onDestroy
  - Destroy page
  - Function signature `() => void`
- App onDestroy
  - Destroy app
  - Function signature `() => void`

> **Info:** The life cycle of SecondaryWidget and Shortcut Cards is extended with `onResume` and `onPause` based on Page, see [Register SecondaryWidget and Shortcut Cards](https://docs.zepp.com/docs/guides/framework/device/secondary-widget/)
