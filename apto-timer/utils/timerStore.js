/**
 * Pure domain model, validation, presets, sorting, and multi-timer session logic (Pure JS).
 * Zero @zos/* imports — 100% testable in Node.js.
 */

import { DEFAULT_THEME_ID, getThemeById } from "./themes.js";

export const MAX_TIMERS = 20;
export const MAX_DURATION_SEC = 23 * 3600 + 59 * 60 + 59; // 23:59:59
export const TICK_INTERVAL_ADAPTIVE = -1;
export const ALLOWED_TICK_INTERVALS = Object.freeze([1, 5, 10, 15, 30, 60]);
export const ALARM_FOREGROUND_GRACE_SEC = 1;

export const SESSION_STATE = Object.freeze({
  RUNNING: "RUNNING",
  PAUSED: "PAUSED"
});

/**
 * Computes the @zos/alarm delay in whole seconds with a small grace buffer so
 * foreground countdown loops always reach 0 and cancel the alarm first (preventing
 * early RTC wakeups and duplicate Timer pages on the navigation stack), while
 * still waking the watch promptly when the screen is off or the app is closed.
 *
 * @param {number} remainingMs
 * @returns {number}
 */
export function computeAlarmDelaySec(remainingMs) {
  if (typeof remainingMs !== "number" || !Number.isFinite(remainingMs) || remainingMs <= 0) {
    return 0;
  }
  return Math.ceil(remainingMs / 1000) + ALARM_FOREGROUND_GRACE_SEC;
}

/**
 * Returns true if the given ticking setting enables ticking (adaptive or a fixed interval).
 *
 * @param {unknown} value
 * @returns {boolean}
 */
export function isTickingEnabled(value) {
  const clean = sanitizeTickInterval(value);
  return clean === TICK_INTERVAL_ADAPTIVE || clean > 0;
}

/**
 * Sanitizes tickIntervalSec so it is strictly 0 (disabled), TICK_INTERVAL_ADAPTIVE (-1),
 * or one of ALLOWED_TICK_INTERVALS. Never returns null or undefined.
 *
 * @param {unknown} value
 * @returns {number}
 */
export function sanitizeTickInterval(value) {
  if (value === "adaptive" || value === TICK_INTERVAL_ADAPTIVE) {
    return TICK_INTERVAL_ADAPTIVE;
  }
  const num = Number(value);
  if (num === TICK_INTERVAL_ADAPTIVE) {
    return TICK_INTERVAL_ADAPTIVE;
  }
  if (ALLOWED_TICK_INTERVALS.includes(num)) {
    return num;
  }
  return 0;
}

/**
 * Clamps durationSec to valid integer range [0, MAX_DURATION_SEC].
 *
 * @param {unknown} value
 * @returns {number}
 */
export function sanitizeDurationSec(value) {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) {
    return 0;
  }
  return Math.min(MAX_DURATION_SEC, Math.floor(num));
}

/**
 * Generates initial 3 predefined timers for first launch: 0:30, 1:00, 5:00.
 *
 * @param {number} [nowMs=Date.now()]
 * @returns {Array<Object>}
 */
export function createDefaultTimers(nowMs = Date.now()) {
  const base = Number.isFinite(nowMs) ? Math.floor(nowMs) : 1735332540000;
  return [
    {
      id: "preset-30s",
      durationSec: 30,
      lastUsedAt: base + 3
    },
    {
      id: "preset-1m",
      durationSec: 60,
      lastUsedAt: base + 2
    },
    {
      id: "preset-5m",
      durationSec: 300,
      lastUsedAt: base + 1
    }
  ];
}

/**
 * Validates and normalizes a raw timer record. Returns null if invalid.
 * Ignores any legacy per-timer keepScreenOn/tickIntervalSec properties.
 *
 * @param {unknown} raw
 * @param {number} [fallbackNowMs=Date.now()]
 * @returns {Object|null}
 */
export function sanitizeTimer(raw, fallbackNowMs = Date.now()) {
  if (!raw || typeof raw !== "object") {
    return null;
  }
  const id = typeof raw.id === "string" && raw.id.trim().length > 0 ? raw.id.trim() : null;
  const durationSec = sanitizeDurationSec(raw.durationSec);
  if (!id || durationSec <= 0) {
    return null;
  }

  const lastUsedAt =
    typeof raw.lastUsedAt === "number" && Number.isFinite(raw.lastUsedAt)
      ? Math.floor(raw.lastUsedAt)
      : Math.floor(fallbackNowMs);

  return {
    id,
    durationSec,
    lastUsedAt
  };
}

/**
 * Returns a new array of timers sorted descending by lastUsedAt.
 *
 * @param {Array<Object>} timers
 * @returns {Array<Object>}
 */
export function sortTimersByLastUsed(timers) {
  if (!Array.isArray(timers)) {
    return [];
  }
  return [...timers].sort((a, b) => (b.lastUsedAt || 0) - (a.lastUsedAt || 0));
}

/**
 * Parses persisted timers JSON string or array.
 * - Missing/null/undefined payload -> returns 3 initial preset timers (first launch).
 * - Empty array "[]" -> returns [] (user deleted all timers).
 * - Malformed JSON -> falls back to default presets.
 *
 * @param {string|Array|null|undefined} rawPayload
 * @param {number} [nowMs=Date.now()]
 * @returns {Array<Object>}
 */
export function parseTimersPayload(rawPayload, nowMs = Date.now()) {
  if (rawPayload === null || rawPayload === undefined || rawPayload === "") {
    return sortTimersByLastUsed(createDefaultTimers(nowMs));
  }

  let parsed = rawPayload;
  if (typeof rawPayload === "string") {
    try {
      parsed = JSON.parse(rawPayload);
    } catch {
      return sortTimersByLastUsed(createDefaultTimers(nowMs));
    }
  }

  if (!Array.isArray(parsed)) {
    return sortTimersByLastUsed(createDefaultTimers(nowMs));
  }

  const seenIds = new Set();
  const valid = [];
  for (let i = 0; i < parsed.length && valid.length < MAX_TIMERS; i++) {
    const clean = sanitizeTimer(parsed[i], nowMs - i);
    if (clean && !seenIds.has(clean.id)) {
      seenIds.add(clean.id);
      valid.push(clean);
    }
  }

  return sortTimersByLastUsed(valid);
}

/**
 * Generates a collision-resistant timer ID without external dependencies.
 *
 * @param {Array<Object>} existingTimers
 * @param {number} [nowMs=Date.now()]
 * @returns {string}
 */
export function generateTimerId(existingTimers = [], nowMs = Date.now()) {
  const existingIds = new Set(existingTimers.map((t) => t.id));
  const ts = Math.floor(nowMs);
  let seq = 0;
  let candidate = `t-${ts}`;
  while (existingIds.has(candidate)) {
    seq += 1;
    candidate = `t-${ts}-${seq}`;
  }
  return candidate;
}

/**
 * Adds a new timer while enforcing MAX_TIMERS (20) and valid duration.
 *
 * @param {Array<Object>} timers
 * @param {{ durationSec: number, id?: string }} input
 * @param {number} [nowMs=Date.now()]
 * @returns {{ ok: boolean, timers: Array<Object>, timer: Object|null, error: string|null }}
 */
export function addTimer(timers, input, nowMs = Date.now()) {
  const list = Array.isArray(timers) ? timers : [];
  if (list.length >= MAX_TIMERS) {
    return { ok: false, timers: sortTimersByLastUsed(list), timer: null, error: "MAX_LIMIT_REACHED" };
  }

  const durationSec = sanitizeDurationSec(input?.durationSec);
  if (durationSec <= 0) {
    return { ok: false, timers: sortTimersByLastUsed(list), timer: null, error: "INVALID_DURATION" };
  }

  const id =
    typeof input?.id === "string" && input.id.trim().length > 0
      ? input.id.trim()
      : generateTimerId(list, nowMs);

  const timer = {
    id,
    durationSec,
    lastUsedAt: Math.floor(nowMs)
  };

  return {
    ok: true,
    timers: sortTimersByLastUsed([timer, ...list]),
    timer,
    error: null
  };
}

/**
 * Updates an existing timer's configuration by ID.
 *
 * @param {Array<Object>} timers
 * @param {string} timerId
 * @param {{ durationSec?: number }} patch
 * @returns {{ ok: boolean, timers: Array<Object>, timer: Object|null, error: string|null }}
 */
export function updateTimer(timers, timerId, patch) {
  const list = Array.isArray(timers) ? timers : [];
  const index = list.findIndex((t) => t.id === timerId);
  if (index === -1) {
    return { ok: false, timers: sortTimersByLastUsed(list), timer: null, error: "NOT_FOUND" };
  }

  const prev = list[index];
  const nextDuration =
    patch && patch.durationSec !== undefined
      ? sanitizeDurationSec(patch.durationSec)
      : prev.durationSec;

  if (nextDuration <= 0) {
    return { ok: false, timers: sortTimersByLastUsed(list), timer: null, error: "INVALID_DURATION" };
  }

  const updated = {
    id: prev.id,
    durationSec: nextDuration,
    lastUsedAt: prev.lastUsedAt
  };

  const nextList = list.map((t, idx) => (idx === index ? updated : t));
  return {
    ok: true,
    timers: sortTimersByLastUsed(nextList),
    timer: updated,
    error: null
  };
}

/**
 * Deletes a timer by ID.
 *
 * @param {Array<Object>} timers
 * @param {string} timerId
 * @returns {Array<Object>}
 */
export function deleteTimer(timers, timerId) {
  if (!Array.isArray(timers)) return [];
  return sortTimersByLastUsed(timers.filter((t) => t.id !== timerId));
}

/**
 * Returns true when timerId is already strictly first in the sorted timers array,
 * meaning touching lastUsedAt would not change persisted sort order.
 *
 * @param {Array<Object>} timers
 * @param {string} timerId
 * @returns {boolean}
 */
export function isTimerAlreadyFirst(timers, timerId) {
  if (!Array.isArray(timers) || timers.length === 0 || !timerId) {
    return false;
  }
  if (timers[0].id !== timerId) {
    return false;
  }
  return timers.length === 1 || (timers[0].lastUsedAt || 0) > (timers[1].lastUsedAt || 0);
}

/**
 * Updates a timer's lastUsedAt timestamp and re-sorts descending.
 *
 * @param {Array<Object>} timers
 * @param {string} timerId
 * @param {number} [nowMs=Date.now()]
 * @returns {Array<Object>}
 */
export function touchTimerLastUsed(timers, timerId, nowMs = Date.now()) {
  if (!Array.isArray(timers)) return [];
  const ts = Math.floor(nowMs);
  const next = timers.map((t) => (t.id === timerId ? { ...t, lastUsedAt: ts } : t));
  return sortTimersByLastUsed(next);
}

/**
 * Parses persisted active timer sessions map ({ [timerId]: session }).
 *
 * @param {string|Object|null|undefined} rawPayload
 * @returns {Record<string, Object>}
 */
export function parseSessionsPayload(rawPayload) {
  if (!rawPayload) {
    return {};
  }

  let parsed = rawPayload;
  if (typeof rawPayload === "string") {
    try {
      parsed = JSON.parse(rawPayload);
    } catch {
      return {};
    }
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {};
  }

  const result = {};
  const keys = Object.keys(parsed);
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i];
    const s = parsed[key];
    if (!s || typeof s !== "object") continue;
    const timerId = typeof s.timerId === "string" && s.timerId ? s.timerId : key;
    const durationSec = sanitizeDurationSec(s.durationSec);
    if (!timerId || durationSec <= 0) continue;

    const state = s.state === SESSION_STATE.PAUSED ? SESSION_STATE.PAUSED : SESSION_STATE.RUNNING;
    const startedAt = Number.isFinite(s.startedAt) ? Math.floor(s.startedAt) : 0;
    const endAt = Number.isFinite(s.endAt) ? Math.floor(s.endAt) : startedAt + durationSec * 1000;
    const pausedRemainingMs = Number.isFinite(s.pausedRemainingMs)
      ? Math.floor(s.pausedRemainingMs)
      : 0;
    const alarmId = Number.isFinite(s.alarmId) ? Math.floor(s.alarmId) : 0;

    result[timerId] = {
      timerId,
      state,
      durationSec,
      startedAt,
      endAt,
      pausedRemainingMs,
      alarmId,
      alarmFired: Boolean(s.alarmFired)
    };
  }

  return result;
}

/**
 * Creates a new RUNNING session for a timer.
 *
 * @param {{ id: string, durationSec: number }} timer
 * @param {number} [nowMs=Date.now()]
 * @param {number} [alarmId=0]
 * @returns {Object}
 */
export function createRunningSession(timer, nowMs = Date.now(), alarmId = 0) {
  const ts = Math.floor(nowMs);
  const durationSec = sanitizeDurationSec(timer.durationSec);
  return {
    timerId: timer.id,
    state: SESSION_STATE.RUNNING,
    durationSec,
    startedAt: ts,
    endAt: ts + durationSec * 1000,
    pausedRemainingMs: 0,
    alarmId: Number.isFinite(alarmId) ? Math.floor(alarmId) : 0,
    alarmFired: false
  };
}

/**
 * Computes the remaining time (in ms) for an active session at nowMs.
 * May return negative values when a RUNNING timer has passed 0.
 *
 * @param {Object|null|undefined} session
 * @param {number} [nowMs=Date.now()]
 * @returns {number}
 */
export function computeSessionRemainingMs(session, nowMs = Date.now()) {
  if (!session) return 0;
  if (session.state === SESSION_STATE.PAUSED) {
    return session.pausedRemainingMs;
  }
  return session.endAt - nowMs;
}

/**
 * Transitions a RUNNING session to PAUSED without losing remaining time.
 *
 * @param {Object} session
 * @param {number} [nowMs=Date.now()]
 * @returns {Object}
 */
export function pauseSession(session, nowMs = Date.now()) {
  if (!session || session.state === SESSION_STATE.PAUSED) {
    return session;
  }
  const remainingMs = Math.floor(session.endAt - nowMs);
  return {
    ...session,
    state: SESSION_STATE.PAUSED,
    pausedRemainingMs: remainingMs,
    alarmId: 0
  };
}

/**
 * Resumes a PAUSED session from its saved pausedRemainingMs.
 *
 * @param {Object} session
 * @param {number} [nowMs=Date.now()]
 * @param {number} [alarmId=0]
 * @returns {Object}
 */
export function resumeSession(session, nowMs = Date.now(), alarmId = 0) {
  if (!session || session.state === SESSION_STATE.RUNNING) {
    return session;
  }
  const ts = Math.floor(nowMs);
  return {
    ...session,
    state: SESSION_STATE.RUNNING,
    endAt: ts + session.pausedRemainingMs,
    alarmId: Number.isFinite(alarmId) ? Math.floor(alarmId) : 0
  };
}

/**
 * Finds RUNNING sessions that have reached or passed zero and haven't fired their alert yet.
 * Sorted oldest-finished first.
 *
 * @param {Record<string, Object>} sessionsMap
 * @param {number} [nowMs=Date.now()]
 * @returns {Array<Object>}
 */
export function findDueFinishedSessions(sessionsMap, nowMs = Date.now()) {
  if (!sessionsMap || typeof sessionsMap !== "object") {
    return [];
  }
  const due = [];
  const ids = Object.keys(sessionsMap);
  for (let i = 0; i < ids.length; i++) {
    const s = sessionsMap[ids[i]];
    if (s && s.state === SESSION_STATE.RUNNING && !s.alarmFired && s.endAt <= nowMs) {
      due.push(s);
    }
  }
  due.sort((a, b) => a.endAt - b.endAt);
  return due;
}

/**
 * Zero-allocation scan for the oldest due RUNNING session ID that has reached 0
 * and hasn't fired its alert yet. Ideal for periodic background polling loops.
 *
 * @param {Record<string, Object>} sessionsMap
 * @param {number} [nowMs=Date.now()]
 * @param {string|null} [excludeTimerId=null]
 * @returns {string|null}
 */
export function findEarliestDueSessionId(
  sessionsMap,
  nowMs = Date.now(),
  excludeTimerId = null
) {
  if (!sessionsMap || typeof sessionsMap !== "object") {
    return null;
  }
  let earliestId = null;
  let earliestEndAt = Infinity;
  for (const id in sessionsMap) {
    const s = sessionsMap[id];
    if (
      !s ||
      s.state !== SESSION_STATE.RUNNING ||
      s.alarmFired ||
      s.endAt > nowMs
    ) {
      continue;
    }
    const tid = s.timerId || id;
    if (excludeTimerId && tid === excludeTimerId) {
      continue;
    }
    if (s.endAt < earliestEndAt) {
      earliestEndAt = s.endAt;
      earliestId = tid;
    }
  }
  return earliestId;
}

/**
 * Computes milliseconds until the next RUNNING un-fired session reaches 0.
 * Returns 0 if a session is already due, a positive ms delay if pending, or null if none exist.
 * Enables replacing periodic 500ms/1000ms background polling intervals with a single exact setTimeout.
 *
 * @param {Record<string, Object>} sessionsMap
 * @param {number} [nowMs=Date.now()]
 * @param {string|null} [excludeTimerId=null]
 * @returns {number|null}
 */
export function findNextDueDelayMs(
  sessionsMap,
  nowMs = Date.now(),
  excludeTimerId = null
) {
  if (!sessionsMap || typeof sessionsMap !== "object") {
    return null;
  }
  let earliestEndAt = Infinity;
  for (const id in sessionsMap) {
    const s = sessionsMap[id];
    if (!s || s.state !== SESSION_STATE.RUNNING || s.alarmFired) {
      continue;
    }
    const tid = s.timerId || id;
    if (excludeTimerId && tid === excludeTimerId) {
      continue;
    }
    if (s.endAt < earliestEndAt) {
      earliestEndAt = s.endAt;
    }
  }
  if (!Number.isFinite(earliestEndAt)) {
    return null;
  }
  const delay = earliestEndAt - nowMs;
  return delay > 0 ? delay : 0;
}

/**
 * Returns default global application settings.
 *
 * @returns {{ themeId: string, keepScreenOn: boolean, keepOtherScreensOn: boolean, tickIntervalSec: number }}
 */
export function createDefaultSettings() {
  return {
    themeId: DEFAULT_THEME_ID,
    keepScreenOn: false,
    keepOtherScreensOn: false,
    tickIntervalSec: 0
  };
}

/**
 * Parses persisted global app settings payload, falling back to safe defaults.
 *
 * @param {string|Object|null|undefined} rawPayload
 * @returns {{ themeId: string, keepScreenOn: boolean, keepOtherScreensOn: boolean, tickIntervalSec: number }}
 */
export function parseSettingsPayload(rawPayload) {
  if (!rawPayload) {
    return createDefaultSettings();
  }
  let parsed = rawPayload;
  if (typeof rawPayload === "string") {
    try {
      parsed = JSON.parse(rawPayload);
    } catch {
      return createDefaultSettings();
    }
  }
  if (!parsed || typeof parsed !== "object") {
    return createDefaultSettings();
  }
  const theme = getThemeById(parsed.themeId);
  return {
    themeId: theme.id,
    keepScreenOn: Boolean(parsed.keepScreenOn),
    keepOtherScreensOn: Boolean(parsed.keepOtherScreensOn),
    tickIntervalSec: sanitizeTickInterval(parsed.tickIntervalSec)
  };
}
