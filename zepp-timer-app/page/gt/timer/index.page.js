/**
 * Active Timer Screen controller for Zepp OS 3.0.
 * Features:
 *  - Full-screen 480x480 solid 360° outer arc shrinking smoothly at ~30 FPS (33ms)
 *  - Top current time indicator adapting to system 12h / 24h watch settings
 *  - Large center countdown with smooth digit-change animation & original duration subtitle
 *  - Bottom Cancel (stop/reset & return) + Pause/Resume buttons
 *  - Keep Screen On active ONLY while on this screen and timer.keepScreenOn === true
 *  - Gentle interval ticking active ONLY while on this screen and actively counting down
 *  - 3 distinct finish vibrations & negative overdue counting (-0:05) until Cancel is pressed
 *  - Background continuity when leaving without canceling
 */
import * as hmUI from "@zos/ui";
import { back, replace } from "@zos/router";
import { setScrollLock } from "@zos/page";
import { getText } from "@zos/i18n";
import { log as Logger } from "@zos/utils";

import { SafePage } from "../../../services/safeLifecycle.js";

import { ActiveTimerLogic } from "./index.class.js";
import {
  SCREEN_SIZE,
  TIMER_COLORS,
  RING_STYLE,
  TIMER_LAYOUT,
  CENTER_ALIGN,
  getCountdownTextSize
} from "./index.style.js";
import { storage } from "../../../services/storage.js";
import { timerManager } from "../../../services/timerManager.js";
import { haptic } from "../../../services/haptic.js";
import {
  enableKeepScreenOn,
  disableKeepScreenOn,
  setTimerWakeUpRelaunch
} from "../../../services/display.js";
import { clockService } from "../../../services/clock.js";
import { parseRouteParams, consumeAppAlarmParam } from "../../../services/appState.js";
import { isLightColor, dimColor, blendColors } from "../../../utils/themes.js";

const logger = Logger.getLogger("apto-timer-page");

const FRAME_INTERVAL_MS = 33; // ~30 FPS smooth arc & digit animation
const CLOCK_CHECK_INTERVAL_MS = 1000;
const BG_CHECK_INTERVAL_MS = 500;

SafePage("TimerPage", {
  state: {
    params: {},
    timerId: null,
    launchedFromAlarm: false,
    theme: null,
    logic: null,
    frameTimer: null,
    keepScreenActive: false,
    navigating: false,

    // Widget refs (mutated via setProperty, never recreated in animation loop)
    bgArc: null,
    progressArc: null,
    clockText: null,
    countdownText: null,
    originalText: null,
    statusText: null,
    toggleBtn: null,
    toggleIcon: null,

    // Cached values to avoid redundant setProperty calls
    lastClockStr: "",
    lastClockCheckMs: 0,
    lastBgCheckMs: 0,
    lastCountdownStr: "",
    lastCountdownY: TIMER_LAYOUT.COUNTDOWN_BASE_Y,
    lastCountdownColor: TIMER_COLORS.TEXT_PRIMARY,
    lastEndAngle: 270,
    lastOverdueVisual: false
  },

  onInit(rawParams) {
    let parsed = parseRouteParams(rawParams);
    if (!parsed.timerId) {
      const appWake = consumeAppAlarmParam();
      if (appWake && appWake.timerId) {
        parsed = appWake;
      }
    }
    this.state.params = parsed;
    this.state.timerId = parsed.timerId || null;
    this.state.launchedFromAlarm = Boolean(parsed.fromAlarm);
    this.state.keepScreenActive = false;
    this.state.navigating = false;
    this.state.lastClockCheckMs = 0;
    this.state.lastBgCheckMs = 0;
  },

  build() {
    const nowMs = Date.now();
    this.state.theme = storage.getActiveTheme();

    const timerDef = this.state.timerId
      ? timerManager.getTimerById(this.state.timerId, nowMs)
      : null;

    if (!timerDef) {
      logger.warn("Timer not found, returning to Home");
      this.navigateToHome();
      return;
    }

    let session = timerManager.getSession(timerDef.id);
    if (!session) {
      const started = timerManager.startTimer(timerDef.id, nowMs);
      session = started ? started.session : null;
    }

    if (!session) {
      this.navigateToHome();
      return;
    }

    const pendingFinishAlert = Boolean(
      this.state.params.fromAlarm || this.state.params.triggerFinishAlert
    );
    if (pendingFinishAlert) {
      session = timerManager.markAlarmFired(timerDef.id) || session;
    }

    this.state.logic = new ActiveTimerLogic({
      timer: timerDef,
      session,
      nowMs,
      pendingFinishAlert
    });

    try {
      setScrollLock({ lock: true });
    } catch (e) {
      logger.warn("setScrollLock error:", e);
    }

    // Keep screen on ONLY while viewing a timer with keepScreenOn === true
    if (this.state.logic.keepScreenOn) {
      enableKeepScreenOn();
      this.state.keepScreenActive = true;
    } else {
      // Allow normal screen timeout, but return to this active timer when waking watch
      setTimerWakeUpRelaunch(true);
    }

    const initialSnapshot = this.state.logic.evaluate(nowMs);
    this.buildWidgets(initialSnapshot);

    if (initialSnapshot.shouldFinishVibrate) {
      timerManager.markAlarmFired(this.state.timerId);
      haptic.finishSequence();
    }

    this.startFrameLoop();
  },

  buildWidgets(snapshot) {
    const accentHex = this.state.theme.hex;

    // Pure black AMOLED background
    hmUI.createWidget(hmUI.widget.FILL_RECT, {
      x: 0,
      y: 0,
      w: SCREEN_SIZE,
      h: SCREEN_SIZE,
      color: TIMER_COLORS.BG
    });

    // Outer background track ring (480x480, centered at 240, 240)
    this.state.bgArc = hmUI.createWidget(hmUI.widget.ARC, {
      ...RING_STYLE,
      color: snapshot.isOverdue ? TIMER_COLORS.OVERDUE_RED : TIMER_COLORS.TRACK_ARC
    });

    // Outer solid progress ring smoothly shrinking from 360° -> 0°
    this.state.progressArc = hmUI.createWidget(hmUI.widget.ARC, {
      ...RING_STYLE,
      end_angle: snapshot.endAngle,
      color: accentHex
    });
    this.state.lastEndAngle = snapshot.endAngle;
    this.state.lastOverdueVisual = snapshot.isOverdue;
    if (snapshot.isOverdue) {
      this.state.progressArc.setProperty(hmUI.prop.VISIBLE, false);
    }

    // Top current time indicator (system 12h / 24h)
    const clockStr = clockService.getFormattedCurrentTime();
    this.state.lastClockStr = clockStr;
    this.state.lastClockCheckMs = Date.now();
    this.state.clockText = hmUI.createWidget(hmUI.widget.TEXT, {
      x: TIMER_LAYOUT.CLOCK_X,
      y: TIMER_LAYOUT.CLOCK_Y,
      w: TIMER_LAYOUT.CLOCK_W,
      h: TIMER_LAYOUT.CLOCK_H,
      text: clockStr,
      color: TIMER_COLORS.TEXT_CLOCK,
      text_size: TIMER_LAYOUT.CLOCK_SIZE,
      ...CENTER_ALIGN
    });

    // Center large countdown display
    const initColor = snapshot.isOverdue ? TIMER_COLORS.OVERDUE_RED : TIMER_COLORS.TEXT_PRIMARY;
    this.state.lastCountdownStr = snapshot.formattedTime;
    this.state.lastCountdownY = TIMER_LAYOUT.COUNTDOWN_BASE_Y;
    this.state.lastCountdownColor = initColor;
    this.state.countdownText = hmUI.createWidget(hmUI.widget.TEXT, {
      x: TIMER_LAYOUT.COUNTDOWN_X,
      y: TIMER_LAYOUT.COUNTDOWN_BASE_Y,
      w: TIMER_LAYOUT.COUNTDOWN_W,
      h: TIMER_LAYOUT.COUNTDOWN_H,
      text: snapshot.formattedTime,
      color: initColor,
      text_size: getCountdownTextSize(snapshot.formattedTime),
      ...CENTER_ALIGN
    });

    // Small text below countdown showing original duration (no leading zeros)
    this.state.originalText = hmUI.createWidget(hmUI.widget.TEXT, {
      x: TIMER_LAYOUT.ORIGINAL_X,
      y: TIMER_LAYOUT.ORIGINAL_Y,
      w: TIMER_LAYOUT.ORIGINAL_W,
      h: TIMER_LAYOUT.ORIGINAL_H,
      text: snapshot.originalDurationText,
      color: TIMER_COLORS.TEXT_ORIGINAL,
      text_size: TIMER_LAYOUT.ORIGINAL_SIZE,
      ...CENTER_ALIGN
    });

    // Subtle status label (Paused / Time's up / blank when counting normally)
    this.state.statusText = hmUI.createWidget(hmUI.widget.TEXT, {
      x: TIMER_LAYOUT.STATUS_X,
      y: TIMER_LAYOUT.STATUS_Y,
      w: TIMER_LAYOUT.STATUS_W,
      h: TIMER_LAYOUT.STATUS_H,
      text: this.getStatusLabel(snapshot),
      color: snapshot.isOverdue ? TIMER_COLORS.OVERDUE_RED : accentHex,
      text_size: TIMER_LAYOUT.STATUS_SIZE,
      ...CENTER_ALIGN
    });

    // Bottom buttons: Cancel | Pause/Resume
    const iconOffsetX = Math.floor((TIMER_LAYOUT.BTN_W - TIMER_LAYOUT.BTN_ICON_SIZE) / 2);
    const iconOffsetY = Math.floor((TIMER_LAYOUT.BTN_H - TIMER_LAYOUT.BTN_ICON_SIZE) / 2);

    hmUI.createWidget(hmUI.widget.BUTTON, {
      x: TIMER_LAYOUT.CANCEL_X,
      y: TIMER_LAYOUT.BTN_Y,
      w: TIMER_LAYOUT.BTN_W,
      h: TIMER_LAYOUT.BTN_H,
      radius: TIMER_LAYOUT.BTN_RADIUS,
      normal_color: TIMER_COLORS.BTN_CANCEL_BG,
      press_color: TIMER_COLORS.BTN_CANCEL_PRESS,
      click_func: () => {
        this.handleCancel();
      }
    });

    const cancelIcon = hmUI.createWidget(hmUI.widget.IMG, {
      x: TIMER_LAYOUT.CANCEL_X + iconOffsetX,
      y: TIMER_LAYOUT.BTN_Y + iconOffsetY,
      src: "image/ic_close.png"
    });
    if (typeof cancelIcon.setEnable === "function") cancelIcon.setEnable(false);

    this.state.toggleBtn = hmUI.createWidget(hmUI.widget.BUTTON, {
      x: TIMER_LAYOUT.TOGGLE_X,
      y: TIMER_LAYOUT.BTN_Y,
      w: TIMER_LAYOUT.BTN_W,
      h: TIMER_LAYOUT.BTN_H,
      radius: TIMER_LAYOUT.BTN_RADIUS,
      normal_color: accentHex,
      press_color: dimColor(accentHex, 0.72),
      click_func: () => {
        this.handlePauseResume();
      }
    });

    this.state.toggleIcon = hmUI.createWidget(hmUI.widget.IMG, {
      x: TIMER_LAYOUT.TOGGLE_X + iconOffsetX,
      y: TIMER_LAYOUT.BTN_Y + iconOffsetY,
      src: this.getToggleIconSrc(snapshot.isRunning)
    });
    if (typeof this.state.toggleIcon.setEnable === "function") {
      this.state.toggleIcon.setEnable(false);
    }
  },

  getStatusLabel(snapshot) {
    if (snapshot.isPaused) return getText("timer_paused");
    if (snapshot.isOverdue) return getText("timer_done");
    return "";
  },

  getToggleIconSrc(isRunning) {
    const lightAccent = isLightColor(this.state.theme.hex);
    if (isRunning) {
      return lightAccent ? "image/ic_pause_dark.png" : "image/ic_pause_light.png";
    }
    return lightAccent ? "image/ic_play_dark.png" : "image/ic_play_light.png";
  },

  handleCancel() {
    if (this.state.navigating) return;
    this.state.navigating = true;
    setTimerWakeUpRelaunch(false);
    haptic.stop();
    haptic.tap();
    this.stopFrameLoop();
    timerManager.cancelTimer(this.state.timerId);
    this.navigateToHome();
  },

  handlePauseResume() {
    if (this.state.navigating || !this.state.logic) return;
    haptic.tap();
    const nowMs = Date.now();
    let updatedSession = null;
    if (this.state.logic.isRunning) {
      updatedSession = timerManager.pauseTimer(this.state.timerId, nowMs);
    } else {
      updatedSession = timerManager.resumeTimer(this.state.timerId, nowMs);
    }

    if (updatedSession) {
      this.state.logic.syncSession(updatedSession, nowMs);
      const snapshot = this.state.logic.evaluate(nowMs);
      const iconOffsetX = Math.floor((TIMER_LAYOUT.BTN_W - TIMER_LAYOUT.BTN_ICON_SIZE) / 2);
      const iconOffsetY = Math.floor((TIMER_LAYOUT.BTN_H - TIMER_LAYOUT.BTN_ICON_SIZE) / 2);
      this.state.toggleIcon.setProperty(hmUI.prop.MORE, {
        x: TIMER_LAYOUT.TOGGLE_X + iconOffsetX,
        y: TIMER_LAYOUT.BTN_Y + iconOffsetY,
        src: this.getToggleIconSrc(snapshot.isRunning)
      });
      this.state.statusText.setProperty(hmUI.prop.MORE, {
        text: this.getStatusLabel(snapshot),
        color: snapshot.isOverdue ? TIMER_COLORS.OVERDUE_RED : this.state.theme.hex
      });
    }
  },

  startFrameLoop() {
    this.stopFrameLoop();
    this.state.frameTimer = setInterval(() => {
      this.handleFrameTick();
    }, FRAME_INTERVAL_MS);
  },

  handleFrameTick() {
    if (this.state.navigating || !this.state.logic) return;
    const nowMs = Date.now();
    const snapshot = this.state.logic.evaluate(nowMs);
    const accentHex = this.state.theme.hex;

    // 1. Trigger 3-vibration finish alert on zero crossing
    if (snapshot.shouldFinishVibrate) {
      timerManager.markAlarmFired(this.state.timerId);
      haptic.finishSequence();
    } else if (snapshot.shouldTickVibrate) {
      // 2. Gentle interval ticking (active ONLY on this screen while running > 0)
      haptic.tick();
    }

    // 3. Smooth outer arc mutation (zero widget allocation)
    if (snapshot.isOverdue) {
      if (!this.state.lastOverdueVisual) {
        this.state.lastOverdueVisual = true;
        this.state.progressArc.setProperty(hmUI.prop.VISIBLE, false);
        this.state.bgArc.setProperty(hmUI.prop.MORE, {
          color: TIMER_COLORS.OVERDUE_RED
        });
        this.state.statusText.setProperty(hmUI.prop.MORE, {
          text: this.getStatusLabel(snapshot),
          color: TIMER_COLORS.OVERDUE_RED
        });
      }
    } else {
      if (this.state.lastOverdueVisual) {
        this.state.lastOverdueVisual = false;
        this.state.progressArc.setProperty(hmUI.prop.VISIBLE, true);
        this.state.bgArc.setProperty(hmUI.prop.MORE, {
          color: TIMER_COLORS.TRACK_ARC
        });
      }
      if (Math.abs(snapshot.endAngle - this.state.lastEndAngle) >= 0.15) {
        this.state.lastEndAngle = snapshot.endAngle;
        this.state.progressArc.setProperty(hmUI.prop.MORE, {
          end_angle: snapshot.endAngle
        });
      }
    }

    // 4. Countdown text + smooth digit-change animation (vertical ease-out slide + color pop)
    const baseColor = snapshot.isOverdue
      ? TIMER_COLORS.OVERDUE_RED
      : TIMER_COLORS.TEXT_PRIMARY;
    const animY = TIMER_LAYOUT.COUNTDOWN_BASE_Y + snapshot.digitAnim.offsetY;
    const animColor = snapshot.digitAnim.active
      ? blendColors(baseColor, accentHex, snapshot.digitAnim.highlightRatio)
      : baseColor;

    if (
      snapshot.formattedTime !== this.state.lastCountdownStr ||
      animY !== this.state.lastCountdownY ||
      animColor !== this.state.lastCountdownColor
    ) {
      const sizeChanged = snapshot.formattedTime.length !== this.state.lastCountdownStr.length;
      this.state.lastCountdownStr = snapshot.formattedTime;
      this.state.lastCountdownY = animY;
      this.state.lastCountdownColor = animColor;

      const updateProps = {
        text: snapshot.formattedTime,
        y: animY,
        color: animColor
      };
      if (sizeChanged) {
        updateProps.text_size = getCountdownTextSize(snapshot.formattedTime);
      }
      this.state.countdownText.setProperty(hmUI.prop.MORE, updateProps);
    }

    // 5. Update top system clock once per second
    if (nowMs - this.state.lastClockCheckMs >= CLOCK_CHECK_INTERVAL_MS) {
      this.state.lastClockCheckMs = nowMs;
      const nextClock = clockService.getFormattedCurrentTime();
      if (nextClock !== this.state.lastClockStr) {
        this.state.lastClockStr = nextClock;
        this.state.clockText.setProperty(hmUI.prop.MORE, { text: nextClock });
      }
    }

    // 6. Check if another background timer just finished while viewing this one
    if (nowMs - this.state.lastBgCheckMs >= BG_CHECK_INTERVAL_MS) {
      this.state.lastBgCheckMs = nowMs;
      const otherFinishedId = timerManager.findAndClaimFinishedTimer(nowMs, this.state.timerId);
      if (otherFinishedId) {
        this.state.navigating = true;
        this.stopFrameLoop();
        replace({
          url: "page/gt/timer/index.page",
          params: JSON.stringify({
            timerId: otherFinishedId,
            triggerFinishAlert: true,
            fromAlarm: this.state.launchedFromAlarm
          })
        });
      }
    }
  },

  navigateToHome() {
    if (this.state.launchedFromAlarm) {
      replace({ url: "page/gt/home/index.page" });
    } else {
      back();
    }
  },

  stopFrameLoop() {
    if (this.state.frameTimer !== null) {
      clearInterval(this.state.frameTimer);
      this.state.frameTimer = null;
    }
  },

  onDestroy() {
    logger.info("Destroying Active Timer page (timer continues in background if not canceled)");
    this.stopFrameLoop();
    haptic.stop();
    setTimerWakeUpRelaunch(false);
    if (this.state.keepScreenActive) {
      disableKeepScreenOn();
      this.state.keepScreenActive = false;
    }
    try {
      setScrollLock({ lock: false });
    } catch {
      // ignore
    }
  }
});
