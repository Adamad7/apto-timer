/**
 * Theme Color Settings sub-screen controller — allows selecting one of the 10 AMOLED theme colors,
 * with a fixed full-width Back button filling the bottom cap of the round screen.
 */
import * as hmUI from "@zos/ui";
import { back, push } from "@zos/router";
import { getText } from "@zos/i18n";
import { log as Logger } from "@zos/utils";

import { wrapPageLifecycle } from "../../../services/safeLifecycle.js";

import { ThemeSettingsLogic } from "./index.class.js";
import {
  SCREEN_SIZE,
  THEME_COLORS,
  THEME_LAYOUT,
  TITLE_ALIGN,
  getThemeContentHeight
} from "./index.style.js";
import { storage } from "../../../services/storage.js";
import { timerManager } from "../../../services/timerManager.js";
import { haptic } from "../../../services/haptic.js";

const logger = Logger.getLogger("apto-settings-theme-page");
const MONITOR_INTERVAL_MS = 500;

function disableTouch(widget) {
  if (widget && typeof widget.setEnable === "function") {
    widget.setEnable(false);
  }
}

Page(wrapPageLifecycle("ThemeSettingsPage", {
  state: {
    logic: null,
    rowRefs: {},
    titleWidget: null,
    monitorTimer: null,
    navigating: false
  },

  onInit() {
    this.state.rowRefs = {};
    this.state.monitorTimer = null;
    this.state.navigating = false;
  },

  build() {
    const activeTheme = storage.getActiveTheme();
    this.state.logic = new ThemeSettingsLogic({ selectedThemeId: activeTheme.id });

    const rows = this.state.logic.getThemeRows();
    const totalH = getThemeContentHeight(rows.length);

    // Pure black AMOLED page background (480x480 so outer page stays fixed)
    hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: 0,
      y: 0,
      w: SCREEN_SIZE,
      h: SCREEN_SIZE,
      color: THEME_COLORS.BG
    });

    // Scrollable container for title + 10 color rows above the fixed bottom Back button
    const listContainer = hmUI.createWidget(hmUI.widget.VIEW_CONTAINER, {
      x: 0,
      y: 0,
      w: SCREEN_SIZE,
      h: THEME_LAYOUT.LIST_CONTAINER_H,
      scroll_enable: 1,
      z_index: 0,
      modal: 0
    });

    // Scroll content background sizing the container height
    const contentBg = listContainer.createWidget(hmUI.widget.FILL_RECT, {
      x: 0,
      y: 0,
      w: SCREEN_SIZE,
      h: totalH,
      color: THEME_COLORS.BG
    });
    disableTouch(contentBg);

    // Header title
    this.state.titleWidget = listContainer.createWidget(hmUI.widget.TEXT, {
      x: THEME_LAYOUT.TITLE_X,
      y: THEME_LAYOUT.TITLE_Y,
      w: THEME_LAYOUT.TITLE_W,
      h: THEME_LAYOUT.TITLE_H,
      text: getText("settings_theme_title"),
      color: activeTheme.hex,
      text_size: THEME_LAYOUT.TITLE_SIZE,
      ...TITLE_ALIGN
    });
    disableTouch(this.state.titleWidget);

    // 10 Theme color rows
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowY = THEME_LAYOUT.LIST_START_Y + i * THEME_LAYOUT.ROW_STRIDE;

      listContainer.createWidget(hmUI.widget.BUTTON, {
        x: THEME_LAYOUT.ROW_X,
        y: rowY,
        w: THEME_LAYOUT.ROW_W,
        h: THEME_LAYOUT.ROW_H,
        radius: THEME_LAYOUT.ROW_RADIUS,
        normal_color: THEME_COLORS.ROW_BG,
        press_color: THEME_COLORS.ROW_PRESS,
        click_func: () => {
          this.handleSelectTheme(row.id);
        }
      });

      const border = listContainer.createWidget(hmUI.widget.STROKE_RECT, {
        x: THEME_LAYOUT.ROW_X,
        y: rowY,
        w: THEME_LAYOUT.ROW_W,
        h: THEME_LAYOUT.ROW_H,
        radius: THEME_LAYOUT.ROW_RADIUS,
        line_width: row.selected ? THEME_LAYOUT.BORDER_SELECTED_W : THEME_LAYOUT.BORDER_IDLE_W,
        color: row.selected ? row.hex : THEME_COLORS.ROW_BORDER_IDLE
      });
      disableTouch(border);

      const swatch = listContainer.createWidget(hmUI.widget.CIRCLE, {
        center_x: THEME_LAYOUT.ROW_X + THEME_LAYOUT.SWATCH_OFFSET_X + THEME_LAYOUT.SWATCH_RADIUS,
        center_y: rowY + Math.floor(THEME_LAYOUT.ROW_H / 2),
        radius: THEME_LAYOUT.SWATCH_RADIUS,
        color: row.hex
      });
      disableTouch(swatch);

      const label = listContainer.createWidget(hmUI.widget.TEXT, {
        x: THEME_LAYOUT.ROW_X + THEME_LAYOUT.LABEL_OFFSET_X,
        y: rowY,
        w: THEME_LAYOUT.LABEL_W,
        h: THEME_LAYOUT.ROW_H,
        text: getText(row.nameKey),
        color: THEME_COLORS.TEXT_PRIMARY,
        text_size: THEME_LAYOUT.LABEL_SIZE,
        align_h: hmUI.align.LEFT,
        align_v: hmUI.align.CENTER_V
      });
      disableTouch(label);

      const checkIcon = listContainer.createWidget(hmUI.widget.IMG, {
        x: THEME_LAYOUT.ROW_X + THEME_LAYOUT.CHECK_OFFSET_X,
        y: rowY + Math.floor((THEME_LAYOUT.ROW_H - THEME_LAYOUT.CHECK_SIZE) / 2),
        src: "image/ic_check_light.png"
      });
      disableTouch(checkIcon);
      checkIcon.setProperty(hmUI.prop.VISIBLE, row.selected);

      this.state.rowRefs[row.id] = {
        hex: row.hex,
        rowY,
        border,
        checkIcon
      };
    }

    this.renderBackButton();

    // Monitor background timers ONLY when a timer is actively running
    if (timerManager.hasRunningSessions()) {
      this.startBackgroundMonitor();
    }
  },

  renderBackButton() {
    hmUI.createWidget(hmUI.widget.BUTTON, {
      x: THEME_LAYOUT.BACK_BTN_X,
      y: THEME_LAYOUT.BACK_BTN_Y,
      w: THEME_LAYOUT.BACK_BTN_W,
      h: THEME_LAYOUT.BACK_BTN_H,
      radius: 0,
      normal_color: THEME_COLORS.BACK_BTN_BG,
      press_color: THEME_COLORS.BACK_BTN_PRESS,
      click_func: () => {
        this.handleBack();
      }
    });

    const divider = hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: THEME_LAYOUT.BACK_BTN_X,
      y: THEME_LAYOUT.BACK_BTN_Y,
      w: THEME_LAYOUT.BACK_BTN_W,
      h: 1,
      color: THEME_COLORS.BACK_DIVIDER
    });
    disableTouch(divider);

    const backIcon = hmUI.createWidget(hmUI.widget.IMG, {
      x: THEME_LAYOUT.BACK_ICON_X,
      y: THEME_LAYOUT.BACK_ICON_Y,
      src: "image/ic_back_lg.png"
    });
    disableTouch(backIcon);
  },

  handleBack() {
    if (this.state.navigating) return;
    haptic.tap();
    this.state.navigating = true;
    this.stopBackgroundMonitor();
    back();
  },

  handleSelectTheme(themeId) {
    if (this.state.navigating) return;
    haptic.toggle();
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
        x: THEME_LAYOUT.ROW_X,
        y: ref.rowY,
        w: THEME_LAYOUT.ROW_W,
        h: THEME_LAYOUT.ROW_H,
        radius: THEME_LAYOUT.ROW_RADIUS,
        line_width: isSelected ? THEME_LAYOUT.BORDER_SELECTED_W : THEME_LAYOUT.BORDER_IDLE_W,
        color: isSelected ? ref.hex : THEME_COLORS.ROW_BORDER_IDLE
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
          params: JSON.stringify({
            timerId: finishedId,
            triggerFinishAlert: true,
            returnToHome: true
          })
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
    logger.info("Destroying Theme Settings page");
    this.stopBackgroundMonitor();
    haptic.stop();
  }
}));
