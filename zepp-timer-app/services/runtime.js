/**
 * Lightweight page-side accessor for singleton services hosted once in app.js
 * (App.globalData.services), avoiding duplicating storage/timerManager/haptic/alarm/clock
 * bytecode across every compiled *.page.bin bundle.
 */
import { getAppGlobalData } from "./appState.js";

export function getServices() {
  const globalData = getAppGlobalData();
  return globalData && globalData.services ? globalData.services : null;
}
