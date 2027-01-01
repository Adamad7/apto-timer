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

export function getAppGlobalData() {
  try {
    const app = getApp();
    return app?._options?.globalData || app?.globalData || null;
  } catch {
    return null;
  }
}

export function setPendingRouteParams(params) {
  const globalData = getAppGlobalData();
  if (globalData) {
    globalData.pendingRouteParams = params && typeof params === "object" ? params : null;
  }
}

export function consumePendingRouteParams(rawFallback) {
  const globalData = getAppGlobalData();
  if (globalData && globalData.pendingRouteParams) {
    const params = globalData.pendingRouteParams;
    globalData.pendingRouteParams = null;
    return params;
  }
  return parseRouteParams(rawFallback);
}

export function consumeAppAlarmParam() {
  const globalData = getAppGlobalData();
  if (globalData && globalData.alarmParam) {
    const param = parseRouteParams(globalData.alarmParam);
    globalData.alarmParam = null;
    return param;
  }
  return null;
}
