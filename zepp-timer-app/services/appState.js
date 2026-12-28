/**
 * Cross-screen parameter parsing and app wake-up param consumption helpers.
 */

export function parseRouteParams(raw) {
  if (!raw) return {};
  if (typeof raw === "object") return raw;
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }
  return {};
}

export function consumeAppAlarmParam() {
  try {
    const app = getApp();
    const globalData = app?._options?.globalData || app?.globalData;
    if (globalData && globalData.alarmParam) {
      const param = parseRouteParams(globalData.alarmParam);
      globalData.alarmParam = null;
      return param;
    }
  } catch {
    // ignore if getApp is unavailable
  }
  return null;
}
