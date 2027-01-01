/**
 * Unified Settings Screen controller for Zepp OS 3.0.
 * Hosts Main Settings, Ticking Interval selection, and AMOLED Theme Color selection
 * inside one page with lazily built VIEW_CONTAINER sub-views for instant (~0 ms) switching.
 */
import * as hmUI from "@zos/ui";
import { back } from "@zos/router";
import { setScrollLock } from "@zos/page";
import {
  onGesture,
  offGesture,
  GESTURE_RIGHT,
  onKey,
  offKey,
  KEY_BACK,
  KEY_EVENT_CLICK
} from "@zos/interaction";
import { getText } from "@zos/i18n";

import { wrapPageLifecycle } from "../../../services/safeLifecycle.js";
import { getServices } from "../../../services/runtime.js";
import { setPendingRouteParams } from "../../../services/appState.js";

import { SettingsScreenLogic } from "./index.class.js";
import {
  SCREEN_SIZE,
  SETTINGS_COLORS,
  SETTINGS_LAYOUT,
  TITLE_ALIGN,
  getMainSettingsContentHeight
} from "./index.style.js";
import { TickingSettingsLogic } from "../settings-ticking/index.class.js";
import {
  TICKING_COLORS,
  TICKING_LAYOUT,
  getTickingContentHeight
} from "../settings-ticking/index.style.js";
import { ThemeSettingsLogic } from "../settings-theme/index.class.js";
import {
  THEME_COLORS,
  THEME_LAYOUT,
  getThemeContentHeight
} from "../settings-theme/index.style.js";
import { isLightColor, dimColor } from "../../../utils/themes.js";

const PAGE_OWNER = "SettingsPage";
const ANIM_INTERVAL_MS = 33;
const TOGGLE_ANIM_LERP = 0.36;
const TOGGLE_ANIM_EPSILON = 0.02;

function disableTouch(widget) {
  if (widget && typeof widget.setEnable === "function") {
    widget.setEnable(false);
  }
}

function setContainerVisible(container, visible) {
  if (!container) return;
  container.setProperty(hmUI.prop.VISIBLE, visible);
  if (typeof container.setEnable === "function") {
    container.setEnable(visible);
  }
}

Page(wrapPageLifecycle("SettingsPage", {
  state: {
    services: null,
    logic: null,
    tickingLogic: null,
    themeLogic: null,

    // Main view widgets
    mainContainer: null,
    mainTitle: null,
    toggleRows: null,
    tickingBorder: null,
    tickingValueText: null,
    tickingRowY: SETTINGS_LAYOUT.LIST_START_Y + SETTINGS_LAYOUT.ROW_STRIDE * 2,
    themeSwatch: null,
    mainThemeDirty: false,
    tickingThemeDirty: false,

    // Lazily created Ticking sub-view
    tickingContainer: null,
    tickingTitle: null,
    tickingRowRefs: null,
    tickingSelectedBorder: null,
    tickingCheckIcon: null,
    selectedTickingValue: null,

    // Lazily created Theme sub-view
    themeContainer: null,
    themeTitle: null,
    themeRowRefs: null,
    themeSelectedBorder: null,
    themeCheckIcon: null,
    selectedThemeId: null,

    gestureActive: false,
    keyActive: false,
    animTimer: null,
    monitorTimer: null,
    navigating: false
  },

  onInit() {
    this.state.services = getServices();
    this.state.mainContainer = null;
    this.state.toggleRows = {};
    this.state.mainThemeDirty = false;
    this.state.tickingThemeDirty = false;
    this.state.tickingContainer = null;
    this.state.tickingRowRefs = null;
    this.state.themeContainer = null;
    this.state.themeRowRefs = null;
    this.state.gestureActive = false;
    this.state.keyActive = false;
    this.state.animTimer = null;
    this.state.monitorTimer = null;
    this.state.navigating = false;
  },

  build() {
    const { storage, display } = this.state.services;
    const settings = storage.loadSettings();
    this.state.logic = new SettingsScreenLogic({ settings });

    display.applyKeepScreenOn(this.state.logic.keepOtherScreensOn);

    try {
      setScrollLock({ lock: true });
    } catch {
      // ignore
    }

    this.buildMainView();
    this.renderBackButton();
    this.bindBackHandlers();
    this.scheduleBackgroundMonitor();
  },

  buildMainView() {
    const activeTheme = this.state.logic.selectedTheme;
    const totalH = getMainSettingsContentHeight(4);
    const container = hmUI.createWidget(hmUI.widget.VIEW_CONTAINER, {
      x: 0,
      y: 0,
      w: SCREEN_SIZE,
      h: SETTINGS_LAYOUT.LIST_CONTAINER_H,
      scroll_enable: 1,
      z_index: 0,
      modal: 0
    });
    this.state.mainContainer = container;

    // Tiny 1x1 bottom spacer defines scroll height without full-height overdraw
    const spacer = container.createWidget(hmUI.widget.FILL_RECT, {
      x: 0,
      y: totalH - 1,
      w: 1,
      h: 1,
      color: SETTINGS_COLORS.BG
    });
    disableTouch(spacer);

    // Header title
    this.state.mainTitle = container.createWidget(hmUI.widget.TEXT, {
      x: SETTINGS_LAYOUT.TITLE_X,
      y: SETTINGS_LAYOUT.TITLE_Y,
      w: SETTINGS_LAYOUT.TITLE_W,
      h: SETTINGS_LAYOUT.TITLE_H,
      text: getText("settings_title"),
      color: activeTheme.hex,
      text_size: SETTINGS_LAYOUT.TITLE_SIZE,
      ...TITLE_ALIGN
    });
    disableTouch(this.state.mainTitle);

    this.renderKeepScreenToggleRow(container, {
      key: "timer",
      rowY: SETTINGS_LAYOUT.LIST_START_Y,
      titleKey: "opt_keep_screen_on",
      subtitleKey: "opt_keep_screen_on_sub",
      enabled: this.state.logic.keepScreenOn,
      onToggle: () => {
        const { storage, haptic } = this.state.services;
        haptic.toggle(PAGE_OWNER);
        const nextVal = this.state.logic.toggleKeepScreenOn();
        storage.setKeepScreenOn(nextVal, { defer: true });
        this.syncToggleRow("timer");
        this.ensureAnimLoop();
      }
    });

    this.renderKeepScreenToggleRow(container, {
      key: "other",
      rowY: SETTINGS_LAYOUT.LIST_START_Y + SETTINGS_LAYOUT.ROW_STRIDE,
      titleKey: "opt_keep_other_screens_on",
      subtitleKey: "opt_keep_screen_on_sub",
      enabled: this.state.logic.keepOtherScreensOn,
      onToggle: () => {
        const { storage, haptic, display } = this.state.services;
        haptic.toggle(PAGE_OWNER);
        const nextVal = this.state.logic.toggleKeepOtherScreensOn();
        storage.setKeepOtherScreensOn(nextVal, { defer: true });
        display.applyKeepScreenOn(nextVal);
        this.syncToggleRow("other");
        this.ensureAnimLoop();
      }
    });

    this.renderTickingRow(container, SETTINGS_LAYOUT.LIST_START_Y + SETTINGS_LAYOUT.ROW_STRIDE * 2);
    this.renderThemeRow(container, SETTINGS_LAYOUT.LIST_START_Y + SETTINGS_LAYOUT.ROW_STRIDE * 3);
  },

  renderKeepScreenToggleRow(container, { key, rowY, titleKey, subtitleKey, enabled, onToggle }) {
    const x = SETTINGS_LAYOUT.ROW_X;
    const w = SETTINGS_LAYOUT.ROW_W;
    const h = SETTINGS_LAYOUT.ROW_H;
    const r = SETTINGS_LAYOUT.ROW_RADIUS;
    const accentHex = this.state.logic.selectedTheme.hex;

    container.createWidget(hmUI.widget.BUTTON, {
      x,
      y: rowY,
      w,
      h,
      radius: r,
      normal_color: SETTINGS_COLORS.ROW_BG,
      press_color: SETTINGS_COLORS.ROW_PRESS,
      click_func: () => {
        if (this.state.navigating || this.state.logic.activeView !== "main") return;
        onToggle();
      }
    });

    const border = container.createWidget(hmUI.widget.STROKE_RECT, {
      x,
      y: rowY,
      w,
      h,
      radius: r,
      line_width: enabled ? 2 : 1,
      color: enabled ? dimColor(accentHex, 0.7) : SETTINGS_COLORS.ROW_BORDER_IDLE
    });
    disableTouch(border);

    const icon = container.createWidget(hmUI.widget.IMG, {
      x: x + SETTINGS_LAYOUT.ICON_OFFSET_X,
      y: rowY + Math.floor((h - SETTINGS_LAYOUT.ICON_SIZE) / 2),
      src: "image/ic_screen_on.png"
    });
    disableTouch(icon);

    const title = container.createWidget(hmUI.widget.TEXT, {
      x: x + SETTINGS_LAYOUT.TOGGLE_LABEL_OFFSET_X,
      y: rowY + SETTINGS_LAYOUT.TOGGLE_TITLE_OFFSET_Y,
      w: SETTINGS_LAYOUT.TOGGLE_LABEL_W,
      h: SETTINGS_LAYOUT.TOGGLE_TITLE_H,
      text: getText(titleKey),
      color: SETTINGS_COLORS.TEXT_PRIMARY,
      text_size: SETTINGS_LAYOUT.TOGGLE_TITLE_SIZE,
      align_h: hmUI.align.LEFT,
      align_v: hmUI.align.CENTER_V
    });
    disableTouch(title);

    const subtitle = container.createWidget(hmUI.widget.TEXT, {
      x: x + SETTINGS_LAYOUT.TOGGLE_LABEL_OFFSET_X,
      y: rowY + SETTINGS_LAYOUT.TOGGLE_SUB_OFFSET_Y,
      w: SETTINGS_LAYOUT.TOGGLE_LABEL_W,
      h: SETTINGS_LAYOUT.TOGGLE_SUB_H,
      text: getText(subtitleKey),
      color: SETTINGS_COLORS.TEXT_MUTED,
      text_size: SETTINGS_LAYOUT.TOGGLE_SUB_SIZE,
      align_h: hmUI.align.LEFT,
      align_v: hmUI.align.CENTER_V
    });
    disableTouch(subtitle);

    const trackY = rowY + Math.floor((h - SETTINGS_LAYOUT.TOGGLE_H) / 2);
    const track = container.createWidget(hmUI.widget.FILL_RECT, {
      x: SETTINGS_LAYOUT.TOGGLE_X,
      y: trackY,
      w: SETTINGS_LAYOUT.TOGGLE_W,
      h: SETTINGS_LAYOUT.TOGGLE_H,
      radius: SETTINGS_LAYOUT.TOGGLE_RADIUS,
      color: enabled ? accentHex : SETTINGS_COLORS.TOGGLE_OFF
    });
    disableTouch(track);

    const knobSize = SETTINGS_LAYOUT.TOGGLE_KNOB_SIZE;
    const offX = SETTINGS_LAYOUT.TOGGLE_X + SETTINGS_LAYOUT.TOGGLE_KNOB_PAD;
    const onX =
      SETTINGS_LAYOUT.TOGGLE_X +
      SETTINGS_LAYOUT.TOGGLE_W -
      knobSize -
      SETTINGS_LAYOUT.TOGGLE_KNOB_PAD;
    const knobX = enabled ? onX : offX;
    const knobColor =
      enabled && isLightColor(accentHex)
        ? SETTINGS_COLORS.TEXT_DARK
        : SETTINGS_COLORS.TEXT_PRIMARY;
    const knob = container.createWidget(hmUI.widget.FILL_RECT, {
      x: knobX,
      y: trackY + SETTINGS_LAYOUT.TOGGLE_KNOB_PAD,
      w: knobSize,
      h: knobSize,
      radius: Math.floor(knobSize / 2),
      color: knobColor
    });
    disableTouch(knob);

    this.state.toggleRows[key] = {
      key,
      rowY,
      border,
      track,
      knob,
      progress: enabled ? 1 : 0,
      lastKnobX: knobX,
      lastKnobColor: knobColor
    };
  },

  formatTickingSummaryText(tickSummary) {
    if (tickSummary.isAdaptive) return getText("opt_ticking_adaptive");
    if (tickSummary.valueText) return tickSummary.valueText;
    return getText("opt_off");
  },

  renderTickingRow(container, rowY) {
    this.state.tickingRowY = rowY;
    const x = SETTINGS_LAYOUT.ROW_X;
    const w = SETTINGS_LAYOUT.ROW_W;
    const h = SETTINGS_LAYOUT.ROW_H;
    const r = SETTINGS_LAYOUT.ROW_RADIUS;
    const accentHex = this.state.logic.selectedTheme.hex;
    const tickSummary = this.state.logic.getTickingSummary();

    container.createWidget(hmUI.widget.BUTTON, {
      x,
      y: rowY,
      w,
      h,
      radius: r,
      normal_color: SETTINGS_COLORS.ROW_BG,
      press_color: SETTINGS_COLORS.ROW_PRESS,
      click_func: () => {
        if (this.state.navigating || this.state.logic.activeView !== "main") return;
        this.state.services.haptic.tap(PAGE_OWNER);
        this.openSubView("ticking");
      }
    });

    this.state.tickingBorder = container.createWidget(hmUI.widget.STROKE_RECT, {
      x,
      y: rowY,
      w,
      h,
      radius: r,
      line_width: tickSummary.enabled ? 2 : 1,
      color: tickSummary.enabled ? dimColor(accentHex, 0.7) : SETTINGS_COLORS.ROW_BORDER_IDLE
    });
    disableTouch(this.state.tickingBorder);

    const icon = container.createWidget(hmUI.widget.IMG, {
      x: x + SETTINGS_LAYOUT.ICON_OFFSET_X,
      y: rowY + Math.floor((h - SETTINGS_LAYOUT.ICON_SIZE) / 2),
      src: "image/ic_ticking.png"
    });
    disableTouch(icon);

    const label = container.createWidget(hmUI.widget.TEXT, {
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

    this.state.tickingValueText = container.createWidget(hmUI.widget.TEXT, {
      x: x + SETTINGS_LAYOUT.VALUE_OFFSET_X,
      y: rowY,
      w: SETTINGS_LAYOUT.VALUE_W,
      h,
      text: this.formatTickingSummaryText(tickSummary),
      color: tickSummary.enabled ? accentHex : SETTINGS_COLORS.TEXT_MUTED,
      text_size: SETTINGS_LAYOUT.VALUE_SIZE,
      align_h: hmUI.align.RIGHT,
      align_v: hmUI.align.CENTER_V
    });
    disableTouch(this.state.tickingValueText);

    const chevron = container.createWidget(hmUI.widget.TEXT, {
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

  renderThemeRow(container, rowY) {
    const x = SETTINGS_LAYOUT.ROW_X;
    const w = SETTINGS_LAYOUT.ROW_W;
    const h = SETTINGS_LAYOUT.ROW_H;
    const r = SETTINGS_LAYOUT.ROW_RADIUS;
    const activeTheme = this.state.logic.selectedTheme;

    container.createWidget(hmUI.widget.BUTTON, {
      x,
      y: rowY,
      w,
      h,
      radius: r,
      normal_color: SETTINGS_COLORS.ROW_BG,
      press_color: SETTINGS_COLORS.ROW_PRESS,
      click_func: () => {
        if (this.state.navigating || this.state.logic.activeView !== "main") return;
        this.state.services.haptic.tap(PAGE_OWNER);
        this.openSubView("theme");
      }
    });

    const border = container.createWidget(hmUI.widget.STROKE_RECT, {
      x,
      y: rowY,
      w,
      h,
      radius: r,
      line_width: 1,
      color: SETTINGS_COLORS.ROW_BORDER_IDLE
    });
    disableTouch(border);

    this.state.themeSwatch = container.createWidget(hmUI.widget.CIRCLE, {
      center_x: x + SETTINGS_LAYOUT.ICON_OFFSET_X + SETTINGS_LAYOUT.SWATCH_RADIUS,
      center_y: rowY + Math.floor(h / 2),
      radius: SETTINGS_LAYOUT.SWATCH_RADIUS,
      color: activeTheme.hex
    });
    disableTouch(this.state.themeSwatch);

    const label = container.createWidget(hmUI.widget.TEXT, {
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

    const chevron = container.createWidget(hmUI.widget.TEXT, {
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

  buildTickingSubView() {
    if (this.state.tickingContainer) return;

    const accentHex = this.state.logic.selectedTheme.hex;
    this.state.tickingLogic = new TickingSettingsLogic({
      tickIntervalSec: this.state.logic.tickIntervalSec
    });
    const rows = this.state.tickingLogic.getIntervalRows();
    const totalH = getTickingContentHeight(rows.length);

    const container = hmUI.createWidget(hmUI.widget.VIEW_CONTAINER, {
      x: 0,
      y: 0,
      w: SCREEN_SIZE,
      h: TICKING_LAYOUT.LIST_CONTAINER_H,
      scroll_enable: 1,
      z_index: 1,
      modal: 0
    });
    this.state.tickingContainer = container;

    // Tiny 1x1 bottom spacer defines scroll height without full-height overdraw
    const spacer = container.createWidget(hmUI.widget.FILL_RECT, {
      x: 0,
      y: totalH - 1,
      w: 1,
      h: 1,
      color: TICKING_COLORS.BG
    });
    disableTouch(spacer);

    this.state.tickingTitle = container.createWidget(hmUI.widget.TEXT, {
      x: TICKING_LAYOUT.TITLE_X,
      y: TICKING_LAYOUT.TITLE_Y,
      w: TICKING_LAYOUT.TITLE_W,
      h: TICKING_LAYOUT.TITLE_H,
      text: getText("settings_ticking_title"),
      color: accentHex,
      text_size: TICKING_LAYOUT.TITLE_SIZE,
      ...TITLE_ALIGN
    });
    disableTouch(this.state.tickingTitle);

    this.state.tickingRowRefs = {};
    this.state.selectedTickingValue = this.state.tickingLogic.tickIntervalSec;
    let selectedRowY = TICKING_LAYOUT.LIST_START_Y;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowY = TICKING_LAYOUT.LIST_START_Y + i * TICKING_LAYOUT.ROW_STRIDE;
      if (row.selected) {
        selectedRowY = rowY;
      }

      container.createWidget(hmUI.widget.BUTTON, {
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

      const labelText = row.isOff
        ? getText("opt_ticking_off")
        : row.isAdaptive
        ? getText("opt_ticking_adaptive")
        : row.label;

      const label = container.createWidget(hmUI.widget.TEXT, {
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

      this.state.tickingRowRefs[String(row.value)] = {
        value: row.value,
        isOff: row.isOff,
        rowY,
        label
      };
    }

    // Single shared selection border & checkmark repositioned on selection
    this.state.tickingSelectedBorder = container.createWidget(hmUI.widget.STROKE_RECT, {
      x: TICKING_LAYOUT.ROW_X,
      y: selectedRowY,
      w: TICKING_LAYOUT.ROW_W,
      h: TICKING_LAYOUT.ROW_H,
      radius: TICKING_LAYOUT.ROW_RADIUS,
      line_width: TICKING_LAYOUT.BORDER_SELECTED_W,
      color: accentHex
    });
    disableTouch(this.state.tickingSelectedBorder);

    this.state.tickingCheckIcon = container.createWidget(hmUI.widget.IMG, {
      x: TICKING_LAYOUT.ROW_X + TICKING_LAYOUT.CHECK_OFFSET_X,
      y: selectedRowY + Math.floor((TICKING_LAYOUT.ROW_H - TICKING_LAYOUT.CHECK_SIZE) / 2),
      src: "image/ic_check_light.png"
    });
    disableTouch(this.state.tickingCheckIcon);
  },

  buildThemeSubView() {
    if (this.state.themeContainer) return;

    const activeTheme = this.state.logic.selectedTheme;
    this.state.themeLogic = new ThemeSettingsLogic({
      selectedThemeId: activeTheme.id
    });
    const rows = this.state.themeLogic.getThemeRows();
    const totalH = getThemeContentHeight(rows.length);

    const container = hmUI.createWidget(hmUI.widget.VIEW_CONTAINER, {
      x: 0,
      y: 0,
      w: SCREEN_SIZE,
      h: THEME_LAYOUT.LIST_CONTAINER_H,
      scroll_enable: 1,
      z_index: 2,
      modal: 0
    });
    this.state.themeContainer = container;

    // Tiny 1x1 bottom spacer defines scroll height without full-height overdraw
    const spacer = container.createWidget(hmUI.widget.FILL_RECT, {
      x: 0,
      y: totalH - 1,
      w: 1,
      h: 1,
      color: THEME_COLORS.BG
    });
    disableTouch(spacer);

    this.state.themeTitle = container.createWidget(hmUI.widget.TEXT, {
      x: THEME_LAYOUT.TITLE_X,
      y: THEME_LAYOUT.TITLE_Y,
      w: THEME_LAYOUT.TITLE_W,
      h: THEME_LAYOUT.TITLE_H,
      text: getText("settings_theme_title"),
      color: activeTheme.hex,
      text_size: THEME_LAYOUT.TITLE_SIZE,
      ...TITLE_ALIGN
    });
    disableTouch(this.state.themeTitle);

    this.state.themeRowRefs = {};
    this.state.selectedThemeId = activeTheme.id;
    let selectedRowY = THEME_LAYOUT.LIST_START_Y;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowY = THEME_LAYOUT.LIST_START_Y + i * THEME_LAYOUT.ROW_STRIDE;
      if (row.selected) {
        selectedRowY = rowY;
      }

      container.createWidget(hmUI.widget.BUTTON, {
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

      const swatch = container.createWidget(hmUI.widget.CIRCLE, {
        center_x: THEME_LAYOUT.ROW_X + THEME_LAYOUT.SWATCH_OFFSET_X + THEME_LAYOUT.SWATCH_RADIUS,
        center_y: rowY + Math.floor(THEME_LAYOUT.ROW_H / 2),
        radius: THEME_LAYOUT.SWATCH_RADIUS,
        color: row.hex
      });
      disableTouch(swatch);

      const label = container.createWidget(hmUI.widget.TEXT, {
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

      this.state.themeRowRefs[row.id] = {
        hex: row.hex,
        rowY
      };
    }

    // Single shared selection border & checkmark repositioned on selection
    this.state.themeSelectedBorder = container.createWidget(hmUI.widget.STROKE_RECT, {
      x: THEME_LAYOUT.ROW_X,
      y: selectedRowY,
      w: THEME_LAYOUT.ROW_W,
      h: THEME_LAYOUT.ROW_H,
      radius: THEME_LAYOUT.ROW_RADIUS,
      line_width: THEME_LAYOUT.BORDER_SELECTED_W,
      color: activeTheme.hex
    });
    disableTouch(this.state.themeSelectedBorder);

    this.state.themeCheckIcon = container.createWidget(hmUI.widget.IMG, {
      x: THEME_LAYOUT.ROW_X + THEME_LAYOUT.CHECK_OFFSET_X,
      y: selectedRowY + Math.floor((THEME_LAYOUT.ROW_H - THEME_LAYOUT.CHECK_SIZE) / 2),
      src: "image/ic_check_light.png"
    });
    disableTouch(this.state.themeCheckIcon);
  },

  openSubView(view) {
    this.stopAnimLoop();
    this.snapToggleAnimations();
    this.state.logic.openView(view);
    setContainerVisible(this.state.mainContainer, false);

    if (view === "ticking") {
      this.buildTickingSubView();
      if (this.state.tickingThemeDirty) {
        this.state.tickingThemeDirty = false;
        this.syncTickingThemeVisuals();
      }
      setContainerVisible(this.state.themeContainer, false);
      setContainerVisible(this.state.tickingContainer, true);
    } else if (view === "theme") {
      this.buildThemeSubView();
      setContainerVisible(this.state.tickingContainer, false);
      setContainerVisible(this.state.themeContainer, true);
    }
  },

  showMainView() {
    this.state.logic.openView("main");
    if (this.state.mainThemeDirty) {
      this.state.mainThemeDirty = false;
      this.syncMainThemeVisuals();
    }
    setContainerVisible(this.state.tickingContainer, false);
    setContainerVisible(this.state.themeContainer, false);
    setContainerVisible(this.state.mainContainer, true);
  },

  handleSelectInterval(intervalSec) {
    if (
      this.state.navigating ||
      this.state.logic.activeView !== "ticking" ||
      intervalSec === this.state.selectedTickingValue
    ) {
      return;
    }
    const { storage, haptic } = this.state.services;
    haptic.toggle(PAGE_OWNER);

    const prevVal = this.state.selectedTickingValue;
    const chosen = this.state.tickingLogic.selectInterval(intervalSec);
    this.state.selectedTickingValue = chosen;
    this.state.logic.setTickIntervalSec(chosen);
    storage.setTickIntervalSec(chosen, { defer: true });

    const prevRef = prevVal !== null ? this.state.tickingRowRefs[String(prevVal)] : null;
    if (prevRef && prevRef.isOff) {
      prevRef.label.setProperty(hmUI.prop.MORE, {
        color: TICKING_COLORS.TEXT_MUTED
      });
    }

    const nextRef = this.state.tickingRowRefs[String(chosen)];
    if (nextRef) {
      if (nextRef.isOff) {
        nextRef.label.setProperty(hmUI.prop.MORE, {
          color: TICKING_COLORS.TEXT_PRIMARY
        });
      }
      this.state.tickingSelectedBorder.setProperty(hmUI.prop.MORE, {
        x: TICKING_LAYOUT.ROW_X,
        y: nextRef.rowY,
        w: TICKING_LAYOUT.ROW_W,
        h: TICKING_LAYOUT.ROW_H,
        radius: TICKING_LAYOUT.ROW_RADIUS,
        line_width: TICKING_LAYOUT.BORDER_SELECTED_W,
        color: this.state.logic.selectedTheme.hex
      });
      this.state.tickingCheckIcon.setProperty(hmUI.prop.MORE, {
        x: TICKING_LAYOUT.ROW_X + TICKING_LAYOUT.CHECK_OFFSET_X,
        y: nextRef.rowY + Math.floor((TICKING_LAYOUT.ROW_H - TICKING_LAYOUT.CHECK_SIZE) / 2)
      });
    }

    this.syncMainTickingRow();
  },

  handleSelectTheme(themeId) {
    if (
      this.state.navigating ||
      this.state.logic.activeView !== "theme" ||
      themeId === this.state.selectedThemeId
    ) {
      return;
    }
    const { storage, haptic } = this.state.services;
    haptic.toggle(PAGE_OWNER);

    const chosen = this.state.themeLogic.selectTheme(themeId);
    this.state.selectedThemeId = chosen.id;
    this.state.logic.setThemeId(chosen.id);
    storage.setActiveTheme(chosen.id, { defer: true });

    this.state.themeTitle.setProperty(hmUI.prop.MORE, {
      color: chosen.hex
    });

    const nextRef = this.state.themeRowRefs[chosen.id];
    if (nextRef) {
      this.state.themeSelectedBorder.setProperty(hmUI.prop.MORE, {
        x: THEME_LAYOUT.ROW_X,
        y: nextRef.rowY,
        w: THEME_LAYOUT.ROW_W,
        h: THEME_LAYOUT.ROW_H,
        radius: THEME_LAYOUT.ROW_RADIUS,
        line_width: THEME_LAYOUT.BORDER_SELECTED_W,
        color: chosen.hex
      });
      this.state.themeCheckIcon.setProperty(hmUI.prop.MORE, {
        x: THEME_LAYOUT.ROW_X + THEME_LAYOUT.CHECK_OFFSET_X,
        y: nextRef.rowY + Math.floor((THEME_LAYOUT.ROW_H - THEME_LAYOUT.CHECK_SIZE) / 2)
      });
    }

    // Defer syncing hidden Main & Ticking views until user navigates back to them
    this.state.mainThemeDirty = true;
    if (this.state.tickingContainer) {
      this.state.tickingThemeDirty = true;
    }
  },

  syncTickingThemeVisuals() {
    if (!this.state.tickingContainer) return;
    const accentHex = this.state.logic.selectedTheme.hex;
    this.state.tickingTitle.setProperty(hmUI.prop.MORE, { color: accentHex });
    const activeTickRef = this.state.tickingRowRefs[String(this.state.selectedTickingValue)];
    if (activeTickRef) {
      this.state.tickingSelectedBorder.setProperty(hmUI.prop.MORE, {
        x: TICKING_LAYOUT.ROW_X,
        y: activeTickRef.rowY,
        w: TICKING_LAYOUT.ROW_W,
        h: TICKING_LAYOUT.ROW_H,
        radius: TICKING_LAYOUT.ROW_RADIUS,
        line_width: TICKING_LAYOUT.BORDER_SELECTED_W,
        color: accentHex
      });
    }
  },

  syncMainTickingRow() {
    const accentHex = this.state.logic.selectedTheme.hex;
    const tickSummary = this.state.logic.getTickingSummary();
    this.state.tickingBorder.setProperty(hmUI.prop.MORE, {
      x: SETTINGS_LAYOUT.ROW_X,
      y: this.state.tickingRowY,
      w: SETTINGS_LAYOUT.ROW_W,
      h: SETTINGS_LAYOUT.ROW_H,
      radius: SETTINGS_LAYOUT.ROW_RADIUS,
      line_width: tickSummary.enabled ? 2 : 1,
      color: tickSummary.enabled ? dimColor(accentHex, 0.7) : SETTINGS_COLORS.ROW_BORDER_IDLE
    });
    this.state.tickingValueText.setProperty(hmUI.prop.MORE, {
      text: this.formatTickingSummaryText(tickSummary),
      color: tickSummary.enabled ? accentHex : SETTINGS_COLORS.TEXT_MUTED
    });
  },

  syncMainThemeVisuals() {
    const accentHex = this.state.logic.selectedTheme.hex;
    this.state.mainTitle.setProperty(hmUI.prop.MORE, { color: accentHex });
    this.state.themeSwatch.setProperty(hmUI.prop.MORE, { color: accentHex });
    this.syncToggleRow("timer");
    this.syncToggleRow("other");
    this.syncMainTickingRow();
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

  bindBackHandlers() {
    if (!this.state.gestureActive) {
      try {
        onGesture({
          callback: (event) => {
            if (event === GESTURE_RIGHT) {
              return this.handleBackGesture();
            }
            return false;
          }
        });
        this.state.gestureActive = true;
      } catch {
        // ignore
      }
    }

    if (!this.state.keyActive && KEY_BACK !== undefined) {
      try {
        onKey({
          callback: (key, keyEvent) => {
            if (key === KEY_BACK && keyEvent === KEY_EVENT_CLICK) {
              return this.handleBackGesture();
            }
            return false;
          }
        });
        this.state.keyActive = true;
      } catch {
        // ignore
      }
    }
  },

  unbindBackHandlers() {
    if (this.state.gestureActive) {
      try {
        offGesture();
      } catch {
        // ignore
      }
      this.state.gestureActive = false;
    }
    if (this.state.keyActive) {
      try {
        offKey();
      } catch {
        // ignore
      }
      this.state.keyActive = false;
    }
  },

  handleBackGesture() {
    if (this.state.navigating) return true;
    if (this.state.logic && this.state.logic.getBackAction() === "return_main") {
      this.state.services.haptic.tap(PAGE_OWNER);
      this.showMainView();
      return true;
    }
    this.handleBack();
    return true;
  },

  handleBack() {
    if (this.state.navigating) return;
    this.state.services.haptic.tap(PAGE_OWNER);
    if (this.state.logic && this.state.logic.getBackAction() === "return_main") {
      this.showMainView();
      return;
    }
    this.state.navigating = true;
    this.stopAnimLoop();
    this.stopBackgroundMonitor();
    this.unbindBackHandlers();
    back();
  },

  getToggleValue(key) {
    return key === "other"
      ? this.state.logic.keepOtherScreensOn
      : this.state.logic.keepScreenOn;
  },

  syncToggleRow(key) {
    const ref = this.state.toggleRows && this.state.toggleRows[key];
    if (!ref) return;
    const enabled = this.getToggleValue(key);
    const accentHex = this.state.logic.selectedTheme.hex;
    const rowY = ref.rowY;

    ref.border.setProperty(hmUI.prop.MORE, {
      x: SETTINGS_LAYOUT.ROW_X,
      y: rowY,
      w: SETTINGS_LAYOUT.ROW_W,
      h: SETTINGS_LAYOUT.ROW_H,
      radius: SETTINGS_LAYOUT.ROW_RADIUS,
      line_width: enabled ? 2 : 1,
      color: enabled ? dimColor(accentHex, 0.7) : SETTINGS_COLORS.ROW_BORDER_IDLE
    });

    const trackY = rowY + Math.floor((SETTINGS_LAYOUT.ROW_H - SETTINGS_LAYOUT.TOGGLE_H) / 2);

    ref.track.setProperty(hmUI.prop.MORE, {
      x: SETTINGS_LAYOUT.TOGGLE_X,
      y: trackY,
      w: SETTINGS_LAYOUT.TOGGLE_W,
      h: SETTINGS_LAYOUT.TOGGLE_H,
      radius: SETTINGS_LAYOUT.TOGGLE_RADIUS,
      color: enabled ? accentHex : SETTINGS_COLORS.TOGGLE_OFF
    });

    this.syncToggleKnob(key);
  },

  syncToggleKnob(key) {
    const ref = this.state.toggleRows && this.state.toggleRows[key];
    if (!ref) return;
    const enabled = this.getToggleValue(key);
    const accentHex = this.state.logic.selectedTheme.hex;
    const trackY =
      ref.rowY + Math.floor((SETTINGS_LAYOUT.ROW_H - SETTINGS_LAYOUT.TOGGLE_H) / 2);
    const knobSize = SETTINGS_LAYOUT.TOGGLE_KNOB_SIZE;
    const offX = SETTINGS_LAYOUT.TOGGLE_X + SETTINGS_LAYOUT.TOGGLE_KNOB_PAD;
    const onX =
      SETTINGS_LAYOUT.TOGGLE_X +
      SETTINGS_LAYOUT.TOGGLE_W -
      knobSize -
      SETTINGS_LAYOUT.TOGGLE_KNOB_PAD;
    const knobX = Math.round(offX + (onX - offX) * ref.progress);
    const knobColor =
      enabled && isLightColor(accentHex)
        ? SETTINGS_COLORS.TEXT_DARK
        : SETTINGS_COLORS.TEXT_PRIMARY;
    if (knobX === ref.lastKnobX && knobColor === ref.lastKnobColor) {
      return;
    }
    ref.lastKnobX = knobX;
    ref.lastKnobColor = knobColor;

    ref.knob.setProperty(hmUI.prop.MORE, {
      x: knobX,
      y: trackY + SETTINGS_LAYOUT.TOGGLE_KNOB_PAD,
      w: knobSize,
      h: knobSize,
      radius: Math.floor(knobSize / 2),
      color: knobColor
    });
  },

  snapToggleAnimations() {
    if (!this.state.logic || !this.state.toggleRows) return;
    const keys = ["timer", "other"];
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const ref = this.state.toggleRows[key];
      if (!ref) continue;
      ref.progress = this.getToggleValue(key) ? 1 : 0;
      this.syncToggleKnob(key);
    }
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
    if (this.state.navigating || !this.state.logic || !this.state.toggleRows) {
      this.stopAnimLoop();
      return;
    }
    let anyMoving = false;
    const keys = ["timer", "other"];
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i];
      const ref = this.state.toggleRows[key];
      if (!ref) continue;
      const target = this.getToggleValue(key) ? 1 : 0;
      const diff = target - ref.progress;
      if (Math.abs(diff) > TOGGLE_ANIM_EPSILON) {
        ref.progress += diff * TOGGLE_ANIM_LERP;
        this.syncToggleKnob(key);
        anyMoving = true;
      } else if (ref.progress !== target) {
        ref.progress = target;
        this.syncToggleKnob(key);
      }
    }
    if (!anyMoving) {
      this.stopAnimLoop();
    }
  },

  scheduleBackgroundMonitor() {
    this.stopBackgroundMonitor();
    const { timerManager } = this.state.services;
    const delayMs = timerManager.getNextBackgroundDueDelayMs(Date.now());
    if (delayMs === null) {
      return;
    }
    this.state.monitorTimer = setTimeout(() => {
      this.state.monitorTimer = null;
      if (this.state.navigating) return;
      const finishedId = timerManager.findAndClaimFinishedTimer(Date.now(), null, { deferIo: true });
      if (finishedId) {
        this.state.navigating = true;
        this.stopAnimLoop();
        this.unbindBackHandlers();
        setPendingRouteParams({
          timerId: finishedId,
          triggerFinishAlert: true,
          openTimer: true
        });
        back();
      } else {
        this.scheduleBackgroundMonitor();
      }
    }, Math.max(20, delayMs));
  },

  stopBackgroundMonitor() {
    if (this.state.monitorTimer !== null) {
      clearTimeout(this.state.monitorTimer);
      this.state.monitorTimer = null;
    }
  },

  onDestroy() {
    this.stopAnimLoop();
    this.stopBackgroundMonitor();
    this.unbindBackHandlers();
    try {
      setScrollLock({ lock: false });
    } catch {
      // ignore
    }
    if (this.state.services && this.state.services.haptic) {
      this.state.services.haptic.stop(PAGE_OWNER);
    }
  }
}));
