/**
 * Ticking Interval Settings sub-screen controller.
 * Allows selecting Off (0), Adaptive (-1), or one of [1, 5, 10, 15, 30, 60] seconds,
 * with a fixed full-width Back button filling the bottom cap of the round screen.
 */
import * as hmUI from "@zos/ui";
import { back, push } from "@zos/router";
import { getText } from "@zos/i18n";
import { log as Logger } from "@zos/utils";

import { wrapPageLifecycle } from "../../../services/safeLifecycle.js";

import { TickingSettingsLogic } from "./index.class.js";
import {
  SCREEN_SIZE,
  TICKING_COLORS,
  TICKING_LAYOUT,
  TITLE_ALIGN,
  getTickingContentHeight
} from "./index.style.js";
import { storage } from "../../../services/storage.js";
import { timerManager } from "../../../services/timerManager.js";
import { haptic } from "../../../services/haptic.js";
import { getThemeById } from "../../../utils/themes.js";

const logger = Logger.getLogger("apto-settings-ticking-page");
const MONITOR_INTERVAL_MS = 500;

function disableTouch(widget) {
  if (widget && typeof widget.setEnable === "function") {
    widget.setEnable(false);
  }
}

Page(wrapPageLifecycle("TickingSettingsPage", {
  state: {
    logic: null,
    accentHex: 0x00e5ff,
    rowRefs: {},
    monitorTimer: null,
    navigating: false
  },

  onInit() {
    this.state.rowRefs = {};
    this.state.monitorTimer = null;
    this.state.navigating = false;
  },

  build() {
    const settings = storage.loadSettings();
    const activeTheme = getThemeById(settings.themeId);
    this.state.accentHex = activeTheme.hex;
    this.state.logic = new TickingSettingsLogic({
      tickIntervalSec: settings.tickIntervalSec
    });

    const rows = this.state.logic.getIntervalRows();
    const totalH = getTickingContentHeight(rows.length);

    // Pure black AMOLED page background (480x480 so outer page stays fixed)
    hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: 0,
      y: 0,
      w: SCREEN_SIZE,
      h: SCREEN_SIZE,
      color: TICKING_COLORS.BG
    });

    // Scrollable container for title + interval rows above the fixed bottom Back button
    const listContainer = hmUI.createWidget(hmUI.widget.VIEW_CONTAINER, {
      x: 0,
      y: 0,
      w: SCREEN_SIZE,
      h: TICKING_LAYOUT.LIST_CONTAINER_H,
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
      color: TICKING_COLORS.BG
    });
    disableTouch(contentBg);

    // Header title
    const titleWidget = listContainer.createWidget(hmUI.widget.TEXT, {
      x: TICKING_LAYOUT.TITLE_X,
      y: TICKING_LAYOUT.TITLE_Y,
      w: TICKING_LAYOUT.TITLE_W,
      h: TICKING_LAYOUT.TITLE_H,
      text: getText("settings_ticking_title"),
      color: activeTheme.hex,
      text_size: TICKING_LAYOUT.TITLE_SIZE,
      ...TITLE_ALIGN
    });
    disableTouch(titleWidget);

    // Interval option rows (Off, Adaptive, 1 s, 5 s, 10 s, 15 s, 30 s, 60 s)
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowY = TICKING_LAYOUT.LIST_START_Y + i * TICKING_LAYOUT.ROW_STRIDE;

      listContainer.createWidget(hmUI.widget.BUTTON, {
        x: TICKING_LAYOUT.ROW_X,
        y: rowY,
        w: TICKING_LAYOUT.ROW_W,
        h: TICKING_LAYOUT.ROW_H,
        radius: TICKING_LAYOUT.ROW_RADIUS,
        normal_color: TICKING_COLORS.ROW_BG,
        press_color: TICKING_COLORS.ROW_PRESS,
        click_func: () => {
          this.handleSelectInterval(row.value);
        }
      });

      const border = listContainer.createWidget(hmUI.widget.STROKE_RECT, {
        x: TICKING_LAYOUT.ROW_X,
        y: rowY,
        w: TICKING_LAYOUT.ROW_W,
        h: TICKING_LAYOUT.ROW_H,
        radius: TICKING_LAYOUT.ROW_RADIUS,
        line_width: row.selected
          ? TICKING_LAYOUT.BORDER_SELECTED_W
          : TICKING_LAYOUT.BORDER_IDLE_W,
        color: row.selected ? activeTheme.hex : TICKING_COLORS.ROW_BORDER_IDLE
      });
      disableTouch(border);

      const labelText = row.isOff
        ? getText("opt_ticking_off")
        : row.isAdaptive
        ? getText("opt_ticking_adaptive")
        : row.label;

      const label = listContainer.createWidget(hmUI.widget.TEXT, {
        x: TICKING_LAYOUT.ROW_X + TICKING_LAYOUT.LABEL_OFFSET_X,
        y: rowY,
        w: TICKING_LAYOUT.LABEL_W,
        h: TICKING_LAYOUT.ROW_H,
        text: labelText,
        color: row.isOff && !row.selected ? TICKING_COLORS.TEXT_MUTED : TICKING_COLORS.TEXT_PRIMARY,
        text_size: TICKING_LAYOUT.LABEL_SIZE,
        align_h: hmUI.align.LEFT,
        align_v: hmUI.align.CENTER_V
      });
      disableTouch(label);

      const checkIcon = listContainer.createWidget(hmUI.widget.IMG, {
        x: TICKING_LAYOUT.ROW_X + TICKING_LAYOUT.CHECK_OFFSET_X,
        y: rowY + Math.floor((TICKING_LAYOUT.ROW_H - TICKING_LAYOUT.CHECK_SIZE) / 2),
        src: "image/ic_check_light.png"
      });
      disableTouch(checkIcon);
      checkIcon.setProperty(hmUI.prop.VISIBLE, row.selected);

      this.state.rowRefs[String(row.value)] = {
        value: row.value,
        isOff: row.isOff,
        rowY,
        border,
        label,
        checkIcon
      };
    }

    this.renderBackButton();

    if (timerManager.hasRunningSessions()) {
      this.startBackgroundMonitor();
    }
  },

  renderBackButton() {
    hmUI.createWidget(hmUI.widget.BUTTON, {
      x: TICKING_LAYOUT.BACK_BTN_X,
      y: TICKING_LAYOUT.BACK_BTN_Y,
      w: TICKING_LAYOUT.BACK_BTN_W,
      h: TICKING_LAYOUT.BACK_BTN_H,
      radius: 0,
      normal_color: TICKING_COLORS.BACK_BTN_BG,
      press_color: TICKING_COLORS.BACK_BTN_PRESS,
      click_func: () => {
        this.handleBack();
      }
    });

    const divider = hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: TICKING_LAYOUT.BACK_BTN_X,
      y: TICKING_LAYOUT.BACK_BTN_Y,
      w: TICKING_LAYOUT.BACK_BTN_W,
      h: 1,
      color: TICKING_COLORS.BACK_DIVIDER
    });
    disableTouch(divider);

    const backIcon = hmUI.createWidget(hmUI.widget.IMG, {
      x: TICKING_LAYOUT.BACK_ICON_X,
      y: TICKING_LAYOUT.BACK_ICON_Y,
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

  handleSelectInterval(intervalSec) {
    if (this.state.navigating) return;
    haptic.toggle();
    const chosen = this.state.logic.selectInterval(intervalSec);
    storage.setTickIntervalSec(chosen);

    const keys = Object.keys(this.state.rowRefs);
    for (let i = 0; i < keys.length; i++) {
      const ref = this.state.rowRefs[keys[i]];
      const isSelected = ref.value === chosen;
      ref.border.setProperty(hmUI.prop.MORE, {
        x: TICKING_LAYOUT.ROW_X,
        y: ref.rowY,
        w: TICKING_LAYOUT.ROW_W,
        h: TICKING_LAYOUT.ROW_H,
        radius: TICKING_LAYOUT.ROW_RADIUS,
        line_width: isSelected
          ? TICKING_LAYOUT.BORDER_SELECTED_W
          : TICKING_LAYOUT.BORDER_IDLE_W,
        color: isSelected ? this.state.accentHex : TICKING_COLORS.ROW_BORDER_IDLE
      });
      ref.label.setProperty(hmUI.prop.MORE, {
        color:
          ref.isOff && !isSelected
            ? TICKING_COLORS.TEXT_MUTED
            : TICKING_COLORS.TEXT_PRIMARY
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
    logger.info("Destroying Ticking Settings page");
    this.stopBackgroundMonitor();
    haptic.stop();
  }
}));
