/**
 * Settings Screen controller — allows selecting one of the 10 AMOLED theme colors.
 */
import * as hmUI from "@zos/ui";
import { push } from "@zos/router";
import { setScrollMode, SCROLL_MODE_FREE } from "@zos/page";
import { getText } from "@zos/i18n";
import { log as Logger } from "@zos/utils";

import { SafePage } from "../../../services/safeLifecycle.js";

import { SettingsScreenLogic } from "./index.class.js";
import {
  SCREEN_SIZE,
  SETTINGS_COLORS,
  SETTINGS_LAYOUT,
  TITLE_ALIGN,
  getSettingsContentHeight
} from "./index.style.js";
import { storage } from "../../../services/storage.js";
import { timerManager } from "../../../services/timerManager.js";
import { haptic } from "../../../services/haptic.js";

const logger = Logger.getLogger("apto-settings-page");
const MONITOR_INTERVAL_MS = 500;

SafePage("SettingsPage", {
  state: {
    logic: null,
    rowRefs: {},
    titleWidget: null,
    monitorTimer: null,
    navigating: false
  },

  onInit() {
    this.state.rowRefs = {};
    this.state.navigating = false;
  },

  build() {
    const activeTheme = storage.getActiveTheme();
    this.state.logic = new SettingsScreenLogic({ selectedThemeId: activeTheme.id });

    try {
      setScrollMode({ mode: SCROLL_MODE_FREE });
    } catch (e) {
      logger.warn("setScrollMode fallback:", e);
    }

    const rows = this.state.logic.getThemeRows();
    const totalH = getSettingsContentHeight(rows.length);

    // Pure black AMOLED background
    hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: 0,
      y: 0,
      w: SCREEN_SIZE,
      h: totalH,
      color: SETTINGS_COLORS.BG
    });

    // Header title
    this.state.titleWidget = hmUI.createWidget(hmUI.widget.TEXT, {
      x: SETTINGS_LAYOUT.TITLE_X,
      y: SETTINGS_LAYOUT.TITLE_Y,
      w: SETTINGS_LAYOUT.TITLE_W,
      h: SETTINGS_LAYOUT.TITLE_H,
      text: getText("settings_title"),
      color: activeTheme.hex,
      text_size: SETTINGS_LAYOUT.TITLE_SIZE,
      ...TITLE_ALIGN
    });

    // 10 Theme color rows
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowY = SETTINGS_LAYOUT.LIST_START_Y + i * SETTINGS_LAYOUT.ROW_STRIDE;

      hmUI.createWidget(hmUI.widget.BUTTON, {
        x: SETTINGS_LAYOUT.ROW_X,
        y: rowY,
        w: SETTINGS_LAYOUT.ROW_W,
        h: SETTINGS_LAYOUT.ROW_H,
        radius: SETTINGS_LAYOUT.ROW_RADIUS,
        normal_color: SETTINGS_COLORS.ROW_BG,
        press_color: SETTINGS_COLORS.ROW_PRESS,
        click_func: () => {
          this.handleSelectTheme(row.id);
        }
      });

      const border = hmUI.createWidget(hmUI.widget.STROKE_RECT, {
        x: SETTINGS_LAYOUT.ROW_X,
        y: rowY,
        w: SETTINGS_LAYOUT.ROW_W,
        h: SETTINGS_LAYOUT.ROW_H,
        radius: SETTINGS_LAYOUT.ROW_RADIUS,
        line_width: row.selected ? SETTINGS_LAYOUT.BORDER_SELECTED_W : SETTINGS_LAYOUT.BORDER_IDLE_W,
        color: row.selected ? row.hex : SETTINGS_COLORS.ROW_BORDER_IDLE
      });
      if (typeof border.setEnable === "function") border.setEnable(false);

      const swatch = hmUI.createWidget(hmUI.widget.CIRCLE, {
        center_x: SETTINGS_LAYOUT.ROW_X + SETTINGS_LAYOUT.SWATCH_OFFSET_X + SETTINGS_LAYOUT.SWATCH_RADIUS,
        center_y: rowY + Math.floor(SETTINGS_LAYOUT.ROW_H / 2),
        radius: SETTINGS_LAYOUT.SWATCH_RADIUS,
        color: row.hex
      });
      if (typeof swatch.setEnable === "function") swatch.setEnable(false);

      const label = hmUI.createWidget(hmUI.widget.TEXT, {
        x: SETTINGS_LAYOUT.ROW_X + SETTINGS_LAYOUT.LABEL_OFFSET_X,
        y: rowY,
        w: SETTINGS_LAYOUT.LABEL_W,
        h: SETTINGS_LAYOUT.ROW_H,
        text: getText(row.nameKey),
        color: SETTINGS_COLORS.TEXT_PRIMARY,
        text_size: SETTINGS_LAYOUT.LABEL_SIZE,
        align_h: hmUI.align.LEFT,
        align_v: hmUI.align.CENTER_V
      });
      if (typeof label.setEnable === "function") label.setEnable(false);

      const checkIcon = hmUI.createWidget(hmUI.widget.IMG, {
        x: SETTINGS_LAYOUT.ROW_X + SETTINGS_LAYOUT.CHECK_OFFSET_X,
        y: rowY + Math.floor((SETTINGS_LAYOUT.ROW_H - SETTINGS_LAYOUT.CHECK_SIZE) / 2),
        src: "image/ic_check_light.png"
      });
      if (typeof checkIcon.setEnable === "function") checkIcon.setEnable(false);
      checkIcon.setProperty(hmUI.prop.VISIBLE, row.selected);

      this.state.rowRefs[row.id] = {
        hex: row.hex,
        rowY,
        border,
        checkIcon
      };
    }

    // Monitor background timers ONLY when a timer is actively running
    if (timerManager.hasRunningSessions()) {
      this.startBackgroundMonitor();
    }
  },

  handleSelectTheme(themeId) {
    haptic.tap();
    const chosen = this.state.logic.selectTheme(themeId);
    storage.setActiveTheme(chosen.id);

    this.state.titleWidget.setProperty(hmUI.prop.MORE, {
      color: chosen.hex
    });

    const ids = Object.keys(this.state.rowRefs);
    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      const ref = this.state.rowRefs[id];
      const isSelected = id === chosen.id;
      ref.border.setProperty(hmUI.prop.MORE, {
        x: SETTINGS_LAYOUT.ROW_X,
        y: ref.rowY,
        w: SETTINGS_LAYOUT.ROW_W,
        h: SETTINGS_LAYOUT.ROW_H,
        radius: SETTINGS_LAYOUT.ROW_RADIUS,
        line_width: isSelected ? SETTINGS_LAYOUT.BORDER_SELECTED_W : SETTINGS_LAYOUT.BORDER_IDLE_W,
        color: isSelected ? ref.hex : SETTINGS_COLORS.ROW_BORDER_IDLE
      });
      ref.checkIcon.setProperty(hmUI.prop.VISIBLE, isSelected);
    }
  },

  startBackgroundMonitor() {
    this.stopBackgroundMonitor();
    this.state.monitorTimer = setInterval(() => {
      if (this.state.navigating) return;
      const finishedId = timerManager.findAndClaimFinishedTimer(Date.now());
      if (finishedId) {
        this.state.navigating = true;
        this.stopBackgroundMonitor();
        push({
          url: "page/gt/timer/index.page",
          params: JSON.stringify({ timerId: finishedId, triggerFinishAlert: true })
        });
      }
    }, MONITOR_INTERVAL_MS);
  },

  stopBackgroundMonitor() {
    if (this.state.monitorTimer !== null) {
      clearInterval(this.state.monitorTimer);
      this.state.monitorTimer = null;
    }
  },

  onDestroy() {
    logger.info("Destroying Settings page");
    this.stopBackgroundMonitor();
    haptic.stop();
  }
});
