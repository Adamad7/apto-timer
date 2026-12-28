/**
 * Pure state machine and real-time countdown projection for the Active Timer screen (Pure JS).
 * Zero @zos/* imports — 100% testable in Node.js.
 */

import { formatDurationSec, formatCountdownMs } from "../../../utils/format.js";
import {
  calculateProgress,
  calculateEndAngleFromMs,
  calculateDigitAnimation,
  DEFAULT_START_ANGLE,
  DEFAULT_SWEEP_ANGLE,
  DEFAULT_DIGIT_ANIM_MS
} from "../../../utils/timerEngine.js";
import {
  SESSION_STATE,
  computeSessionRemainingMs,
  sanitizeTickInterval
} from "../../../utils/timerStore.js";

export class ActiveTimerLogic {
  /**
   * @param {Object} options
   * @param {{ id: string, durationSec: number, keepScreenOn?: boolean, tickIntervalSec?: number }} options.timer
   * @param {Object} options.session
   * @param {number} [options.nowMs=Date.now()]
   * @param {boolean} [options.pendingFinishAlert=false]
   */
  constructor({ timer, session, nowMs = Date.now(), pendingFinishAlert = false }) {
    this.timer = {
      id: timer.id,
      durationSec: timer.durationSec,
      keepScreenOn: Boolean(timer.keepScreenOn),
      tickIntervalSec: sanitizeTickInterval(timer.tickIntervalSec)
    };
    this.session = { ...session };
    this.totalDurationMs = this.timer.durationSec * 1000;
    this.originalDurationText = formatDurationSec(this.timer.durationSec);

    const initialRemaining = computeSessionRemainingMs(this.session, nowMs);
    this.lastFormattedTime = formatCountdownMs(initialRemaining);
    this.lastChangeAtMs = -Infinity;

    // Track whether the completion 3-vibration alert has been triggered for this session
    this.finishAlertTriggered = Boolean(this.session.alarmFired) && !pendingFinishAlert;
    this.pendingFinishAlert = Boolean(pendingFinishAlert);

    // Initialize last tick bucket so opening an already-running timer doesn't spuriously tick immediately
    this.lastTickBucket = this.computeTickBucket(initialRemaining);
  }

  get isRunning() {
    return this.session.state === SESSION_STATE.RUNNING;
  }

  get isPaused() {
    return this.session.state === SESSION_STATE.PAUSED;
  }

  get keepScreenOn() {
    return this.timer.keepScreenOn;
  }

  get tickIntervalSec() {
    return this.timer.tickIntervalSec;
  }

  computeTickBucket(remainingMs) {
    const interval = this.timer.tickIntervalSec;
    if (interval <= 0 || remainingMs <= 0) {
      return -1;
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
   * Evaluates current timer state at timestamp nowMs and returns a full view projection.
   *
   * @param {number} [nowMs=Date.now()]
   * @returns {Object}
   */
  evaluate(nowMs = Date.now()) {
    const remainingMs = computeSessionRemainingMs(this.session, nowMs);
    const isRunning = this.session.state === SESSION_STATE.RUNNING;
    const isPaused = this.session.state === SESSION_STATE.PAUSED;
    const isOverdue = remainingMs <= 0;

    const progress = calculateProgress(remainingMs, this.totalDurationMs);
    const endAngle = calculateEndAngleFromMs(
      remainingMs,
      this.totalDurationMs,
      DEFAULT_START_ANGLE,
      DEFAULT_SWEEP_ANGLE
    );

    const formattedTime = formatCountdownMs(remainingMs);
    if (formattedTime !== this.lastFormattedTime) {
      this.lastFormattedTime = formattedTime;
      this.lastChangeAtMs = nowMs;
    }

    const digitAnim = calculateDigitAnimation(nowMs - this.lastChangeAtMs, DEFAULT_DIGIT_ANIM_MS);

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

    // Interval ticking fires ONLY while actively running AND counting down above 0
    let shouldTickVibrate = false;
    if (isRunning && !isOverdue && this.timer.tickIntervalSec > 0) {
      const bucket = this.computeTickBucket(remainingMs);
      if (bucket > 0 && bucket > this.lastTickBucket) {
        shouldTickVibrate = true;
      }
      if (bucket >= 0) {
        this.lastTickBucket = bucket;
      }
    }

    return {
      state: this.session.state,
      isRunning,
      isPaused,
      isOverdue,
      remainingMs,
      totalDurationMs: this.totalDurationMs,
      progress,
      endAngle,
      formattedTime,
      originalDurationText: this.originalDurationText,
      digitAnim,
      shouldFinishVibrate,
      shouldTickVibrate
    };
  }
}
