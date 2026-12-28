/**
 * Display keep-screen-on & wake-up relaunch adapter (@zos/display).
 * Keep-screen-on is used ONLY while viewing an active timer with keepScreenOn === true.
 */
import {
  setPageBrightTime,
  resetPageBrightTime,
  pauseDropWristScreenOff,
  resetDropWristScreenOff,
  pausePalmScreenOff,
  resetPalmScreenOff,
  setWakeUpRelaunch
} from "@zos/display";
import { log as Logger } from "@zos/utils";

const logger = Logger.getLogger("apto-display");
const MAX_BRIGHT_TIME_MS = 2147483000;

export function enableKeepScreenOn() {
  try {
    setPageBrightTime({ brightTime: MAX_BRIGHT_TIME_MS });
  } catch (e) {
    logger.warn("setPageBrightTime error:", e);
  }
  try {
    pauseDropWristScreenOff({ duration: 0 });
  } catch (e) {
    logger.warn("pauseDropWristScreenOff error:", e);
  }
  try {
    pausePalmScreenOff({ duration: 0 });
  } catch (e) {
    logger.warn("pausePalmScreenOff error:", e);
  }
}

export function disableKeepScreenOn() {
  try {
    resetPageBrightTime();
  } catch (e) {
    logger.warn("resetPageBrightTime error:", e);
  }
  try {
    resetDropWristScreenOff();
  } catch (e) {
    logger.warn("resetDropWristScreenOff error:", e);
  }
  try {
    resetPalmScreenOff();
  } catch (e) {
    logger.warn("resetPalmScreenOff error:", e);
  }
}

export function setTimerWakeUpRelaunch(relaunch) {
  try {
    setWakeUpRelaunch({ relaunch: Boolean(relaunch) });
  } catch (e) {
    logger.warn("setWakeUpRelaunch error:", e);
  }
}
