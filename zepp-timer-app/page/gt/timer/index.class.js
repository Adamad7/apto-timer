/**
 * Pure state machine and real-time countdown projection for the Active Timer screen (Pure JS).
 * Zero @zos/* imports — 100% testable in Node.js.
 */

import {
  formatDurationSec,
  formatCountdownMs,
  getCountdownSecKey
} from "../../../utils/format.js";
import {
  calculateProgress,
  calculateEndAngleFromMs,
  computeAdaptiveTickThresholds,
  DEFAULT_START_ANGLE,
  DEFAULT_SWEEP_ANGLE
} from "../../../utils/timerEngine.js";
import {
  SESSION_STATE,
  TICK_INTERVAL_ADAPTIVE,
  computeSessionRemainingMs,
  isTickingEnabled,
  sanitizeTickInterval
} from "../../../utils/timerStore.js";

export function resolveTimerExitNavigation({ launchedFromAlarm = false, returnToHome = false } = {}) {
  return launchedFromAlarm || returnToHome ? "replace_home" : "back";
}

/**
 * Determines whether the Active Timer screen should render or immediately redirect
 * back to Home. A timer screen must NEVER auto-start a canceled/inactive timer.
 *
 * @param {Object} options
 * @param {Object|null|undefined} options.timerDef
 * @param {Object|null|undefined} options.session
 * @param {boolean} [options.launchedFromAlarm=false]
 * @param {boolean} [options.returnToHome=false]
 * @returns {{ action: "render"|"redirect_home", navigation: "back"|"replace_home"|null }}
 */
export function resolveTimerEntryAction({
  timerDef = null,
  session = null,
  launchedFromAlarm = false,
  returnToHome = false
} = {}) {
  if (!timerDef || !session) {
    return {
      action: "redirect_home",
      navigation: resolveTimerExitNavigation({ launchedFromAlarm, returnToHome })
    };
  }
  return {
    action: "render",
    navigation: null
  };
}

export class ActiveTimerLogic {
  /**
   * @param {Object} options
   * @param {{ id: string, durationSec: number }} options.timer
   * @param {Object} options.session
   * @param {{ keepScreenOn?: boolean, tickIntervalSec?: number }} [options.settings={}]
   * @param {number} [options.nowMs=Date.now()]
   * @param {boolean} [options.pendingFinishAlert=false]
   */
  constructor({ timer, session, settings = {}, nowMs = Date.now(), pendingFinishAlert = false }) {
    this.timer = {
      id: timer.id,
      durationSec: timer.durationSec
    };
    this.settings = {
      keepScreenOn: Boolean(settings && settings.keepScreenOn),
      tickIntervalSec: sanitizeTickInterval(settings && settings.tickIntervalSec)
    };
    this.session = { ...session };
    this.totalDurationMs = this.timer.durationSec * 1000;
    this.originalDurationText = formatDurationSec(this.timer.durationSec);
    this.adaptiveThresholds =
      this.settings.tickIntervalSec === TICK_INTERVAL_ADAPTIVE
        ? computeAdaptiveTickThresholds(this.totalDurationMs)
        : [];

    const initialRemaining = computeSessionRemainingMs(this.session, nowMs);

    // Track whether the completion 3-vibration alert has been triggered for this session
    this.finishAlertTriggered = Boolean(this.session.alarmFired) && !pendingFinishAlert;
    this.pendingFinishAlert = Boolean(pendingFinishAlert);

    // Initialize last tick bucket so opening an already-running timer doesn't spuriously tick immediately
    this.lastTickBucket = this.computeTickBucket(initialRemaining);

    // Cache formatted countdown string by displayed second so 60 FPS ticks avoid string allocations
    this.lastFormattedSecKey = null;
    this.lastFormattedTime = "";
  }

  get isRunning() {
    return this.session.state === SESSION_STATE.RUNNING;
  }

  get isPaused() {
    return this.session.state === SESSION_STATE.PAUSED;
  }

  get keepScreenOn() {
    return this.settings.keepScreenOn;
  }

  get tickIntervalSec() {
    return this.settings.tickIntervalSec;
  }

  computeTickBucket(remainingMs) {
    const interval = this.settings.tickIntervalSec;
    if (interval === 0 || remainingMs <= 0) {
      return -1;
    }
    if (interval === TICK_INTERVAL_ADAPTIVE) {
      let crossed = 0;
      for (let i = 0; i < this.adaptiveThresholds.length; i++) {
        if (remainingMs <= this.adaptiveThresholds[i]) {
          crossed += 1;
        } else {
          break;
        }
      }
      return crossed;
    }
    const elapsedMs = Math.max(0, this.totalDurationMs - remainingMs);
    const elapsedSec = Math.floor(elapsedMs / 1000);
    return Math.floor(elapsedSec / interval);
  }

  /**
   * Syncs updated session state after pause or resume.
   *
   * @param {Object} nextSession
   * @param {number} [nowMs=Date.now()]
   */
  syncSession(nextSession, nowMs = Date.now()) {
    if (!nextSession) return;
    this.session = { ...nextSession };
    const remainingMs = computeSessionRemainingMs(this.session, nowMs);
    this.lastTickBucket = this.computeTickBucket(remainingMs);
  }

  /**
   * Resets the state machine to a freshly restarted session (after tapping Restart on completion).
   *
   * @param {Object} nextSession
   * @param {number} [nowMs=Date.now()]
   */
  resetSession(nextSession, nowMs = Date.now()) {
    if (!nextSession) return;
    this.session = { ...nextSession };
    this.finishAlertTriggered = false;
    this.pendingFinishAlert = false;
    const remainingMs = computeSessionRemainingMs(this.session, nowMs);
    this.lastTickBucket = this.computeTickBucket(remainingMs);
  }

  getCachedFormattedTime(remainingMs) {
    const secKey = getCountdownSecKey(remainingMs);
    if (secKey !== this.lastFormattedSecKey) {
      this.lastFormattedSecKey = secKey;
      this.lastFormattedTime = formatCountdownMs(remainingMs);
    }
    return this.lastFormattedTime;
  }

  /**
   * Evaluates current timer state at timestamp nowMs into a caller-provided object
   * to avoid per-frame object allocations in embedded animation loops.
   *
   * @param {number} [nowMs=Date.now()]
   * @param {Object} [out={}]
   * @returns {Object}
   */
  evaluateInto(nowMs = Date.now(), out = {}) {
    const remainingMs = computeSessionRemainingMs(this.session, nowMs);
    const isRunning = this.session.state === SESSION_STATE.RUNNING;
    const isPaused = this.session.state === SESSION_STATE.PAUSED;
    const isOverdue = remainingMs <= 0;
    const secondaryAction = isOverdue ? "restart" : isRunning ? "pause" : "resume";

    const progress = calculateProgress(remainingMs, this.totalDurationMs);
    const endAngle = calculateEndAngleFromMs(
      remainingMs,
      this.totalDurationMs,
      DEFAULT_START_ANGLE,
      DEFAULT_SWEEP_ANGLE
    );

    const formattedTime = this.getCachedFormattedTime(remainingMs);

    // Finish alert fires ONCE when reaching 0 (or if launched directly via alarm / background claim)
    let shouldFinishVibrate = false;
    if (this.pendingFinishAlert) {
      this.pendingFinishAlert = false;
      this.finishAlertTriggered = true;
      shouldFinishVibrate = true;
    } else if (isRunning && remainingMs <= 0 && !this.finishAlertTriggered) {
      this.finishAlertTriggered = true;
      shouldFinishVibrate = true;
    }

    // Interval / adaptive ticking fires ONLY while actively running AND counting down above 0
    let shouldTickVibrate = false;
    if (isRunning && !isOverdue && isTickingEnabled(this.settings.tickIntervalSec)) {
      const bucket = this.computeTickBucket(remainingMs);
      if (bucket > 0 && bucket > this.lastTickBucket) {
        shouldTickVibrate = true;
      }
      if (bucket >= 0) {
        this.lastTickBucket = bucket;
      }
    }

    out.state = this.session.state;
    out.isRunning = isRunning;
    out.isPaused = isPaused;
    out.isOverdue = isOverdue;
    out.secondaryAction = secondaryAction;
    out.remainingMs = remainingMs;
    out.totalDurationMs = this.totalDurationMs;
    out.progress = progress;
    out.endAngle = endAngle;
    out.formattedTime = formattedTime;
    out.originalDurationText = this.originalDurationText;
    out.shouldFinishVibrate = shouldFinishVibrate;
    out.shouldTickVibrate = shouldTickVibrate;
    return out;
  }

  /**
   * Evaluates current timer state at timestamp nowMs and returns a fresh view projection.
   *
   * @param {number} [nowMs=Date.now()]
   * @returns {Object}
   */
  evaluate(nowMs = Date.now()) {
    return this.evaluateInto(nowMs, {});
  }
}
