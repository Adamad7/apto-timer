/**
 * Haptic feedback service backed by @zos/sensor (Vibrator) and JS timers.
 * Distinct tactile profiles:
 *  - scrollTick(): crisp physical detent click for editor HH/MM/SS number changes
 *  - tap(): soft single vibration for general actions (create/start/navigate/pause/cancel)
 *  - toggle(): single medium-strong vibration for settings switches & option selections
 *  - tick(): gentle periodic ticking pulse while viewing an active countdown
 *  - finishSequence(): 3 quick, crisp single vibrations with clean silence between them (zero overlap)
 */
import {
  Vibrator,
  VIBRATOR_SCENE_SHORT_LIGHT,
  VIBRATOR_SCENE_SHORT_MIDDLE,
  VIBRATOR_SCENE_DURATION
} from "@zos/sensor";
import { log as Logger } from "@zos/utils";

import { getAppGlobalData } from "./appState.js";

let cachedLogger = null;
function warn(msg, err) {
  if (!cachedLogger) {
    cachedLogger = Logger.getLogger("apto-haptic");
  }
  cachedLogger.warn(msg, err);
}

const FINISH_PULSE_COUNT = 3;
const FINISH_NATIVE_PULSE_MS = 250;
const FINISH_NATIVE_PAUSE_MS = 150;
// VIBRATOR_SCENE_DURATION lasts 600ms; 750ms stride guarantees a clean 150ms silence gap with zero overlap
const FINISH_FALLBACK_INTERVAL_MS = 750;
const SCROLL_HAPTIC_COOLDOWN_MS = 75;
const TAP_HAPTIC_COOLDOWN_MS = 45;
const TOGGLE_HAPTIC_COOLDOWN_MS = 60;

// Safety cutoffs on API 3.0 fallback so single-pulse interactions never stretch or triple-pulse
const SCROLL_FALLBACK_CUTOFF_MS = 22;
const TAP_FALLBACK_CUTOFF_MS = 28;
const TOGGLE_FALLBACK_CUTOFF_MS = 45;

class HapticService {
  constructor() {
    this.vibrator = null;
    this.initialized = false;
    this.activeOwner = null;
    this.sequenceTimer = null;
    this.pulseStopTimer = null;
    this.remainingPulses = 0;
    this.lastScrollPulseAt = 0;
    this.lastTapPulseAt = 0;
    this.lastTogglePulseAt = 0;
    this.scrollPulseAction = null;
    this.tapPulseAction = null;
    this.togglePulseAction = null;
    this.tickPulseAction = null;
    this.finishPulseAction = null;
    this.finishSequenceAction = null;
  }

  ensureInitialized() {
    if (this.initialized) {
      return this.vibrator !== null;
    }
    this.initialized = true;
    try {
      this.vibrator = new Vibrator();
    } catch (e) {
      warn("Vibrator sensor initialization fallback:", e);
      this.vibrator = null;
      return false;
    }

    const globalData = getAppGlobalData();
    if (globalData && globalData.hapticProfile) {
      const p = globalData.hapticProfile;
      this.scrollPulseAction = p.scrollPulseAction;
      this.tapPulseAction = p.tapPulseAction;
      this.togglePulseAction = p.togglePulseAction;
      this.tickPulseAction = p.tickPulseAction;
      this.finishPulseAction = p.finishPulseAction;
      this.finishSequenceAction = p.finishSequenceAction;
      return true;
    }

    // Use native linear-motor scenes (API 3.6+) when exposed by device firmware
    if (typeof this.vibrator.getType === "function") {
      try {
        const types = this.vibrator.getType();
        if (types) {
          // Crisp physical detent click for number changes (noticeable, not strong)
          const scrollType =
            types.STRONG_CROWN !== undefined
              ? types.STRONG_CROWN
              : types.KEYCODE_CLICK !== undefined
              ? types.KEYCODE_CLICK
              : types.SPULSE_CROWN !== undefined
              ? types.SPULSE_CROWN
              : types.GENTLE_SHORT !== undefined
              ? types.GENTLE_SHORT
              : undefined;
          if (scrollType !== undefined) {
            this.scrollPulseAction = [{ type: scrollType }];
          }

          // Soft single tap for general UI actions (create, start, navigate)
          const tapType =
            types.GENTLE_SHORT !== undefined
              ? types.GENTLE_SHORT
              : types.SPULSE_CROWN !== undefined
              ? types.SPULSE_CROWN
              : types.KEYCODE_CLICK !== undefined
              ? types.KEYCODE_CLICK
              : undefined;
          if (tapType !== undefined) {
            this.tapPulseAction = [{ type: tapType }];
          }

          // Single medium-strong tactile click for Settings switches & selections
          const toggleType =
            types.STRONG_SHORT !== undefined
              ? types.STRONG_SHORT
              : types.KEYCODE_CLICK !== undefined
              ? types.KEYCODE_CLICK
              : types.GENTLE_SHORT !== undefined
              ? types.GENTLE_SHORT
              : undefined;
          if (toggleType !== undefined) {
            this.togglePulseAction = [{ type: toggleType }];
          }

          // Gentle pulse for periodic active timer ticking
          const tickType =
            types.GENTLE_SHORT !== undefined
              ? types.GENTLE_SHORT
              : types.SPULSE_CROWN !== undefined
              ? types.SPULSE_CROWN
              : undefined;
          if (tickType !== undefined) {
            this.tickPulseAction = [{ type: tickType }];
          }

          // 3 quick, full-strength single vibrations separated by clean hardware pauses (zero overlap)
          if (types.CONTINUOUS !== undefined) {
            this.finishPulseAction = [
              { type: types.CONTINUOUS, duration: FINISH_NATIVE_PULSE_MS }
            ];
            if (types.PAUSE !== undefined) {
              this.finishSequenceAction = [
                { type: types.CONTINUOUS, duration: FINISH_NATIVE_PULSE_MS },
                { type: types.PAUSE, duration: FINISH_NATIVE_PAUSE_MS },
                { type: types.CONTINUOUS, duration: FINISH_NATIVE_PULSE_MS },
                { type: types.PAUSE, duration: FINISH_NATIVE_PAUSE_MS },
                { type: types.CONTINUOUS, duration: FINISH_NATIVE_PULSE_MS }
              ];
            }
          } else if (types.STRONG_SHORT !== undefined) {
            this.finishPulseAction = [{ type: types.STRONG_SHORT }];
            if (types.PAUSE !== undefined) {
              this.finishSequenceAction = [
                { type: types.STRONG_SHORT },
                { type: types.PAUSE, duration: FINISH_NATIVE_PAUSE_MS },
                { type: types.STRONG_SHORT },
                { type: types.PAUSE, duration: FINISH_NATIVE_PAUSE_MS },
                { type: types.STRONG_SHORT }
              ];
            }
          }
        }
      } catch {
        this.scrollPulseAction = null;
        this.tapPulseAction = null;
        this.togglePulseAction = null;
        this.tickPulseAction = null;
        this.finishPulseAction = null;
        this.finishSequenceAction = null;
      }
    }

    if (globalData) {
      globalData.hapticProfile = {
        scrollPulseAction: this.scrollPulseAction,
        tapPulseAction: this.tapPulseAction,
        togglePulseAction: this.togglePulseAction,
        tickPulseAction: this.tickPulseAction,
        finishPulseAction: this.finishPulseAction,
        finishSequenceAction: this.finishSequenceAction
      };
    }

    return true;
  }

  clearPulseStopTimer() {
    if (this.pulseStopTimer !== null) {
      try {
        clearTimeout(this.pulseStopTimer);
      } catch {
        // ignore
      }
      this.pulseStopTimer = null;
    }
  }

  triggerFallbackMode(mode, cutoffMs = 0) {
    if (!this.vibrator) return;
    this.clearPulseStopTimer();
    try {
      if (typeof this.vibrator.stop === "function") {
        this.vibrator.stop();
      }
      if (typeof this.vibrator.setMode === "function" && mode !== undefined) {
        try {
          this.vibrator.setMode({ mode });
        } catch {
          this.vibrator.setMode(mode);
        }
      }
      if (typeof this.vibrator.start === "function") {
        if (mode !== undefined) {
          this.vibrator.start({ mode });
        } else {
          this.vibrator.start();
        }
      }
      if (cutoffMs > 0 && typeof this.vibrator.stop === "function") {
        this.pulseStopTimer = setTimeout(() => {
          this.pulseStopTimer = null;
          try {
            if (this.vibrator) {
              this.vibrator.stop();
            }
          } catch {
            // ignore
          }
        }, cutoffMs);
      }
    } catch (e) {
      warn("Haptic vibration error:", e);
    }
  }

  triggerAction(action, fallbackMode, fallbackCutoffMs = 0, actionCutoffMs = 0) {
    if (!this.vibrator) return;
    this.clearPulseStopTimer();
    try {
      if (action) {
        if (typeof this.vibrator.stop === "function") {
          this.vibrator.stop();
        }
        this.vibrator.start(action);
        if (actionCutoffMs > 0 && typeof this.vibrator.stop === "function") {
          this.pulseStopTimer = setTimeout(() => {
            this.pulseStopTimer = null;
            try {
              if (this.vibrator) {
                this.vibrator.stop();
              }
            } catch {
              // ignore
            }
          }, actionCutoffMs);
        }
        return;
      }
    } catch (e) {
      warn("Haptic action fallback:", e);
    }
    this.triggerFallbackMode(fallbackMode, fallbackCutoffMs);
  }

  /**
   * Crisp, physical-switch-like detent tick for changing numbers in the timer editor.
   */
  scrollTick(owner = null) {
    if (!this.ensureInitialized()) return;
    const now = Date.now();
    if (now - this.lastScrollPulseAt < SCROLL_HAPTIC_COOLDOWN_MS) {
      return;
    }
    this.lastScrollPulseAt = now;
    this.activeOwner = owner;
    this.triggerAction(
      this.scrollPulseAction,
      VIBRATOR_SCENE_SHORT_LIGHT,
      SCROLL_FALLBACK_CUTOFF_MS
    );
  }

  /**
   * Soft single vibration for general UI button interactions (create, start, navigate).
   */
  tap(owner = null) {
    if (!this.ensureInitialized()) return;
    const now = Date.now();
    if (now - this.lastTapPulseAt < TAP_HAPTIC_COOLDOWN_MS) {
      return;
    }
    this.lastTapPulseAt = now;
    this.activeOwner = owner;
    this.triggerAction(
      this.tapPulseAction,
      VIBRATOR_SCENE_SHORT_LIGHT,
      TAP_FALLBACK_CUTOFF_MS
    );
  }

  /**
   * Single medium-strong vibration for Settings switches and option changes.
   */
  toggle(owner = null) {
    if (!this.ensureInitialized()) return;
    const now = Date.now();
    if (now - this.lastTogglePulseAt < TOGGLE_HAPTIC_COOLDOWN_MS) {
      return;
    }
    this.lastTogglePulseAt = now;
    this.activeOwner = owner;
    this.triggerAction(
      this.togglePulseAction,
      VIBRATOR_SCENE_SHORT_MIDDLE,
      TOGGLE_FALLBACK_CUTOFF_MS
    );
  }

  /**
   * Gentle vibration for periodic ticking while viewing an active timer.
   */
  tick(owner = null) {
    if (!this.ensureInitialized()) return;
    this.activeOwner = owner;
    this.triggerAction(
      this.tickPulseAction,
      VIBRATOR_SCENE_SHORT_LIGHT,
      TAP_FALLBACK_CUTOFF_MS
    );
  }

  /**
   * Triggers 3 quick, full-strength single vibrations separated by clean pauses without overlap.
   * - API 3.6+: ONE native hardware sequence ([CONTINUOUS 250ms, PAUSE 150ms, ...]).
   * - API 3.0 fallback: 3x VIBRATOR_SCENE_DURATION (600ms) spaced 750ms apart (150ms clean silence).
   */
  finishSequence(owner = null) {
    if (!this.ensureInitialized()) return;
    this.activeOwner = owner;
    this.stopSequenceTimer();
    this.clearPulseStopTimer();

    // Preferred path (API 3.6+): single native sequence call — full strength, zero overlap
    if (this.finishSequenceAction) {
      try {
        if (typeof this.vibrator.stop === "function") {
          this.vibrator.stop();
        }
        this.vibrator.start(this.finishSequenceAction);
        return;
      } catch (e) {
        warn("Haptic native finish sequence fallback:", e);
      }
    }

    // Fallback path (API 3.0): 3 full VIBRATOR_SCENE_DURATION (600ms) pulses with 750ms stride (150ms gap)
    const fallbackFinishMode =
      VIBRATOR_SCENE_DURATION !== undefined
        ? VIBRATOR_SCENE_DURATION
        : VIBRATOR_SCENE_SHORT_MIDDLE;

    const triggerPulse = () => {
      this.triggerAction(this.finishPulseAction, fallbackFinishMode, 0, 0);
    };

    this.remainingPulses = FINISH_PULSE_COUNT - 1;
    triggerPulse();

    if (this.remainingPulses <= 0) {
      return;
    }

    this.sequenceTimer = setInterval(() => {
      if (this.remainingPulses <= 0) {
        this.stopSequenceTimer();
        return;
      }
      this.remainingPulses -= 1;
      triggerPulse();
      if (this.remainingPulses <= 0) {
        this.stopSequenceTimer();
      }
    }, FINISH_FALLBACK_INTERVAL_MS);
  }

  stopSequenceTimer() {
    if (this.sequenceTimer !== null) {
      try {
        clearInterval(this.sequenceTimer);
      } catch (e) {
        warn("Haptic sequence clearInterval error:", e);
      }
      this.sequenceTimer = null;
    }
    this.remainingPulses = 0;
  }

  /**
   * Stops any active vibration and cancels pending finish sequence and cutoff timers.
   * When an owner tag is provided, skips stopping if another page has already taken ownership
   * (prevents an outgoing page's onDestroy from canceling a newly opened page's finish alert).
   *
   * @param {string|null} [owner=null]
   */
  stop(owner = null) {
    if (owner && this.activeOwner && this.activeOwner !== owner) {
      return;
    }
    this.activeOwner = null;
    this.stopSequenceTimer();
    this.clearPulseStopTimer();
    this.lastScrollPulseAt = 0;
    this.lastTapPulseAt = 0;
    this.lastTogglePulseAt = 0;
    if (!this.vibrator) return;
    try {
      if (typeof this.vibrator.stop === "function") {
        this.vibrator.stop();
      }
    } catch (e) {
      warn("Haptic stop error:", e);
    }
  }
}

export const haptic = new HapticService();
