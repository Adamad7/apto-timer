# Permissions

Zepp OS permissions are declared in `app.json` under `permissions[]`. Some sensitive permissions can also be checked/requested at runtime with `@zos/app` `queryPermission` and `requestPermission` (`[≥3.0]`).

## Codes used by these skills

| Permission code | Confirmed by |
|---|---|
| `device:os.bg_service` | `@zos/app-service start`; also used in `requestPermission` example |
| `device:os.alarm` | `@zos/alarm set` |
| `device:os.notification` | `@zos/notification notify` |
| `data:os.device.info` | `@zos/device getDeviceInfo` |
| `device:os.local_storage` | `@zos/storage LocalStorage` |

Always keep the permission in `app.json`; add runtime `queryPermission`/`requestPermission` only for APIs documented as dynamic/sensitive.
