import { log as Logger } from "@zos/utils";

const logger = Logger.getLogger("apto-app");

App({
  globalData: {
    alarmParam: null
  },

  onCreate(options) {
    logger.info("Apto-Timer app onCreate", options);
    if (options) {
      this.globalData.alarmParam = options;
    }
  },

  onDestroy(options) {
    logger.info("Apto-Timer app onDestroy", options);
  }
});
