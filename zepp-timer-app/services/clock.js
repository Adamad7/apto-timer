/**
 * System clock & time format adapter (@zos/sensor Time + @zos/settings).
 */
import { Time, TIME_HOUR_FORMAT_12 } from "@zos/sensor";
import { getTimeFormat, TIME_FORMAT_12 } from "@zos/settings";
import { log as Logger } from "@zos/utils";

import { formatClockTime } from "../utils/format.js";

const logger = Logger.getLogger("apto-clock");

class ClockService {
  constructor() {
    this.timeSensor = null;
    this.cached12Hour = null;
    try {
      this.timeSensor = new Time();
    } catch (e) {
      logger.warn("Time sensor init fallback:", e);
      this.timeSensor = null;
    }
  }

  refreshFormat() {
    this.cached12Hour = this.read12HourFormat();
    return this.cached12Hour;
  }

  read12HourFormat() {
    try {
      if (typeof getTimeFormat === "function") {
        return getTimeFormat() === TIME_FORMAT_12;
      }
    } catch (e) {
      logger.warn("getTimeFormat error:", e);
    }
    try {
      if (this.timeSensor && typeof this.timeSensor.getHourFormat === "function") {
        const format12 = TIME_HOUR_FORMAT_12 !== undefined ? TIME_HOUR_FORMAT_12 : 0;
        return this.timeSensor.getHourFormat() === format12;
      }
    } catch (e) {
      logger.warn("Time.getHourFormat error:", e);
    }
    return false;
  }

  is12HourFormat() {
    if (this.cached12Hour === null) {
      this.cached12Hour = this.read12HourFormat();
    }
    return this.cached12Hour;
  }

  getFormattedCurrentTime() {
    const is12h = this.is12HourFormat();
    try {
      if (this.timeSensor) {
        const hours = this.timeSensor.getHours();
        const minutes = this.timeSensor.getMinutes();
        return formatClockTime(hours, minutes, is12h);
      }
    } catch (e) {
      logger.warn("Time sensor read error:", e);
    }
    const now = new Date();
    return formatClockTime(now.getHours(), now.getMinutes(), is12h);
  }
}

export const clockService = new ClockService();
