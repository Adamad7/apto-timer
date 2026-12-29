/**
 * Multi-timer lifecycle orchestrator combining persistent storage,
 * pure timerStore state transitions, and @zos/alarm background wakeups.
 */
import { storage } from "./storage.js";
import { scheduleTimerAlarm, cancelTimerAlarm } from "./alarm.js";
import {
  addTimer,
  updateTimer,
  deleteTimer,
  touchTimerLastUsed,
  createRunningSession,
  pauseSession,
  resumeSession,
  findDueFinishedSessions,
  computeAlarmDelaySec,
  SESSION_STATE
} from "../utils/timerStore.js";

class TimerManager {
  getTimers(nowMs = Date.now()) {
    return storage.loadTimers(nowMs);
  }

  getTimerById(timerId, nowMs = Date.now()) {
    const timers = storage.loadTimers(nowMs);
    return timers.find((t) => t.id === timerId) || null;
  }

  getSessions() {
    return storage.loadSessions();
  }

  getSession(timerId) {
    const sessions = storage.loadSessions();
    return sessions[timerId] || null;
  }

  isTimerActive(timerId) {
    return Boolean(this.getSession(timerId));
  }

  hasRunningSessions() {
    return this.hasOtherRunningSessions(null);
  }

  hasOtherRunningSessions(excludeTimerId = null) {
    const sessions = storage.loadSessions();
    const ids = Object.keys(sessions);
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      if (excludeTimerId && id === excludeTimerId) continue;
      const s = sessions[id];
      if (s && s.state === SESSION_STATE.RUNNING) {
        return true;
      }
    }
    return false;
  }

  createTimer(input, nowMs = Date.now()) {
    const current = storage.loadTimers(nowMs);
    const res = addTimer(current, input, nowMs);
    if (res.ok) {
      storage.saveTimers(res.timers);
    }
    return res;
  }

  editTimer(timerId, patch) {
    if (this.isTimerActive(timerId)) {
      return { ok: false, timers: storage.loadTimers(), timer: null, error: "TIMER_ACTIVE" };
    }
    const current = storage.loadTimers();
    const res = updateTimer(current, timerId, patch);
    if (res.ok) {
      storage.saveTimers(res.timers);
    }
    return res;
  }

  removeTimer(timerId) {
    if (this.isTimerActive(timerId)) {
      return { ok: false, timers: storage.loadTimers(), error: "TIMER_ACTIVE" };
    }
    const current = storage.loadTimers();
    const next = deleteTimer(current, timerId);
    storage.saveTimers(next);
    return { ok: true, timers: next, error: null };
  }

  startTimer(timerId, nowMs = Date.now()) {
    const timers = storage.loadTimers(nowMs);
    const timer = timers.find((t) => t.id === timerId);
    if (!timer) {
      return null;
    }

    const updatedTimers = touchTimerLastUsed(timers, timerId, nowMs);
    storage.saveTimers(updatedTimers);

    const sessions = storage.loadSessions();
    if (sessions[timerId] && sessions[timerId].alarmId) {
      cancelTimerAlarm(sessions[timerId].alarmId);
    }

    const alarmDelaySec = computeAlarmDelaySec(timer.durationSec * 1000);
    const alarmId = alarmDelaySec > 0 ? scheduleTimerAlarm(timerId, alarmDelaySec) : 0;
    const session = createRunningSession(timer, nowMs, alarmId);
    sessions[timerId] = session;
    storage.saveSessions(sessions);

    const refreshedTimer = updatedTimers.find((t) => t.id === timerId) || timer;
    return { timer: refreshedTimer, session };
  }

  restartTimer(timerId, nowMs = Date.now()) {
    return this.startTimer(timerId, nowMs);
  }

  pauseTimer(timerId, nowMs = Date.now()) {
    const sessions = storage.loadSessions();
    const current = sessions[timerId];
    if (!current || current.state !== SESSION_STATE.RUNNING) {
      return current || null;
    }

    if (current.alarmId) {
      cancelTimerAlarm(current.alarmId);
    }

    const paused = pauseSession(current, nowMs);
    sessions[timerId] = paused;
    storage.saveSessions(sessions);
    return paused;
  }

  resumeTimer(timerId, nowMs = Date.now()) {
    const sessions = storage.loadSessions();
    const current = sessions[timerId];
    if (!current || current.state !== SESSION_STATE.PAUSED) {
      return current || null;
    }

    const alarmDelaySec = computeAlarmDelaySec(current.pausedRemainingMs);
    const alarmId = alarmDelaySec > 0 ? scheduleTimerAlarm(timerId, alarmDelaySec) : 0;

    const resumed = resumeSession(current, nowMs, alarmId);
    sessions[timerId] = resumed;
    storage.saveSessions(sessions);
    return resumed;
  }

  cancelTimer(timerId) {
    const sessions = storage.loadSessions();
    const current = sessions[timerId];
    if (current && current.alarmId) {
      cancelTimerAlarm(current.alarmId);
    }
    if (sessions[timerId]) {
      delete sessions[timerId];
      storage.saveSessions(sessions);
    }
  }

  markAlarmFired(timerId) {
    const sessions = storage.loadSessions();
    const current = sessions[timerId];
    if (!current) return null;

    if (current.alarmId) {
      cancelTimerAlarm(current.alarmId);
    }
    const updated = {
      ...current,
      alarmId: 0,
      alarmFired: true
    };
    sessions[timerId] = updated;
    storage.saveSessions(sessions);
    return updated;
  }

  /**
   * Checks all running sessions for any timer that has just reached 0 while in background.
   * Claims the oldest due session (marking alarmFired=true so it fires once) and returns its timerId.
   *
   * @param {number} [nowMs=Date.now()]
   * @param {string|null} [excludeTimerId=null] - Optional timer currently open on screen
   * @returns {string|null}
   */
  findAndClaimFinishedTimer(nowMs = Date.now(), excludeTimerId = null) {
    const sessions = storage.loadSessions();
    const due = findDueFinishedSessions(sessions, nowMs);
    for (let i = 0; i < due.length; i++) {
      const s = due[i];
      if (excludeTimerId && s.timerId === excludeTimerId) {
        continue;
      }
      this.markAlarmFired(s.timerId);
      return s.timerId;
    }
    return null;
  }
}

export const timerManager = new TimerManager();
