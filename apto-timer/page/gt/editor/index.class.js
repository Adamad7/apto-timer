/**
 * Pure state, looped-picker, and digital crown accumulator logic
 * for the Add / Edit Timer screen (Pure JS).
 * Zero @zos/* imports — 100% testable in Node.js.
 */

import { splitDurationSec, combineDurationSec } from "../../../utils/format.js";

export const EDITOR_COLUMN = Object.freeze({
  HOURS: 0,
  MINUTES: 1,
  SECONDS: 2
});

export const TOUCH_DRAG_STEP_Y_PX = 52;
export const MAX_DRAG_STEPS_PER_MOVE = 2;
export const CROWN_STEP_DEGREE = 22;
export const CROWN_STEP_COOLDOWN_MS = 60;
export const CROWN_IDLE_RESET_MS = 350;

const COLUMN_COUNTS = Object.freeze([24, 60, 60]);
const PAD2 = Object.freeze(
  Array.from({ length: 60 }, (_, i) => (i < 10 ? `0${i}` : `${i}`))
);

function wrap(value, count) {
  return ((value % count) + count) % count;
}

function clamp(value, min, max) {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

function pad2(n) {
  return PAD2[n] !== undefined ? PAD2[n] : n < 10 ? `0${n}` : `${n}`;
}

/**
 * Pure helper converting vertical finger drag distance into controlled column steps.
 * Swiping up (negative deltaY) increments (+steps); swiping down decrements (-steps).
 *
 * @param {number} deltaY
 * @param {number} [stepPx=TOUCH_DRAG_STEP_Y_PX]
 * @returns {{ steps: number, consumedPx: number }}
 */
export function computeColumnDragSteps(deltaY, stepPx = TOUCH_DRAG_STEP_Y_PX) {
  if (!Number.isFinite(deltaY) || !Number.isFinite(stepPx) || stepPx <= 0) {
    return { steps: 0, consumedPx: 0 };
  }
  const rawSteps = Math.trunc(deltaY / stepPx);
  if (rawSteps === 0) {
    return { steps: 0, consumedPx: 0 };
  }
  const clampedRaw = clamp(rawSteps, -MAX_DRAG_STEPS_PER_MOVE, MAX_DRAG_STEPS_PER_MOVE);
  return {
    steps: -clampedRaw,
    consumedPx: rawSteps * stepPx
  };
}

export class TimerEditorLogic {
  /**
   * @param {Object} [options]
   * @param {"create"|"edit"} [options.mode="create"]
   * @param {Object|null} [options.initialTimer=null]
   */
  constructor({ mode = "create", initialTimer = null } = {}) {
    this.mode = mode === "edit" && initialTimer ? "edit" : "create";
    this.timerId = this.mode === "edit" ? initialTimer.id : null;

    const initialSec =
      this.mode === "edit" && initialTimer ? initialTimer.durationSec : 60;
    const parts = splitDurationSec(initialSec);
    this.values = [parts.hours, parts.minutes, parts.seconds];
    this.activeColumn = EDITOR_COLUMN.MINUTES;

    // Digital crown accumulator & cooldown state
    this.crownAccum = 0;
    this.lastCrownEventAt = 0;
    this.lastCrownStepAt = 0;
  }

  get hours() {
    return this.values[EDITOR_COLUMN.HOURS];
  }

  get minutes() {
    return this.values[EDITOR_COLUMN.MINUTES];
  }

  get seconds() {
    return this.values[EDITOR_COLUMN.SECONDS];
  }

  get durationSec() {
    return combineDurationSec(this.hours, this.minutes, this.seconds);
  }

  /**
   * OK button is disabled when selected time is 0:00:00 (per SPEC.md).
   */
  get canSave() {
    return this.durationSec > 0;
  }

  selectColumn(colIndex) {
    if (colIndex >= 0 && colIndex <= 2) {
      if (this.activeColumn !== colIndex) {
        this.resetCrownAccumulator();
      }
      this.activeColumn = colIndex;
    }
    return this.activeColumn;
  }

  resetCrownAccumulator() {
    this.crownAccum = 0;
  }

  /**
   * Processes a digital crown rotation event with degree accumulation and cooldown.
   * Ensures one physical detent/notch steps the active column by 1 instead of 20-30.
   * Direction: negative degree (clockwise) increments (+1); positive degree (counterclockwise) decrements (-1).
   *
   * @param {number} degree - Raw crown rotation degree from @zos/interaction
   * @param {number} nowMs - Current timestamp in milliseconds
   * @returns {number} Applied step delta (-1, 0, or +1)
   */
  processCrownInput(degree, nowMs) {
    if (!Number.isFinite(degree) || degree === 0) return 0;
    const ts = Number.isFinite(nowMs) ? nowMs : 0;

    if (this.lastCrownEventAt > 0 && ts - this.lastCrownEventAt > CROWN_IDLE_RESET_MS) {
      this.crownAccum = 0;
    }
    this.lastCrownEventAt = ts;

    // Ignore encoder micro-bursts immediately after a committed step
    if (this.lastCrownStepAt > 0 && ts - this.lastCrownStepAt < CROWN_STEP_COOLDOWN_MS) {
      return 0;
    }

    // Immediate reset when rotation direction reverses
    if ((this.crownAccum > 0 && degree < 0) || (this.crownAccum < 0 && degree > 0)) {
      this.crownAccum = 0;
    }

    this.crownAccum += degree;

    if (Math.abs(this.crownAccum) >= CROWN_STEP_DEGREE) {
      const delta = this.crownAccum > 0 ? -1 : 1;
      this.crownAccum = 0;
      this.lastCrownStepAt = ts;
      this.stepActiveColumn(delta);
      return delta;
    }

    return 0;
  }

  /**
   * Increments or decrements a column value with looped wrapping (0 <-> 23 or 0 <-> 59).
   *
   * @param {number} colIndex
   * @param {number} delta
   * @returns {number} New value in that column
   */
  stepColumn(colIndex, delta) {
    if (colIndex < 0 || colIndex > 2) return 0;
    this.activeColumn = colIndex;
    const count = COLUMN_COUNTS[colIndex];
    const step = Math.trunc(Number(delta) || 0);
    this.values[colIndex] = wrap(this.values[colIndex] + step, count);
    return this.values[colIndex];
  }

  stepActiveColumn(delta) {
    return this.stepColumn(this.activeColumn, delta);
  }

  /**
   * Populates { prev, current, next, focused } into a caller-provided buffer
   * for zero-allocation single-column UI updates during crown/drag scrolling.
   *
   * @param {number} colIndex
   * @param {Object} [out={}]
   */
  getColumnDisplayInto(colIndex, out = {}) {
    const count = COLUMN_COUNTS[colIndex] || 60;
    const curr = this.values[colIndex] || 0;
    const prev = wrap(curr - 1, count);
    const next = wrap(curr + 1, count);
    out.prev = pad2(prev);
    out.current = pad2(curr);
    out.next = pad2(next);
    out.focused = this.activeColumn === colIndex;
    return out;
  }

  /**
   * Returns { prev, current, next } two-digit strings for wheel display of a column.
   *
   * @param {number} colIndex
   */
  getColumnDisplay(colIndex) {
    return this.getColumnDisplayInto(colIndex, {});
  }

  buildPayload() {
    return {
      durationSec: this.durationSec
    };
  }
}
