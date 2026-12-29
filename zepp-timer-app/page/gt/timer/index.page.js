/**
 * Active Timer Screen controller for Zepp OS 3.0.
 * Features:
 *  - Full-screen 480x480 solid 360° outer arc shrinking smoothly at ~60 FPS (16ms)
 *  - Top current time indicator adapting to system 12h / 24h watch settings
 *  - Large center countdown updating cleanly without digit animation + original duration subtitle
 *  - Bottom Cancel (gray pill; stop/reset & return) + Pause/Resume (transforms into Restart on completion)
 *  - Keep Screen On active ONLY while on this screen and global settings.keepScreenOn === true
 *  - Gentle interval ticking active ONLY while on this screen and actively counting down
 *  - 3 strong finish vibrations & negative overdue counting (-0:05) until Cancel or Restart is pressed
 *  - Background continuity when leaving without canceling
 */
import * as hmUI from "@zos/ui";
import { back, replace } from "@zos/router";
import { setScrollLock } from "@zos/page";
import { onGesture, offGesture, GESTURE_RIGHT } from "@zos/interaction";
import { getText } from "@zos/i18n";
import { log as Logger } from "@zos/utils";

import { wrapPageLifecycle } from "../../../services/safeLifecycle.js";

import {
  ActiveTimerLogic,
  resolveTimerEntryAction,
  resolveTimerExitNavigation
} from "./index.class.js";
import {
  SCREEN_SIZE,
  TIMER_COLORS,
  RING_STYLE,
  RING_CANVAS_GEOMETRY,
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
import { isLightColor, dimColor, getThemeById } from "../../../utils/themes.js";
import {
  DEFAULT_START_ANGLE,
  DEFAULT_SWEEP_ANGLE,
  RING_SEGMENT_MAX_DEG,
  RING_SUBPIXEL_STEP_DEG,
  splitArcSegments,
  fillRingQuadPoints,
  planIncrementalRingUpdate
} from "../../../utils/timerEngine.js";

const logger = Logger.getLogger("apto-timer-page");

const FRAME_INTERVAL_MS = 16; // ~60 FPS smooth outer arc updates
const ARC_ANGLE_EPSILON = RING_SUBPIXEL_STEP_DEG;
const CLOCK_CHECK_INTERVAL_MS = 1000;
const BG_CHECK_INTERVAL_MS = 1000;
const RING_MAX_ANGLE = DEFAULT_START_ANGLE + DEFAULT_SWEEP_ANGLE;

Page(wrapPageLifecycle("TimerPage", {
  state: {
    params: {},
    timerId: null,
    launchedFromAlarm: false,
    returnToHome: false,
    gestureActive: false,
    theme: null,
    logic: null,
    frameTimer: null,
    keepScreenActive: false,
    navigating: false,

    // Widget refs (mutated via setProperty / canvas draw, never recreated in animation loop)
    ringCanvas: null,
    quadBuf: null,
    bgArc: null,
    progressArc: null,
    clockText: null,
    countdownText: null,
    originalText: null,
    statusText: null,
    toggleBtn: null,
    toggleIcon: null,

    // Cached values to avoid redundant setProperty calls
    hasOtherRunning: false,
    lastClockStr: "",
    lastClockCheckMs: 0,
    lastBgCheckMs: 0,
    lastCountdownStr: "",
    lastCountdownColor: TIMER_COLORS.TEXT_PRIMARY,
    lastEndAngle: 270,
    lastOverdueVisual: false,
    lastSecondaryAction: "pause"
  },

  onInit(rawParams) {
    let parsed = parseRouteParams(rawParams);
    const appWake = consumeAppAlarmParam();
    if (!parsed.timerId && appWake && appWake.timerId) {
      parsed = appWake;
    }
    this.state.params = parsed;
    this.state.timerId = parsed.timerId || null;
    this.state.launchedFromAlarm = Boolean(parsed.fromAlarm);
    this.state.returnToHome = Boolean(parsed.returnToHome || parsed.fromAlarm);
    this.state.gestureActive = false;
    this.state.keepScreenActive = false;
    this.state.navigating = false;
    this.state.lastClockCheckMs = 0;
    this.state.lastBgCheckMs = 0;
  },

  build() {
    const nowMs = Date.now();
    const settings = storage.loadSettings();
    this.state.theme = getThemeById(settings.themeId);

    const timerDef = this.state.timerId
      ? timerManager.getTimerById(this.state.timerId, nowMs)
      : null;

    let session = timerDef ? timerManager.getSession(timerDef.id) : null;
    const entry = resolveTimerEntryAction({
      timerDef,
      session,
      launchedFromAlarm: this.state.launchedFromAlarm,
      returnToHome: this.state.returnToHome
    });
    if (entry.action !== "render") {
      logger.warn("Timer missing or no active session, returning to Home without restarting");
      this.state.navigating = true;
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
      settings,
      nowMs,
      pendingFinishAlert
    });
    this.state.hasOtherRunning = timerManager.hasOtherRunningSessions(timerDef.id);
    clockService.refreshFormat();

    try {
      setScrollLock({ lock: true });
    } catch (e) {
      logger.warn("setScrollLock error:", e);
    }

    // Keep screen on ONLY while viewing an active timer and global keepScreenOn === true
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

    if (this.state.returnToHome) {
      this.bindBackGesture();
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

    // Sub-pixel outer ring rendered on CANVAS (avoids 1-degree / 4px jumps on long timers)
    this.state.ringCanvas = null;
    this.state.bgArc = null;
    this.state.progressArc = null;
    this.state.quadBuf = [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 }
    ];

    if (hmUI.widget && hmUI.widget.CANVAS !== undefined) {
      try {
        const canvas = hmUI.createWidget(hmUI.widget.CANVAS, {
          x: 0,
          y: 0,
          w: SCREEN_SIZE,
          h: SCREEN_SIZE
        });
        if (canvas && typeof canvas.drawPoly === "function") {
          if (typeof canvas.setEnable === "function") {
            canvas.setEnable(false);
          }
          this.state.ringCanvas = canvas;
        }
      } catch (e) {
        logger.warn("CANVAS ring fallback to ARC:", e);
        this.state.ringCanvas = null;
      }
    }

    this.state.lastEndAngle = snapshot.endAngle;
    this.state.lastOverdueVisual = snapshot.isOverdue;

    if (this.state.ringCanvas) {
      this.renderFullCanvasRing(snapshot.endAngle, snapshot.isOverdue);
    } else {
      // Fallback: native ARC widgets
      this.state.bgArc = hmUI.createWidget(hmUI.widget.ARC, {
        ...RING_STYLE,
        color: snapshot.isOverdue ? TIMER_COLORS.OVERDUE_RED : TIMER_COLORS.TRACK_ARC
      });
      this.state.progressArc = hmUI.createWidget(hmUI.widget.ARC, {
        ...RING_STYLE,
        end_angle: snapshot.endAngle,
        color: accentHex
      });
      if (snapshot.isOverdue) {
        this.state.progressArc.setProperty(hmUI.prop.VISIBLE, false);
      }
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

    // Center large countdown display (direct updates without digit animation)
    const initColor = snapshot.isOverdue ? TIMER_COLORS.OVERDUE_RED : TIMER_COLORS.TEXT_PRIMARY;
    this.state.lastCountdownStr = snapshot.formattedTime;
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
      src: "image/ic_close_lg.png"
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
        this.handleSecondaryAction();
      }
    });

    this.state.lastSecondaryAction = snapshot.secondaryAction;
    this.state.toggleIcon = hmUI.createWidget(hmUI.widget.IMG, {
      x: TIMER_LAYOUT.TOGGLE_X + iconOffsetX,
      y: TIMER_LAYOUT.BTN_Y + iconOffsetY,
      src: this.getSecondaryIconSrc(snapshot.secondaryAction)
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

  handleSecondaryAction() {
    if (this.state.navigating || !this.state.logic) return;
    const nowMs = Date.now();
    const current = this.state.logic.evaluate(nowMs);

    if (current.secondaryAction === "restart") {
      haptic.stop();
      haptic.tap();
      const restarted = timerManager.restartTimer(this.state.timerId, nowMs);
      if (!restarted || !restarted.session) return;

      this.state.logic.resetSession(restarted.session, nowMs);
      this.state.hasOtherRunning = timerManager.hasOtherRunningSessions(this.state.timerId);
      const fresh = this.state.logic.evaluate(nowMs);

      this.state.lastOverdueVisual = false;
      this.state.lastEndAngle = fresh.endAngle;
      if (this.state.ringCanvas) {
        this.renderFullCanvasRing(fresh.endAngle, false);
      } else {
        this.state.bgArc.setProperty(hmUI.prop.MORE, {
          color: TIMER_COLORS.TRACK_ARC
        });
        this.state.progressArc.setProperty(hmUI.prop.VISIBLE, true);
        this.state.progressArc.setProperty(hmUI.prop.MORE, {
          end_angle: fresh.endAngle
        });
      }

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

      this.state.statusText.setProperty(hmUI.prop.MORE, {
        text: this.getStatusLabel(fresh),
        color: this.state.theme.hex
      });
      this.syncSecondaryIcon(fresh.secondaryAction);
      return;
    }

    haptic.tap();
    let updatedSession = null;
    if (current.secondaryAction === "pause") {
      updatedSession = timerManager.pauseTimer(this.state.timerId, nowMs);
    } else {
      updatedSession = timerManager.resumeTimer(this.state.timerId, nowMs);
    }

    if (updatedSession) {
      this.state.logic.syncSession(updatedSession, nowMs);
      const snapshot = this.state.logic.evaluate(nowMs);
      this.syncSecondaryIcon(snapshot.secondaryAction);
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

    // 1. Trigger 3-vibration finish alert on zero crossing
    if (snapshot.shouldFinishVibrate) {
      timerManager.markAlarmFired(this.state.timerId);
      haptic.finishSequence();
    } else if (snapshot.shouldTickVibrate) {
      // 2. Gentle interval ticking (active ONLY on this screen while running > 0)
      haptic.tick();
    }

    // 3. Smooth sub-pixel outer ring update (zero per-frame allocations)
    if (snapshot.isOverdue) {
      if (!this.state.lastOverdueVisual) {
        this.state.lastOverdueVisual = true;
        this.state.lastEndAngle = DEFAULT_START_ANGLE;
        if (this.state.ringCanvas) {
          this.renderFullCanvasRing(DEFAULT_START_ANGLE, true);
        } else {
          this.state.progressArc.setProperty(hmUI.prop.VISIBLE, false);
          this.state.bgArc.setProperty(hmUI.prop.MORE, {
            color: TIMER_COLORS.OVERDUE_RED
          });
        }
        this.state.statusText.setProperty(hmUI.prop.MORE, {
          text: this.getStatusLabel(snapshot),
          color: TIMER_COLORS.OVERDUE_RED
        });
      }
    } else if (this.state.ringCanvas) {
      if (this.state.lastOverdueVisual) {
        this.state.lastOverdueVisual = false;
        this.state.lastEndAngle = snapshot.endAngle;
        this.renderFullCanvasRing(snapshot.endAngle, false);
      } else {
        this.updateCanvasRingIncremental(snapshot.endAngle);
      }
    } else {
      if (this.state.lastOverdueVisual) {
        this.state.lastOverdueVisual = false;
        this.state.progressArc.setProperty(hmUI.prop.VISIBLE, true);
        this.state.bgArc.setProperty(hmUI.prop.MORE, {
          color: TIMER_COLORS.TRACK_ARC
        });
      }
      if (Math.abs(snapshot.endAngle - this.state.lastEndAngle) >= ARC_ANGLE_EPSILON) {
        this.state.lastEndAngle = snapshot.endAngle;
        this.state.progressArc.setProperty(hmUI.prop.MORE, {
          end_angle: snapshot.endAngle
        });
      }
    }

    // 4. Transform Pause button into Restart icon once finished (and vice-versa)
    if (snapshot.secondaryAction !== this.state.lastSecondaryAction) {
      this.syncSecondaryIcon(snapshot.secondaryAction);
    }

    // 5. Direct countdown text update without digit animation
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

    // 6. Update top system clock once per second
    if (nowMs - this.state.lastClockCheckMs >= CLOCK_CHECK_INTERVAL_MS) {
      this.state.lastClockCheckMs = nowMs;
      const nextClock = clockService.getFormattedCurrentTime();
      if (nextClock !== this.state.lastClockStr) {
        this.state.lastClockStr = nextClock;
        this.state.clockText.setProperty(hmUI.prop.MORE, { text: nextClock });
      }
    }

    // 7. Check if another background timer just finished (skipped when no other timers run to avoid flash I/O jitter)
    if (this.state.hasOtherRunning && nowMs - this.state.lastBgCheckMs >= BG_CHECK_INTERVAL_MS) {
      this.state.lastBgCheckMs = nowMs;
      const otherFinishedId = timerManager.findAndClaimFinishedTimer(nowMs, this.state.timerId);
      if (otherFinishedId) {
        this.state.navigating = true;
        this.stopFrameLoop();
        this.unbindBackGesture();
        replace({
          url: "page/gt/timer/index.page",
          params: JSON.stringify({
            timerId: otherFinishedId,
            triggerFinishAlert: true,
            fromAlarm: this.state.launchedFromAlarm,
            returnToHome: this.state.returnToHome
          })
        });
      }
    }
  },

  drawCanvasRingSpan(startDeg, endDeg, color, innerR, outerR) {
    const canvas = this.state.ringCanvas;
    if (!canvas || endDeg <= startDeg) return;
    const { CX, CY } = RING_CANVAS_GEOMETRY;
    const buf = this.state.quadBuf;

    if (typeof canvas.setPaint === "function") {
      canvas.setPaint({ color, line_width: 1 });
    }

    // Fast zero-allocation path for single small incremental slices (<= 3 deg)
    if (endDeg - startDeg <= RING_SEGMENT_MAX_DEG) {
      fillRingQuadPoints(CX, CY, innerR, outerR, startDeg, endDeg, buf);
      canvas.drawPoly({
        data_array: buf,
        color
      });
      return;
    }

    const segments = splitArcSegments(startDeg, endDeg);
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      fillRingQuadPoints(CX, CY, innerR, outerR, seg.startDeg, seg.endDeg, buf);
      canvas.drawPoly({
        data_array: buf,
        color
      });
    }
  },

  renderFullCanvasRing(endAngle, isOverdue) {
    const canvas = this.state.ringCanvas;
    if (!canvas) return;
    const { INNER_R, OUTER_R } = RING_CANVAS_GEOMETRY;
    canvas.clear({ x: 0, y: 0, w: SCREEN_SIZE, h: SCREEN_SIZE });

    if (isOverdue) {
      this.drawCanvasRingSpan(
        DEFAULT_START_ANGLE,
        RING_MAX_ANGLE,
        TIMER_COLORS.OVERDUE_RED,
        INNER_R,
        OUTER_R
      );
      return;
    }

    if (endAngle < RING_MAX_ANGLE) {
      this.drawCanvasRingSpan(
        endAngle,
        RING_MAX_ANGLE,
        TIMER_COLORS.TRACK_ARC,
        INNER_R,
        OUTER_R
      );
    }
    if (endAngle > DEFAULT_START_ANGLE) {
      this.drawCanvasRingSpan(
        DEFAULT_START_ANGLE,
        endAngle,
        this.state.theme.hex,
        INNER_R,
        OUTER_R
      );
    }
  },

  updateCanvasRingIncremental(nextAngle) {
    const plan = planIncrementalRingUpdate(
      this.state.lastEndAngle,
      nextAngle,
      DEFAULT_START_ANGLE,
      RING_MAX_ANGLE,
      ARC_ANGLE_EPSILON
    );
    if (!plan) return;

    this.state.lastEndAngle = nextAngle;
    if (plan.mode === "full") {
      this.renderFullCanvasRing(nextAngle, false);
      return;
    }

    const { INNER_R, OUTER_R, ERASE_INNER_R, ERASE_OUTER_R } = RING_CANVAS_GEOMETRY;
    // 1. Wipe elapsed slice to pure black (clears anti-aliased edge halos cleanly)
    this.drawCanvasRingSpan(
      plan.eraseStart,
      plan.eraseEnd,
      TIMER_COLORS.BG,
      ERASE_INNER_R,
      ERASE_OUTER_R
    );
    // 2. Restore clean track ring over elapsed slice
    this.drawCanvasRingSpan(
      plan.eraseStart,
      plan.eraseEnd,
      TIMER_COLORS.TRACK_ARC,
      INNER_R,
      OUTER_R
    );
    // 3. Re-sharpen leading active edge right up to exact floating-point nextAngle
    if (plan.activeTipEnd > plan.activeTipStart) {
      this.drawCanvasRingSpan(
        plan.activeTipStart,
        plan.activeTipEnd,
        this.state.theme.hex,
        INNER_R,
        OUTER_R
      );
    }
    // 4. Protect fixed 12-o'clock start boundary while shrinking near 270°
    if (
      plan.startGuardStart !== null &&
      plan.startGuardEnd !== null &&
      plan.startGuardEnd > plan.startGuardStart
    ) {
      this.drawCanvasRingSpan(
        plan.startGuardStart,
        plan.startGuardEnd,
        this.state.theme.hex,
        INNER_R,
        OUTER_R
      );
    }
  },

  bindBackGesture() {
    if (this.state.gestureActive) return;
    try {
      onGesture({
        callback: (event) => {
          if (event === GESTURE_RIGHT) {
            if (this.state.navigating) return true;
            this.state.navigating = true;
            this.stopFrameLoop();
            this.navigateToHome();
            return true;
          }
          return false;
        }
      });
      this.state.gestureActive = true;
    } catch (e) {
      logger.warn("onGesture unavailable:", e);
    }
  },

  unbindBackGesture() {
    if (!this.state.gestureActive) return;
    try {
      offGesture();
    } catch {
      // ignore
    }
    this.state.gestureActive = false;
  },

  navigateToHome() {
    this.unbindBackGesture();
    const nav = resolveTimerExitNavigation({
      launchedFromAlarm: this.state.launchedFromAlarm,
      returnToHome: this.state.returnToHome
    });
    if (nav === "replace_home") {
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
    this.unbindBackGesture();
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
}));
