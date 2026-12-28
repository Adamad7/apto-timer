/**
 * Home Screen (Timer List / Picker) controller for Zepp OS 3.0.
 * Lifecycle: onInit -> build -> onDestroy.
 */
import * as hmUI from "@zos/ui";
import * as timer from "@zos/timer";
import { push, replace } from "@zos/router";
import { getScrollTop, setScrollLock, setScrollMode, SCROLL_MODE_FREE } from "@zos/page";
import { getText } from "@zos/i18n";
import { log as Logger } from "@zos/utils";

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
import { storage } from "../../../services/storage.js";
import { timerManager } from "../../../services/timerManager.js";
import { haptic } from "../../../services/haptic.js";
import { consumeAppAlarmParam } from "../../../services/appState.js";
import { isLightColor, dimColor } from "../../../utils/themes.js";
import { calculateCardProgressRect } from "../../../utils/timerEngine.js";

const logger = Logger.getLogger("apto-home-page");

const REFRESH_INTERVAL_MS = 150;
const LONG_PRESS_CLICK_GUARD_MS = 450;

Page({
  state: {
    logic: null,
    theme: null,
    refreshTimer: null,
    cardWidgets: {},
    overlayWidgets: [],
    lastLongPressAt: 0,
    scrollLocked: false,
    navigating: false
  },

  onInit() {
    this.state.cardWidgets = {};
    this.state.overlayWidgets = [];
    this.state.lastLongPressAt = 0;
    this.state.scrollLocked = false;
    this.state.navigating = false;
  },

  build() {
    // Handle cold-start alarm wakeup if routed through home
    const wakeParam = consumeAppAlarmParam();
    if (wakeParam && wakeParam.timerId && wakeParam.fromAlarm) {
      this.state.navigating = true;
      replace({
        url: "page/gt/timer/index.page",
        params: JSON.stringify(wakeParam)
      });
      return;
    }

    const nowMs = Date.now();
    // If any background timer already finished before opening Home, jump directly to it
    const dueTimerId = timerManager.findAndClaimFinishedTimer(nowMs);
    if (dueTimerId) {
      this.state.navigating = true;
      push({
        url: "page/gt/timer/index.page",
        params: JSON.stringify({ timerId: dueTimerId, triggerFinishAlert: true })
      });
      return;
    }

    this.state.theme = storage.getActiveTheme();
    const timers = timerManager.getTimers(nowMs);
    const sessions = timerManager.getSessions();
    this.state.logic = new HomeScreenLogic({ timers, sessions });

    try {
      setScrollMode({ mode: SCROLL_MODE_FREE });
    } catch (e) {
      logger.warn("setScrollMode fallback:", e);
    }

    const totalH = getTotalContentHeight(timers.length);

    // Pure black AMOLED background spanning full scroll height
    hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: 0,
      y: 0,
      w: SCREEN_SIZE,
      h: totalH,
      color: HOME_COLORS.BG
    });

    this.renderHeader();

    if (this.state.logic.isEmpty) {
      this.renderEmptyState();
    } else {
      this.renderTimerGrid(nowMs);
    }

    if (this.state.logic.hasActiveSessions) {
      this.startRefreshLoop();
    }
  },

  renderHeader() {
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
    hmUI.createWidget(hmUI.widget.BUTTON, {
      x: HEADER_LAYOUT.ADD_X,
      y: HEADER_LAYOUT.Y,
      w: HEADER_LAYOUT.BTN_W,
      h: HEADER_LAYOUT.BTN_H,
      radius: HEADER_LAYOUT.BTN_RADIUS,
      normal_color: addNormal,
      press_color: addPress,
      click_func: () => {
        if (!canAdd || this.state.overlayWidgets.length > 0) return;
        haptic.tap();
        push({
          url: "page/gt/editor/index.page",
          params: JSON.stringify({ mode: "create" })
        });
      }
    });

    const addIcon = hmUI.createWidget(hmUI.widget.IMG, {
      x: HEADER_LAYOUT.ADD_X + Math.floor((HEADER_LAYOUT.BTN_W - HEADER_LAYOUT.ICON_SIZE) / 2),
      y: HEADER_LAYOUT.Y + Math.floor((HEADER_LAYOUT.BTN_H - HEADER_LAYOUT.ICON_SIZE) / 2),
      src: plusIcon
    });
    if (typeof addIcon.setEnable === "function") {
      addIcon.setEnable(false);
    }

    // Settings (gear) button
    hmUI.createWidget(hmUI.widget.BUTTON, {
      x: HEADER_LAYOUT.SETTINGS_X,
      y: HEADER_LAYOUT.Y,
      w: HEADER_LAYOUT.BTN_W,
      h: HEADER_LAYOUT.BTN_H,
      radius: HEADER_LAYOUT.BTN_RADIUS,
      normal_color: HOME_COLORS.BTN_NEUTRAL,
      press_color: HOME_COLORS.BTN_NEUTRAL_PRESS,
      click_func: () => {
        if (this.state.overlayWidgets.length > 0) return;
        haptic.tap();
        push({
          url: "page/gt/settings/index.page"
        });
      }
    });

    const settingsIcon = hmUI.createWidget(hmUI.widget.IMG, {
      x: HEADER_LAYOUT.SETTINGS_X + Math.floor((HEADER_LAYOUT.BTN_W - HEADER_LAYOUT.ICON_SIZE) / 2),
      y: HEADER_LAYOUT.Y + Math.floor((HEADER_LAYOUT.BTN_H - HEADER_LAYOUT.ICON_SIZE) / 2),
      src: "image/ic_settings.png"
    });
    if (typeof settingsIcon.setEnable === "function") {
      settingsIcon.setEnable(false);
    }
  },

  renderEmptyState() {
    hmUI.createWidget(hmUI.widget.IMG, {
      x: EMPTY_STATE_LAYOUT.ICON_X,
      y: EMPTY_STATE_LAYOUT.ICON_Y,
      src: "image/ic_empty_timer.png"
    });

    hmUI.createWidget(hmUI.widget.TEXT, {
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

  renderTimerGrid(nowMs) {
    const cards = this.state.logic.getCardViewModels(nowMs);
    const accentHex = this.state.theme.hex;
    const progressColor = dimColor(accentHex, 0.32);

    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      const cardX = GRID_LAYOUT.COL_X[card.col];
      const cardY = GRID_LAYOUT.START_Y + card.row * GRID_LAYOUT.ROW_STRIDE;

      // Interactive rounded card base (handles both tap & long-press cleanly during scroll)
      hmUI.createWidget(hmUI.widget.BUTTON, {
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
      });

      // Running timer background progress bar shrinking from left to right
      const rect = card.isActive
        ? calculateCardProgressRect(cardX, GRID_LAYOUT.CARD_W, card.progress, GRID_LAYOUT.CARD_RADIUS)
        : { x: cardX, w: 0, radius: 0 };

      const progressFill = hmUI.createWidget(hmUI.widget.FILL_RECT, {
        x: card.isOverdue ? cardX : rect.x,
        y: cardY,
        w: card.isOverdue ? GRID_LAYOUT.CARD_W : rect.w,
        h: GRID_LAYOUT.CARD_H,
        radius: card.isOverdue ? GRID_LAYOUT.CARD_RADIUS : rect.radius,
        color: card.isOverdue ? HOME_COLORS.OVERDUE_FILL : progressColor
      });
      if (typeof progressFill.setEnable === "function") {
        progressFill.setEnable(false);
      }
      if (!card.isActive || (rect.w <= 0 && !card.isOverdue)) {
        progressFill.setProperty(hmUI.prop.VISIBLE, false);
      }

      // Subtle card border (accented when active)
      const borderColor = card.isOverdue
        ? HOME_COLORS.OVERDUE_ACCENT
        : card.isActive
        ? accentHex
        : HOME_COLORS.CARD_BORDER;

      const borderRect = hmUI.createWidget(hmUI.widget.STROKE_RECT, {
        x: cardX,
        y: cardY,
        w: GRID_LAYOUT.CARD_W,
        h: GRID_LAYOUT.CARD_H,
        radius: GRID_LAYOUT.CARD_RADIUS,
        line_width: card.isActive ? 2 : 1,
        color: borderColor
      });
      if (typeof borderRect.setEnable === "function") {
        borderRect.setEnable(false);
      }

      // Duration / Live countdown text
      const hasIcons = card.keepScreenOn || card.hasTicking;
      const textY = hasIcons ? cardY + 14 : cardY + 26;
      const timeText = hmUI.createWidget(hmUI.widget.TEXT, {
        x: cardX + 8,
        y: textY,
        w: GRID_LAYOUT.CARD_W - 16,
        h: 58,
        text: card.displayTime,
        color: card.isOverdue ? HOME_COLORS.OVERDUE_ACCENT : HOME_COLORS.TEXT_PRIMARY,
        text_size: getCardTextSize(card.displayTime),
        ...TEXT_CENTER_ALIGN
      });
      if (typeof timeText.setEnable === "function") {
        timeText.setEnable(false);
      }

      // Feature indicator icons (identical to Editor icons; hidden when disabled)
      if (hasIcons) {
        const iconList = [];
        if (card.keepScreenOn) iconList.push("image/ic_screen_on_sm.png");
        if (card.hasTicking) iconList.push("image/ic_ticking_sm.png");

        const totalIconsW =
          iconList.length * GRID_LAYOUT.ICON_SM + (iconList.length - 1) * GRID_LAYOUT.ICON_GAP;
        let iconX = cardX + Math.floor((GRID_LAYOUT.CARD_W - totalIconsW) / 2);
        const iconY = cardY + GRID_LAYOUT.CARD_H - GRID_LAYOUT.ICON_BOTTOM_OFFSET;

        for (let k = 0; k < iconList.length; k++) {
          const ic = hmUI.createWidget(hmUI.widget.IMG, {
            x: iconX,
            y: iconY,
            src: iconList[k]
          });
          if (typeof ic.setEnable === "function") {
            ic.setEnable(false);
          }
          iconX += GRID_LAYOUT.ICON_SM + GRID_LAYOUT.ICON_GAP;
        }
      }

      this.state.cardWidgets[card.id] = {
        cardX,
        cardY,
        progressFill,
        borderRect,
        timeText,
        lastText: card.displayTime,
        lastFillX: rect.x,
        lastFillW: rect.w,
        lastOverdue: card.isOverdue
      };
    }
  },

  handleCardTap(timerId) {
    if (this.state.overlayWidgets.length > 0 || this.state.navigating) {
      return;
    }
    if (Date.now() - this.state.lastLongPressAt < LONG_PRESS_CLICK_GUARD_MS) {
      return;
    }

    haptic.tap();
    if (!this.state.logic.isTimerActive(timerId)) {
      timerManager.startTimer(timerId, Date.now());
    }

    this.state.navigating = true;
    this.stopRefreshLoop();
    push({
      url: "page/gt/timer/index.page",
      params: JSON.stringify({ timerId })
    });
  },

  handleCardLongPress(timerId) {
    if (this.state.overlayWidgets.length > 0 || this.state.navigating) {
      return;
    }
    this.state.lastLongPressAt = Date.now();

    // Running/paused timers cannot be edited or deleted
    if (!this.state.logic.openOverlay(timerId)) {
      return;
    }

    haptic.tap();
    this.showActionOverlay();
  },

  showActionOverlay() {
    const target = this.state.logic.getOverlayTarget();
    if (!target) return;

    let offsetY = 0;
    try {
      const scrollTop = getScrollTop();
      offsetY = typeof scrollTop === "number" ? -scrollTop : 0;
    } catch {
      offsetY = 0;
    }

    try {
      setScrollLock({ lock: true });
      this.state.scrollLocked = true;
    } catch (e) {
      logger.warn("setScrollLock error:", e);
    }

    const widgets = [];

    // Backdrop panel that dismisses overlay when tapped outside action buttons
    const backdrop = hmUI.createWidget(hmUI.widget.BUTTON, {
      x: 0,
      y: offsetY,
      w: SCREEN_SIZE,
      h: SCREEN_SIZE,
      normal_color: HOME_COLORS.OVERLAY_SCRIM,
      press_color: HOME_COLORS.OVERLAY_SCRIM,
      click_func: () => {
        haptic.tap();
        this.hideActionOverlay();
      }
    });
    widgets.push(backdrop);

    // Selected timer duration header
    const title = hmUI.createWidget(hmUI.widget.TEXT, {
      x: 60,
      y: offsetY + OVERLAY_LAYOUT.TITLE_Y,
      w: SCREEN_SIZE - 120,
      h: OVERLAY_LAYOUT.TITLE_H,
      text: target.formattedDuration,
      color: HOME_COLORS.TEXT_PRIMARY,
      text_size: OVERLAY_LAYOUT.TITLE_SIZE,
      ...TEXT_CENTER_ALIGN
    });
    if (typeof title.setEnable === "function") title.setEnable(false);
    widgets.push(title);

    // Delete button (deletes immediately on tap, no extra confirmation)
    const deleteBtn = hmUI.createWidget(hmUI.widget.BUTTON, {
      x: OVERLAY_LAYOUT.BTN_X,
      y: offsetY + OVERLAY_LAYOUT.DELETE_Y,
      w: OVERLAY_LAYOUT.BTN_W,
      h: OVERLAY_LAYOUT.BTN_H,
      radius: OVERLAY_LAYOUT.BTN_RADIUS,
      normal_color: HOME_COLORS.DELETE_BG,
      press_color: HOME_COLORS.DELETE_PRESS,
      click_func: () => {
        haptic.tap();
        timerManager.removeTimer(target.id);
        this.hideActionOverlay();
        this.state.navigating = true;
        this.stopRefreshLoop();
        replace({ url: "page/gt/home/index.page" });
      }
    });
    widgets.push(deleteBtn);

    const deleteIcon = hmUI.createWidget(hmUI.widget.IMG, {
      x: OVERLAY_LAYOUT.BTN_X + OVERLAY_LAYOUT.ICON_OFFSET_X,
      y:
        offsetY +
        OVERLAY_LAYOUT.DELETE_Y +
        Math.floor((OVERLAY_LAYOUT.BTN_H - OVERLAY_LAYOUT.ICON_SIZE) / 2),
      src: "image/ic_delete.png"
    });
    if (typeof deleteIcon.setEnable === "function") deleteIcon.setEnable(false);
    widgets.push(deleteIcon);

    const deleteLabel = hmUI.createWidget(hmUI.widget.TEXT, {
      x: OVERLAY_LAYOUT.BTN_X + OVERLAY_LAYOUT.LABEL_OFFSET_X,
      y: offsetY + OVERLAY_LAYOUT.DELETE_Y,
      w: OVERLAY_LAYOUT.BTN_W - OVERLAY_LAYOUT.LABEL_OFFSET_X - 24,
      h: OVERLAY_LAYOUT.BTN_H,
      text: getText("overlay_delete"),
      color: HOME_COLORS.TEXT_PRIMARY,
      text_size: OVERLAY_LAYOUT.LABEL_SIZE,
      align_h: hmUI.align.LEFT,
      align_v: hmUI.align.CENTER_V
    });
    if (typeof deleteLabel.setEnable === "function") deleteLabel.setEnable(false);
    widgets.push(deleteLabel);

    // Edit button (opens Editor pre-filled with this timer's values)
    const editBtn = hmUI.createWidget(hmUI.widget.BUTTON, {
      x: OVERLAY_LAYOUT.BTN_X,
      y: offsetY + OVERLAY_LAYOUT.EDIT_Y,
      w: OVERLAY_LAYOUT.BTN_W,
      h: OVERLAY_LAYOUT.BTN_H,
      radius: OVERLAY_LAYOUT.BTN_RADIUS,
      normal_color: HOME_COLORS.BTN_NEUTRAL,
      press_color: HOME_COLORS.BTN_NEUTRAL_PRESS,
      click_func: () => {
        haptic.tap();
        const editId = target.id;
        this.hideActionOverlay();
        this.state.navigating = true;
        this.stopRefreshLoop();
        push({
          url: "page/gt/editor/index.page",
          params: JSON.stringify({ mode: "edit", timerId: editId })
        });
      }
    });
    widgets.push(editBtn);

    const editIcon = hmUI.createWidget(hmUI.widget.IMG, {
      x: OVERLAY_LAYOUT.BTN_X + OVERLAY_LAYOUT.ICON_OFFSET_X,
      y:
        offsetY +
        OVERLAY_LAYOUT.EDIT_Y +
        Math.floor((OVERLAY_LAYOUT.BTN_H - OVERLAY_LAYOUT.ICON_SIZE) / 2),
      src: "image/ic_edit.png"
    });
    if (typeof editIcon.setEnable === "function") editIcon.setEnable(false);
    widgets.push(editIcon);

    const editLabel = hmUI.createWidget(hmUI.widget.TEXT, {
      x: OVERLAY_LAYOUT.BTN_X + OVERLAY_LAYOUT.LABEL_OFFSET_X,
      y: offsetY + OVERLAY_LAYOUT.EDIT_Y,
      w: OVERLAY_LAYOUT.BTN_W - OVERLAY_LAYOUT.LABEL_OFFSET_X - 24,
      h: OVERLAY_LAYOUT.BTN_H,
      text: getText("overlay_edit"),
      color: HOME_COLORS.TEXT_PRIMARY,
      text_size: OVERLAY_LAYOUT.LABEL_SIZE,
      align_h: hmUI.align.LEFT,
      align_v: hmUI.align.CENTER_V
    });
    if (typeof editLabel.setEnable === "function") editLabel.setEnable(false);
    widgets.push(editLabel);

    this.state.overlayWidgets = widgets;
  },

  hideActionOverlay() {
    this.state.logic.closeOverlay();
    for (let i = 0; i < this.state.overlayWidgets.length; i++) {
      try {
        hmUI.deleteWidget(this.state.overlayWidgets[i]);
      } catch {
        // ignore already removed widget
      }
    }
    this.state.overlayWidgets = [];

    if (this.state.scrollLocked) {
      try {
        setScrollLock({ lock: false });
      } catch {
        // ignore
      }
      this.state.scrollLocked = false;
    }
  },

  startRefreshLoop() {
    this.stopRefreshLoop();
    this.state.refreshTimer = timer.createTimer(
      REFRESH_INTERVAL_MS,
      REFRESH_INTERVAL_MS,
      () => {
        this.handleRefreshTick();
      },
      {}
    );
  },

  handleRefreshTick() {
    if (this.state.navigating) return;
    const nowMs = Date.now();

    // If any background timer just finished, jump to its active countdown screen immediately
    const finishedId = timerManager.findAndClaimFinishedTimer(nowMs);
    if (finishedId) {
      this.state.navigating = true;
      this.stopRefreshLoop();
      this.hideActionOverlay();
      push({
        url: "page/gt/timer/index.page",
        params: JSON.stringify({ timerId: finishedId, triggerFinishAlert: true })
      });
      return;
    }

    const cards = this.state.logic.getCardViewModels(nowMs);
    for (let i = 0; i < cards.length; i++) {
      const card = cards[i];
      if (!card.isActive) continue;
      const refs = this.state.cardWidgets[card.id];
      if (!refs) continue;

      if (card.displayTime !== refs.lastText) {
        refs.lastText = card.displayTime;
        refs.timeText.setProperty(hmUI.prop.MORE, {
          text: card.displayTime,
          text_size: getCardTextSize(card.displayTime),
          color: card.isOverdue ? HOME_COLORS.OVERDUE_ACCENT : HOME_COLORS.TEXT_PRIMARY
        });
      }

      if (card.isOverdue) {
        if (!refs.lastOverdue) {
          refs.lastOverdue = true;
          refs.progressFill.setProperty(hmUI.prop.VISIBLE, true);
          refs.progressFill.setProperty(hmUI.prop.MORE, {
            x: refs.cardX,
            w: GRID_LAYOUT.CARD_W,
            radius: GRID_LAYOUT.CARD_RADIUS,
            color: HOME_COLORS.OVERDUE_FILL
          });
          refs.borderRect.setProperty(hmUI.prop.MORE, {
            color: HOME_COLORS.OVERDUE_ACCENT
          });
        }
      } else {
        const rect = calculateCardProgressRect(
          refs.cardX,
          GRID_LAYOUT.CARD_W,
          card.progress,
          GRID_LAYOUT.CARD_RADIUS
        );
        if (rect.x !== refs.lastFillX || rect.w !== refs.lastFillW) {
          refs.lastFillX = rect.x;
          refs.lastFillW = rect.w;
          if (rect.w <= 0) {
            refs.progressFill.setProperty(hmUI.prop.VISIBLE, false);
          } else {
            refs.progressFill.setProperty(hmUI.prop.VISIBLE, true);
            refs.progressFill.setProperty(hmUI.prop.MORE, {
              x: rect.x,
              w: rect.w,
              radius: rect.radius
            });
          }
        }
      }
    }
  },

  stopRefreshLoop() {
    if (this.state.refreshTimer) {
      timer.stopTimer(this.state.refreshTimer);
      this.state.refreshTimer = null;
    }
  },

  onDestroy() {
    logger.info("Destroying Home page");
    this.stopRefreshLoop();
    if (this.state.scrollLocked) {
      try {
        setScrollLock({ lock: false });
      } catch {
        // ignore
      }
      this.state.scrollLocked = false;
    }
    haptic.stop();
  }
});
