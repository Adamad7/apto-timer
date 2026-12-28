/**
 * System alarm scheduling adapter (@zos/alarm) for waking the active timer screen
 * even when the user leaves the screen or closes the app completely.
 */
import * as alarm from "@zos/alarm";
import { log as Logger } from "@zos/utils";

const logger = Logger.getLogger("apto-alarm");
const TIMER_PAGE_URL = "page/gt/timer/index.page";

/**
 * Schedules a one-shot persistent Zepp OS system alarm that wakes the timer page.
 *
 * @param {string} timerId
 * @param {number} delaySec - Positive delay in seconds
 * @returns {number} alarmId (0 if scheduling failed)
 */
export function scheduleTimerAlarm(timerId, delaySec) {
  const safeDelay = Math.max(1, Math.ceil(Number(delaySec) || 0));
  try {
    const alarmId = alarm.set({
      url: TIMER_PAGE_URL,
      delay: safeDelay,
      store: true,
      repeat_type: alarm.REPEAT_ONCE,
      param: JSON.stringify({ timerId, fromAlarm: true })
    });
    logger.info(`Scheduled system alarm: timer=${timerId} delay=${safeDelay}s id=${alarmId}`);
    return typeof alarmId === "number" ? alarmId : 0;
  } catch (e) {
    logger.warn("Failed to schedule system alarm:", e);
    return 0;
  }
}

/**
 * Cancels a previously scheduled Zepp OS system alarm.
 *
 * @param {number} alarmId
 */
export function cancelTimerAlarm(alarmId) {
  if (!alarmId || typeof alarmId !== "number" || alarmId <= 0) {
    return;
  }
  try {
    alarm.cancel(alarmId);
    logger.info(`Canceled system alarm: id=${alarmId}`);
  } catch (e) {
    logger.warn("Failed to cancel system alarm:", e);
  }
}
