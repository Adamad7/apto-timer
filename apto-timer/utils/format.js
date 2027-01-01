/**
 * Pure time formatting utilities (Pure JS — zero platform dependencies).
 */

const MAX_DURATION_SEC = 23 * 3600 + 59 * 60 + 59;

function pad2(n) {
  return n < 10 ? `0${n}` : `${n}`;
}

/**
 * Formats a non-negative duration in seconds with minimum required information
 * and no unnecessary leading zeros (per SPEC.md):
 *  - under 1 minute:  "0:30", "0:05", "0:00"
 *  - 1m to 59m59s:    "1:00", "5:00", "30:00"
 *  - >= 1 hour:       "1:00:00", "3:00:00", "23:59:59"
 *
 * @param {number} totalSeconds
 * @returns {string}
 */
export function formatDurationSec(totalSeconds) {
  if (typeof totalSeconds !== "number" || !Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return "0:00";
  }

  const secInt = Math.floor(totalSeconds);
  const hours = Math.floor(secInt / 3600);
  const minutes = Math.floor((secInt % 3600) / 60);
  const seconds = secInt % 60;

  if (hours > 0) {
    return `${hours}:${pad2(minutes)}:${pad2(seconds)}`;
  }
  return `${minutes}:${pad2(seconds)}`;
}

/**
 * Returns an integer cache key representing the displayed countdown second for remainingMs,
 * matching formatCountdownMs() rounding rules so UI loops skip string allocation when unchanged.
 *
 * @param {number} remainingMs
 * @returns {number}
 */
export function getCountdownSecKey(remainingMs) {
  if (typeof remainingMs !== "number" || !Number.isFinite(remainingMs)) {
    return 0;
  }
  if (remainingMs > 0) {
    return Math.ceil(remainingMs / 1000);
  }
  if (remainingMs > -1000) {
    return 0;
  }
  return -Math.floor(Math.abs(remainingMs) / 1000);
}

/**
 * Formats countdown milliseconds supporting positive, zero, and negative (overdue) values.
 *  - remainingMs > 0:              Math.ceil(remainingMs / 1000) -> "0:30", "5:00", "3:00:00"
 *  - -1000 < remainingMs <= 0:     "0:00"
 *  - remainingMs <= -1000:         "-" + formatDurationSec(Math.floor(|remainingMs| / 1000)) -> "-0:01", "-0:05"
 *
 * @param {number} remainingMs
 * @returns {string}
 */
export function formatCountdownMs(remainingMs) {
  if (typeof remainingMs !== "number" || !Number.isFinite(remainingMs)) {
    return "0:00";
  }

  if (remainingMs > 0) {
    return formatDurationSec(Math.ceil(remainingMs / 1000));
  }

  if (remainingMs > -1000) {
    return "0:00";
  }

  const overdueSec = Math.floor(Math.abs(remainingMs) / 1000);
  return `-${formatDurationSec(overdueSec)}`;
}

/**
 * Formats current watch clock time respecting system 12h / 24h setting.
 *
 * @param {number} hours - 0..23
 * @param {number} minutes - 0..59
 * @param {boolean} [is12Hour=false]
 * @returns {string}
 */
export function formatClockTime(hours, minutes, is12Hour = false) {
  const safeH = typeof hours === "number" && Number.isFinite(hours)
    ? ((Math.floor(hours) % 24) + 24) % 24
    : 0;
  const safeM = typeof minutes === "number" && Number.isFinite(minutes)
    ? ((Math.floor(minutes) % 60) + 60) % 60
    : 0;

  if (!is12Hour) {
    return `${pad2(safeH)}:${pad2(safeM)}`;
  }

  const period = safeH >= 12 ? "PM" : "AM";
  const h12 = safeH % 12 === 0 ? 12 : safeH % 12;
  return `${h12}:${pad2(safeM)} ${period}`;
}

/**
 * Splits a duration in seconds into { hours, minutes, seconds } clamped to [0, 23:59:59].
 *
 * @param {number} totalSeconds
 * @returns {{ hours: number, minutes: number, seconds: number }}
 */
export function splitDurationSec(totalSeconds) {
  if (typeof totalSeconds !== "number" || !Number.isFinite(totalSeconds) || totalSeconds <= 0) {
    return { hours: 0, minutes: 0, seconds: 0 };
  }
  const clamped = Math.min(MAX_DURATION_SEC, Math.floor(totalSeconds));
  return {
    hours: Math.floor(clamped / 3600),
    minutes: Math.floor((clamped % 3600) / 60),
    seconds: clamped % 60
  };
}

/**
 * Combines { hours, minutes, seconds } into total seconds clamped to [0, 23:59:59].
 *
 * @param {number} hours
 * @param {number} minutes
 * @param {number} seconds
 * @returns {number}
 */
export function combineDurationSec(hours, minutes, seconds) {
  const h = Number.isFinite(hours) ? Math.max(0, Math.min(23, Math.floor(hours))) : 0;
  const m = Number.isFinite(minutes) ? Math.max(0, Math.min(59, Math.floor(minutes))) : 0;
  const s = Number.isFinite(seconds) ? Math.max(0, Math.min(59, Math.floor(seconds))) : 0;
  return h * 3600 + m * 60 + s;
}

/**
 * Legacy helper preserved for compatibility: formats ms into zero-padded "mm:ss".
 *
 * @param {number} ms
 * @returns {string}
 */
export function formatTime(ms) {
  if (typeof ms !== "number" || Number.isNaN(ms) || ms <= 0) {
    return "00:00";
  }

  const totalSeconds = Math.ceil(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${pad2(minutes)}:${pad2(seconds)}`;
}

/**
 * Legacy helper preserved for compatibility: formats ms into "mm:ss.S".
 *
 * @param {number} ms
 * @returns {string}
 */
export function formatTimeWithTenths(ms) {
  if (typeof ms !== "number" || Number.isNaN(ms) || ms <= 0) {
    return "00:00.0";
  }

  const totalTenths = Math.floor(ms / 100);
  const tenths = totalTenths % 10;
  const totalSeconds = Math.floor(totalTenths / 10);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${pad2(minutes)}:${pad2(seconds)}.${tenths}`;
}
