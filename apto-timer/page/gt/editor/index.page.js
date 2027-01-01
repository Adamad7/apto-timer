/**
 * Add / Edit Timer Screen controller for Zepp OS 3.0.
 * Features:
 *  - Spacious 3 looped columns (HH 0-23, MM 0-59, SS 0-59) centered on screen
 *  - Controlled vertical touch drag & tap stepping + degree-accumulated digital crown scrolling
 *  - Ultra-light, rate-limited scroll haptics on number changes
 *  - Large icon-only Cancel & OK buttons filling the bottom area
 */
import * as hmUI from "@zos/ui";
import { back } from "@zos/router";
import { setScrollLock } from "@zos/page";
import { onDigitalCrown, offDigitalCrown, KEY_HOME } from "@zos/interaction";
import { getText } from "@zos/i18n";

import { wrapPageLifecycle } from "../../../services/safeLifecycle.js";
import { getServices } from "../../../services/runtime.js";
import { px } from "../../../services/px.js";

import {
  TimerEditorLogic,
  TOUCH_DRAG_STEP_Y_PX,
  computeColumnDragSteps
} from "./index.class.js";
import {
  EDITOR_COLORS,
  EDITOR_LAYOUT,
  CENTER_ALIGN
} from "./index.style.js";
import {
  setPendingRouteParams,
  consumePendingRouteParams
} from "../../../services/appState.js";
import { isLightColor, dimColor, getThemeById } from "../../../utils/themes.js";

const PAGE_OWNER = "EditorPage";
const SCALED_TOUCH_DRAG_STEP_Y_PX = px(TOUCH_DRAG_STEP_Y_PX);

function disableTouch(widget) {
  if (widget && typeof widget.setEnable === "function") {
    widget.setEnable(false);
  }
}

Page(wrapPageLifecycle("EditorPage", {
  state: {
    services: null,
    params: {},
    logic: null,
    theme: null,
    colWidgets: [],
    colDisplayBuf: null,
    okBtnEnabled: null,
    okBtnDisabled: null,
    okIcon: null,
    lastCanSave: false,
    widgetListeners: [],
    dragColState: null,
    crownActive: false,
    monitorTimer: null,
    navigating: false
  },

  onInit(rawParams) {
    this.state.services = getServices();
    this.state.params = consumePendingRouteParams(rawParams);
    this.state.colWidgets = [];
    this.state.colDisplayBuf = {};
    this.state.lastCanSave = false;
    this.state.widgetListeners = [];
    this.state.dragColState = null;
    this.state.crownActive = false;
    this.state.monitorTimer = null;
    this.state.navigating = false;
  },

  build() {
    const { storage, timerManager, display } = this.state.services;
    const settings = storage.loadSettings();
    this.state.theme = getThemeById(settings.themeId);
    display.applyKeepScreenOn(settings.keepOtherScreensOn);

    const mode = this.state.params.mode === "edit" ? "edit" : "create";
    const existingTimer =
      mode === "edit" && this.state.params.timerId
        ? timerManager.getTimerById(this.state.params.timerId)
        : null;

    this.state.logic = new TimerEditorLogic({
      mode: existingTimer ? "edit" : "create",
      initialTimer: existingTimer
    });

    // Lock page scroll so vertical column drags work cleanly
    try {
      setScrollLock({ lock: true });
    } catch {
      // ignore
    }

    // Screen title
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

    this.renderTimeColumns();
    this.renderBottomButtons();

    this.bindDigitalCrown();
    this.scheduleBackgroundMonitor();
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

    const accentHex = this.state.theme.hex;
    for (let colIdx = 0; colIdx < 3; colIdx++) {
      const display = this.state.logic.getColumnDisplay(colIdx);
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
        color: display.focused ? EDITOR_COLORS.SURFACE_ACTIVE : EDITOR_COLORS.SURFACE
      });

      const border = hmUI.createWidget(hmUI.widget.STROKE_RECT, {
        x,
        y,
        w,
        h,
        radius: EDITOR_LAYOUT.COL_RADIUS,
        line_width: display.focused ? 3 : 1,
        color: display.focused ? accentHex : EDITOR_COLORS.BORDER_IDLE
      });
      disableTouch(border);

      const prevText = hmUI.createWidget(hmUI.widget.TEXT, {
        x,
        y: y + EDITOR_LAYOUT.PREV_OFFSET_Y,
        w,
        h: EDITOR_LAYOUT.PREV_H,
        text: display.prev,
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
        text: display.current,
        color: display.focused ? EDITOR_COLORS.TEXT_PRIMARY : 0xd0d0d5,
        text_size: EDITOR_LAYOUT.CURR_TEXT_SIZE,
        ...CENTER_ALIGN
      });
      disableTouch(currText);

      const nextText = hmUI.createWidget(hmUI.widget.TEXT, {
        x,
        y: y + EDITOR_LAYOUT.NEXT_OFFSET_Y,
        w,
        h: EDITOR_LAYOUT.NEXT_H,
        text: display.next,
        color: EDITOR_COLORS.TEXT_DIM,
        text_size: EDITOR_LAYOUT.NEXT_TEXT_SIZE,
        ...CENTER_ALIGN
      });
      disableTouch(nextText);

      this.bindColumnTouch(bg, colIdx, y, h);
      this.state.colWidgets.push({
        bg,
        border,
        prevText,
        currText,
        nextText,
        x,
        y,
        w,
        h,
        lastFocused: display.focused,
        lastPrev: display.prev,
        lastCurr: display.current,
        lastNext: display.next
      });
    }
  },

  bindColumnTouch(targetWidget, colIdx, colY, colH) {
    this.addWidgetListener(targetWidget, hmUI.event.CLICK_DOWN, (info) => {
      const prevCol = this.state.logic.activeColumn;
      this.state.logic.selectColumn(colIdx);
      if (prevCol !== colIdx) {
        this.syncColumn(prevCol);
        this.syncColumn(colIdx);
      }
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
        this.state.services.haptic.scrollTick(PAGE_OWNER);
        this.syncColumn(colIdx);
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
        this.state.services.haptic.scrollTick(PAGE_OWNER);
        this.syncColumn(colIdx);
        this.syncOkButton();
      } else if (relY > colH * 0.66) {
        this.state.logic.stepColumn(colIdx, 1);
        this.state.services.haptic.scrollTick(PAGE_OWNER);
        this.syncColumn(colIdx);
        this.syncOkButton();
      } else {
        this.state.logic.selectColumn(colIdx);
        this.state.services.haptic.scrollTick(PAGE_OWNER);
      }
    });
  },

  renderBottomButtons() {
    const y = EDITOR_LAYOUT.BOTTOM_Y;
    const h = EDITOR_LAYOUT.BOTTOM_H;

    // Large Cancel icon-only button filling bottom-left cap
    hmUI.createWidget(hmUI.widget.BUTTON, {
      x: EDITOR_LAYOUT.CANCEL_X,
      y,
      w: EDITOR_LAYOUT.CANCEL_W,
      h,
      radius: EDITOR_LAYOUT.BOTTOM_BTN_RADIUS,
      normal_color: EDITOR_COLORS.BTN_CANCEL,
      press_color: EDITOR_COLORS.BTN_CANCEL_PRESS,
      click_func: () => {
        this.state.services.haptic.tap(PAGE_OWNER);
        this.state.navigating = true;
        back();
      }
    });

    const cancelIcon = hmUI.createWidget(hmUI.widget.IMG, {
      x: EDITOR_LAYOUT.CANCEL_ICON_X,
      y: EDITOR_LAYOUT.BOTTOM_ICON_Y,
      src: "image/ic_close_lg.png"
    });
    disableTouch(cancelIcon);

    // Large OK icon-only button (enabled & disabled variants toggled via prop.VISIBLE for API 3.0 compliance)
    const canSave = this.state.logic.canSave;
    const accentHex = this.state.theme.hex;
    this.state.lastCanSave = canSave;

    this.state.okBtnDisabled = hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: EDITOR_LAYOUT.OK_X,
      y,
      w: EDITOR_LAYOUT.OK_W,
      h,
      radius: EDITOR_LAYOUT.BOTTOM_BTN_RADIUS,
      color: EDITOR_COLORS.BTN_DISABLED
    });
    disableTouch(this.state.okBtnDisabled);
    if (canSave) {
      this.state.okBtnDisabled.setProperty(hmUI.prop.VISIBLE, false);
    }

    this.state.okBtnEnabled = hmUI.createWidget(hmUI.widget.BUTTON, {
      x: EDITOR_LAYOUT.OK_X,
      y,
      w: EDITOR_LAYOUT.OK_W,
      h,
      radius: EDITOR_LAYOUT.BOTTOM_BTN_RADIUS,
      normal_color: accentHex,
      press_color: dimColor(accentHex, 0.72),
      click_func: () => {
        this.handleSave();
      }
    });
    if (!canSave) {
      this.state.okBtnEnabled.setProperty(hmUI.prop.VISIBLE, false);
    }

    this.state.okIcon = hmUI.createWidget(hmUI.widget.IMG, {
      x: EDITOR_LAYOUT.OK_ICON_X,
      y: EDITOR_LAYOUT.BOTTOM_ICON_Y,
      src: !canSave
        ? "image/ic_check_dim_lg.png"
        : isLightColor(accentHex)
        ? "image/ic_check_dark_lg.png"
        : "image/ic_check_light_lg.png"
    });
    disableTouch(this.state.okIcon);
  },

  handleSave() {
    if (!this.state.logic.canSave || this.state.navigating) {
      return;
    }
    const { timerManager, haptic } = this.state.services;
    haptic.tap(PAGE_OWNER);
    const payload = this.state.logic.buildPayload();
    if (this.state.logic.mode === "edit" && this.state.logic.timerId) {
      timerManager.editTimer(this.state.logic.timerId, payload, { deferIo: true });
    } else {
      timerManager.createTimer(payload, Date.now(), { deferIo: true });
    }
    this.state.navigating = true;
    back();
  },

  syncColumn(colIdx) {
    const refs = this.state.colWidgets[colIdx];
    if (!refs) return;
    const accentHex = this.state.theme.hex;
    const display = this.state.logic.getColumnDisplayInto(colIdx, this.state.colDisplayBuf);

    const focusChanged = display.focused !== refs.lastFocused;
    if (focusChanged) {
      refs.lastFocused = display.focused;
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
    }

    if (display.prev !== refs.lastPrev) {
      refs.lastPrev = display.prev;
      refs.prevText.setProperty(hmUI.prop.MORE, { text: display.prev });
    }
    if (display.current !== refs.lastCurr || focusChanged) {
      refs.lastCurr = display.current;
      refs.currText.setProperty(hmUI.prop.MORE, {
        text: display.current,
        color: display.focused ? EDITOR_COLORS.TEXT_PRIMARY : 0xd0d0d5
      });
    }
    if (display.next !== refs.lastNext) {
      refs.lastNext = display.next;
      refs.nextText.setProperty(hmUI.prop.MORE, { text: display.next });
    }
  },

  syncColumns() {
    for (let i = 0; i < 3; i++) {
      this.syncColumn(i);
    }
  },

  syncOkButton() {
    const canSave = this.state.logic.canSave;
    if (canSave === this.state.lastCanSave) {
      return;
    }
    this.state.lastCanSave = canSave;
    const accentHex = this.state.theme.hex;
    this.state.okBtnEnabled.setProperty(hmUI.prop.VISIBLE, canSave);
    this.state.okBtnDisabled.setProperty(hmUI.prop.VISIBLE, !canSave);
    this.state.okIcon.setProperty(hmUI.prop.MORE, {
      x: EDITOR_LAYOUT.OK_ICON_X,
      y: EDITOR_LAYOUT.BOTTOM_ICON_Y,
      src: !canSave
        ? "image/ic_check_dim_lg.png"
        : isLightColor(accentHex)
        ? "image/ic_check_dark_lg.png"
        : "image/ic_check_light_lg.png"
    });
  },

  bindDigitalCrown() {
    try {
      onDigitalCrown({
        callback: (key, degree) => {
          if (KEY_HOME !== undefined && key !== KEY_HOME) return;
          const delta = this.state.logic.processCrownInput(degree, Date.now());
          if (delta === 0) return;
          this.state.services.haptic.scrollTick(PAGE_OWNER);
          this.syncColumn(this.state.logic.activeColumn);
          this.syncOkButton();
        }
      });
      this.state.crownActive = true;
    } catch {
      // ignore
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
    if (this.state.services && this.state.services.haptic) {
      this.state.services.haptic.stop(PAGE_OWNER);
    }
  }
}));
