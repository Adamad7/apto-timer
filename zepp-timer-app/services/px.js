/**
 * Fast px() screen-scaling helper that queries @zos/utils px() once per app
 * session (cached in App globalData) instead of crossing the JS->native bridge
 * 25-35 times during every page module import.
 */
import { px as zosPx } from "@zos/utils";
import { getAppGlobalData } from "./appState.js";

let cachedScale = null;

function resolveScale() {
  if (cachedScale !== null) {
    return cachedScale;
  }
  const globalData = getAppGlobalData();
  if (globalData && typeof globalData.pxScale === "number" && globalData.pxScale > 0) {
    cachedScale = globalData.pxScale;
    return cachedScale;
  }
  let scale = 1;
  try {
    const scaled = zosPx(480);
    if (typeof scaled === "number" && Number.isFinite(scaled) && scaled > 0) {
      scale = scaled / 480;
    }
  } catch {
    scale = 1;
  }
  cachedScale = scale;
  if (globalData) {
    globalData.pxScale = scale;
  }
  return scale;
}

export function px(value) {
  const scale = resolveScale();
  return scale === 1 ? value : Math.round(value * scale);
}
