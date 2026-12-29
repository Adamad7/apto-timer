import { log as Logger } from "@zos/utils";
import { wrapAppLifecycle } from "./services/safeLifecycle.js";

const logger = Logger.getLogger("apto-app");

App(wrapAppLifecycle({
  globalData: {
    alarmParam: null
  },

  onCreate(options) {
    logger.info("Apto-Timer app onCreate");
    if (options) {
      this.globalData.alarmParam = options;
    }
  },

  onDestroy() {
    logger.info("Apto-Timer app onDestroy");
  }
}));
