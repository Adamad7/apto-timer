/**
 * Pure state logic for the Ticking Interval Settings sub-screen (Pure JS).
 * Lists Off (0), Adaptive (-1), and all ALLOWED_TICK_INTERVALS ([1, 5, 10, 15, 30, 60]).
 * Zero @zos/* imports — 100% testable in Node.js.
 */

import {
  ALLOWED_TICK_INTERVALS,
  TICK_INTERVAL_ADAPTIVE,
  sanitizeTickInterval
} from "../../../utils/timerStore.js";

export const TICKING_OPTIONS = Object.freeze([
  0,
  TICK_INTERVAL_ADAPTIVE,
  ...ALLOWED_TICK_INTERVALS
]);

export class TickingSettingsLogic {
  /**
   * @param {{ tickIntervalSec?: number }} [options]
   */
  constructor({ tickIntervalSec = 0 } = {}) {
    this.tickIntervalSec = sanitizeTickInterval(tickIntervalSec);
  }

  /**
   * Selects a ticking interval (0 = off, -1 = adaptive, or one of ALLOWED_TICK_INTERVALS).
   *
   * @param {number} intervalSec
   * @returns {number}
   */
  selectInterval(intervalSec) {
    this.tickIntervalSec = sanitizeTickInterval(intervalSec);
    return this.tickIntervalSec;
  }

  /**
   * Returns view models for all ticking interval rows.
   *
   * @returns {Array<{ value: number, isOff: boolean, isAdaptive: boolean, label: string | null, selected: boolean }>}
   */
  getIntervalRows() {
    return TICKING_OPTIONS.map((value) => {
      const isOff = value === 0;
      const isAdaptive = value === TICK_INTERVAL_ADAPTIVE;
      return {
        value,
        isOff,
        isAdaptive,
        label: isOff || isAdaptive ? null : `${value} s`,
        selected: value === this.tickIntervalSec
      };
    });
  }
}
