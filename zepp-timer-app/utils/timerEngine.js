/**
 * Pure math engine for timer progress, arc angles, card progress bars,
 * and smooth digit-change animations (Pure JS — zero platform dependencies).
 */

export const DEFAULT_START_ANGLE = -90;
export const DEFAULT_SWEEP_ANGLE = 360;
export const DEFAULT_DIGIT_ANIM_MS = 180;

/**
 * Clamps a numeric value to [min, max].
 *
 * @param {number} value
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
export function clamp(value, min, max) {
  if (value < min) return min;
  if (value > max) return max;
  return value;
}

/**
 * Computes normalized remaining progress ratio in [0.0, 1.0].
 *
 * @param {number} remainingMs
 * @param {number} totalDurationMs
 * @returns {number}
 */
export function calculateProgress(remainingMs, totalDurationMs) {
  if (!totalDurationMs || totalDurationMs <= 0) {
    return 0;
  }
  if (!remainingMs || remainingMs <= 0) {
    return 0;
  }
  return clamp(remainingMs / totalDurationMs, 0, 1);
}

/**
 * Maps progress [0.0..1.0] to ARC end_angle (default -90° = 12 o'clock to 270° = full circle).
 *
 * @param {number} progress
 * @param {number} [startAngle=DEFAULT_START_ANGLE]
 * @param {number} [sweepAngle=DEFAULT_SWEEP_ANGLE]
 * @returns {number}
 */
export function calculateEndAngle(
  progress,
  startAngle = DEFAULT_START_ANGLE,
  sweepAngle = DEFAULT_SWEEP_ANGLE
) {
  const normalizedProgress = clamp(progress, 0, 1);
  return startAngle + normalizedProgress * sweepAngle;
}

/**
 * Maps remainingMs and totalDurationMs directly to ARC end_angle.
 *
 * @param {number} remainingMs
 * @param {number} totalDurationMs
 * @param {number} [startAngle=DEFAULT_START_ANGLE]
 * @param {number} [sweepAngle=DEFAULT_SWEEP_ANGLE]
 * @returns {number}
 */
export function calculateEndAngleFromMs(
  remainingMs,
  totalDurationMs,
  startAngle = DEFAULT_START_ANGLE,
  sweepAngle = DEFAULT_SWEEP_ANGLE
) {
  const progress = calculateProgress(remainingMs, totalDurationMs);
  return calculateEndAngle(progress, startAngle, sweepAngle);
}

/**
 * Computes the { x, w, radius } of a running timer card's background progress bar
 * shrinking from LEFT TO RIGHT as time elapses (per SPEC.md).
 *  - progress = 1.0 -> full width starting at cardX
 *  - progress = 0.5 -> right half filled (left edge moved right by 50%)
 *  - progress = 0.0 -> width 0
 *
 * @param {number} cardX
 * @param {number} cardW
 * @param {number} progress - Ratio in [0.0, 1.0]
 * @param {number} [maxRadius=24]
 * @returns {{ x: number, w: number, radius: number }}
 */
export function calculateCardProgressRect(cardX, cardW, progress, maxRadius = 24) {
  const safeW = Math.max(0, cardW);
  const p = clamp(progress, 0, 1);
  const fillW = Math.round(safeW * p);
  const x = cardX + (safeW - fillW);
  const radius = fillW <= 0 ? 0 : Math.min(maxRadius, Math.floor(fillW / 2));
  return { x, w: fillW, radius };
}

/**
 * Computes ease-out cubic animation frame parameters for a digit change transition.
 *
 * @param {number} elapsedMs - Milliseconds since the digit text last changed
 * @param {number} [durationMs=DEFAULT_DIGIT_ANIM_MS]
 * @param {number} [maxOffsetY=10]
 * @returns {{ active: boolean, offsetY: number, highlightRatio: number }}
 */
export function calculateDigitAnimation(
  elapsedMs,
  durationMs = DEFAULT_DIGIT_ANIM_MS,
  maxOffsetY = 10
) {
  if (
    typeof elapsedMs !== "number" ||
    !Number.isFinite(elapsedMs) ||
    elapsedMs < 0 ||
    durationMs <= 0 ||
    elapsedMs >= durationMs
  ) {
    return { active: false, offsetY: 0, highlightRatio: 0 };
  }

  const t = clamp(elapsedMs / durationMs, 0, 1);
  const inv = 1 - t;
  const easeRemain = inv * inv * inv; // cubic ease-out remaining factor
  return {
    active: true,
    offsetY: Math.round(maxOffsetY * easeRemain),
    highlightRatio: Number((0.6 * easeRemain).toFixed(3))
  };
}
