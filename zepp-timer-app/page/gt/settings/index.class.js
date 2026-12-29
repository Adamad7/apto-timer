/**
 * Pure state logic for the main Settings screen (Pure JS).
 * Manages global app settings: Keep Screen On toggle, Ticking interval summary,
 * and active AMOLED Theme summary.
 * Zero @zos/* imports — 100% testable in Node.js.
 */

import { getThemeById } from "../../../utils/themes.js";
import {
  TICK_INTERVAL_ADAPTIVE,
  isTickingEnabled,
  parseSettingsPayload
} from "../../../utils/timerStore.js";

export class SettingsScreenLogic {
  /**
   * @param {{ settings?: Object }} [options]
   */
  constructor({ settings } = {}) {
    const clean = parseSettingsPayload(settings);
    this.themeId = clean.themeId;
    this.keepScreenOn = clean.keepScreenOn;
    this.tickIntervalSec = clean.tickIntervalSec;
  }

  get selectedTheme() {
    return getThemeById(this.themeId);
  }

  get isTickingEnabled() {
    return isTickingEnabled(this.tickIntervalSec);
  }

  /**
   * Toggles the global Keep Screen On setting and returns the new boolean value.
   *
   * @returns {boolean}
   */
  toggleKeepScreenOn() {
    this.keepScreenOn = !this.keepScreenOn;
    return this.keepScreenOn;
  }

  /**
   * Returns a view summary for the Ticking row badge.
   *
   * @returns {{ enabled: boolean, isAdaptive: boolean, intervalSec: number, valueText: string | null }}
   */
  getTickingSummary() {
    const isAdaptive = this.tickIntervalSec === TICK_INTERVAL_ADAPTIVE;
    return {
      enabled: isTickingEnabled(this.tickIntervalSec),
      isAdaptive,
      intervalSec: this.tickIntervalSec,
      valueText: this.tickIntervalSec > 0 ? `${this.tickIntervalSec}s` : null
    };
  }

  /**
   * Returns the normalized settings payload ready for persistence.
   *
   * @returns {{ themeId: string, keepScreenOn: boolean, tickIntervalSec: number }}
   */
  getSettingsPayload() {
    return {
      themeId: this.themeId,
      keepScreenOn: this.keepScreenOn,
      tickIntervalSec: this.tickIntervalSec
    };
  }
}
