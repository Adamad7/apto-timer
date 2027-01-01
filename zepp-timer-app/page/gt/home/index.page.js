/**
 * Unified Home (Timer List) & Active Timer Screen controller for Zepp OS 3.0.
 * Hosts both views on a single page so Home <-> Timer transitions avoid router
 * page teardown, .page.bin flash loads, and QuickJS module re-evaluation.
 */
import * as hmUI from "@zos/ui";
import { push, exit } from "@zos/router";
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
import {
  setPendingRouteParams,
  consumePendingRouteParams,
  consumeAppAlarmParam
} from "../../../services/appState.js";

import { HomeScreenLogic } from "./index.class.js";
import {
  SCREEN_SIZE,
  HOME_COLORS,
  HEADER_LAYOUT,
  GRID_LAYOUT,
  EMPTY_STATE_LAYOUT,
  OVERLAY_LAYOUT,
  TEXT_CENTER_ALIGN,
  getCardTextSize,
  getTotalContentHeight
} from "./index.style.js";
import {
  ActiveTimerLogic,
  resolveTimerEntryAction
} from "../timer/index.class.js";
import {
  TIMER_COLORS,
  RING_STYLE,
  TIMER_LAYOUT,
  CENTER_ALIGN,
  getCountdownTextSize
} from "../timer/index.style.js";
import { isLightColor, dimColor, getThemeById } from "../../../utils/themes.js";
import { formatCountdownMs } from "../../../utils/format.js";
import {
  DEFAULT_START_ANGLE,
  DEFAULT_SWEEP_ANGLE,
  calculateCardProgressRect,
  calculateCardProgressRectInto,
  computeAdaptiveFrameIntervalMs,
  computeHomeRefreshIntervalMs,
  computeOverdueNextTickDelayMs,
  toArcEndAngle
} from "../../../utils/timerEngine.js";

const PAGE_OWNER = "HomePage";
const LONG_PRESS_CLICK_GUARD_MS = 450;

const LOOP_START_DELAY_MS = 16;
const RING_MAX_ANGLE = DEFAULT_START_ANGLE + DEFAULT_SWEEP_ANGLE;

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

Page(wrapPageLifecycle("HomePage", {
  state: {
    services: null,
    entryParams: {},
    settings: null,
    theme: null,

    // View mode: "home" | "timer"
    activeView: "home",

    // Home view state
    homeContainer: null,
    homeDirty: false,
    logic: null,
    refreshTimer: null,
    refreshIntervalMs: 0,
    homeBgDueTimer: null,
    cardWidgets: {},
    cardEvalBuf: null,
    cardRectBuf: null,
    overlayContainer: null,
    overlayTitle: null,
    overlayVisible: false,
    overlayTargetId: null,
    lastOverlayTitle: "",
    lastLongPressAt: 0,

    // Active Timer view state (created once on demand, reused across switches)
    timerBuilt: false,
    timerGroup: null,
    activeTimerId: null,
    timerLogic: null,
    snapshotBuf: null,
    activeFrameIntervalMs: 16,
    frameTimer: null,
    idleTickTimer: null,
    loopStartTimer: null,
    frameMode: "none",
    frameIntervalMs: 0,
    bgDueTimer: null,

    bgArc: null,
    progressArc: null,
    bgArcColorProp: null,
    progressArcAngleProp: null,
    progressArcVisible: false,
    clockText: null,
    countdownText: null,
    originalText: null,
    statusText: null,
    toggleBtn: null,
    toggleIcon: null,

    lastClockStr: "",
    nextClockUpdateAtMs: 0,
    lastCountdownStr: "",
    lastCountdownColor: TIMER_COLORS.TEXT_PRIMARY,
    lastOriginalStr: "",
    lastStatusStr: "",
    lastStatusColor: 0,
    lastEndAngle: 270,
    lastOverdueVisual: false,
    lastSecondaryAction: "pause",

    gestureActive: false,
    keyActive: false,
    navigating: false
  },

  onInit(rawParams) {
    this.state.services = getServices();
    let parsed = consumePendingRouteParams(rawParams);
    const appWake = consumeAppAlarmParam();
    if (!parsed.timerId && appWake && appWake.timerId) {
      parsed = appWake;
    }
    this.state.entryParams = parsed;
    this.state.activeView = "home";
    this.state.homeContainer = null;
    this.state.homeDirty = false;
    this.state.logic = null;
    this.state.refreshTimer = null;
    this.state.refreshIntervalMs = 0;
    this.state.homeBgDueTimer = null;
    this.state.cardWidgets = {};
    this.state.cardEvalBuf = {};
    this.state.cardRectBuf = {};
    this.state.overlayContainer = null;
    this.state.overlayTitle = null;
    this.state.overlayVisible = false;
    this.state.overlayTargetId = null;
    this.state.lastOverlayTitle = "";
    this.state.lastLongPressAt = 0;

    this.state.timerBuilt = false;
    this.state.timerGroup = null;
    this.state.activeTimerId = null;
    this.state.timerLogic = null;
    this.state.snapshotBuf = {};
    this.state.activeFrameIntervalMs = 16;
    this.state.frameTimer = null;
    this.state.idleTickTimer = null;
    this.state.loopStartTimer = null;
    this.state.frameMode = "none";
    this.state.frameIntervalMs = 0;
    this.state.bgDueTimer = null;
    this.state.bgArc = null;
    this.state.progressArc = null;
    this.state.bgArcColorProp = { color: TIMER_COLORS.TRACK_ARC };
    this.state.progressArcAngleProp = { end_angle: RING_MAX_ANGLE };
    this.state.progressArcVisible = false;
    this.state.lastClockStr = "";
    this.state.nextClockUpdateAtMs = 0;
    this.state.lastOriginalStr = "";
    this.state.lastStatusStr = "";
    this.state.lastStatusColor = 0;
    this.state.gestureActive = false;
    this.state.keyActive = false;
    this.state.navigating = false;
  },

  build() {
    const { storage, timerManager } = this.state.services;
    const nowMs = Date.now();
    const settings = storage.loadSettings();
    this.state.settings = settings;
    this.state.theme = getThemeById(settings.themeId);

    // Outer page stays scroll-locked; Home scrolls cleanly inside its own VIEW_CONTAINER
    try {
      setScrollLock({ lock: true });
    } catch {
      // ignore
    }

    this.bindBackHandlers();

    // 1. Direct entry into Active Timer view (alarm wakeup or background finish from Editor/Settings)
    const entry = this.state.entryParams;
    if (entry && entry.timerId && (entry.fromAlarm || entry.triggerFinishAlert || entry.openTimer)) {
      const opened = this.openTimerView(entry.timerId, {
        triggerFinishAlert: Boolean(entry.fromAlarm || entry.triggerFinishAlert),
        nowMs
      });
      if (opened) {
        return;
      }
    }

    // 2. If any background timer already finished before opening Home, open it immediately
    const dueTimerId = timerManager.findAndClaimFinishedTimer(nowMs, null, { deferIo: true });
    if (dueTimerId) {
      const opened = this.openTimerView(dueTimerId, {
        triggerFinishAlert: true,
        nowMs
      });
      if (opened) {
        return;
      }
    }

    // 3. Normal Home view launch
    this.buildHomeContainer(nowMs);
  },

  // =========================================================================
  // HOME VIEW (Scrollable VIEW_CONTAINER)
  // =========================================================================

  buildHomeContainer(nowMs = Date.now()) {
    const { timerManager, display } = this.state.services;
    this.destroyHomeContainer();

    const sessions = timerManager.getSessions();
    const timers = timerManager.getTimers(nowMs);
    this.state.logic = new HomeScreenLogic({ timers, sessions });
    this.state.cardWidgets = {};
    this.state.homeDirty = false;
    this.state.activeView = "home";
    display.applyKeepScreenOn(this.state.settings.keepOtherScreensOn);

    const totalH = getTotalContentHeight(timers.length);
    const container = hmUI.createWidget(hmUI.widget.VIEW_CONTAINER, {
      x: 0,
      y: 0,
      w: SCREEN_SIZE,
      h: SCREEN_SIZE,
      scroll_enable: 1,
      z_index: 0,
      modal: 0
    });
    this.state.homeContainer = container;

    // Tiny 1x1 black bottom spacer defines scroll extent without 480xtotalH full-screen overdraw
    if (totalH > SCREEN_SIZE) {
      const spacer = container.createWidget(hmUI.widget.FILL_RECT, {
        x: 0,
        y: totalH - 1,
        w: 1,
        h: 1,
        color: HOME_COLORS.BG
      });
      disableTouch(spacer);
    }

    this.renderHeader(container);

    if (this.state.logic.isEmpty) {
      this.renderEmptyState(container);
    } else {
      this.renderTimerGrid(container, nowMs);
    }

    if (this.state.logic.hasRunningSessions) {
      this.startRefreshLoop(nowMs);
      this.scheduleHomeBgDueTimer(nowMs);
    } else {
      this.stopRefreshLoop();
      this.stopHomeBgDueTimer();
    }
  },

  destroyHomeContainer() {
    this.stopRefreshLoop();
    this.stopHomeBgDueTimer();
    if (this.state.homeContainer) {
      try {
        hmUI.deleteWidget(this.state.homeContainer);
      } catch {
        // ignore
      }
      this.state.homeContainer = null;
    }
    this.state.cardWidgets = {};
  },

  renderHeader(container) {
    const canAdd = this.state.logic.canAddTimer;
    const accentHex = this.state.theme.hex;
    const addNormal = canAdd ? accentHex : HOME_COLORS.BTN_DISABLED;
    const addPress = canAdd ? dimColor(accentHex, 0.72) : HOME_COLORS.BTN_DISABLED;
    const plusIcon = !canAdd
      ? "image/ic_plus_dim.png"
      : isLightColor(accentHex)
      ? "image/ic_plus_dark.png"
      : "image/ic_plus_light.png";

    // Add Timer (+) button
    container.createWidget(hmUI.widget.BUTTON, {
      x: HEADER_LAYOUT.ADD_X,
      y: HEADER_LAYOUT.Y,
      w: HEADER_LAYOUT.BTN_W,
      h: HEADER_LAYOUT.BTN_H,
      radius: HEADER_LAYOUT.BTN_RADIUS,
      normal_color: addNormal,
      press_color: addPress,
      click_func: () => {
        if (
          !canAdd ||
          this.state.activeView !== "home" ||
          this.state.overlayVisible ||
          this.state.navigating
        ) {
          return;
        }
        this.state.services.haptic.tap(PAGE_OWNER);
        this.state.navigating = true;
        this.stopRefreshLoop();
        this.stopHomeBgDueTimer();
        this.unbindBackHandlers();
        setPendingRouteParams({ mode: "create" });
        push({ url: "page/gt/editor/index.page" });
      }
    });

    const addIcon = container.createWidget(hmUI.widget.IMG, {
      x: HEADER_LAYOUT.ADD_X + Math.floor((HEADER_LAYOUT.BTN_W - HEADER_LAYOUT.ICON_SIZE) / 2),
      y: HEADER_LAYOUT.Y + Math.floor((HEADER_LAYOUT.BTN_H - HEADER_LAYOUT.ICON_SIZE) / 2),
      src: plusIcon
    });
    disableTouch(addIcon);

    // Settings (gear) button
    container.createWidget(hmUI.widget.BUTTON, {
      x: HEADER_LAYOUT.SETTINGS_X,
      y: HEADER_LAYOUT.Y,
      w: HEADER_LAYOUT.BTN_W,
      h: HEADER_LAYOUT.BTN_H,
      radius: HEADER_LAYOUT.BTN_RADIUS,
      normal_color: HOME_COLORS.BTN_NEUTRAL,
      press_color: HOME_COLORS.BTN_NEUTRAL_PRESS,
      click_func: () => {
        if (
          this.state.activeView !== "home" ||
          this.state.overlayVisible ||
          this.state.navigating
        ) {
          return;
        }
        this.state.services.haptic.tap(PAGE_OWNER);
        this.state.navigating = true;
        this.stopRefreshLoop();
        this.stopHomeBgDueTimer();
        this.unbindBackHandlers();
        push({ url: "page/gt/settings/index.page" });
      }
    });

    const settingsIcon = container.createWidget(hmUI.widget.IMG, {
      x: HEADER_LAYOUT.SETTINGS_X + Math.floor((HEADER_LAYOUT.BTN_W - HEADER_LAYOUT.ICON_SIZE) / 2),
      y: HEADER_LAYOUT.Y + Math.floor((HEADER_LAYOUT.BTN_H - HEADER_LAYOUT.ICON_SIZE) / 2),
      src: "image/ic_settings.png"
    });
    disableTouch(settingsIcon);
  },

  renderEmptyState(container) {
    container.createWidget(hmUI.widget.IMG, {
      x: EMPTY_STATE_LAYOUT.ICON_X,
      y: EMPTY_STATE_LAYOUT.ICON_Y,
      src: "image/ic_empty_timer.png"
    });

    container.createWidget(hmUI.widget.TEXT, {
      x: EMPTY_STATE_LAYOUT.TEXT_X,
      y: EMPTY_STATE_LAYOUT.TEXT_Y,
      w: EMPTY_STATE_LAYOUT.TEXT_W,
      h: EMPTY_STATE_LAYOUT.TEXT_H,
      text: getText("empty_timers"),
      color: HOME_COLORS.TEXT_MUTED,
      text_size: EMPTY_STATE_LAYOUT.TEXT_SIZE,
      ...TEXT_CENTER_ALIGN
    });
  },

  renderTimerGrid(container, nowMs) {
    const cards = this.state.logic.getCardViewModels(nowMs);
    const accentHex = this.state.theme.hex;
    const progressColor = dimColor(accentHex, 0.32);

    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const cardX = GRID_LAYOUT.COL_X[card.col];
      const cardY = GRID_LAYOUT.START_Y + card.row * GRID_LAYOUT.ROW_STRIDE;

      // Inactive cards use a single BUTTON widget (text built in, no border/progress/text widgets)
      const btnConfig = {
        x: cardX,
        y: cardY,
        w: GRID_LAYOUT.CARD_W,
        h: GRID_LAYOUT.CARD_H,
        radius: GRID_LAYOUT.CARD_RADIUS,
        normal_color: HOME_COLORS.CARD_BG,
        press_color: HOME_COLORS.CARD_PRESS,
        click_func: () => {
          this.handleCardTap(card.id);
        },
        longpress_func: () => {
          this.handleCardLongPress(card.id);
        }
      };
      if (!card.isActive) {
        btnConfig.text = card.displayTime;
        btnConfig.color = HOME_COLORS.TEXT_PRIMARY;
        btnConfig.text_size = getCardTextSize(card.displayTime);
      }
      container.createWidget(hmUI.widget.BUTTON, btnConfig);

      if (!card.isActive) {
        continue;
      }

      // Active / overdue card: progress fill + accented border + live countdown text
      const rect = calculateCardProgressRect(
        cardX,
        GRID_LAYOUT.CARD_W,
        card.progress,
        GRID_LAYOUT.CARD_RADIUS
      );
      const progressFill = container.createWidget(hmUI.widget.FILL_RECT, {
        x: card.isOverdue ? cardX : rect.x,
        y: cardY,
        w: card.isOverdue ? GRID_LAYOUT.CARD_W : rect.w,
        h: GRID_LAYOUT.CARD_H,
        radius: card.isOverdue ? GRID_LAYOUT.CARD_RADIUS : rect.radius,
        color: card.isOverdue ? HOME_COLORS.OVERDUE_FILL : progressColor
      });
      disableTouch(progressFill);
      const initVisible = card.isOverdue || rect.w > 0;
      if (!initVisible) {
        progressFill.setProperty(hmUI.prop.VISIBLE, false);
      }

      const borderRect = container.createWidget(hmUI.widget.STROKE_RECT, {
        x: cardX,
        y: cardY,
        w: GRID_LAYOUT.CARD_W,
        h: GRID_LAYOUT.CARD_H,
        radius: GRID_LAYOUT.CARD_RADIUS,
        line_width: GRID_LAYOUT.BORDER_ACTIVE_W,
        color: card.isOverdue ? HOME_COLORS.OVERDUE_ACCENT : accentHex
      });
      disableTouch(borderRect);

      const timeText = container.createWidget(hmUI.widget.TEXT, {
        x: cardX + GRID_LAYOUT.TEXT_PAD_X,
        y: cardY + GRID_LAYOUT.TEXT_OFFSET_Y_CENTER,
        w: GRID_LAYOUT.CARD_W - GRID_LAYOUT.TEXT_PAD_X * 2,
        h: GRID_LAYOUT.TEXT_H,
        text: card.displayTime,
        color: card.isOverdue ? HOME_COLORS.OVERDUE_ACCENT : HOME_COLORS.TEXT_PRIMARY,
        text_size: getCardTextSize(card.displayTime),
        ...TEXT_CENTER_ALIGN
      });
      disableTouch(timeText);

      this.state.cardWidgets[card.id] = {
        cardX,
        cardY,
        progressFill,
        borderRect,
        timeText,
        progressColor,
        lastSecKey: card.secKey,
        lastText: card.displayTime,
        lastFillX: rect.x,
        lastFillW: rect.w,
        lastVisible: initVisible,
        lastOverdue: card.isOverdue
      };
    }
  },

  handleCardTap(timerId) {
    if (
      this.state.activeView !== "home" ||
      this.state.overlayVisible ||
      this.state.navigating
    ) {
      return;
    }
    if (Date.now() - this.state.lastLongPressAt < LONG_PRESS_CLICK_GUARD_MS) {
      return;
    }

    const { timerManager, haptic } = this.state.services;
    const nowMs = Date.now();
    haptic.tap(PAGE_OWNER);

    if (!this.state.logic.isTimerActive(timerId)) {
      timerManager.startTimer(timerId, nowMs, { deferIo: "on_exit" });
      this.state.homeDirty = true;
    }

    this.openTimerView(timerId, { triggerFinishAlert: false, nowMs });
  },

  handleCardLongPress(timerId) {
    if (
      this.state.activeView !== "home" ||
      this.state.overlayVisible ||
      this.state.navigating
    ) {
      return;
    }
    this.state.lastLongPressAt = Date.now();

    if (!this.state.logic.openOverlay(timerId)) {
      return;
    }

    this.state.services.haptic.tap(PAGE_OWNER);
    this.showActionOverlay();
  },

  showActionOverlay() {
    const target = this.state.logic.getOverlayTarget();
    if (!target) return;

    this.state.overlayTargetId = target.id;
    this.state.overlayVisible = true;
    setContainerVisible(this.state.homeContainer, false);

    if (!this.state.overlayContainer) {
      this.buildActionOverlay(target.formattedDuration);
    } else {
      if (target.formattedDuration !== this.state.lastOverlayTitle) {
        this.state.lastOverlayTitle = target.formattedDuration;
        this.state.overlayTitle.setProperty(hmUI.prop.MORE, {
          text: target.formattedDuration
        });
      }
      setContainerVisible(this.state.overlayContainer, true);
    }

    if (typeof hmUI.redraw === "function") {
      try {
        hmUI.redraw();
      } catch {
        // ignore
      }
    }
  },

  buildActionOverlay(initialTitle) {
    // Dedicated VIEW_CONTAINER above homeContainer (z_index: 1 > 0) so the overlay
    // is never occluded by Home's scrollable VIEW_CONTAINER layer.
    const container = hmUI.createWidget(hmUI.widget.VIEW_CONTAINER, {
      x: 0,
      y: 0,
      w: SCREEN_SIZE,
      h: SCREEN_SIZE,
      scroll_enable: 0,
      z_index: 1,
      modal: 0
    });
    this.state.overlayContainer = container;

    container.createWidget(hmUI.widget.BUTTON, {
      x: 0,
      y: 0,
      w: SCREEN_SIZE,
      h: OVERLAY_LAYOUT.BACK_BTN_Y,
      normal_color: HOME_COLORS.OVERLAY_SCRIM,
      press_color: HOME_COLORS.OVERLAY_SCRIM,
      click_func: () => {
        if (!this.state.overlayVisible || this.state.navigating) return;
        this.state.services.haptic.tap(PAGE_OWNER);
        this.hideActionOverlay();
      }
    });

    this.state.lastOverlayTitle = initialTitle;
    this.state.overlayTitle = container.createWidget(hmUI.widget.TEXT, {
      x: OVERLAY_LAYOUT.TITLE_X,
      y: OVERLAY_LAYOUT.TITLE_Y,
      w: OVERLAY_LAYOUT.TITLE_W,
      h: OVERLAY_LAYOUT.TITLE_H,
      text: initialTitle,
      color: HOME_COLORS.TEXT_PRIMARY,
      text_size: OVERLAY_LAYOUT.TITLE_SIZE,
      ...TEXT_CENTER_ALIGN
    });
    disableTouch(this.state.overlayTitle);

    // Delete button — removes timer and refreshes Home container in place (no router replace!)
    container.createWidget(hmUI.widget.BUTTON, {
      x: OVERLAY_LAYOUT.BTN_X,
      y: OVERLAY_LAYOUT.DELETE_Y,
      w: OVERLAY_LAYOUT.BTN_W,
      h: OVERLAY_LAYOUT.BTN_H,
      radius: OVERLAY_LAYOUT.BTN_RADIUS,
      normal_color: HOME_COLORS.DELETE_BG,
      press_color: HOME_COLORS.DELETE_PRESS,
      click_func: () => {
        this.handleOverlayDelete();
      }
    });

    const deleteIcon = container.createWidget(hmUI.widget.IMG, {
      x: OVERLAY_LAYOUT.BTN_X + OVERLAY_LAYOUT.ICON_OFFSET_X,
      y:
        OVERLAY_LAYOUT.DELETE_Y +
        Math.floor((OVERLAY_LAYOUT.BTN_H - OVERLAY_LAYOUT.ICON_SIZE) / 2),
      src: "image/ic_delete.png"
    });
    disableTouch(deleteIcon);

    const deleteLabel = container.createWidget(hmUI.widget.TEXT, {
      x: OVERLAY_LAYOUT.BTN_X + OVERLAY_LAYOUT.LABEL_OFFSET_X,
      y: OVERLAY_LAYOUT.DELETE_Y,
      w: OVERLAY_LAYOUT.BTN_W - OVERLAY_LAYOUT.LABEL_OFFSET_X - OVERLAY_LAYOUT.LABEL_RIGHT_PAD,
      h: OVERLAY_LAYOUT.BTN_H,
      text: getText("overlay_delete"),
      color: HOME_COLORS.TEXT_PRIMARY,
      text_size: OVERLAY_LAYOUT.LABEL_SIZE,
      align_h: hmUI.align.LEFT,
      align_v: hmUI.align.CENTER_V
    });
    disableTouch(deleteLabel);

    container.createWidget(hmUI.widget.BUTTON, {
      x: OVERLAY_LAYOUT.BTN_X,
      y: OVERLAY_LAYOUT.EDIT_Y,
      w: OVERLAY_LAYOUT.BTN_W,
      h: OVERLAY_LAYOUT.BTN_H,
      radius: OVERLAY_LAYOUT.BTN_RADIUS,
      normal_color: HOME_COLORS.BTN_NEUTRAL,
      press_color: HOME_COLORS.BTN_NEUTRAL_PRESS,
      click_func: () => {
        this.handleOverlayEdit();
      }
    });

    const editIcon = container.createWidget(hmUI.widget.IMG, {
      x: OVERLAY_LAYOUT.BTN_X + OVERLAY_LAYOUT.ICON_OFFSET_X,
      y:
        OVERLAY_LAYOUT.EDIT_Y +
        Math.floor((OVERLAY_LAYOUT.BTN_H - OVERLAY_LAYOUT.ICON_SIZE) / 2),
      src: "image/ic_edit.png"
    });
    disableTouch(editIcon);

    const editLabel = container.createWidget(hmUI.widget.TEXT, {
      x: OVERLAY_LAYOUT.BTN_X + OVERLAY_LAYOUT.LABEL_OFFSET_X,
      y: OVERLAY_LAYOUT.EDIT_Y,
      w: OVERLAY_LAYOUT.BTN_W - OVERLAY_LAYOUT.LABEL_OFFSET_X - OVERLAY_LAYOUT.LABEL_RIGHT_PAD,
      h: OVERLAY_LAYOUT.BTN_H,
      text: getText("overlay_edit"),
      color: HOME_COLORS.TEXT_PRIMARY,
      text_size: OVERLAY_LAYOUT.LABEL_SIZE,
      align_h: hmUI.align.LEFT,
      align_v: hmUI.align.CENTER_V
    });
    disableTouch(editLabel);

    // Full-width bottom Back button matching Settings screens
    container.createWidget(hmUI.widget.BUTTON, {
      x: OVERLAY_LAYOUT.BACK_BTN_X,
      y: OVERLAY_LAYOUT.BACK_BTN_Y,
      w: OVERLAY_LAYOUT.BACK_BTN_W,
      h: OVERLAY_LAYOUT.BACK_BTN_H,
      radius: 0,
      normal_color: HOME_COLORS.BACK_BTN_BG,
      press_color: HOME_COLORS.BACK_BTN_PRESS,
      click_func: () => {
        if (!this.state.overlayVisible || this.state.navigating) return;
        this.state.services.haptic.tap(PAGE_OWNER);
        this.hideActionOverlay();
      }
    });

    const backDivider = container.createWidget(hmUI.widget.FILL_RECT, {
      x: OVERLAY_LAYOUT.BACK_BTN_X,
      y: OVERLAY_LAYOUT.BACK_BTN_Y,
      w: OVERLAY_LAYOUT.BACK_BTN_W,
      h: 1,
      color: HOME_COLORS.BACK_DIVIDER
    });
    disableTouch(backDivider);

    const backIcon = container.createWidget(hmUI.widget.IMG, {
      x: OVERLAY_LAYOUT.BACK_ICON_X,
      y: OVERLAY_LAYOUT.BACK_ICON_Y,
      src: "image/ic_back_lg.png"
    });
    disableTouch(backIcon);
  },

  handleOverlayDelete() {
    if (!this.state.overlayVisible || this.state.navigating) return;
    const targetId = this.state.overlayTargetId;
    if (!targetId) return;
    const { timerManager, haptic } = this.state.services;
    haptic.tap(PAGE_OWNER);
    timerManager.removeTimer(targetId, { deferIo: true });
    this.hideActionOverlay({ restoreHome: false });
    this.buildHomeContainer(Date.now());
    if (typeof hmUI.redraw === "function") {
      try {
        hmUI.redraw();
      } catch {
        // ignore
      }
    }
  },

  handleOverlayEdit() {
    if (!this.state.overlayVisible || this.state.navigating) return;
    const editId = this.state.overlayTargetId;
    if (!editId) return;
    this.state.services.haptic.tap(PAGE_OWNER);
    this.hideActionOverlay({ restoreHome: false });
    this.state.navigating = true;
    this.stopRefreshLoop();
    this.stopHomeBgDueTimer();
    this.unbindBackHandlers();
    setPendingRouteParams({ mode: "edit", timerId: editId });
    push({ url: "page/gt/editor/index.page" });
  },

  hideActionOverlay({ restoreHome = true } = {}) {
    if (this.state.logic) {
      this.state.logic.closeOverlay();
    }
    const hadOverlay = this.state.overlayVisible;
    this.state.overlayVisible = false;
    this.state.overlayTargetId = null;

    if (this.state.overlayContainer) {
      setContainerVisible(this.state.overlayContainer, false);
    }

    if (restoreHome && this.state.activeView === "home" && this.state.homeContainer) {
      setContainerVisible(this.state.homeContainer, true);
      if (hadOverlay && this.state.logic && this.state.logic.hasActiveSessions) {
        this.syncActiveHomeCards(Date.now());
      }
    }

    if (hadOverlay && restoreHome && typeof hmUI.redraw === "function") {
      try {
        hmUI.redraw();
      } catch {
        // ignore
      }
    }
  },

  startRefreshLoop(nowMs = Date.now()) {
    const shortestMs = this.state.logic
      ? this.state.logic.getShortestRunningDurationMs(nowMs)
      : null;
    const desiredMs = computeHomeRefreshIntervalMs(shortestMs, GRID_LAYOUT.CARD_W);
    if (this.state.refreshTimer !== null && this.state.refreshIntervalMs === desiredMs) {
      return;
    }
    this.stopRefreshLoop();
    this.state.refreshIntervalMs = desiredMs;
    this.state.refreshTimer = setInterval(() => {
      this.handleRefreshTick();
    }, desiredMs);
  },

  stopRefreshLoop() {
    if (this.state.refreshTimer !== null) {
      clearInterval(this.state.refreshTimer);
      this.state.refreshTimer = null;
    }
    this.state.refreshIntervalMs = 0;
  },

  scheduleHomeBgDueTimer(nowMs = Date.now()) {
    this.stopHomeBgDueTimer();
    const { timerManager } = this.state.services;
    const delayMs = timerManager.getNextBackgroundDueDelayMs(nowMs);
    if (delayMs === null) {
      return;
    }
    this.state.homeBgDueTimer = setTimeout(() => {
      this.state.homeBgDueTimer = null;
      if (this.state.navigating || this.state.activeView !== "home") return;
      const fireNow = Date.now();
      const finishedId = timerManager.findAndClaimFinishedTimer(fireNow, null, { deferIo: true });
      if (finishedId) {
        this.hideActionOverlay({ restoreHome: false });
        this.openTimerView(finishedId, { triggerFinishAlert: true, nowMs: fireNow });
      } else {
        this.scheduleHomeBgDueTimer(fireNow);
      }
    }, Math.max(20, delayMs));
  },

  stopHomeBgDueTimer() {
    if (this.state.homeBgDueTimer !== null) {
      clearTimeout(this.state.homeBgDueTimer);
      this.state.homeBgDueTimer = null;
    }
  },

  handleRefreshTick() {
    if (this.state.navigating || this.state.activeView !== "home" || this.state.overlayVisible) {
      return;
    }
    this.syncActiveHomeCards(Date.now());
  },

  syncActiveHomeCards(nowMs) {
    if (!this.state.logic) return;
    const cardWidgets = this.state.cardWidgets;
    const rectBuf = this.state.cardRectBuf;

    this.state.logic.forEachActiveCard(nowMs, this.state.cardEvalBuf, (card) => {
      const refs = cardWidgets[card.id];
      if (!refs) return;

      if (card.secKey !== refs.lastSecKey || card.isOverdue !== refs.lastOverdue) {
        refs.lastSecKey = card.secKey;
        const displayTime = formatCountdownMs(card.remainingMs);
        if (displayTime !== refs.lastText || card.isOverdue !== refs.lastOverdue) {
          refs.lastText = displayTime;
          refs.timeText.setProperty(hmUI.prop.MORE, {
            text: displayTime,
            text_size: getCardTextSize(displayTime),
            color: card.isOverdue ? HOME_COLORS.OVERDUE_ACCENT : HOME_COLORS.TEXT_PRIMARY
          });
        }
      }

      if (card.isOverdue) {
        if (!refs.lastOverdue) {
          refs.lastOverdue = true;
          if (!refs.lastVisible) {
            refs.lastVisible = true;
            refs.progressFill.setProperty(hmUI.prop.VISIBLE, true);
          }
          refs.progressFill.setProperty(hmUI.prop.MORE, {
            x: refs.cardX,
            y: refs.cardY,
            w: GRID_LAYOUT.CARD_W,
            h: GRID_LAYOUT.CARD_H,
            radius: GRID_LAYOUT.CARD_RADIUS,
            color: HOME_COLORS.OVERDUE_FILL
          });
          refs.borderRect.setProperty(hmUI.prop.MORE, {
            x: refs.cardX,
            y: refs.cardY,
            w: GRID_LAYOUT.CARD_W,
            h: GRID_LAYOUT.CARD_H,
            radius: GRID_LAYOUT.CARD_RADIUS,
            line_width: GRID_LAYOUT.BORDER_ACTIVE_W,
            color: HOME_COLORS.OVERDUE_ACCENT
          });
        }
      } else {
        if (refs.lastOverdue) {
          refs.lastOverdue = false;
          refs.borderRect.setProperty(hmUI.prop.MORE, {
            x: refs.cardX,
            y: refs.cardY,
            w: GRID_LAYOUT.CARD_W,
            h: GRID_LAYOUT.CARD_H,
            radius: GRID_LAYOUT.CARD_RADIUS,
            line_width: GRID_LAYOUT.BORDER_ACTIVE_W,
            color: this.state.theme.hex
          });
          refs.lastFillW = -1;
        }
        const rect = calculateCardProgressRectInto(
          refs.cardX,
          GRID_LAYOUT.CARD_W,
          card.progress,
          GRID_LAYOUT.CARD_RADIUS,
          rectBuf
        );
        if (rect.x !== refs.lastFillX || rect.w !== refs.lastFillW) {
          refs.lastFillX = rect.x;
          refs.lastFillW = rect.w;
          const wantVisible = rect.w > 0;
          if (wantVisible !== refs.lastVisible) {
            refs.lastVisible = wantVisible;
            refs.progressFill.setProperty(hmUI.prop.VISIBLE, wantVisible);
          }
          if (wantVisible) {
            refs.progressFill.setProperty(hmUI.prop.MORE, {
              x: rect.x,
              y: refs.cardY,
              w: rect.w,
              h: GRID_LAYOUT.CARD_H,
              radius: rect.radius,
              color: refs.progressColor
            });
          }
        }
      }
    });
  },

  // =========================================================================
  // ACTIVE TIMER VIEW (In-page zero-router transition)
  // =========================================================================

  openTimerView(timerId, { triggerFinishAlert = false, nowMs = Date.now() } = {}) {
    const { timerManager, haptic, display } = this.state.services;
    const timerDef = timerId ? timerManager.getTimerById(timerId, nowMs) : null;
    let session = timerDef ? timerManager.getSession(timerDef.id) : null;
    const entry = resolveTimerEntryAction({ timerDef, session });
    if (entry.action !== "render") {
      return false;
    }

    this.stopRefreshLoop();
    this.stopHomeBgDueTimer();
    this.stopFrameLoop();
    this.stopBgDueTimer();
    this.hideActionOverlay({ restoreHome: false });
    // Hold any pending flash/alarm writes while the Active Timer arc is animating
    timerManager.cancelScheduledAlarmFlush();

    setContainerVisible(this.state.homeContainer, false);

    if (triggerFinishAlert) {
      session = timerManager.markAlarmFired(timerDef.id, { deferIo: "on_exit" }) || session;
    }

    this.state.activeView = "timer";
    this.state.activeTimerId = timerDef.id;
    this.state.timerLogic = new ActiveTimerLogic({
      timer: timerDef,
      session,
      settings: this.state.settings,
      nowMs,
      pendingFinishAlert: triggerFinishAlert
    });
    this.state.activeFrameIntervalMs = computeAdaptiveFrameIntervalMs(
      this.state.timerLogic.totalDurationMs
    );

    display.applyKeepScreenOn(this.state.timerLogic.keepScreenOn);
    display.setTimerWakeUpRelaunch(!this.state.timerLogic.keepScreenOn);

    const initialSnapshot = this.state.timerLogic.evaluateInto(nowMs, this.state.snapshotBuf);
    if (!this.state.timerBuilt) {
      this.buildTimerWidgets(initialSnapshot, nowMs);
      this.state.timerBuilt = true;
    } else {
      this.showAndSyncTimerWidgets(initialSnapshot, nowMs);
    }

    if (initialSnapshot.shouldFinishVibrate) {
      haptic.finishSequence(PAGE_OWNER);
      timerManager.markAlarmFired(this.state.activeTimerId, { deferIo: "on_exit" });
    }

    this.scheduleFrameLoop(initialSnapshot, nowMs);
    this.scheduleBgDueTimer(nowMs);
    return true;
  },

  closeTimerView() {
    const { timerManager, haptic, display } = this.state.services;
    const nowMs = Date.now();
    this.stopFrameLoop();
    this.stopBgDueTimer();
    haptic.stop(PAGE_OWNER);
    display.setTimerWakeUpRelaunch(false);

    this.setTimerWidgetsVisible(false);
    this.state.activeTimerId = null;
    this.state.timerLogic = null;
    this.state.activeView = "home";

    if (!this.state.homeContainer || this.state.homeDirty) {
      this.buildHomeContainer(nowMs);
    } else {
      // Fast zero-rebuild return: update sessions reference and show cached container
      display.applyKeepScreenOn(this.state.settings.keepOtherScreensOn);
      this.state.logic.setData({ sessions: timerManager.getSessions() });
      setContainerVisible(this.state.homeContainer, true);
      this.syncActiveHomeCards(nowMs);
      if (this.state.logic.hasRunningSessions) {
        this.startRefreshLoop(nowMs);
        this.scheduleHomeBgDueTimer(nowMs);
      } else {
        this.stopRefreshLoop();
        this.stopHomeBgDueTimer();
      }
    }

    if (typeof hmUI.redraw === "function") {
      try {
        hmUI.redraw();
      } catch {
        // ignore
      }
    }

    // Now that the Active Timer arc is hidden, persist any held flash/alarm operations
    timerManager.scheduleFlushIfPending();
  },

  setTimerWidgetsVisible(visible) {
    setContainerVisible(this.state.timerGroup, visible);
    if (this.state.bgArc) {
      this.state.bgArc.setProperty(hmUI.prop.VISIBLE, visible);
    }
    if (this.state.progressArc) {
      this.state.progressArc.setProperty(
        hmUI.prop.VISIBLE,
        visible && this.state.progressArcVisible
      );
    }
  },

  buildTimerWidgets(snapshot, nowMs = Date.now()) {
    const accentHex = this.state.theme.hex;
    const initArcEnd = toArcEndAngle(snapshot.endAngle, DEFAULT_START_ANGLE, RING_MAX_ANGLE);
    const showProgress = !snapshot.isOverdue && initArcEnd > DEFAULT_START_ANGLE;
    const initBgColor = snapshot.isOverdue ? TIMER_COLORS.OVERDUE_RED : TIMER_COLORS.TRACK_ARC;

    const group = hmUI.createWidget(hmUI.widget.GROUP, {
      x: 0,
      y: 0,
      w: SCREEN_SIZE,
      h: SCREEN_SIZE
    });
    this.state.timerGroup = group;

    this.state.lastEndAngle = initArcEnd;
    this.state.lastOverdueVisual = snapshot.isOverdue;
    this.state.progressArcVisible = showProgress;

    this.state.bgArcColorProp.color = initBgColor;
    this.state.bgArc = group.createWidget(hmUI.widget.ARC, {
      ...RING_STYLE,
      color: initBgColor
    });
    disableTouch(this.state.bgArc);

    const initProgressAngle = showProgress ? initArcEnd : RING_MAX_ANGLE;
    this.state.progressArcAngleProp.end_angle = initProgressAngle;
    this.state.progressArc = group.createWidget(hmUI.widget.ARC, {
      ...RING_STYLE,
      end_angle: initProgressAngle,
      color: accentHex
    });
    disableTouch(this.state.progressArc);
    if (!showProgress) {
      this.state.progressArc.setProperty(hmUI.prop.VISIBLE, false);
    }

    const clockSnap = this.state.services.clockService.getClockSnapshot();
    this.state.lastClockStr = clockSnap.formatted;
    this.state.nextClockUpdateAtMs = nowMs + clockSnap.msUntilNextMinute;
    this.state.clockText = group.createWidget(hmUI.widget.TEXT, {
      x: TIMER_LAYOUT.CLOCK_X,
      y: TIMER_LAYOUT.CLOCK_Y,
      w: TIMER_LAYOUT.CLOCK_W,
      h: TIMER_LAYOUT.CLOCK_H,
      text: clockSnap.formatted,
      color: TIMER_COLORS.TEXT_CLOCK,
      text_size: TIMER_LAYOUT.CLOCK_SIZE,
      ...CENTER_ALIGN
    });

    const initColor = snapshot.isOverdue ? TIMER_COLORS.OVERDUE_RED : TIMER_COLORS.TEXT_PRIMARY;
    this.state.lastCountdownStr = snapshot.formattedTime;
    this.state.lastCountdownColor = initColor;
    this.state.countdownText = group.createWidget(hmUI.widget.TEXT, {
      x: TIMER_LAYOUT.COUNTDOWN_X,
      y: TIMER_LAYOUT.COUNTDOWN_BASE_Y,
      w: TIMER_LAYOUT.COUNTDOWN_W,
      h: TIMER_LAYOUT.COUNTDOWN_H,
      text: snapshot.formattedTime,
      color: initColor,
      text_size: getCountdownTextSize(snapshot.formattedTime),
      ...CENTER_ALIGN
    });

    this.state.lastOriginalStr = snapshot.originalDurationText;
    this.state.originalText = group.createWidget(hmUI.widget.TEXT, {
      x: TIMER_LAYOUT.ORIGINAL_X,
      y: TIMER_LAYOUT.ORIGINAL_Y,
      w: TIMER_LAYOUT.ORIGINAL_W,
      h: TIMER_LAYOUT.ORIGINAL_H,
      text: snapshot.originalDurationText,
      color: TIMER_COLORS.TEXT_ORIGINAL,
      text_size: TIMER_LAYOUT.ORIGINAL_SIZE,
      ...CENTER_ALIGN
    });

    const initStatus = this.getStatusLabel(snapshot);
    const initStatusColor = snapshot.isOverdue ? TIMER_COLORS.OVERDUE_RED : accentHex;
    this.state.lastStatusStr = initStatus;
    this.state.lastStatusColor = initStatusColor;
    this.state.statusText = group.createWidget(hmUI.widget.TEXT, {
      x: TIMER_LAYOUT.STATUS_X,
      y: TIMER_LAYOUT.STATUS_Y,
      w: TIMER_LAYOUT.STATUS_W,
      h: TIMER_LAYOUT.STATUS_H,
      text: initStatus,
      color: initStatusColor,
      text_size: TIMER_LAYOUT.STATUS_SIZE,
      ...CENTER_ALIGN
    });

    const iconOffsetX = Math.floor((TIMER_LAYOUT.BTN_W - TIMER_LAYOUT.BTN_ICON_SIZE) / 2);
    const iconOffsetY = Math.floor((TIMER_LAYOUT.BTN_H - TIMER_LAYOUT.BTN_ICON_SIZE) / 2);

    group.createWidget(hmUI.widget.BUTTON, {
      x: TIMER_LAYOUT.CANCEL_X,
      y: TIMER_LAYOUT.BTN_Y,
      w: TIMER_LAYOUT.BTN_W,
      h: TIMER_LAYOUT.BTN_H,
      radius: TIMER_LAYOUT.BTN_RADIUS,
      normal_color: TIMER_COLORS.BTN_CANCEL_BG,
      press_color: TIMER_COLORS.BTN_CANCEL_PRESS,
      click_func: () => {
        this.handleTimerCancel();
      }
    });

    const cancelIcon = group.createWidget(hmUI.widget.IMG, {
      x: TIMER_LAYOUT.CANCEL_X + iconOffsetX,
      y: TIMER_LAYOUT.BTN_Y + iconOffsetY,
      src: "image/ic_close_lg.png"
    });
    disableTouch(cancelIcon);

    this.state.toggleBtn = group.createWidget(hmUI.widget.BUTTON, {
      x: TIMER_LAYOUT.TOGGLE_X,
      y: TIMER_LAYOUT.BTN_Y,
      w: TIMER_LAYOUT.BTN_W,
      h: TIMER_LAYOUT.BTN_H,
      radius: TIMER_LAYOUT.BTN_RADIUS,
      normal_color: accentHex,
      press_color: dimColor(accentHex, 0.72),
      click_func: () => {
        this.handleTimerSecondaryAction();
      }
    });

    this.state.lastSecondaryAction = snapshot.secondaryAction;
    this.state.toggleIcon = group.createWidget(hmUI.widget.IMG, {
      x: TIMER_LAYOUT.TOGGLE_X + iconOffsetX,
      y: TIMER_LAYOUT.BTN_Y + iconOffsetY,
      src: this.getSecondaryIconSrc(snapshot.secondaryAction)
    });
    disableTouch(this.state.toggleIcon);
  },

  syncArcRing(endAngle, isOverdue) {
    if (!this.state.bgArc || !this.state.progressArc) return;

    if (isOverdue) {
      if (!this.state.lastOverdueVisual) {
        this.state.lastOverdueVisual = true;
        this.state.lastEndAngle = DEFAULT_START_ANGLE;
        if (this.state.progressArcVisible) {
          this.state.progressArcVisible = false;
          this.state.progressArc.setProperty(hmUI.prop.VISIBLE, false);
        }
        this.state.bgArcColorProp.color = TIMER_COLORS.OVERDUE_RED;
        this.state.bgArc.setProperty(hmUI.prop.MORE, this.state.bgArcColorProp);
      }
      return;
    }

    if (this.state.lastOverdueVisual) {
      this.state.lastOverdueVisual = false;
      this.state.bgArcColorProp.color = TIMER_COLORS.TRACK_ARC;
      this.state.bgArc.setProperty(hmUI.prop.MORE, this.state.bgArcColorProp);
    }

    const arcEnd = toArcEndAngle(endAngle, DEFAULT_START_ANGLE, RING_MAX_ANGLE);
    const wantVisible = arcEnd > DEFAULT_START_ANGLE;
    if (wantVisible !== this.state.progressArcVisible) {
      this.state.progressArcVisible = wantVisible;
      this.state.progressArc.setProperty(hmUI.prop.VISIBLE, wantVisible);
    }
    if (wantVisible && arcEnd !== this.state.lastEndAngle) {
      this.state.lastEndAngle = arcEnd;
      this.state.progressArcAngleProp.end_angle = arcEnd;
      this.state.progressArc.setProperty(hmUI.prop.MORE, this.state.progressArcAngleProp);
    } else if (!wantVisible) {
      this.state.lastEndAngle = DEFAULT_START_ANGLE;
    }
  },

  showAndSyncTimerWidgets(snapshot, nowMs = Date.now()) {
    const accentHex = this.state.theme.hex;
    this.syncArcRing(snapshot.endAngle, snapshot.isOverdue);
    this.setTimerWidgetsVisible(true);

    this.refreshClockDisplay(nowMs, false);

    const nextColor = snapshot.isOverdue
      ? TIMER_COLORS.OVERDUE_RED
      : TIMER_COLORS.TEXT_PRIMARY;
    if (
      snapshot.formattedTime !== this.state.lastCountdownStr ||
      nextColor !== this.state.lastCountdownColor
    ) {
      const sizeChanged = snapshot.formattedTime.length !== this.state.lastCountdownStr.length;
      this.state.lastCountdownStr = snapshot.formattedTime;
      this.state.lastCountdownColor = nextColor;
      const updateProps = {
        text: snapshot.formattedTime,
        color: nextColor
      };
      if (sizeChanged) {
        updateProps.text_size = getCountdownTextSize(snapshot.formattedTime);
      }
      this.state.countdownText.setProperty(hmUI.prop.MORE, updateProps);
    }

    if (snapshot.originalDurationText !== this.state.lastOriginalStr) {
      this.state.lastOriginalStr = snapshot.originalDurationText;
      this.state.originalText.setProperty(hmUI.prop.MORE, {
        text: snapshot.originalDurationText
      });
    }

    const nextStatus = this.getStatusLabel(snapshot);
    const nextStatusColor = snapshot.isOverdue ? TIMER_COLORS.OVERDUE_RED : accentHex;
    if (
      nextStatus !== this.state.lastStatusStr ||
      nextStatusColor !== this.state.lastStatusColor
    ) {
      this.state.lastStatusStr = nextStatus;
      this.state.lastStatusColor = nextStatusColor;
      this.state.statusText.setProperty(hmUI.prop.MORE, {
        text: nextStatus,
        color: nextStatusColor
      });
    }

    this.syncSecondaryIcon(snapshot.secondaryAction);
  },

  refreshClockDisplay(nowMs, force = false) {
    if (!force && nowMs < this.state.nextClockUpdateAtMs) {
      return;
    }
    const snap = this.state.services.clockService.getClockSnapshot();
    this.state.nextClockUpdateAtMs = nowMs + snap.msUntilNextMinute;
    if (snap.formatted !== this.state.lastClockStr) {
      this.state.lastClockStr = snap.formatted;
      if (this.state.clockText) {
        this.state.clockText.setProperty(hmUI.prop.MORE, { text: snap.formatted });
      }
    }
  },

  getStatusLabel(snapshot) {
    if (snapshot.isPaused) return getText("timer_paused");
    if (snapshot.isOverdue) return getText("timer_done");
    return "";
  },

  getSecondaryIconSrc(action) {
    const lightAccent = isLightColor(this.state.theme.hex);
    if (action === "restart") {
      return lightAccent ? "image/ic_restart_dark_lg.png" : "image/ic_restart_light_lg.png";
    }
    if (action === "pause") {
      return lightAccent ? "image/ic_pause_dark_lg.png" : "image/ic_pause_light_lg.png";
    }
    return lightAccent ? "image/ic_play_dark_lg.png" : "image/ic_play_light_lg.png";
  },

  syncSecondaryIcon(action) {
    if (action === this.state.lastSecondaryAction) return;
    this.state.lastSecondaryAction = action;
    const iconOffsetX = Math.floor((TIMER_LAYOUT.BTN_W - TIMER_LAYOUT.BTN_ICON_SIZE) / 2);
    const iconOffsetY = Math.floor((TIMER_LAYOUT.BTN_H - TIMER_LAYOUT.BTN_ICON_SIZE) / 2);
    this.state.toggleIcon.setProperty(hmUI.prop.MORE, {
      x: TIMER_LAYOUT.TOGGLE_X + iconOffsetX,
      y: TIMER_LAYOUT.BTN_Y + iconOffsetY,
      src: this.getSecondaryIconSrc(action)
    });
  },

  handleTimerCancel() {
    if (this.state.navigating || this.state.activeView !== "timer") return;
    const { timerManager, haptic } = this.state.services;
    haptic.stop(PAGE_OWNER);
    haptic.tap(PAGE_OWNER);
    timerManager.cancelTimer(this.state.activeTimerId, { deferIo: true });
    this.state.homeDirty = true;
    this.closeTimerView();
  },

  handleTimerSecondaryAction() {
    if (this.state.navigating || this.state.activeView !== "timer" || !this.state.timerLogic) {
      return;
    }
    const { timerManager, haptic } = this.state.services;
    const nowMs = Date.now();
    const current = this.state.timerLogic.evaluateInto(nowMs, this.state.snapshotBuf);

    if (current.secondaryAction === "restart") {
      haptic.stop(PAGE_OWNER);
      haptic.tap(PAGE_OWNER);
      const restarted = timerManager.restartTimer(this.state.activeTimerId, nowMs, {
        deferIo: "on_exit"
      });
      if (!restarted || !restarted.session) return;

      if (restarted.orderChanged) {
        this.state.homeDirty = true;
      }
      this.state.timerLogic.resetSession(restarted.session, nowMs);
      const fresh = this.state.timerLogic.evaluateInto(nowMs, this.state.snapshotBuf);

      this.syncArcRing(fresh.endAngle, false);

      const sizeChanged = fresh.formattedTime.length !== this.state.lastCountdownStr.length;
      this.state.lastCountdownStr = fresh.formattedTime;
      this.state.lastCountdownColor = TIMER_COLORS.TEXT_PRIMARY;
      const updateProps = {
        text: fresh.formattedTime,
        color: TIMER_COLORS.TEXT_PRIMARY
      };
      if (sizeChanged) {
        updateProps.text_size = getCountdownTextSize(fresh.formattedTime);
      }
      this.state.countdownText.setProperty(hmUI.prop.MORE, updateProps);

      const nextStatus = this.getStatusLabel(fresh);
      this.state.lastStatusStr = nextStatus;
      this.state.lastStatusColor = this.state.theme.hex;
      this.state.statusText.setProperty(hmUI.prop.MORE, {
        text: nextStatus,
        color: this.state.theme.hex
      });
      this.syncSecondaryIcon(fresh.secondaryAction);
      this.syncFrameLoopCadence(fresh, nowMs);
      return;
    }

    haptic.tap(PAGE_OWNER);
    let updatedSession = null;
    if (current.secondaryAction === "pause") {
      updatedSession = timerManager.pauseTimer(this.state.activeTimerId, nowMs, { deferIo: true });
    } else {
      updatedSession = timerManager.resumeTimer(this.state.activeTimerId, nowMs, {
        deferIo: "on_exit"
      });
    }

    if (updatedSession) {
      this.state.timerLogic.syncSession(updatedSession, nowMs);
      const snapshot = this.state.timerLogic.evaluateInto(nowMs, this.state.snapshotBuf);
      this.syncSecondaryIcon(snapshot.secondaryAction);
      const nextStatus = this.getStatusLabel(snapshot);
      const nextStatusColor = snapshot.isOverdue
        ? TIMER_COLORS.OVERDUE_RED
        : this.state.theme.hex;
      this.state.lastStatusStr = nextStatus;
      this.state.lastStatusColor = nextStatusColor;
      this.state.statusText.setProperty(hmUI.prop.MORE, {
        text: nextStatus,
        color: nextStatusColor
      });
      this.syncFrameLoopCadence(snapshot, nowMs);
    }
  },

  scheduleFrameLoop(initialSnapshot, nowMs = Date.now()) {
    this.stopFrameLoop();
    if (!initialSnapshot || !initialSnapshot.isRunning || initialSnapshot.isOverdue) {
      this.scheduleIdleTick(initialSnapshot, nowMs);
      return;
    }
    const intervalMs = this.state.activeFrameIntervalMs;
    this.state.loopStartTimer = setTimeout(() => {
      this.state.loopStartTimer = null;
      if (this.state.navigating || this.state.activeView !== "timer" || !this.state.timerLogic) {
        return;
      }
      this.startRunningFrameLoop(intervalMs);
      this.handleFrameTick();
    }, LOOP_START_DELAY_MS);
  },

  startRunningFrameLoop(intervalMs = this.state.activeFrameIntervalMs) {
    this.stopFrameLoop();
    this.state.frameMode = "running";
    this.state.frameIntervalMs = intervalMs;
    this.state.frameTimer = setInterval(() => {
      this.handleFrameTick();
    }, intervalMs);
  },

  scheduleIdleTick(snapshot, nowMs = Date.now()) {
    this.stopFrameLoop();
    if (!snapshot) return;

    if (snapshot.isOverdue) {
      this.state.frameMode = "overdue";
      const delayMs = computeOverdueNextTickDelayMs(snapshot.remainingMs);
      this.state.idleTickTimer = setTimeout(() => {
        this.state.idleTickTimer = null;
        if (this.state.navigating || this.state.activeView !== "timer" || !this.state.timerLogic) {
          return;
        }
        this.handleFrameTick();
        if (
          this.state.activeView === "timer" &&
          this.state.timerLogic &&
          this.state.frameMode === "overdue"
        ) {
          const tickNow = Date.now();
          const cur = this.state.timerLogic.evaluateInto(tickNow, this.state.snapshotBuf);
          this.scheduleIdleTick(cur, tickNow);
        }
      }, delayMs);
      return;
    }

    // PAUSED: wake once per minute solely to refresh the top HH:MM clock
    this.state.frameMode = "paused";
    const delayMs = Math.max(1000, this.state.nextClockUpdateAtMs - nowMs);
    this.state.idleTickTimer = setTimeout(() => {
      this.state.idleTickTimer = null;
      if (this.state.navigating || this.state.activeView !== "timer" || !this.state.timerLogic) {
        return;
      }
      const tickNow = Date.now();
      this.refreshClockDisplay(tickNow, true);
      if (this.state.frameMode === "paused") {
        this.scheduleIdleTick(this.state.snapshotBuf, tickNow);
      }
    }, delayMs);
  },

  syncFrameLoopCadence(snapshot, nowMs = Date.now()) {
    if (snapshot && snapshot.isRunning && !snapshot.isOverdue) {
      const desiredMs = this.state.activeFrameIntervalMs;
      if (this.state.frameMode === "running" && this.state.frameIntervalMs === desiredMs) {
        return;
      }
      this.startRunningFrameLoop(desiredMs);
      return;
    }
    this.scheduleIdleTick(snapshot, nowMs);
  },

  stopFrameLoop() {
    if (this.state.loopStartTimer !== null) {
      clearTimeout(this.state.loopStartTimer);
      this.state.loopStartTimer = null;
    }
    if (this.state.frameTimer !== null) {
      clearInterval(this.state.frameTimer);
      this.state.frameTimer = null;
    }
    if (this.state.idleTickTimer !== null) {
      clearTimeout(this.state.idleTickTimer);
      this.state.idleTickTimer = null;
    }
    this.state.frameMode = "none";
    this.state.frameIntervalMs = 0;
  },

  scheduleBgDueTimer(nowMs = Date.now()) {
    this.stopBgDueTimer();
    const { timerManager } = this.state.services;
    const delayMs = timerManager.getNextBackgroundDueDelayMs(nowMs, this.state.activeTimerId);
    if (delayMs === null) {
      return;
    }
    this.state.bgDueTimer = setTimeout(() => {
      this.state.bgDueTimer = null;
      if (this.state.navigating || this.state.activeView !== "timer") return;
      const fireNow = Date.now();
      const otherFinishedId = timerManager.findAndClaimFinishedTimer(
        fireNow,
        this.state.activeTimerId,
        { deferIo: true }
      );
      if (otherFinishedId) {
        this.openTimerView(otherFinishedId, { triggerFinishAlert: true, nowMs: fireNow });
      } else {
        this.scheduleBgDueTimer(fireNow);
      }
    }, Math.max(20, delayMs));
  },

  stopBgDueTimer() {
    if (this.state.bgDueTimer !== null) {
      clearTimeout(this.state.bgDueTimer);
      this.state.bgDueTimer = null;
    }
  },

  handleFrameTick() {
    if (this.state.navigating || this.state.activeView !== "timer" || !this.state.timerLogic) {
      return;
    }
    const { timerManager, haptic } = this.state.services;
    const nowMs = Date.now();
    const snapshot = this.state.timerLogic.evaluateInto(nowMs, this.state.snapshotBuf);

    if (snapshot.shouldFinishVibrate) {
      haptic.finishSequence(PAGE_OWNER);
      timerManager.markAlarmFired(this.state.activeTimerId, { deferIo: "on_exit" });
    } else if (snapshot.shouldTickVibrate) {
      haptic.tick(PAGE_OWNER);
    }

    const wasOverdue = this.state.lastOverdueVisual;
    this.syncArcRing(snapshot.endAngle, snapshot.isOverdue);

    if (snapshot.isOverdue && !wasOverdue) {
      const nextStatus = this.getStatusLabel(snapshot);
      this.state.lastStatusStr = nextStatus;
      this.state.lastStatusColor = TIMER_COLORS.OVERDUE_RED;
      this.state.statusText.setProperty(hmUI.prop.MORE, {
        text: nextStatus,
        color: TIMER_COLORS.OVERDUE_RED
      });
      this.syncFrameLoopCadence(snapshot, nowMs);
    }

    if (snapshot.secondaryAction !== this.state.lastSecondaryAction) {
      this.syncSecondaryIcon(snapshot.secondaryAction);
    }

    const nextColor = snapshot.isOverdue
      ? TIMER_COLORS.OVERDUE_RED
      : TIMER_COLORS.TEXT_PRIMARY;

    if (
      snapshot.formattedTime !== this.state.lastCountdownStr ||
      nextColor !== this.state.lastCountdownColor
    ) {
      const sizeChanged = snapshot.formattedTime.length !== this.state.lastCountdownStr.length;
      this.state.lastCountdownStr = snapshot.formattedTime;
      this.state.lastCountdownColor = nextColor;

      const updateProps = {
        text: snapshot.formattedTime,
        color: nextColor
      };
      if (sizeChanged) {
        updateProps.text_size = getCountdownTextSize(snapshot.formattedTime);
      }
      this.state.countdownText.setProperty(hmUI.prop.MORE, updateProps);
    }

    this.refreshClockDisplay(nowMs, false);
  },

  // =========================================================================
  // BACK GESTURE & LIFECYCLE CLEANUP
  // =========================================================================

  bindBackHandlers() {
    if (!this.state.gestureActive) {
      try {
        onGesture({
          callback: (event) => {
            if (event === GESTURE_RIGHT) {
              return this.handleBackAction();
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
              return this.handleBackAction();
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

  handleBackAction() {
    if (this.state.navigating) return true;
    if (this.state.activeView === "timer") {
      this.closeTimerView();
      return true;
    }
    const action = this.state.logic ? this.state.logic.getBackAction() : "exit_app";
    if (action === "close_overlay") {
      this.state.services.haptic.tap(PAGE_OWNER);
      this.hideActionOverlay();
      return true;
    }
    this.state.navigating = true;
    this.stopRefreshLoop();
    this.stopHomeBgDueTimer();
    this.stopFrameLoop();
    this.stopBgDueTimer();
    this.unbindBackHandlers();
    exit();
    return true;
  },

  onDestroy() {
    this.stopRefreshLoop();
    this.stopHomeBgDueTimer();
    this.stopFrameLoop();
    this.stopBgDueTimer();
    this.unbindBackHandlers();
    if (this.state.services) {
      if (this.state.services.timerManager) {
        this.state.services.timerManager.flushPending();
      }
      if (this.state.services.display) {
        this.state.services.display.setTimerWakeUpRelaunch(false);
      }
      if (this.state.services.haptic) {
        this.state.services.haptic.stop(PAGE_OWNER);
      }
    }
    try {
      setScrollLock({ lock: false });
    } catch {
      // ignore
    }
  }
}));
