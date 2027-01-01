import { px as zosPx } from "@zos/utils";
import { wrapAppLifecycle } from "./services/safeLifecycle.js";
import { storage } from "./services/storage.js";
import { timerManager } from "./services/timerManager.js";
import { haptic } from "./services/haptic.js";
import { clockService } from "./services/clock.js";
import { displayService } from "./services/display.js";

let initialPxScale = 1;
try {
  const scaled = zosPx(480);
  if (typeof scaled === "number" && Number.isFinite(scaled) && scaled > 0) {
    initialPxScale = scaled / 480;
  }
} catch {
  initialPxScale = 1;
}

App(wrapAppLifecycle({
  globalData: {
    alarmParam: null,
    pendingRouteParams: null,
    pxScale: initialPxScale,
    storageCache: null,
    hapticProfile: null,
    is12HourFormat: null,
    services: {
      storage,
      timerManager,
      haptic,
      clockService,
      display: displayService
    }
  },

  onCreate(options) {
    if (options) {
      this.globalData.alarmParam = options;
    }
  },

  onDestroy() {
    timerManager.flushPending();
    storage.flushPending();
    displayService.setTimerWakeUpRelaunch(false);
    if (displayService.appLockActive) {
      displayService.disableAll();
    }
    haptic.stop();
  }
}));
