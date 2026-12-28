/**
 * Haptic feedback service backed by @zos/sensor (Vibrator) and @zos/timer.
 * Implements throttled ultra-light scroll ticks, crisp taps, interval ticking,
 * and the 3-vibration completion sequence.
 */
import {
  Vibrator,
  VIBRATOR_SCENE_SHORT_LIGHT,
  VIBRATOR_SCENE_DURATION,
  VIBRATOR_SCENE_STRONG_REMINDER
} from "@zos/sensor";
import * as timer from "@zos/timer";
import { log as Logger } from "@zos/utils";

const logger = Logger.getLogger("apto-haptic");

const FINISH_PULSE_COUNT = 3;
const FINISH_PULSE_INTERVAL_MS = 700;
const SCROLL_HAPTIC_COOLDOWN_MS = 75;
const TAP_HAPTIC_COOLDOWN_MS = 45;

class HapticService {
  constructor() {
    this.vibrator = null;
    this.sequenceTimer = null;
    this.remainingPulses = 0;
    this.lastScrollPulseAt = 0;
    this.lastTapPulseAt = 0;
    this.lightModeOpt = { mode: VIBRATOR_SCENE_SHORT_LIGHT };
    this.scrollPulseAction = null;
    this.init();
  }

  init() {
    try {
      this.vibrator = new Vibrator();
    } catch (e) {
      logger.warn("Vibrator sensor initialization fallback:", e);
      this.vibrator = null;
      return;
    }

    // Prefer API 3.6+ single-pulse crown / gentle short scene when supported on hardware
    if (typeof this.vibrator.getType === "function") {
      try {
        const types = this.vibrator.getType();
        if (types) {
          const scrollType =
            types.SPULSE_CROWN !== undefined
              ? types.SPULSE_CROWN
              : types.GENTLE_SHORT !== undefined
              ? types.GENTLE_SHORT
              : undefined;
          if (scrollType !== undefined) {
            this.scrollPulseAction = [{ type: scrollType }];
          }
        }
      } catch {
        this.scrollPulseAction = null;
      }
    }
  }

  vibrateWithMode(mode, forceStop = false) {
    if (!this.vibrator) return;
    try {
      if (forceStop && typeof this.vibrator.stop === "function") {
        this.vibrator.stop();
      }
      if (typeof this.vibrator.start === "function") {
        if (mode === VIBRATOR_SCENE_SHORT_LIGHT) {
          this.vibrator.start(this.lightModeOpt);
        } else if (mode !== undefined) {
          this.vibrator.start({ mode });
        } else {
          this.vibrator.start(this.lightModeOpt);
        }
      }
    } catch (e) {
      logger.warn("Haptic vibration error:", e);
    }
  }

  /**
   * Ultra-light, rate-limited haptic pulse for scrolling numbers and intervals.
   * Prevents vibration motor IPC queuing and delayed lag after scrolling stops.
   */
  scrollTick() {
    if (!this.vibrator) return;
    const now = Date.now();
    if (now - this.lastScrollPulseAt < SCROLL_HAPTIC_COOLDOWN_MS) {
      return;
    }
    this.lastScrollPulseAt = now;

    try {
      if (this.scrollPulseAction) {
        this.vibrator.start(this.scrollPulseAction, 0);
      } else {
        this.vibrator.start(this.lightModeOpt);
      }
    } catch (e) {
      logger.warn("Scroll haptic error:", e);
    }
  }

  /**
   * Short light impulse for UI button interactions.
   */
  tap() {
    const now = Date.now();
    if (now - this.lastTapPulseAt < TAP_HAPTIC_COOLDOWN_MS) {
      return;
    }
    this.lastTapPulseAt = now;
    this.vibrateWithMode(VIBRATOR_SCENE_SHORT_LIGHT, false);
  }

  /**
   * Gentle vibration for periodic ticking while viewing an active timer.
   */
  tick() {
    if (!this.vibrator) return;
    try {
      if (this.scrollPulseAction) {
        this.vibrator.start(this.scrollPulseAction, 0);
      } else {
        this.vibrator.start(this.lightModeOpt);
      }
    } catch (e) {
      logger.warn("Tick haptic error:", e);
    }
  }

  /**
   * Triggers 3 distinct vibrations in sequence when a timer completes (per SPEC.md).
   * Uses @zos/timer (never setTimeout/setInterval) and cleans up safely on stop().
   */
  finishSequence() {
    this.stopSequenceTimer();
    const finishMode =
      VIBRATOR_SCENE_STRONG_REMINDER !== undefined
        ? VIBRATOR_SCENE_STRONG_REMINDER
        : VIBRATOR_SCENE_DURATION;

    this.remainingPulses = FINISH_PULSE_COUNT - 1;
    this.vibrateWithMode(finishMode, true);

    if (this.remainingPulses <= 0) {
      return;
    }

    this.sequenceTimer = timer.createTimer(
      FINISH_PULSE_INTERVAL_MS,
      FINISH_PULSE_INTERVAL_MS,
      () => {
        if (this.remainingPulses <= 0) {
          this.stopSequenceTimer();
          return;
        }
        this.remainingPulses -= 1;
        this.vibrateWithMode(finishMode, true);
        if (this.remainingPulses <= 0) {
          this.stopSequenceTimer();
        }
      },
      {}
    );
  }

  stopSequenceTimer() {
    if (this.sequenceTimer) {
      try {
        timer.stopTimer(this.sequenceTimer);
      } catch (e) {
        logger.warn("Haptic sequence stopTimer error:", e);
      }
      this.sequenceTimer = null;
    }
    this.remainingPulses = 0;
  }

  /**
   * Stops any active vibration and cancels pending finish sequence pulses.
   */
  stop() {
    this.stopSequenceTimer();
    this.lastScrollPulseAt = 0;
    this.lastTapPulseAt = 0;
    if (!this.vibrator) return;
    try {
      if (typeof this.vibrator.stop === "function") {
        this.vibrator.stop();
      }
    } catch (e) {
      logger.warn("Haptic stop error:", e);
    }
  }
}

export const haptic = new HapticService();
