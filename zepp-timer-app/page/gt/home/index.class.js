/**
 * Pure state and view-model logic for the Home (Timer List) screen (Pure JS).
 * Zero @zos/* imports — 100% testable in Node.js.
 */

import { formatDurationSec, formatCountdownMs } from "../../../utils/format.js";
import { calculateProgress } from "../../../utils/timerEngine.js";
import {
  MAX_TIMERS,
  SESSION_STATE,
  sortTimersByLastUsed,
  computeSessionRemainingMs
} from "../../../utils/timerStore.js";

/**
 * Returns true only when an app-level alarm wake parameter references a timer
 * that still has an active session (prevents stale wake params from reopening canceled timers).
 *
 * @param {Object|null|undefined} wakeParam
 * @param {Record<string, Object>|null|undefined} sessions
 * @returns {boolean}
 */
export function shouldRedirectWakeParam(wakeParam, sessions) {
  if (!wakeParam || !wakeParam.timerId || !wakeParam.fromAlarm) {
    return false;
  }
  return Boolean(sessions && typeof sessions === "object" && sessions[wakeParam.timerId]);
}

export class HomeScreenLogic {
  /**
   * @param {Object} [options]
   * @param {Array<Object>} [options.timers=[]]
   * @param {Record<string, Object>} [options.sessions={}]
   */
  constructor({ timers = [], sessions = {} } = {}) {
    this.timers = sortTimersByLastUsed(timers);
    this.sessions = sessions && typeof sessions === "object" ? { ...sessions } : {};
    this.overlayTimerId = null;
  }

  setData({ timers, sessions }) {
    if (Array.isArray(timers)) {
      this.timers = sortTimersByLastUsed(timers);
    }
    if (sessions && typeof sessions === "object") {
      this.sessions = { ...sessions };
    }
    if (this.overlayTimerId && !this.timers.some((t) => t.id === this.overlayTimerId)) {
      this.overlayTimerId = null;
    }
  }

  get canAddTimer() {
    return this.timers.length < MAX_TIMERS;
  }

  get isEmpty() {
    return this.timers.length === 0;
  }

  get hasActiveSessions() {
    const ids = Object.keys(this.sessions);
    for (let i = 0; i < ids.length; i++) {
      if (this.sessions[ids[i]]) return true;
    }
    return false;
  }

  get hasRunningSessions() {
    const ids = Object.keys(this.sessions);
    for (let i = 0; i < ids.length; i++) {
      const s = this.sessions[ids[i]];
      if (s && s.state === SESSION_STATE.RUNNING) {
        return true;
      }
    }
    return false;
  }

  isTimerActive(timerId) {
    return Boolean(this.sessions[timerId]);
  }

  /**
   * Opens the Delete/Edit overlay ONLY for an inactive timer.
   * Running/paused timers cannot be edited or deleted (per SPEC.md).
   *
   * @param {string} timerId
   * @returns {boolean}
   */
  openOverlay(timerId) {
    if (!timerId || this.isTimerActive(timerId)) {
      return false;
    }
    const exists = this.timers.some((t) => t.id === timerId);
    if (!exists) {
      return false;
    }
    this.overlayTimerId = timerId;
    return true;
  }

  closeOverlay() {
    this.overlayTimerId = null;
  }

  /**
   * Home is always the root screen of the app: a back gesture either closes
   * the Delete/Edit overlay or exits the Mini Program cleanly.
   *
   * @returns {"close_overlay"|"exit_app"}
   */
  getBackAction() {
    return this.overlayTimerId ? "close_overlay" : "exit_app";
  }

  getOverlayTarget() {
    if (!this.overlayTimerId) return null;
    const timer = this.timers.find((t) => t.id === this.overlayTimerId);
    if (!timer) return null;
    return {
      id: timer.id,
      formattedDuration: formatDurationSec(timer.durationSec)
    };
  }

  /**
   * Computes view models for all saved timer cards in a 2-column grid.
   *
   * @param {number} [nowMs=Date.now()]
   * @returns {Array<Object>}
   */
  getCardViewModels(nowMs = Date.now()) {
    return this.timers.map((t, index) => {
      const session = this.sessions[t.id] || null;
      const isActive = Boolean(session);
      const isRunning = isActive && session.state === SESSION_STATE.RUNNING;
      const isPaused = isActive && session.state === SESSION_STATE.PAUSED;
      const totalMs = t.durationSec * 1000;
      const remainingMs = isActive ? computeSessionRemainingMs(session, nowMs) : totalMs;
      const isOverdue = isActive && remainingMs <= 0;
      const progress = isActive ? calculateProgress(remainingMs, totalMs) : 0;
      const displayTime = isActive
        ? formatCountdownMs(remainingMs)
        : formatDurationSec(t.durationSec);

      return {
        id: t.id,
        index,
        row: Math.floor(index / 2),
        col: index % 2,
        durationSec: t.durationSec,
        isActive,
        isRunning,
        isPaused,
        isOverdue,
        remainingMs,
        progress,
        displayTime
      };
    });
  }
}
