/**
 * System clock & time format adapter (@zos/sensor Time + @zos/settings).
 * Lazily initializes Time sensor and caches 12h/24h format in App globalData
 * to eliminate synchronous sensor/settings IPC during page transitions.
 */
import { Time, TIME_HOUR_FORMAT_12 } from "@zos/sensor";
import { getTimeFormat, TIME_FORMAT_12 } from "@zos/settings";
import { log as Logger } from "@zos/utils";

import { getAppGlobalData } from "./appState.js";
import { formatClockTime } from "../utils/format.js";

let cachedLogger = null;
function warn(msg, err) {
  if (!cachedLogger) {
    cachedLogger = Logger.getLogger("apto-clock");
  }
  cachedLogger.warn(msg, err);
}

class ClockService {
  constructor() {
    this.timeSensor = null;
    this.sensorInitialized = false;
    this.cached12Hour = null;
  }

  ensureTimeSensor() {
    if (!this.sensorInitialized) {
      this.sensorInitialized = true;
      try {
        this.timeSensor = new Time();
      } catch (e) {
        warn("Time sensor init fallback:", e);
        this.timeSensor = null;
      }
    }
    return this.timeSensor;
  }

  refreshFormat() {
    const val = this.read12HourFormat();
    this.cached12Hour = val;
    const globalData = getAppGlobalData();
    if (globalData) {
      globalData.is12HourFormat = val;
    }
    return val;
  }

  read12HourFormat() {
    try {
      if (typeof getTimeFormat === "function") {
        return getTimeFormat() === TIME_FORMAT_12;
      }
    } catch (e) {
      warn("getTimeFormat error:", e);
    }
    try {
      const sensor = this.ensureTimeSensor();
      if (sensor && typeof sensor.getHourFormat === "function") {
        const format12 = TIME_HOUR_FORMAT_12 !== undefined ? TIME_HOUR_FORMAT_12 : 0;
        return sensor.getHourFormat() === format12;
      }
    } catch (e) {
      warn("Time.getHourFormat error:", e);
    }
    return false;
  }

  is12HourFormat() {
    if (this.cached12Hour !== null) {
      return this.cached12Hour;
    }
    const globalData = getAppGlobalData();
    if (globalData && typeof globalData.is12HourFormat === "boolean") {
      this.cached12Hour = globalData.is12HourFormat;
      return this.cached12Hour;
    }
    return this.refreshFormat();
  }

  getFormattedCurrentTime() {
    return this.getClockSnapshot().formatted;
  }

  /**
   * Returns the formatted HH:MM clock string along with ms until the next minute boundary
   * so foreground UI loops only query the Time sensor once per minute instead of every second.
   *
   * @returns {{ formatted: string, msUntilNextMinute: number }}
   */
  getClockSnapshot() {
    const is12h = this.is12HourFormat();
    try {
      const sensor = this.ensureTimeSensor();
      if (sensor) {
        const hours = sensor.getHours();
        const minutes = sensor.getMinutes();
        const rawSec =
          typeof sensor.getSeconds === "function" ? sensor.getSeconds() : new Date().getSeconds();
        const sec = Number.isFinite(rawSec) ? Math.max(0, Math.min(59, Math.floor(rawSec))) : 0;
        return {
          formatted: formatClockTime(hours, minutes, is12h),
          msUntilNextMinute: (60 - sec) * 1000 + 100
        };
      }
    } catch (e) {
      warn("Time sensor read error:", e);
    }
    const now = new Date();
    const sec = now.getSeconds();
    return {
      formatted: formatClockTime(now.getHours(), now.getMinutes(), is12h),
      msUntilNextMinute: (60 - sec) * 1000 + 100
    };
  }
}

export const clockService = new ClockService();
