/**
 * Pure state logic for the main Settings screen (Pure JS).
 * Manages global app settings: Timer-screen Keep Screen On toggle,
 * Other-screens Keep Screen On toggle, Ticking interval summary,
 * and active AMOLED Theme summary.
 * Zero @zos/* imports — 100% testable in Node.js.
 */

import { getThemeById } from "../../../utils/themes.js";
import {
  TICK_INTERVAL_ADAPTIVE,
  isTickingEnabled,
  parseSettingsPayload,
  sanitizeTickInterval
} from "../../../utils/timerStore.js";

export class SettingsScreenLogic {
  /**
   * @param {{ settings?: Object }} [options]
   */
  constructor({ settings } = {}) {
    const clean = parseSettingsPayload(settings);
    this.themeId = clean.themeId;
    this.keepScreenOn = clean.keepScreenOn;
    this.keepOtherScreensOn = clean.keepOtherScreensOn;
    this.tickIntervalSec = clean.tickIntervalSec;
    this.activeView = "main";
  }

  get selectedTheme() {
    return getThemeById(this.themeId);
  }

  get isTickingEnabled() {
    return isTickingEnabled(this.tickIntervalSec);
  }

  openView(view) {
    if (view === "ticking" || view === "theme" || view === "main") {
      this.activeView = view;
    }
    return this.activeView;
  }

  getBackAction() {
    return this.activeView === "main" ? "exit_settings" : "return_main";
  }

  setThemeId(themeId) {
    const theme = getThemeById(themeId);
    this.themeId = theme.id;
    return theme;
  }

  setTickIntervalSec(intervalSec) {
    this.tickIntervalSec = sanitizeTickInterval(intervalSec);
    return this.tickIntervalSec;
  }

  /**
   * Toggles the Timer-screen Keep Screen On setting and returns the new boolean value.
   *
   * @returns {boolean}
   */
  toggleKeepScreenOn() {
    this.keepScreenOn = !this.keepScreenOn;
    return this.keepScreenOn;
  }

  /**
   * Toggles the Other-screens Keep Screen On setting and returns the new boolean value.
   *
   * @returns {boolean}
   */
  toggleKeepOtherScreensOn() {
    this.keepOtherScreensOn = !this.keepOtherScreensOn;
    return this.keepOtherScreensOn;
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
   * @returns {{ themeId: string, keepScreenOn: boolean, keepOtherScreensOn: boolean, tickIntervalSec: number }}
   */
  getSettingsPayload() {
    return {
      themeId: this.themeId,
      keepScreenOn: this.keepScreenOn,
      keepOtherScreensOn: this.keepOtherScreensOn,
      tickIntervalSec: this.tickIntervalSec
    };
  }
}
