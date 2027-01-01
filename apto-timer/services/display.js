/**
 * Display keep-screen-on & wake-up relaunch adapter (@zos/display).
 * Hosted once in app.js (globalData.services.display):
 *  - Separate wake-lock settings govern the Active Timer screen (keepScreenOn)
 *    vs. all other app screens (keepOtherScreensOn: Home, Editor, Settings).
 *  - App-wide wrist-drop / palm-screen-off pauses are toggled only when the
 *    desired lock state changes instead of repeated IPC calls per transition.
 *  - Page-scoped setPageBrightTime is applied whenever keep-screen-on is active.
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

const MAX_BRIGHT_TIME_MS = 2147483000;
let cachedLogger = null;

function warn(msg, err) {
  if (!cachedLogger) {
    cachedLogger = Logger.getLogger("apto-display");
  }
  cachedLogger.warn(msg, err);
}

class DisplayService {
  constructor() {
    this.appLockActive = false;
    this.wakeUpRelaunchActive = false;
  }

  /**
   * Synchronizes global wrist-drop / palm-screen-off locks and current page bright time.
   * Safe to call on App.onCreate, Page.build, or when toggling keepScreenOn in Settings.
   *
   * @param {boolean} enabled
   */
  applyKeepScreenOn(enabled) {
    const want = Boolean(enabled);
    if (want) {
      try {
        setPageBrightTime({ brightTime: MAX_BRIGHT_TIME_MS });
      } catch (e) {
        warn("setPageBrightTime error:", e);
      }
      if (!this.appLockActive) {
        this.appLockActive = true;
        try {
          pauseDropWristScreenOff({ duration: 0 });
        } catch (e) {
          warn("pauseDropWristScreenOff error:", e);
        }
        try {
          pausePalmScreenOff({ duration: 0 });
        } catch (e) {
          warn("pausePalmScreenOff error:", e);
        }
      }
      return;
    }

    if (this.appLockActive) {
      this.disableAll();
    }
  }

  /**
   * Releases all display locks (called when toggling keepScreenOn OFF or on App.onDestroy).
   */
  disableAll() {
    this.appLockActive = false;
    try {
      resetPageBrightTime();
    } catch (e) {
      warn("resetPageBrightTime error:", e);
    }
    try {
      resetDropWristScreenOff();
    } catch (e) {
      warn("resetDropWristScreenOff error:", e);
    }
    try {
      resetPalmScreenOff();
    } catch (e) {
      warn("resetPalmScreenOff error:", e);
    }
  }

  setTimerWakeUpRelaunch(relaunch) {
    const next = Boolean(relaunch);
    if (next === this.wakeUpRelaunchActive) {
      return;
    }
    this.wakeUpRelaunchActive = next;
    try {
      setWakeUpRelaunch({ relaunch: next });
    } catch (e) {
      warn("setWakeUpRelaunch error:", e);
    }
  }
}

export const displayService = new DisplayService();

export function enableKeepScreenOn() {
  displayService.applyKeepScreenOn(true);
}

export function disableKeepScreenOn() {
  displayService.disableAll();
}

export function setTimerWakeUpRelaunch(relaunch) {
  displayService.setTimerWakeUpRelaunch(relaunch);
}
