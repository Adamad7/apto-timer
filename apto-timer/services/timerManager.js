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
  isTimerAlreadyFirst,
  touchTimerLastUsed,
  createRunningSession,
  pauseSession,
  resumeSession,
  findEarliestDueSessionId,
  findNextDueDelayMs,
  computeAlarmDelaySec,
  SESSION_STATE
} from "../utils/timerStore.js";

const DEFERRED_ALARM_FLUSH_MS = 120;

class TimerManager {
  constructor() {
    this.pendingAlarms = {};
    this.alarmFlushTimer = null;
  }

  hasPendingAlarms() {
    for (const _ in this.pendingAlarms) {
      return true;
    }
    return false;
  }

  cancelScheduledAlarmFlush() {
    storage.cancelScheduledFlush();
    if (this.alarmFlushTimer !== null) {
      clearTimeout(this.alarmFlushTimer);
      this.alarmFlushTimer = null;
    }
  }

  scheduleAlarmFlush(delayMs = DEFERRED_ALARM_FLUSH_MS) {
    // Prevent storage's independent flush timer from writing sessions with alarmId=0
    // right before we register @zos/alarm and persist the real alarmId.
    storage.cancelScheduledFlush();
    if (this.alarmFlushTimer !== null) {
      return;
    }
    this.alarmFlushTimer = setTimeout(() => {
      this.alarmFlushTimer = null;
      this.flushPending();
    }, delayMs);
  }

  /**
   * Schedules a deferred flush if any alarms or storage writes were held back
   * during Active Timer animation (called when returning to Home).
   */
  scheduleFlushIfPending(delayMs = DEFERRED_ALARM_FLUSH_MS) {
    if (this.hasPendingAlarms()) {
      this.scheduleAlarmFlush(delayMs);
    } else if (storage.hasPendingWrites()) {
      storage.scheduleFlush(delayMs);
    }
  }

  /**
   * Flushes any deferred @zos/alarm registrations/cancellations and pending
   * LocalStorage writes in a single coordinated pass (writing sessions once with
   * the final alarmId instead of twice). Safe to call synchronously on Page/App onDestroy().
   */
  flushPending() {
    if (this.alarmFlushTimer !== null) {
      clearTimeout(this.alarmFlushTimer);
      this.alarmFlushTimer = null;
    }

    const pending = this.pendingAlarms;
    if (this.hasPendingAlarms()) {
      this.pendingAlarms = {};
      const sessions = storage.loadSessions();
      let nextSessions = null;
      const nowMs = Date.now();

      for (const timerId in pending) {
        const op = pending[timerId];
        if (!op) continue;
        if (op.prevAlarmId) {
          cancelTimerAlarm(op.prevAlarmId);
        }
        if (op.type === "cancel") {
          if (op.alarmId) {
            cancelTimerAlarm(op.alarmId);
          }
          continue;
        }
        if (op.type === "schedule") {
          const current = (nextSessions || sessions)[timerId];
          if (!current || current.state !== SESSION_STATE.RUNNING || current.alarmFired) {
            continue;
          }
          const delaySec = computeAlarmDelaySec(current.endAt - nowMs);
          if (delaySec > 0) {
            const alarmId = scheduleTimerAlarm(timerId, delaySec);
            if (alarmId > 0) {
              if (!nextSessions) {
                nextSessions = { ...sessions };
              }
              nextSessions[timerId] = {
                ...current,
                alarmId
              };
            }
          }
        }
      }

      if (nextSessions) {
        storage.saveSessions(nextSessions, { defer: true, schedule: false });
      }
    }

    storage.flushPending();
  }

  getTimers(nowMs = Date.now()) {
    return storage.loadTimers(nowMs);
  }

  getTimerById(timerId, nowMs = Date.now()) {
    const timers = storage.loadTimers(nowMs);
    for (let i = 0; i < timers.length; i++) {
      if (timers[i].id === timerId) {
        return timers[i];
      }
    }
    return null;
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
    for (const id in sessions) {
      if (excludeTimerId && id === excludeTimerId) continue;
      const s = sessions[id];
      if (s && s.state === SESSION_STATE.RUNNING) {
        return true;
      }
    }
    return false;
  }

  createTimer(input, nowMs = Date.now(), { deferIo = false } = {}) {
    const current = storage.loadTimers(nowMs);
    const res = addTimer(current, input, nowMs);
    if (res.ok) {
      storage.saveTimers(res.timers, { defer: deferIo });
    }
    return res;
  }

  editTimer(timerId, patch, { deferIo = false } = {}) {
    if (this.isTimerActive(timerId)) {
      return { ok: false, timers: storage.loadTimers(), timer: null, error: "TIMER_ACTIVE" };
    }
    const current = storage.loadTimers();
    const res = updateTimer(current, timerId, patch);
    if (res.ok) {
      storage.saveTimers(res.timers, { defer: deferIo });
    }
    return res;
  }

  removeTimer(timerId, { deferIo = false } = {}) {
    if (this.isTimerActive(timerId)) {
      return { ok: false, timers: storage.loadTimers(), error: "TIMER_ACTIVE" };
    }
    const current = storage.loadTimers();
    const next = deleteTimer(current, timerId);
    storage.saveTimers(next, { defer: deferIo });
    return { ok: true, timers: next, error: null };
  }

  startTimer(timerId, nowMs = Date.now(), { deferIo = false } = {}) {
    const timers = storage.loadTimers(nowMs);
    let timer = null;
    for (let i = 0; i < timers.length; i++) {
      if (timers[i].id === timerId) {
        timer = timers[i];
        break;
      }
    }
    if (!timer) {
      return null;
    }

    const defer = Boolean(deferIo);
    const holdUntilExit = deferIo === "on_exit";

    let refreshedTimer = timer;
    const orderChanged = !isTimerAlreadyFirst(timers, timerId);
    if (orderChanged) {
      const updatedTimers = touchTimerLastUsed(timers, timerId, nowMs);
      storage.saveTimers(updatedTimers, { defer, schedule: !defer });
      refreshedTimer = updatedTimers[0] || timer;
    }

    const sessions = storage.loadSessions();
    const existingPending = this.pendingAlarms[timerId];
    const prevAlarmId =
      (sessions[timerId] && sessions[timerId].alarmId) ||
      (existingPending && (existingPending.alarmId || existingPending.prevAlarmId)) ||
      0;

    if (defer) {
      const session = createRunningSession(timer, nowMs, 0);
      storage.saveSessions(
        {
          ...sessions,
          [timerId]: session
        },
        { defer: true, schedule: false }
      );
      this.pendingAlarms[timerId] = {
        type: "schedule",
        prevAlarmId
      };
      if (holdUntilExit) {
        this.cancelScheduledAlarmFlush();
      } else {
        this.scheduleAlarmFlush();
      }
      return { timer: refreshedTimer, session, orderChanged };
    }

    delete this.pendingAlarms[timerId];
    if (prevAlarmId) {
      cancelTimerAlarm(prevAlarmId);
    }

    const alarmDelaySec = computeAlarmDelaySec(timer.durationSec * 1000);
    const alarmId = alarmDelaySec > 0 ? scheduleTimerAlarm(timerId, alarmDelaySec) : 0;
    const session = createRunningSession(timer, nowMs, alarmId);
    storage.saveSessions({
      ...sessions,
      [timerId]: session
    });

    return { timer: refreshedTimer, session, orderChanged };
  }

  restartTimer(timerId, nowMs = Date.now(), opts) {
    return this.startTimer(timerId, nowMs, opts);
  }

  pauseTimer(timerId, nowMs = Date.now(), { deferIo = false } = {}) {
    const sessions = storage.loadSessions();
    const current = sessions[timerId];
    if (!current || current.state !== SESSION_STATE.RUNNING) {
      return current || null;
    }

    const existingPending = this.pendingAlarms[timerId];
    const alarmToCancel =
      current.alarmId ||
      (existingPending && (existingPending.alarmId || existingPending.prevAlarmId)) ||
      0;

    const paused = pauseSession(current, nowMs);
    if (deferIo) {
      storage.saveSessions(
        {
          ...sessions,
          [timerId]: paused
        },
        { defer: true, schedule: !alarmToCancel }
      );
      if (alarmToCancel) {
        this.pendingAlarms[timerId] = {
          type: "cancel",
          alarmId: alarmToCancel
        };
        this.scheduleAlarmFlush();
      } else {
        delete this.pendingAlarms[timerId];
      }
      return paused;
    }

    storage.saveSessions({
      ...sessions,
      [timerId]: paused
    });
    delete this.pendingAlarms[timerId];
    if (alarmToCancel) {
      cancelTimerAlarm(alarmToCancel);
    }
    return paused;
  }

  resumeTimer(timerId, nowMs = Date.now(), { deferIo = false } = {}) {
    const sessions = storage.loadSessions();
    const current = sessions[timerId];
    if (!current || current.state !== SESSION_STATE.PAUSED) {
      return current || null;
    }

    const existingPending = this.pendingAlarms[timerId];
    const prevAlarmId =
      current.alarmId ||
      (existingPending && (existingPending.alarmId || existingPending.prevAlarmId)) ||
      0;

    const defer = Boolean(deferIo);
    const holdUntilExit = deferIo === "on_exit";

    if (defer) {
      const resumed = resumeSession(current, nowMs, 0);
      storage.saveSessions(
        {
          ...sessions,
          [timerId]: resumed
        },
        { defer: true, schedule: false }
      );
      this.pendingAlarms[timerId] = {
        type: "schedule",
        prevAlarmId
      };
      if (holdUntilExit) {
        this.cancelScheduledAlarmFlush();
      } else {
        this.scheduleAlarmFlush();
      }
      return resumed;
    }

    delete this.pendingAlarms[timerId];
    if (prevAlarmId) {
      cancelTimerAlarm(prevAlarmId);
    }
    const alarmDelaySec = computeAlarmDelaySec(current.pausedRemainingMs);
    const alarmId = alarmDelaySec > 0 ? scheduleTimerAlarm(timerId, alarmDelaySec) : 0;

    const resumed = resumeSession(current, nowMs, alarmId);
    storage.saveSessions({
      ...sessions,
      [timerId]: resumed
    });
    return resumed;
  }

  cancelTimer(timerId, { deferIo = false } = {}) {
    const sessions = storage.loadSessions();
    const current = sessions[timerId];
    const existingPending = this.pendingAlarms[timerId];
    const alarmToCancel =
      (current && current.alarmId) ||
      (existingPending && (existingPending.alarmId || existingPending.prevAlarmId)) ||
      0;

    if (sessions[timerId]) {
      const nextSessions = { ...sessions };
      delete nextSessions[timerId];
      storage.saveSessions(nextSessions, { defer: deferIo, schedule: !(deferIo && alarmToCancel) });
    }

    if (deferIo) {
      if (alarmToCancel) {
        this.pendingAlarms[timerId] = {
          type: "cancel",
          alarmId: alarmToCancel
        };
        this.scheduleAlarmFlush();
      } else {
        delete this.pendingAlarms[timerId];
      }
      return;
    }

    delete this.pendingAlarms[timerId];
    if (alarmToCancel) {
      cancelTimerAlarm(alarmToCancel);
    }
  }

  markAlarmFired(timerId, { deferIo = false } = {}) {
    const sessions = storage.loadSessions();
    const current = sessions[timerId];
    if (!current) return null;

    const existingPending = this.pendingAlarms[timerId];
    const alarmToCancel =
      current.alarmId ||
      (existingPending && (existingPending.alarmId || existingPending.prevAlarmId)) ||
      0;

    const defer = Boolean(deferIo);
    const holdUntilExit = deferIo === "on_exit";

    if (defer) {
      if (alarmToCancel) {
        this.pendingAlarms[timerId] = {
          type: "cancel",
          alarmId: alarmToCancel
        };
        if (holdUntilExit) {
          this.cancelScheduledAlarmFlush();
        } else {
          this.scheduleAlarmFlush();
        }
      } else {
        delete this.pendingAlarms[timerId];
      }
    } else {
      delete this.pendingAlarms[timerId];
      if (alarmToCancel) {
        cancelTimerAlarm(alarmToCancel);
      }
    }

    if (current.alarmFired && !current.alarmId) {
      return current;
    }
    const updated = {
      ...current,
      alarmId: 0,
      alarmFired: true
    };
    storage.saveSessions(
      {
        ...sessions,
        [timerId]: updated
      },
      { defer, schedule: !(defer && (holdUntilExit || alarmToCancel)) }
    );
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
  findAndClaimFinishedTimer(nowMs = Date.now(), excludeTimerId = null, opts) {
    const sessions = storage.loadSessions();
    const dueId = findEarliestDueSessionId(sessions, nowMs, excludeTimerId);
    if (dueId) {
      this.markAlarmFired(dueId, opts);
      return dueId;
    }
    return null;
  }

  /**
   * Returns ms until the next background running session reaches 0, or null if none exist.
   *
   * @param {number} [nowMs=Date.now()]
   * @param {string|null} [excludeTimerId=null]
   * @returns {number|null}
   */
  getNextBackgroundDueDelayMs(nowMs = Date.now(), excludeTimerId = null) {
    return findNextDueDelayMs(storage.loadSessions(), nowMs, excludeTimerId);
  }
}

export const timerManager = new TimerManager();
