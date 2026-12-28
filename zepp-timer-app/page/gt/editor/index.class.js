/**
 * Pure state, looped-picker, digital crown accumulator, and horizontal carousel
 * logic for the Add / Edit Timer screen (Pure JS).
 * Zero @zos/* imports — 100% testable in Node.js.
 */

import { splitDurationSec, combineDurationSec } from "../../../utils/format.js";
import { ALLOWED_TICK_INTERVALS, sanitizeTickInterval } from "../../../utils/timerStore.js";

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
export const TICK_STRIP_STRIDE_PX = 66;

const COLUMN_COUNTS = Object.freeze([24, 60, 60]);
const DEFAULT_TICK_INDEX = 2; // 10s default when user enables ticking
const SCROLL_SETTLE_EPSILON = 0.015;

function wrap(value, count) {
  return ((value % count) + count) % count;
}

function clamp(value, min, max) {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`;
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

    this.keepScreenOn = this.mode === "edit" ? Boolean(initialTimer.keepScreenOn) : false;

    const sanitizedTick =
      this.mode === "edit" ? sanitizeTickInterval(initialTimer.tickIntervalSec) : 0;
    this.tickingEnabled = sanitizedTick > 0;
    const idx = ALLOWED_TICK_INTERVALS.indexOf(sanitizedTick);
    this.tickIntervalIndex = idx >= 0 ? idx : DEFAULT_TICK_INDEX;

    // Continuous virtual scroll state for smooth horizontal interval carousel
    this.tickScrollPos = this.tickIntervalIndex;
    this.tickTargetScrollPos = this.tickIntervalIndex;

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

  /**
   * Returns 0 when ticking is disabled (never null), or one of [1, 5, 10, 15, 30, 60].
   */
  get tickIntervalSec() {
    if (!this.tickingEnabled) return 0;
    return ALLOWED_TICK_INTERVALS[this.tickIntervalIndex];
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
      const delta = this.crownAccum > 0 ? 1 : -1;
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
   * Returns { prev, current, next } two-digit strings for wheel display of a column.
   *
   * @param {number} colIndex
   */
  getColumnDisplay(colIndex) {
    const count = COLUMN_COUNTS[colIndex] || 60;
    const curr = this.values[colIndex] || 0;
    const prev = wrap(curr - 1, count);
    const next = wrap(curr + 1, count);
    return {
      prev: pad2(prev),
      current: pad2(curr),
      next: pad2(next),
      focused: this.activeColumn === colIndex
    };
  }

  toggleKeepScreenOn() {
    this.keepScreenOn = !this.keepScreenOn;
    return this.keepScreenOn;
  }

  toggleTicking() {
    this.tickingEnabled = !this.tickingEnabled;
    return this.tickingEnabled;
  }

  /**
   * Steps horizontally along X-axis through ALLOWED_TICK_INTERVALS (looped).
   * Advances tickTargetScrollPos so the UI can animate smoothly toward it.
   * Automatically enables ticking if it was off.
   *
   * @param {number} delta
   * @returns {number} Active tickIntervalSec
   */
  stepTickInterval(delta) {
    const count = ALLOWED_TICK_INTERVALS.length;
    const step = Math.trunc(Number(delta) || 0);
    this.tickingEnabled = true;
    this.tickTargetScrollPos += step;
    this.tickIntervalIndex = wrap(this.tickTargetScrollPos, count);
    return this.tickIntervalSec;
  }

  selectTickIntervalIndex(index) {
    const count = ALLOWED_TICK_INTERVALS.length;
    this.tickingEnabled = true;
    const wrapped = wrap(Math.trunc(Number(index) || 0), count);
    this.tickIntervalIndex = wrapped;
    this.tickScrollPos = wrapped;
    this.tickTargetScrollPos = wrapped;
    return this.tickIntervalSec;
  }

  /**
   * Applies continuous horizontal drag displacement (in pixels) to the ticking carousel.
   * Dragging left (negative deltaX) advances toward higher intervals.
   *
   * @param {number} deltaX
   * @param {number} [stridePx=TICK_STRIP_STRIDE_PX]
   * @returns {{ changed: boolean, enabledChanged: boolean, activeValue: number }}
   */
  dragTickScroll(deltaX, stridePx = TICK_STRIP_STRIDE_PX) {
    const prevEnabled = this.tickingEnabled;
    const prevIdx = this.tickIntervalIndex;
    this.tickingEnabled = true;

    if (Number.isFinite(deltaX) && Number.isFinite(stridePx) && stridePx > 0) {
      this.tickScrollPos -= deltaX / stridePx;
    }

    const nearest = Math.round(this.tickScrollPos);
    this.tickTargetScrollPos = nearest;
    const count = ALLOWED_TICK_INTERVALS.length;
    this.tickIntervalIndex = wrap(nearest, count);

    return {
      changed: this.tickIntervalIndex !== prevIdx,
      enabledChanged: this.tickingEnabled !== prevEnabled,
      activeValue: this.tickIntervalSec
    };
  }

  /**
   * Snaps the carousel target to the nearest discrete interval after finger lift.
   */
  snapTickScroll() {
    const nearest = Math.round(this.tickScrollPos);
    this.tickTargetScrollPos = nearest;
    this.tickIntervalIndex = wrap(nearest, ALLOWED_TICK_INTERVALS.length);
    return this.tickIntervalSec;
  }

  /**
   * Advances smooth ease-out interpolation of tickScrollPos toward tickTargetScrollPos.
   *
   * @param {number} [lerpFactor=0.28]
   * @returns {boolean} True while still animating, false once settled
   */
  advanceTickScrollAnimation(lerpFactor = 0.28) {
    const diff = this.tickTargetScrollPos - this.tickScrollPos;
    if (Math.abs(diff) <= SCROLL_SETTLE_EPSILON) {
      const normalized = wrap(this.tickTargetScrollPos, ALLOWED_TICK_INTERVALS.length);
      this.tickIntervalIndex = normalized;
      this.tickScrollPos = normalized;
      this.tickTargetScrollPos = normalized;
      return false;
    }
    this.tickScrollPos += diff * lerpFactor;
    return true;
  }

  /**
   * Projects 4 continuous horizontal carousel slots around current tickScrollPos
   * for smooth, self-fading, edge-safe rendering.
   */
  getTickCarouselSlots() {
    const count = ALLOWED_TICK_INTERVALS.length;
    const base = Math.floor(this.tickScrollPos);
    const slots = [];

    for (let i = -1; i <= 2; i++) {
      const virtualIdx = base + i;
      const itemIdx = wrap(virtualIdx, count);
      const value = ALLOWED_TICK_INTERVALS[itemIdx];
      const offset = virtualIdx - this.tickScrollPos;
      const distance = Math.abs(offset);
      const visible = distance < 1.24;
      const emphasis = clamp(1 - distance, 0, 1);
      const edgeFade =
        distance <= 1.0 ? 1 : clamp(1 - (distance - 1.0) / 0.22, 0, 1);

      slots.push({
        value,
        label: `${value}s`,
        offset,
        distance,
        visible,
        emphasis,
        edgeFade
      });
    }

    return slots;
  }

  /**
   * Returns discrete horizontal carousel window for the ticking interval strip.
   */
  getTickIntervalWindow() {
    const count = ALLOWED_TICK_INTERVALS.length;
    const prevIdx = wrap(this.tickIntervalIndex - 1, count);
    const nextIdx = wrap(this.tickIntervalIndex + 1, count);
    return {
      enabled: this.tickingEnabled,
      prevValue: ALLOWED_TICK_INTERVALS[prevIdx],
      activeValue: ALLOWED_TICK_INTERVALS[this.tickIntervalIndex],
      nextValue: ALLOWED_TICK_INTERVALS[nextIdx],
      prevIndex: prevIdx,
      activeIndex: this.tickIntervalIndex,
      nextIndex: nextIdx
    };
  }

  buildPayload() {
    return {
      durationSec: this.durationSec,
      keepScreenOn: this.keepScreenOn,
      tickIntervalSec: this.tickIntervalSec
    };
  }
}
