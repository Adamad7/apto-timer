/**
 * Add / Edit Timer Screen controller for Zepp OS 3.0.
 * Features:
 *  - Larger Keep Screen On toggle above the time pickers (FILL_RECT knob & track)
 *  - Larger 3 looped columns (HH 0-23, MM 0-59, SS 0-59) centered dead-on (240, 240)
 *  - Controlled touch drag stepping + degree-accumulated digital crown scrolling
 *  - Ultra-light, throttled scroll haptics with zero queue lag
 *  - Larger Ticking toggle + smooth 30 FPS animated horizontal X-axis interval carousel
 *  - Larger icon-only Cancel & OK buttons filling the entire bottom space
 */
import * as hmUI from "@zos/ui";
import { back, push } from "@zos/router";
import { setScrollLock } from "@zos/page";
import { onDigitalCrown, offDigitalCrown, KEY_HOME } from "@zos/interaction";
import { getText } from "@zos/i18n";
import { log as Logger, px } from "@zos/utils";

import { SafePage } from "../../../services/safeLifecycle.js";

import {
  TimerEditorLogic,
  TOUCH_DRAG_STEP_Y_PX,
  computeColumnDragSteps
} from "./index.class.js";
import {
  SCREEN_SIZE,
  EDITOR_COLORS,
  EDITOR_LAYOUT,
  CENTER_ALIGN
} from "./index.style.js";
import { storage } from "../../../services/storage.js";
import { timerManager } from "../../../services/timerManager.js";
import { haptic } from "../../../services/haptic.js";
import { parseRouteParams } from "../../../services/appState.js";
import { isLightColor, dimColor, blendColors } from "../../../utils/themes.js";

const logger = Logger.getLogger("apto-editor-page");

const MONITOR_INTERVAL_MS = 500;
const ANIM_INTERVAL_MS = 33; // ~30 FPS smooth horizontal carousel & toggle slide
const TOGGLE_ANIM_LERP = 0.36;
const TOGGLE_ANIM_EPSILON = 0.02;
const CAROUSEL_SLOT_COUNT = 4;
const SCALED_TOUCH_DRAG_STEP_Y_PX = px(TOUCH_DRAG_STEP_Y_PX);

function disableTouch(widget) {
  if (widget && typeof widget.setEnable === "function") {
    widget.setEnable(false);
  }
}

SafePage("EditorPage", {
  state: {
    params: {},
    logic: null,
    theme: null,
    colWidgets: [],
    keepBorder: null,
    keepToggleTrack: null,
    keepToggleKnob: null,
    keepKnobProgress: 0,
    tickBorder: null,
    tickToggleTrack: null,
    tickToggleKnob: null,
    tickKnobProgress: 0,
    stripActiveBg: null,
    stripSlotWidgets: [],
    okBtnEnabled: null,
    okBtnDisabled: null,
    okIcon: null,
    widgetListeners: [],
    dragColState: null,
    dragStripState: null,
    crownActive: false,
    animTimer: null,
    monitorTimer: null,
    navigating: false
  },

  onInit(rawParams) {
    this.state.params = parseRouteParams(rawParams);
    this.state.colWidgets = [];
    this.state.stripSlotWidgets = [];
    this.state.widgetListeners = [];
    this.state.dragColState = null;
    this.state.dragStripState = null;
    this.state.crownActive = false;
    this.state.animTimer = null;
    this.state.monitorTimer = null;
    this.state.navigating = false;
  },

  build() {
    this.state.theme = storage.getActiveTheme();

    const mode = this.state.params.mode === "edit" ? "edit" : "create";
    const existingTimer =
      mode === "edit" && this.state.params.timerId
        ? timerManager.getTimerById(this.state.params.timerId)
        : null;

    this.state.logic = new TimerEditorLogic({
      mode: existingTimer ? "edit" : "create",
      initialTimer: existingTimer
    });

    this.state.keepKnobProgress = this.state.logic.keepScreenOn ? 1 : 0;
    this.state.tickKnobProgress = this.state.logic.tickingEnabled ? 1 : 0;

    // Lock page scroll so vertical column drags and horizontal ticking carousel drags work cleanly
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
      color: EDITOR_COLORS.BG
    });

    // Subtle screen title
    const titleWidget = hmUI.createWidget(hmUI.widget.TEXT, {
      x: EDITOR_LAYOUT.TITLE_X,
      y: EDITOR_LAYOUT.TITLE_Y,
      w: EDITOR_LAYOUT.TITLE_W,
      h: EDITOR_LAYOUT.TITLE_H,
      text: getText(
        this.state.logic.mode === "edit" ? "editor_edit_title" : "editor_new_title"
      ),
      color: EDITOR_COLORS.TEXT_MUTED,
      text_size: EDITOR_LAYOUT.TITLE_SIZE,
      ...CENTER_ALIGN
    });
    disableTouch(titleWidget);

    this.renderKeepScreenOnOption();
    this.renderTimeColumns();
    this.renderTickingOption();
    this.renderBottomButtons();
    this.syncAllWidgets();

    this.bindDigitalCrown();
    if (timerManager.hasRunningSessions()) {
      this.startBackgroundMonitor();
    }
  },

  addWidgetListener(widget, eventId, handler) {
    if (!widget || typeof widget.addEventListener !== "function") return;
    widget.addEventListener(eventId, handler);
    this.state.widgetListeners.push({ widget, eventId, handler });
  },

  clearWidgetListeners() {
    for (let i = 0; i < this.state.widgetListeners.length; i++) {
      const { widget, eventId, handler } = this.state.widgetListeners[i];
      try {
        if (widget && typeof widget.removeEventListener === "function") {
          widget.removeEventListener(eventId, handler);
        }
      } catch {
        // ignore already destroyed widget
      }
    }
    this.state.widgetListeners = [];
  },

  renderKeepScreenOnOption() {
    const x = EDITOR_LAYOUT.KEEP_X;
    const y = EDITOR_LAYOUT.KEEP_Y;
    const w = EDITOR_LAYOUT.KEEP_W;
    const h = EDITOR_LAYOUT.KEEP_H;
    const r = EDITOR_LAYOUT.KEEP_RADIUS;

    hmUI.createWidget(hmUI.widget.BUTTON, {
      x,
      y,
      w,
      h,
      radius: r,
      normal_color: EDITOR_COLORS.SURFACE,
      press_color: EDITOR_COLORS.SURFACE_ACTIVE,
      click_func: () => {
        haptic.tap();
        this.state.logic.toggleKeepScreenOn();
        this.syncKeepScreenToggle();
        this.ensureAnimLoop();
      }
    });

    this.state.keepBorder = hmUI.createWidget(hmUI.widget.STROKE_RECT, {
      x,
      y,
      w,
      h,
      radius: r,
      line_width: 1,
      color: EDITOR_COLORS.BORDER_IDLE
    });
    disableTouch(this.state.keepBorder);

    const icon = hmUI.createWidget(hmUI.widget.IMG, {
      x: EDITOR_LAYOUT.KEEP_ICON_X,
      y: y + Math.floor((h - EDITOR_LAYOUT.KEEP_ICON_SIZE) / 2),
      src: "image/ic_screen_on.png"
    });
    disableTouch(icon);

    const label = hmUI.createWidget(hmUI.widget.TEXT, {
      x: EDITOR_LAYOUT.KEEP_LABEL_X,
      y,
      w: EDITOR_LAYOUT.KEEP_LABEL_W,
      h,
      text: getText("opt_keep_screen_on"),
      color: EDITOR_COLORS.TEXT_PRIMARY,
      text_size: EDITOR_LAYOUT.KEEP_LABEL_SIZE,
      align_h: hmUI.align.LEFT,
      align_v: hmUI.align.CENTER_V
    });
    disableTouch(label);

    const trackY = y + Math.floor((h - EDITOR_LAYOUT.KEEP_TOGGLE_H) / 2);
    this.state.keepToggleTrack = hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: EDITOR_LAYOUT.KEEP_TOGGLE_X,
      y: trackY,
      w: EDITOR_LAYOUT.KEEP_TOGGLE_W,
      h: EDITOR_LAYOUT.KEEP_TOGGLE_H,
      radius: EDITOR_LAYOUT.KEEP_TOGGLE_RADIUS,
      color: EDITOR_COLORS.TOGGLE_OFF
    });
    disableTouch(this.state.keepToggleTrack);

    const knobSize = EDITOR_LAYOUT.KEEP_KNOB_SIZE;
    const knobY = trackY + EDITOR_LAYOUT.KEEP_KNOB_PAD;
    this.state.keepToggleKnob = hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: EDITOR_LAYOUT.KEEP_TOGGLE_X + EDITOR_LAYOUT.KEEP_KNOB_PAD,
      y: knobY,
      w: knobSize,
      h: knobSize,
      radius: Math.floor(knobSize / 2),
      color: EDITOR_COLORS.TEXT_PRIMARY
    });
    disableTouch(this.state.keepToggleKnob);
  },

  renderTimeColumns() {
    // Colon separators between HH : MM : SS
    for (let i = 0; i < EDITOR_LAYOUT.COLON_X.length; i++) {
      const colon = hmUI.createWidget(hmUI.widget.TEXT, {
        x: EDITOR_LAYOUT.COLON_X[i],
        y: EDITOR_LAYOUT.PICKER_Y + EDITOR_LAYOUT.CURR_OFFSET_Y,
        w: EDITOR_LAYOUT.COLON_W,
        h: EDITOR_LAYOUT.CURR_H,
        text: ":",
        color: EDITOR_COLORS.TEXT_MUTED,
        text_size: EDITOR_LAYOUT.COLON_TEXT_SIZE,
        ...CENTER_ALIGN
      });
      disableTouch(colon);
    }

    for (let colIdx = 0; colIdx < 3; colIdx++) {
      const x = EDITOR_LAYOUT.COL_X[colIdx];
      const y = EDITOR_LAYOUT.PICKER_Y;
      const w = EDITOR_LAYOUT.COL_W;
      const h = EDITOR_LAYOUT.PICKER_H;

      // Visible rounded column surface receiving touch gestures directly
      const bg = hmUI.createWidget(hmUI.widget.FILL_RECT, {
        x,
        y,
        w,
        h,
        radius: EDITOR_LAYOUT.COL_RADIUS,
        color: EDITOR_COLORS.SURFACE
      });

      const border = hmUI.createWidget(hmUI.widget.STROKE_RECT, {
        x,
        y,
        w,
        h,
        radius: EDITOR_LAYOUT.COL_RADIUS,
        line_width: 2,
        color: EDITOR_COLORS.BORDER_IDLE
      });
      disableTouch(border);

      const prevText = hmUI.createWidget(hmUI.widget.TEXT, {
        x,
        y: y + EDITOR_LAYOUT.PREV_OFFSET_Y,
        w,
        h: EDITOR_LAYOUT.PREV_H,
        text: "00",
        color: EDITOR_COLORS.TEXT_DIM,
        text_size: EDITOR_LAYOUT.PREV_TEXT_SIZE,
        ...CENTER_ALIGN
      });
      disableTouch(prevText);

      const currText = hmUI.createWidget(hmUI.widget.TEXT, {
        x,
        y: y + EDITOR_LAYOUT.CURR_OFFSET_Y,
        w,
        h: EDITOR_LAYOUT.CURR_H,
        text: "00",
        color: EDITOR_COLORS.TEXT_PRIMARY,
        text_size: EDITOR_LAYOUT.CURR_TEXT_SIZE,
        ...CENTER_ALIGN
      });
      disableTouch(currText);

      const nextText = hmUI.createWidget(hmUI.widget.TEXT, {
        x,
        y: y + EDITOR_LAYOUT.NEXT_OFFSET_Y,
        w,
        h: EDITOR_LAYOUT.NEXT_H,
        text: "00",
        color: EDITOR_COLORS.TEXT_DIM,
        text_size: EDITOR_LAYOUT.NEXT_TEXT_SIZE,
        ...CENTER_ALIGN
      });
      disableTouch(nextText);

      this.bindColumnTouch(bg, colIdx, y, h);
      this.state.colWidgets.push({ bg, border, prevText, currText, nextText, x, y, w, h });
    }
  },

  bindColumnTouch(targetWidget, colIdx, colY, colH) {
    this.addWidgetListener(targetWidget, hmUI.event.CLICK_DOWN, (info) => {
      this.state.logic.selectColumn(colIdx);
      this.syncColumns();
      this.state.dragColState = {
        colIdx,
        startY: info.y,
        lastStepY: info.y,
        moved: false
      };
    });

    this.addWidgetListener(targetWidget, hmUI.event.MOVE, (info) => {
      const drag = this.state.dragColState;
      if (!drag || drag.colIdx !== colIdx) return;

      const diff = info.y - drag.lastStepY;
      const { steps, consumedPx } = computeColumnDragSteps(diff, SCALED_TOUCH_DRAG_STEP_Y_PX);
      if (steps !== 0) {
        this.state.logic.stepColumn(colIdx, steps);
        drag.lastStepY += consumedPx;
        drag.moved = true;
        haptic.scrollTick();
        this.syncColumns();
        this.syncOkButton();
      }
    });

    this.addWidgetListener(targetWidget, hmUI.event.CLICK_UP, (info) => {
      const drag = this.state.dragColState;
      this.state.dragColState = null;
      if (!drag || drag.colIdx !== colIdx || drag.moved) return;

      // Tap upper third -> previous value (-1), lower third -> next value (+1)
      const relY = info.y - colY;
      if (relY < colH * 0.34) {
        this.state.logic.stepColumn(colIdx, -1);
        haptic.scrollTick();
      } else if (relY > colH * 0.66) {
        this.state.logic.stepColumn(colIdx, 1);
        haptic.scrollTick();
      } else {
        this.state.logic.selectColumn(colIdx);
        haptic.scrollTick();
      }
      this.syncColumns();
      this.syncOkButton();
    });
  },

  renderTickingOption() {
    const x = EDITOR_LAYOUT.TICK_X;
    const y = EDITOR_LAYOUT.TICK_Y;
    const w = EDITOR_LAYOUT.TICK_W;
    const h = EDITOR_LAYOUT.TICK_H;
    const r = EDITOR_LAYOUT.TICK_RADIUS;

    // Outer rounded Ticking card surface
    const cardBg = hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x,
      y,
      w,
      h,
      radius: r,
      color: EDITOR_COLORS.SURFACE
    });
    disableTouch(cardBg);

    // Left interactive button toggles ticking ON/OFF
    hmUI.createWidget(hmUI.widget.BUTTON, {
      x: EDITOR_LAYOUT.TICK_BTN_X,
      y,
      w: EDITOR_LAYOUT.TICK_BTN_W,
      h,
      radius: r,
      normal_color: EDITOR_COLORS.SURFACE,
      press_color: EDITOR_COLORS.SURFACE_ACTIVE,
      click_func: () => {
        haptic.tap();
        this.state.logic.toggleTicking();
        this.syncTickingSection();
        this.ensureAnimLoop();
      }
    });

    this.state.tickBorder = hmUI.createWidget(hmUI.widget.STROKE_RECT, {
      x,
      y,
      w,
      h,
      radius: r,
      line_width: 1,
      color: EDITOR_COLORS.BORDER_IDLE
    });
    disableTouch(this.state.tickBorder);

    const icon = hmUI.createWidget(hmUI.widget.IMG, {
      x: EDITOR_LAYOUT.TICK_ICON_X,
      y: EDITOR_LAYOUT.TICK_ICON_Y,
      src: "image/ic_ticking_sm.png"
    });
    disableTouch(icon);

    const label = hmUI.createWidget(hmUI.widget.TEXT, {
      x: EDITOR_LAYOUT.TICK_LABEL_X,
      y: EDITOR_LAYOUT.TICK_LABEL_Y,
      w: EDITOR_LAYOUT.TICK_LABEL_W,
      h: EDITOR_LAYOUT.TICK_LABEL_H,
      text: getText("opt_ticking"),
      color: EDITOR_COLORS.TEXT_PRIMARY,
      text_size: EDITOR_LAYOUT.TICK_LABEL_SIZE,
      align_h: hmUI.align.LEFT,
      align_v: hmUI.align.CENTER_V
    });
    disableTouch(label);

    this.state.tickToggleTrack = hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: EDITOR_LAYOUT.TICK_TOGGLE_X,
      y: EDITOR_LAYOUT.TICK_TOGGLE_Y,
      w: EDITOR_LAYOUT.TICK_TOGGLE_W,
      h: EDITOR_LAYOUT.TICK_TOGGLE_H,
      radius: EDITOR_LAYOUT.TICK_TOGGLE_RADIUS,
      color: EDITOR_COLORS.TOGGLE_OFF
    });
    disableTouch(this.state.tickToggleTrack);

    const knobSize = EDITOR_LAYOUT.TICK_KNOB_SIZE;
    this.state.tickToggleKnob = hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: EDITOR_LAYOUT.TICK_TOGGLE_X + EDITOR_LAYOUT.TICK_KNOB_PAD,
      y: EDITOR_LAYOUT.TICK_TOGGLE_Y + EDITOR_LAYOUT.TICK_KNOB_PAD,
      w: knobSize,
      h: knobSize,
      radius: Math.floor(knobSize / 2),
      color: EDITOR_COLORS.TEXT_PRIMARY
    });
    disableTouch(this.state.tickToggleKnob);

    // Right smooth horizontal X-axis interval carousel (1, 5, 10, 15, 30, 60s)
    const sx = EDITOR_LAYOUT.STRIP_X;
    const sy = EDITOR_LAYOUT.STRIP_Y;
    const sw = EDITOR_LAYOUT.STRIP_W;
    const sh = EDITOR_LAYOUT.STRIP_H;

    // Visible recessed carousel trough receiving touch drags & taps directly
    const stripBg = hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: sx,
      y: EDITOR_LAYOUT.STRIP_HIT_Y,
      w: sw,
      h: EDITOR_LAYOUT.STRIP_HIT_H,
      radius: EDITOR_LAYOUT.STRIP_RADIUS,
      color: EDITOR_COLORS.STRIP_BG
    });

    const activeX = EDITOR_LAYOUT.STRIP_CENTER_X - Math.floor(EDITOR_LAYOUT.STRIP_ACTIVE_W / 2);
    const activeY = sy + Math.floor((sh - EDITOR_LAYOUT.STRIP_ACTIVE_H) / 2);
    this.state.stripActiveBg = hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: activeX,
      y: activeY,
      w: EDITOR_LAYOUT.STRIP_ACTIVE_W,
      h: EDITOR_LAYOUT.STRIP_ACTIVE_H,
      radius: EDITOR_LAYOUT.STRIP_ACTIVE_RADIUS,
      color: EDITOR_COLORS.SURFACE_ACTIVE
    });
    disableTouch(this.state.stripActiveBg);

    // 4 reusable text slots for continuous smooth horizontal scrolling
    this.state.stripSlotWidgets = [];
    for (let i = 0; i < CAROUSEL_SLOT_COUNT; i++) {
      const slotText = hmUI.createWidget(hmUI.widget.TEXT, {
        x: sx,
        y: sy,
        w: EDITOR_LAYOUT.STRIP_ITEM_W,
        h: sh,
        text: "",
        color: EDITOR_COLORS.TEXT_DIM,
        text_size: EDITOR_LAYOUT.STRIP_SIDE_TEXT_SIZE,
        ...CENTER_ALIGN
      });
      disableTouch(slotText);
      this.state.stripSlotWidgets.push(slotText);
    }

    this.bindHorizontalStripTouch(stripBg, sx, sw);
  },

  bindHorizontalStripTouch(stripWidget, stripX, stripW) {
    this.addWidgetListener(stripWidget, hmUI.event.CLICK_DOWN, (info) => {
      this.state.dragStripState = {
        startX: info.x,
        lastX: info.x,
        moved: false
      };
    });

    this.addWidgetListener(stripWidget, hmUI.event.MOVE, (info) => {
      const drag = this.state.dragStripState;
      if (!drag) return;

      const dx = info.x - drag.lastX;
      if (dx === 0) return;

      if (Math.abs(info.x - drag.startX) >= EDITOR_LAYOUT.STRIP_DRAG_THRESHOLD) {
        drag.moved = true;
      }

      drag.lastX = info.x;
      const result = this.state.logic.dragTickScroll(dx, EDITOR_LAYOUT.STRIP_ITEM_STRIDE);

      if (result.enabledChanged) {
        this.syncTickToggleVisual();
        this.ensureAnimLoop();
      }
      if (result.changed) {
        haptic.scrollTick();
      }
      this.renderTickCarouselSlots();
    });

    this.addWidgetListener(stripWidget, hmUI.event.CLICK_UP, (info) => {
      const drag = this.state.dragStripState;
      this.state.dragStripState = null;
      if (!drag) return;

      if (drag.moved) {
        this.state.logic.snapTickScroll();
        this.ensureAnimLoop();
        return;
      }

      const relX = info.x - stripX;
      if (relX < stripW * 0.34) {
        this.state.logic.stepTickInterval(-1);
        haptic.scrollTick();
      } else if (relX > stripW * 0.66) {
        this.state.logic.stepTickInterval(1);
        haptic.scrollTick();
      } else if (!this.state.logic.tickingEnabled) {
        this.state.logic.toggleTicking();
        haptic.tap();
      }
      this.syncTickingSection();
      this.ensureAnimLoop();
    });
  },

  renderBottomButtons() {
    const y = EDITOR_LAYOUT.BOTTOM_Y;
    const h = EDITOR_LAYOUT.BOTTOM_H;

    // Larger Cancel icon-only button filling bottom-left cap
    hmUI.createWidget(hmUI.widget.BUTTON, {
      x: EDITOR_LAYOUT.CANCEL_X,
      y,
      w: EDITOR_LAYOUT.CANCEL_W,
      h,
      radius: EDITOR_LAYOUT.BOTTOM_BTN_RADIUS,
      normal_color: EDITOR_COLORS.BTN_CANCEL,
      press_color: EDITOR_COLORS.BTN_CANCEL_PRESS,
      click_func: () => {
        haptic.tap();
        this.state.navigating = true;
        back();
      }
    });

    const cancelIcon = hmUI.createWidget(hmUI.widget.IMG, {
      x: EDITOR_LAYOUT.CANCEL_ICON_X,
      y: EDITOR_LAYOUT.BOTTOM_ICON_Y,
      src: "image/ic_close.png"
    });
    disableTouch(cancelIcon);

    // Larger OK icon-only button (enabled & disabled variants toggled via prop.VISIBLE for API 3.0 compliance)
    this.state.okBtnDisabled = hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: EDITOR_LAYOUT.OK_X,
      y,
      w: EDITOR_LAYOUT.OK_W,
      h,
      radius: EDITOR_LAYOUT.BOTTOM_BTN_RADIUS,
      color: EDITOR_COLORS.BTN_DISABLED
    });
    disableTouch(this.state.okBtnDisabled);

    this.state.okBtnEnabled = hmUI.createWidget(hmUI.widget.BUTTON, {
      x: EDITOR_LAYOUT.OK_X,
      y,
      w: EDITOR_LAYOUT.OK_W,
      h,
      radius: EDITOR_LAYOUT.BOTTOM_BTN_RADIUS,
      normal_color: this.state.theme.hex,
      press_color: dimColor(this.state.theme.hex, 0.72),
      click_func: () => {
        this.handleSave();
      }
    });

    this.state.okIcon = hmUI.createWidget(hmUI.widget.IMG, {
      x: EDITOR_LAYOUT.OK_ICON_X,
      y: EDITOR_LAYOUT.BOTTOM_ICON_Y,
      src: isLightColor(this.state.theme.hex)
        ? "image/ic_check_dark.png"
        : "image/ic_check_light.png"
    });
    disableTouch(this.state.okIcon);
  },

  handleSave() {
    if (!this.state.logic.canSave || this.state.navigating) {
      return;
    }
    haptic.tap();
    const payload = this.state.logic.buildPayload();
    if (this.state.logic.mode === "edit" && this.state.logic.timerId) {
      timerManager.editTimer(this.state.logic.timerId, payload);
    } else {
      timerManager.createTimer(payload, Date.now());
    }
    this.state.navigating = true;
    back();
  },

  syncAllWidgets() {
    this.syncColumns();
    this.syncKeepScreenToggle();
    this.syncTickingSection();
    this.syncOkButton();
  },

  syncColumns() {
    const accentHex = this.state.theme.hex;
    for (let i = 0; i < 3; i++) {
      const display = this.state.logic.getColumnDisplay(i);
      const refs = this.state.colWidgets[i];
      if (!refs) continue;

      refs.bg.setProperty(hmUI.prop.MORE, {
        x: refs.x,
        y: refs.y,
        w: refs.w,
        h: refs.h,
        radius: EDITOR_LAYOUT.COL_RADIUS,
        color: display.focused ? EDITOR_COLORS.SURFACE_ACTIVE : EDITOR_COLORS.SURFACE
      });
      refs.border.setProperty(hmUI.prop.MORE, {
        x: refs.x,
        y: refs.y,
        w: refs.w,
        h: refs.h,
        radius: EDITOR_LAYOUT.COL_RADIUS,
        line_width: display.focused ? 3 : 1,
        color: display.focused ? accentHex : EDITOR_COLORS.BORDER_IDLE
      });
      refs.prevText.setProperty(hmUI.prop.MORE, { text: display.prev });
      refs.currText.setProperty(hmUI.prop.MORE, {
        text: display.current,
        color: display.focused ? EDITOR_COLORS.TEXT_PRIMARY : 0xd0d0d5
      });
      refs.nextText.setProperty(hmUI.prop.MORE, { text: display.next });
    }
  },

  syncKeepScreenToggle() {
    const enabled = this.state.logic.keepScreenOn;
    const accentHex = this.state.theme.hex;
    const progress = this.state.keepKnobProgress;

    this.state.keepBorder.setProperty(hmUI.prop.MORE, {
      x: EDITOR_LAYOUT.KEEP_X,
      y: EDITOR_LAYOUT.KEEP_Y,
      w: EDITOR_LAYOUT.KEEP_W,
      h: EDITOR_LAYOUT.KEEP_H,
      radius: EDITOR_LAYOUT.KEEP_RADIUS,
      line_width: enabled ? 2 : 1,
      color: enabled ? dimColor(accentHex, 0.7) : EDITOR_COLORS.BORDER_IDLE
    });

    const trackY =
      EDITOR_LAYOUT.KEEP_Y +
      Math.floor((EDITOR_LAYOUT.KEEP_H - EDITOR_LAYOUT.KEEP_TOGGLE_H) / 2);

    this.state.keepToggleTrack.setProperty(hmUI.prop.MORE, {
      x: EDITOR_LAYOUT.KEEP_TOGGLE_X,
      y: trackY,
      w: EDITOR_LAYOUT.KEEP_TOGGLE_W,
      h: EDITOR_LAYOUT.KEEP_TOGGLE_H,
      radius: EDITOR_LAYOUT.KEEP_TOGGLE_RADIUS,
      color: enabled ? accentHex : EDITOR_COLORS.TOGGLE_OFF
    });

    const knobSize = EDITOR_LAYOUT.KEEP_KNOB_SIZE;
    const offX = EDITOR_LAYOUT.KEEP_TOGGLE_X + EDITOR_LAYOUT.KEEP_KNOB_PAD;
    const onX =
      EDITOR_LAYOUT.KEEP_TOGGLE_X +
      EDITOR_LAYOUT.KEEP_TOGGLE_W -
      knobSize -
      EDITOR_LAYOUT.KEEP_KNOB_PAD;
    const knobX = Math.round(offX + (onX - offX) * progress);

    this.state.keepToggleKnob.setProperty(hmUI.prop.MORE, {
      x: knobX,
      y: trackY + EDITOR_LAYOUT.KEEP_KNOB_PAD,
      w: knobSize,
      h: knobSize,
      radius: Math.floor(knobSize / 2),
      color: enabled && isLightColor(accentHex) ? EDITOR_COLORS.TEXT_DARK : EDITOR_COLORS.TEXT_PRIMARY
    });
  },

  syncTickToggleVisual() {
    const enabled = this.state.logic.tickingEnabled;
    const accentHex = this.state.theme.hex;
    const progress = this.state.tickKnobProgress;

    this.state.tickBorder.setProperty(hmUI.prop.MORE, {
      x: EDITOR_LAYOUT.TICK_X,
      y: EDITOR_LAYOUT.TICK_Y,
      w: EDITOR_LAYOUT.TICK_W,
      h: EDITOR_LAYOUT.TICK_H,
      radius: EDITOR_LAYOUT.TICK_RADIUS,
      line_width: enabled ? 2 : 1,
      color: enabled ? dimColor(accentHex, 0.7) : EDITOR_COLORS.BORDER_IDLE
    });

    this.state.tickToggleTrack.setProperty(hmUI.prop.MORE, {
      x: EDITOR_LAYOUT.TICK_TOGGLE_X,
      y: EDITOR_LAYOUT.TICK_TOGGLE_Y,
      w: EDITOR_LAYOUT.TICK_TOGGLE_W,
      h: EDITOR_LAYOUT.TICK_TOGGLE_H,
      radius: EDITOR_LAYOUT.TICK_TOGGLE_RADIUS,
      color: enabled ? accentHex : EDITOR_COLORS.TOGGLE_OFF
    });

    const knobSize = EDITOR_LAYOUT.TICK_KNOB_SIZE;
    const offX = EDITOR_LAYOUT.TICK_TOGGLE_X + EDITOR_LAYOUT.TICK_KNOB_PAD;
    const onX =
      EDITOR_LAYOUT.TICK_TOGGLE_X +
      EDITOR_LAYOUT.TICK_TOGGLE_W -
      knobSize -
      EDITOR_LAYOUT.TICK_KNOB_PAD;
    const knobX = Math.round(offX + (onX - offX) * progress);

    this.state.tickToggleKnob.setProperty(hmUI.prop.MORE, {
      x: knobX,
      y: EDITOR_LAYOUT.TICK_TOGGLE_Y + EDITOR_LAYOUT.TICK_KNOB_PAD,
      w: knobSize,
      h: knobSize,
      radius: Math.floor(knobSize / 2),
      color: enabled && isLightColor(accentHex) ? EDITOR_COLORS.TEXT_DARK : EDITOR_COLORS.TEXT_PRIMARY
    });

    const activeX = EDITOR_LAYOUT.STRIP_CENTER_X - Math.floor(EDITOR_LAYOUT.STRIP_ACTIVE_W / 2);
    const activeY =
      EDITOR_LAYOUT.STRIP_Y +
      Math.floor((EDITOR_LAYOUT.STRIP_H - EDITOR_LAYOUT.STRIP_ACTIVE_H) / 2);

    this.state.stripActiveBg.setProperty(hmUI.prop.MORE, {
      x: activeX,
      y: activeY,
      w: EDITOR_LAYOUT.STRIP_ACTIVE_W,
      h: EDITOR_LAYOUT.STRIP_ACTIVE_H,
      radius: EDITOR_LAYOUT.STRIP_ACTIVE_RADIUS,
      color: enabled ? accentHex : EDITOR_COLORS.SURFACE_ACTIVE
    });
  },

  renderTickCarouselSlots() {
    const enabled = this.state.logic.tickingEnabled;
    const accentHex = this.state.theme.hex;
    const slots = this.state.logic.getTickCarouselSlots();

    const activeTextColor = !enabled
      ? EDITOR_COLORS.TEXT_DIM
      : isLightColor(accentHex)
      ? EDITOR_COLORS.TEXT_DARK
      : EDITOR_COLORS.TEXT_PRIMARY;
    const sideTextColor = enabled ? EDITOR_COLORS.TEXT_MUTED : EDITOR_COLORS.TEXT_DIM;

    const minX = EDITOR_LAYOUT.STRIP_X + EDITOR_LAYOUT.STRIP_EDGE_PAD;
    const maxRight = EDITOR_LAYOUT.STRIP_X + EDITOR_LAYOUT.STRIP_W - EDITOR_LAYOUT.STRIP_EDGE_PAD;
    const itemW = EDITOR_LAYOUT.STRIP_ITEM_W;
    const halfItemW = Math.floor(itemW / 2);
    const stride = EDITOR_LAYOUT.STRIP_ITEM_STRIDE;
    const centerX = EDITOR_LAYOUT.STRIP_CENTER_X;
    const stripY = EDITOR_LAYOUT.STRIP_Y;
    const stripH = EDITOR_LAYOUT.STRIP_H;
    const sideSize = EDITOR_LAYOUT.STRIP_SIDE_TEXT_SIZE;
    const activeSize = EDITOR_LAYOUT.STRIP_ACTIVE_TEXT_SIZE;

    for (let i = 0; i < this.state.stripSlotWidgets.length; i++) {
      const widget = this.state.stripSlotWidgets[i];
      const slot = slots[i];
      if (!widget || !slot) continue;

      const x = Math.round(centerX + slot.offset * stride - halfItemW);
      const inBounds = slot.visible && x >= minX && x + itemW <= maxRight;

      if (!inBounds) {
        widget.setProperty(hmUI.prop.VISIBLE, false);
        continue;
      }

      const baseColor = blendColors(sideTextColor, activeTextColor, slot.emphasis);
      const finalColor =
        slot.edgeFade < 1
          ? blendColors(EDITOR_COLORS.STRIP_BG, baseColor, slot.edgeFade)
          : baseColor;
      const textSize = Math.round(sideSize + (activeSize - sideSize) * slot.emphasis);

      widget.setProperty(hmUI.prop.VISIBLE, true);
      widget.setProperty(hmUI.prop.MORE, {
        x,
        y: stripY,
        w: itemW,
        h: stripH,
        text: slot.label,
        color: finalColor,
        text_size: textSize
      });
    }
  },

  syncTickingSection() {
    this.syncTickToggleVisual();
    this.renderTickCarouselSlots();
  },

  syncOkButton() {
    const canSave = this.state.logic.canSave;
    const accentHex = this.state.theme.hex;
    this.state.okBtnEnabled.setProperty(hmUI.prop.VISIBLE, canSave);
    this.state.okBtnDisabled.setProperty(hmUI.prop.VISIBLE, !canSave);
    this.state.okIcon.setProperty(hmUI.prop.MORE, {
      x: EDITOR_LAYOUT.OK_ICON_X,
      y: EDITOR_LAYOUT.BOTTOM_ICON_Y,
      src: !canSave
        ? "image/ic_check_dim.png"
        : isLightColor(accentHex)
        ? "image/ic_check_dark.png"
        : "image/ic_check_light.png"
    });
  },

  ensureAnimLoop() {
    if (this.state.animTimer !== null) return;
    this.state.animTimer = setInterval(() => {
      this.stepAnimations();
    }, ANIM_INTERVAL_MS);
  },

  stopAnimLoop() {
    if (this.state.animTimer !== null) {
      clearInterval(this.state.animTimer);
      this.state.animTimer = null;
    }
  },

  stepAnimations() {
    if (this.state.navigating || !this.state.logic) {
      this.stopAnimLoop();
      return;
    }

    let active = false;

    // 1. Smooth Keep Screen On knob slide
    const keepTarget = this.state.logic.keepScreenOn ? 1 : 0;
    const keepDiff = keepTarget - this.state.keepKnobProgress;
    if (Math.abs(keepDiff) > TOGGLE_ANIM_EPSILON) {
      this.state.keepKnobProgress += keepDiff * TOGGLE_ANIM_LERP;
      this.syncKeepScreenToggle();
      active = true;
    } else if (this.state.keepKnobProgress !== keepTarget) {
      this.state.keepKnobProgress = keepTarget;
      this.syncKeepScreenToggle();
    }

    // 2. Smooth Ticking knob slide
    const tickTarget = this.state.logic.tickingEnabled ? 1 : 0;
    const tickDiff = tickTarget - this.state.tickKnobProgress;
    if (Math.abs(tickDiff) > TOGGLE_ANIM_EPSILON) {
      this.state.tickKnobProgress += tickDiff * TOGGLE_ANIM_LERP;
      this.syncTickToggleVisual();
      active = true;
    } else if (this.state.tickKnobProgress !== tickTarget) {
      this.state.tickKnobProgress = tickTarget;
      this.syncTickToggleVisual();
    }

    // 3. Smooth horizontal interval carousel easing (paused while finger is dragging)
    if (!this.state.dragStripState) {
      const stripAnimating = this.state.logic.advanceTickScrollAnimation();
      this.renderTickCarouselSlots();
      if (stripAnimating) {
        active = true;
      }
    } else {
      active = true;
    }

    if (!active) {
      this.stopAnimLoop();
    }
  },

  bindDigitalCrown() {
    try {
      onDigitalCrown({
        callback: (key, degree) => {
          if (KEY_HOME !== undefined && key !== KEY_HOME) return;
          const delta = this.state.logic.processCrownInput(degree, Date.now());
          if (delta === 0) return;
          haptic.scrollTick();
          this.syncColumns();
          this.syncOkButton();
        }
      });
      this.state.crownActive = true;
    } catch (e) {
      logger.warn("onDigitalCrown unavailable:", e);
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
    logger.info("Destroying Editor page");
    this.stopAnimLoop();
    this.stopBackgroundMonitor();
    this.clearWidgetListeners();
    if (this.state.crownActive) {
      try {
        offDigitalCrown();
      } catch {
        // ignore
      }
      this.state.crownActive = false;
    }
    try {
      setScrollLock({ lock: false });
    } catch {
      // ignore
    }
    haptic.stop();
  }
});
