/**
 * Main Settings Screen controller for Zepp OS 3.0.
 * Displays 3 global settings buttons:
 *  1. Keep screen on — ON/OFF toggle with smooth animated switch
 *  2. Ticking — opens the ticking interval selection list
 *  3. Theme — opens the AMOLED theme color selection list
 */
import * as hmUI from "@zos/ui";
import { back, push } from "@zos/router";
import { setScrollLock } from "@zos/page";
import { getText } from "@zos/i18n";
import { log as Logger } from "@zos/utils";

import { wrapPageLifecycle } from "../../../services/safeLifecycle.js";

import { SettingsScreenLogic } from "./index.class.js";
import {
  SCREEN_SIZE,
  SETTINGS_COLORS,
  SETTINGS_LAYOUT,
  TITLE_ALIGN
} from "./index.style.js";
import { storage } from "../../../services/storage.js";
import { timerManager } from "../../../services/timerManager.js";
import { haptic } from "../../../services/haptic.js";
import { isLightColor, dimColor } from "../../../utils/themes.js";

const logger = Logger.getLogger("apto-settings-page");

const MONITOR_INTERVAL_MS = 500;
const ANIM_INTERVAL_MS = 33;
const TOGGLE_ANIM_LERP = 0.36;
const TOGGLE_ANIM_EPSILON = 0.02;

function disableTouch(widget) {
  if (widget && typeof widget.setEnable === "function") {
    widget.setEnable(false);
  }
}

Page(wrapPageLifecycle("SettingsPage", {
  state: {
    logic: null,
    keepBorder: null,
    keepToggleTrack: null,
    keepToggleKnob: null,
    keepKnobProgress: 0,
    keepRowY: SETTINGS_LAYOUT.LIST_START_Y,
    animTimer: null,
    monitorTimer: null,
    navigating: false
  },

  onInit() {
    this.state.animTimer = null;
    this.state.monitorTimer = null;
    this.state.navigating = false;
  },

  build() {
    const settings = storage.loadSettings();
    this.state.logic = new SettingsScreenLogic({ settings });
    this.state.keepKnobProgress = this.state.logic.keepScreenOn ? 1 : 0;

    const activeTheme = this.state.logic.selectedTheme;

    try {
      setScrollLock({ lock: true });
    } catch (e) {
      logger.warn("setScrollLock error:", e);
    }

    // Pure black AMOLED background
    hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: 0,
      y: 0,
      w: SCREEN_SIZE,
      h: SCREEN_SIZE,
      color: SETTINGS_COLORS.BG
    });

    // Header title
    const titleWidget = hmUI.createWidget(hmUI.widget.TEXT, {
      x: SETTINGS_LAYOUT.TITLE_X,
      y: SETTINGS_LAYOUT.TITLE_Y,
      w: SETTINGS_LAYOUT.TITLE_W,
      h: SETTINGS_LAYOUT.TITLE_H,
      text: getText("settings_title"),
      color: activeTheme.hex,
      text_size: SETTINGS_LAYOUT.TITLE_SIZE,
      ...TITLE_ALIGN
    });
    disableTouch(titleWidget);

    this.renderKeepScreenOnRow(SETTINGS_LAYOUT.LIST_START_Y);
    this.renderTickingRow(SETTINGS_LAYOUT.LIST_START_Y + SETTINGS_LAYOUT.ROW_STRIDE);
    this.renderThemeRow(SETTINGS_LAYOUT.LIST_START_Y + SETTINGS_LAYOUT.ROW_STRIDE * 2);
    this.renderBackButton();

    this.syncKeepScreenToggle();

    if (timerManager.hasRunningSessions()) {
      this.startBackgroundMonitor();
    }
  },

  renderKeepScreenOnRow(rowY) {
    this.state.keepRowY = rowY;
    const x = SETTINGS_LAYOUT.ROW_X;
    const w = SETTINGS_LAYOUT.ROW_W;
    const h = SETTINGS_LAYOUT.ROW_H;
    const r = SETTINGS_LAYOUT.ROW_RADIUS;

    hmUI.createWidget(hmUI.widget.BUTTON, {
      x,
      y: rowY,
      w,
      h,
      radius: r,
      normal_color: SETTINGS_COLORS.ROW_BG,
      press_color: SETTINGS_COLORS.ROW_PRESS,
      click_func: () => {
        if (this.state.navigating) return;
        haptic.toggle();
        const nextVal = this.state.logic.toggleKeepScreenOn();
        storage.setKeepScreenOn(nextVal);
        this.syncKeepScreenToggle();
        this.ensureAnimLoop();
      }
    });

    this.state.keepBorder = hmUI.createWidget(hmUI.widget.STROKE_RECT, {
      x,
      y: rowY,
      w,
      h,
      radius: r,
      line_width: 1,
      color: SETTINGS_COLORS.ROW_BORDER_IDLE
    });
    disableTouch(this.state.keepBorder);

    const icon = hmUI.createWidget(hmUI.widget.IMG, {
      x: x + SETTINGS_LAYOUT.ICON_OFFSET_X,
      y: rowY + Math.floor((h - SETTINGS_LAYOUT.ICON_SIZE) / 2),
      src: "image/ic_screen_on.png"
    });
    disableTouch(icon);

    const label = hmUI.createWidget(hmUI.widget.TEXT, {
      x: x + SETTINGS_LAYOUT.TOGGLE_LABEL_OFFSET_X,
      y: rowY,
      w: SETTINGS_LAYOUT.TOGGLE_LABEL_W,
      h,
      text: getText("opt_keep_screen_on"),
      color: SETTINGS_COLORS.TEXT_PRIMARY,
      text_size: SETTINGS_LAYOUT.LABEL_SIZE,
      align_h: hmUI.align.LEFT,
      align_v: hmUI.align.CENTER_V
    });
    disableTouch(label);

    const trackY = rowY + Math.floor((h - SETTINGS_LAYOUT.TOGGLE_H) / 2);
    this.state.keepToggleTrack = hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: SETTINGS_LAYOUT.TOGGLE_X,
      y: trackY,
      w: SETTINGS_LAYOUT.TOGGLE_W,
      h: SETTINGS_LAYOUT.TOGGLE_H,
      radius: SETTINGS_LAYOUT.TOGGLE_RADIUS,
      color: SETTINGS_COLORS.TOGGLE_OFF
    });
    disableTouch(this.state.keepToggleTrack);

    const knobSize = SETTINGS_LAYOUT.TOGGLE_KNOB_SIZE;
    this.state.keepToggleKnob = hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: SETTINGS_LAYOUT.TOGGLE_X + SETTINGS_LAYOUT.TOGGLE_KNOB_PAD,
      y: trackY + SETTINGS_LAYOUT.TOGGLE_KNOB_PAD,
      w: knobSize,
      h: knobSize,
      radius: Math.floor(knobSize / 2),
      color: SETTINGS_COLORS.TEXT_PRIMARY
    });
    disableTouch(this.state.keepToggleKnob);
  },

  renderTickingRow(rowY) {
    const x = SETTINGS_LAYOUT.ROW_X;
    const w = SETTINGS_LAYOUT.ROW_W;
    const h = SETTINGS_LAYOUT.ROW_H;
    const r = SETTINGS_LAYOUT.ROW_RADIUS;
    const accentHex = this.state.logic.selectedTheme.hex;
    const tickSummary = this.state.logic.getTickingSummary();

    hmUI.createWidget(hmUI.widget.BUTTON, {
      x,
      y: rowY,
      w,
      h,
      radius: r,
      normal_color: SETTINGS_COLORS.ROW_BG,
      press_color: SETTINGS_COLORS.ROW_PRESS,
      click_func: () => {
        if (this.state.navigating) return;
        haptic.tap();
        this.state.navigating = true;
        this.stopAnimLoop();
        this.stopBackgroundMonitor();
        push({ url: "page/gt/settings-ticking/index.page" });
      }
    });

    const border = hmUI.createWidget(hmUI.widget.STROKE_RECT, {
      x,
      y: rowY,
      w,
      h,
      radius: r,
      line_width: tickSummary.enabled ? 2 : 1,
      color: tickSummary.enabled ? dimColor(accentHex, 0.7) : SETTINGS_COLORS.ROW_BORDER_IDLE
    });
    disableTouch(border);

    const icon = hmUI.createWidget(hmUI.widget.IMG, {
      x: x + SETTINGS_LAYOUT.ICON_OFFSET_X,
      y: rowY + Math.floor((h - SETTINGS_LAYOUT.ICON_SIZE) / 2),
      src: "image/ic_ticking.png"
    });
    disableTouch(icon);

    const label = hmUI.createWidget(hmUI.widget.TEXT, {
      x: x + SETTINGS_LAYOUT.NAV_LABEL_OFFSET_X,
      y: rowY,
      w: SETTINGS_LAYOUT.NAV_LABEL_W,
      h,
      text: getText("opt_ticking"),
      color: SETTINGS_COLORS.TEXT_PRIMARY,
      text_size: SETTINGS_LAYOUT.LABEL_SIZE,
      align_h: hmUI.align.LEFT,
      align_v: hmUI.align.CENTER_V
    });
    disableTouch(label);

    const tickingLabel = tickSummary.isAdaptive
      ? getText("opt_ticking_adaptive")
      : tickSummary.valueText
      ? tickSummary.valueText
      : getText("opt_off");

    const valueText = hmUI.createWidget(hmUI.widget.TEXT, {
      x: x + SETTINGS_LAYOUT.VALUE_OFFSET_X,
      y: rowY,
      w: SETTINGS_LAYOUT.VALUE_W,
      h,
      text: tickingLabel,
      color: tickSummary.enabled ? accentHex : SETTINGS_COLORS.TEXT_MUTED,
      text_size: SETTINGS_LAYOUT.VALUE_SIZE,
      align_h: hmUI.align.RIGHT,
      align_v: hmUI.align.CENTER_V
    });
    disableTouch(valueText);

    const chevron = hmUI.createWidget(hmUI.widget.TEXT, {
      x: x + SETTINGS_LAYOUT.CHEVRON_OFFSET_X,
      y: rowY,
      w: SETTINGS_LAYOUT.CHEVRON_W,
      h,
      text: "›",
      color: SETTINGS_COLORS.TEXT_MUTED,
      text_size: SETTINGS_LAYOUT.CHEVRON_SIZE,
      align_h: hmUI.align.CENTER_H,
      align_v: hmUI.align.CENTER_V
    });
    disableTouch(chevron);
  },

  renderThemeRow(rowY) {
    const x = SETTINGS_LAYOUT.ROW_X;
    const w = SETTINGS_LAYOUT.ROW_W;
    const h = SETTINGS_LAYOUT.ROW_H;
    const r = SETTINGS_LAYOUT.ROW_RADIUS;
    const activeTheme = this.state.logic.selectedTheme;

    hmUI.createWidget(hmUI.widget.BUTTON, {
      x,
      y: rowY,
      w,
      h,
      radius: r,
      normal_color: SETTINGS_COLORS.ROW_BG,
      press_color: SETTINGS_COLORS.ROW_PRESS,
      click_func: () => {
        if (this.state.navigating) return;
        haptic.tap();
        this.state.navigating = true;
        this.stopAnimLoop();
        this.stopBackgroundMonitor();
        push({ url: "page/gt/settings-theme/index.page" });
      }
    });

    const border = hmUI.createWidget(hmUI.widget.STROKE_RECT, {
      x,
      y: rowY,
      w,
      h,
      radius: r,
      line_width: 1,
      color: SETTINGS_COLORS.ROW_BORDER_IDLE
    });
    disableTouch(border);

    const swatch = hmUI.createWidget(hmUI.widget.CIRCLE, {
      center_x: x + SETTINGS_LAYOUT.ICON_OFFSET_X + SETTINGS_LAYOUT.SWATCH_RADIUS,
      center_y: rowY + Math.floor(h / 2),
      radius: SETTINGS_LAYOUT.SWATCH_RADIUS,
      color: activeTheme.hex
    });
    disableTouch(swatch);

    const label = hmUI.createWidget(hmUI.widget.TEXT, {
      x: x + SETTINGS_LAYOUT.NAV_LABEL_OFFSET_X,
      y: rowY,
      w: SETTINGS_LAYOUT.THEME_LABEL_W,
      h,
      text: getText("settings_theme"),
      color: SETTINGS_COLORS.TEXT_PRIMARY,
      text_size: SETTINGS_LAYOUT.LABEL_SIZE,
      align_h: hmUI.align.LEFT,
      align_v: hmUI.align.CENTER_V
    });
    disableTouch(label);

    const chevron = hmUI.createWidget(hmUI.widget.TEXT, {
      x: x + SETTINGS_LAYOUT.CHEVRON_OFFSET_X,
      y: rowY,
      w: SETTINGS_LAYOUT.CHEVRON_W,
      h,
      text: "›",
      color: SETTINGS_COLORS.TEXT_MUTED,
      text_size: SETTINGS_LAYOUT.CHEVRON_SIZE,
      align_h: hmUI.align.CENTER_H,
      align_v: hmUI.align.CENTER_V
    });
    disableTouch(chevron);
  },

  renderBackButton() {
    hmUI.createWidget(hmUI.widget.BUTTON, {
      x: SETTINGS_LAYOUT.BACK_BTN_X,
      y: SETTINGS_LAYOUT.BACK_BTN_Y,
      w: SETTINGS_LAYOUT.BACK_BTN_W,
      h: SETTINGS_LAYOUT.BACK_BTN_H,
      radius: 0,
      normal_color: SETTINGS_COLORS.BACK_BTN_BG,
      press_color: SETTINGS_COLORS.BACK_BTN_PRESS,
      click_func: () => {
        this.handleBack();
      }
    });

    const divider = hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: SETTINGS_LAYOUT.BACK_BTN_X,
      y: SETTINGS_LAYOUT.BACK_BTN_Y,
      w: SETTINGS_LAYOUT.BACK_BTN_W,
      h: 1,
      color: SETTINGS_COLORS.BACK_DIVIDER
    });
    disableTouch(divider);

    const backIcon = hmUI.createWidget(hmUI.widget.IMG, {
      x: SETTINGS_LAYOUT.BACK_ICON_X,
      y: SETTINGS_LAYOUT.BACK_ICON_Y,
      src: "image/ic_back_lg.png"
    });
    disableTouch(backIcon);
  },

  handleBack() {
    if (this.state.navigating) return;
    haptic.tap();
    this.state.navigating = true;
    this.stopAnimLoop();
    this.stopBackgroundMonitor();
    back();
  },

  syncKeepScreenToggle() {
    const enabled = this.state.logic.keepScreenOn;
    const accentHex = this.state.logic.selectedTheme.hex;
    const progress = this.state.keepKnobProgress;
    const rowY = this.state.keepRowY;

    this.state.keepBorder.setProperty(hmUI.prop.MORE, {
      x: SETTINGS_LAYOUT.ROW_X,
      y: rowY,
      w: SETTINGS_LAYOUT.ROW_W,
      h: SETTINGS_LAYOUT.ROW_H,
      radius: SETTINGS_LAYOUT.ROW_RADIUS,
      line_width: enabled ? 2 : 1,
      color: enabled ? dimColor(accentHex, 0.7) : SETTINGS_COLORS.ROW_BORDER_IDLE
    });

    const trackY = rowY + Math.floor((SETTINGS_LAYOUT.ROW_H - SETTINGS_LAYOUT.TOGGLE_H) / 2);

    this.state.keepToggleTrack.setProperty(hmUI.prop.MORE, {
      x: SETTINGS_LAYOUT.TOGGLE_X,
      y: trackY,
      w: SETTINGS_LAYOUT.TOGGLE_W,
      h: SETTINGS_LAYOUT.TOGGLE_H,
      radius: SETTINGS_LAYOUT.TOGGLE_RADIUS,
      color: enabled ? accentHex : SETTINGS_COLORS.TOGGLE_OFF
    });

    const knobSize = SETTINGS_LAYOUT.TOGGLE_KNOB_SIZE;
    const offX = SETTINGS_LAYOUT.TOGGLE_X + SETTINGS_LAYOUT.TOGGLE_KNOB_PAD;
    const onX =
      SETTINGS_LAYOUT.TOGGLE_X +
      SETTINGS_LAYOUT.TOGGLE_W -
      knobSize -
      SETTINGS_LAYOUT.TOGGLE_KNOB_PAD;
    const knobX = Math.round(offX + (onX - offX) * progress);

    this.state.keepToggleKnob.setProperty(hmUI.prop.MORE, {
      x: knobX,
      y: trackY + SETTINGS_LAYOUT.TOGGLE_KNOB_PAD,
      w: knobSize,
      h: knobSize,
      radius: Math.floor(knobSize / 2),
      color:
        enabled && isLightColor(accentHex)
          ? SETTINGS_COLORS.TEXT_DARK
          : SETTINGS_COLORS.TEXT_PRIMARY
    });
  },

  ensureAnimLoop() {
    if (this.state.animTimer !== null) return;
    this.state.animTimer = setInterval(() => {
      this.stepToggleAnimation();
    }, ANIM_INTERVAL_MS);
  },

  stopAnimLoop() {
    if (this.state.animTimer !== null) {
      clearInterval(this.state.animTimer);
      this.state.animTimer = null;
    }
  },

  stepToggleAnimation() {
    if (this.state.navigating || !this.state.logic) {
      this.stopAnimLoop();
      return;
    }
    const target = this.state.logic.keepScreenOn ? 1 : 0;
    const diff = target - this.state.keepKnobProgress;
    if (Math.abs(diff) > TOGGLE_ANIM_EPSILON) {
      this.state.keepKnobProgress += diff * TOGGLE_ANIM_LERP;
      this.syncKeepScreenToggle();
    } else {
      this.state.keepKnobProgress = target;
      this.syncKeepScreenToggle();
      this.stopAnimLoop();
    }
  },

  startBackgroundMonitor() {
    this.stopBackgroundMonitor();
    this.state.monitorTimer = setInterval(() => {
      if (this.state.navigating) return;
      const finishedId = timerManager.findAndClaimFinishedTimer(Date.now());
      if (finishedId) {
        this.state.navigating = true;
        this.stopAnimLoop();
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
    logger.info("Destroying Settings page");
    this.stopAnimLoop();
    this.stopBackgroundMonitor();
    try {
      setScrollLock({ lock: false });
    } catch {
      // ignore
    }
    haptic.stop();
  }
}));
