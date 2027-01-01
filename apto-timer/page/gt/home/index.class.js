/**
 * Pure state and view-model logic for the Home (Timer List) screen (Pure JS).
 * Zero @zos/* imports — 100% testable in Node.js.
 */

import {
  formatDurationSec,
  formatCountdownMs,
  getCountdownSecKey
} from "../../../utils/format.js";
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
        secKey: isActive ? getCountdownSecKey(remainingMs) : 0,
        progress,
        displayTime
      };
    });
  }

  /**
   * Returns the shortest duration (ms) among currently running non-overdue timers,
   * or null if no non-overdue running timers exist (used to size Home's refresh interval).
   *
   * @param {number} [nowMs=Date.now()]
   * @returns {number|null}
   */
  getShortestRunningDurationMs(nowMs = Date.now()) {
    let minMs = Infinity;
    for (let i = 0; i < this.timers.length; i++) {
      const t = this.timers[i];
      const session = this.sessions[t.id];
      if (!session || session.state !== SESSION_STATE.RUNNING) continue;
      if (computeSessionRemainingMs(session, nowMs) <= 0) continue;
      const totalMs = t.durationSec * 1000;
      if (totalMs < minMs) {
        minMs = totalMs;
      }
    }
    return Number.isFinite(minMs) ? minMs : null;
  }

  /**
   * Zero-allocation iteration over currently active cards, writing each card's live
   * metrics into `outBuf` (skipping string formatting until callers detect a secKey change).
   *
   * @param {number} nowMs
   * @param {Object} outBuf
   * @param {(card: Object) => void} visitor
   */
  forEachActiveCard(nowMs, outBuf, visitor) {
    for (let i = 0; i < this.timers.length; i++) {
      const t = this.timers[i];
      const session = this.sessions[t.id];
      if (!session) continue;
      const totalMs = t.durationSec * 1000;
      const remainingMs = computeSessionRemainingMs(session, nowMs);
      outBuf.id = t.id;
      outBuf.isOverdue = remainingMs <= 0;
      outBuf.remainingMs = remainingMs;
      outBuf.secKey = getCountdownSecKey(remainingMs);
      outBuf.progress = calculateProgress(remainingMs, totalMs);
      visitor(outBuf);
    }
  }

  /**
   * Computes lightweight view models ONLY for currently active timer cards.
   * Avoids formatting/allocating view models for inactive cards on periodic UI refreshes.
   *
   * @param {number} [nowMs=Date.now()]
   * @returns {Array<Object>}
   */
  getActiveCardViewModels(nowMs = Date.now()) {
    const active = [];
    for (let i = 0; i < this.timers.length; i++) {
      const t = this.timers[i];
      const session = this.sessions[t.id];
      if (!session) continue;
      const totalMs = t.durationSec * 1000;
      const remainingMs = computeSessionRemainingMs(session, nowMs);
      const isOverdue = remainingMs <= 0;
      active.push({
        id: t.id,
        isActive: true,
        isRunning: session.state === SESSION_STATE.RUNNING,
        isPaused: session.state === SESSION_STATE.PAUSED,
        isOverdue,
        remainingMs,
        progress: calculateProgress(remainingMs, totalMs),
        displayTime: formatCountdownMs(remainingMs)
      });
    }
    return active;
  }
}
