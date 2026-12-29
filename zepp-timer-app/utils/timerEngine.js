/**
 * Pure math engine for timer progress, arc angles, card progress bars,
 * and smooth digit-change animations (Pure JS — zero platform dependencies).
 */

export const DEFAULT_START_ANGLE = -90;
export const DEFAULT_SWEEP_ANGLE = 360;
export const DEFAULT_DIGIT_ANIM_MS = 180;
export const RING_SEGMENT_MAX_DEG = 3;
export const RING_SEGMENT_OVERLAP_DEG = 0.25;
export const RING_SUBPIXEL_STEP_DEG = 0.2;
export const RING_ERASE_TAIL_DEG = 0.6;
export const RING_TIP_CAP_DEG = 1.5;
export const ADAPTIVE_MIN_INTERVAL_MS = 1000;

const DEG_TO_RAD = Math.PI / 180;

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

/**
 * Splits an angular span [startDeg, endDeg] into small convex segments of at most maxStepDeg,
 * overlapping adjacent segments slightly so anti-aliased canvas quads join without hairline seams.
 *
 * @param {number} startDeg
 * @param {number} endDeg
 * @param {number} [maxStepDeg=RING_SEGMENT_MAX_DEG]
 * @param {number} [overlapDeg=RING_SEGMENT_OVERLAP_DEG]
 * @returns {Array<{ startDeg: number, endDeg: number }>}
 */
export function splitArcSegments(
  startDeg,
  endDeg,
  maxStepDeg = RING_SEGMENT_MAX_DEG,
  overlapDeg = RING_SEGMENT_OVERLAP_DEG
) {
  if (
    typeof startDeg !== "number" ||
    typeof endDeg !== "number" ||
    !Number.isFinite(startDeg) ||
    !Number.isFinite(endDeg) ||
    endDeg <= startDeg
  ) {
    return [];
  }

  const safeStep = maxStepDeg > 0 ? maxStepDeg : RING_SEGMENT_MAX_DEG;
  const safeOverlap = overlapDeg > 0 ? overlapDeg : 0;
  const span = endDeg - startDeg;
  const count = Math.max(1, Math.ceil(span / safeStep));
  const step = span / count;
  const segments = [];

  for (let i = 0; i < count; i++) {
    const segStart = startDeg + i * step;
    const isLast = i === count - 1;
    const segEnd = isLast ? endDeg : Math.min(endDeg, segStart + step + safeOverlap);
    segments.push({ startDeg: segStart, endDeg: segEnd });
  }

  return segments;
}

/**
 * Populates a closed 5-vertex convex annular quad [inner0, outer0, outer1, inner1, inner0]
 * into targetBuf (reusable buffer to avoid per-frame allocations on embedded QuickJS).
 *
 * @param {number} cx
 * @param {number} cy
 * @param {number} innerR
 * @param {number} outerR
 * @param {number} startDeg
 * @param {number} endDeg
 * @param {Array<{ x: number, y: number }>} [targetBuf]
 * @returns {Array<{ x: number, y: number }>}
 */
export function fillRingQuadPoints(cx, cy, innerR, outerR, startDeg, endDeg, targetBuf) {
  const rad0 = startDeg * DEG_TO_RAD;
  const rad1 = endDeg * DEG_TO_RAD;
  const cos0 = Math.cos(rad0);
  const sin0 = Math.sin(rad0);
  const cos1 = Math.cos(rad1);
  const sin1 = Math.sin(rad1);

  const buf =
    Array.isArray(targetBuf) && targetBuf.length === 5
      ? targetBuf
      : [
          { x: 0, y: 0 },
          { x: 0, y: 0 },
          { x: 0, y: 0 },
          { x: 0, y: 0 },
          { x: 0, y: 0 }
        ];

  const ix0 = cx + innerR * cos0;
  const iy0 = cy + innerR * sin0;
  buf[0].x = ix0;
  buf[0].y = iy0;
  buf[1].x = cx + outerR * cos0;
  buf[1].y = cy + outerR * sin0;
  buf[2].x = cx + outerR * cos1;
  buf[2].y = cy + outerR * sin1;
  buf[3].x = cx + innerR * cos1;
  buf[3].y = cy + innerR * sin1;
  buf[4].x = ix0;
  buf[4].y = iy0;

  return buf;
}

/**
 * Computes the incremental canvas draw plan when a countdown ring shrinks from prevAngle to nextAngle.
 * Returns null if the change is smaller than minStepDeg, or { mode: "full" } if angle jumped upward.
 *
 * @param {number} prevAngle
 * @param {number} nextAngle
 * @param {number} [startAngle=DEFAULT_START_ANGLE]
 * @param {number} [maxAngle=DEFAULT_START_ANGLE + DEFAULT_SWEEP_ANGLE]
 * @param {number} [minStepDeg=RING_SUBPIXEL_STEP_DEG]
 * @returns {Object|null}
 */
export function planIncrementalRingUpdate(
  prevAngle,
  nextAngle,
  startAngle = DEFAULT_START_ANGLE,
  maxAngle = DEFAULT_START_ANGLE + DEFAULT_SWEEP_ANGLE,
  minStepDeg = RING_SUBPIXEL_STEP_DEG
) {
  const clampedPrev = clamp(prevAngle, startAngle, maxAngle);
  const clampedNext = clamp(nextAngle, startAngle, maxAngle);

  if (clampedNext > clampedPrev + minStepDeg) {
    return { mode: "full", endAngle: clampedNext };
  }

  const delta = clampedPrev - clampedNext;
  if (delta < minStepDeg && clampedNext > startAngle) {
    return null;
  }
  if (delta <= 0) {
    return null;
  }

  const eraseStart = clampedNext;
  const eraseEnd = Math.min(maxAngle, clampedPrev + RING_ERASE_TAIL_DEG);
  const activeTipStart = Math.max(startAngle, clampedNext - RING_TIP_CAP_DEG);
  const activeTipEnd = clampedNext;
  const needsStartEdgeGuard =
    clampedPrev > maxAngle - 1.5 && clampedNext > startAngle + 0.25;

  return {
    mode: "incremental",
    eraseStart,
    eraseEnd,
    activeTipStart,
    activeTipEnd,
    startGuardStart: needsStartEdgeGuard ? startAngle : null,
    startGuardEnd: needsStartEdgeGuard
      ? Math.min(clampedNext, startAngle + RING_TIP_CAP_DEG)
      : null
  };
}

/**
 * Computes the descending list of remainingMs thresholds at which adaptive ticking fires.
 * Each tick fires at half of the remaining time since the previous threshold (starting from
 * totalDurationMs), stopping once the next interval would drop below minIntervalMs (1000 ms).
 *
 * Example (60 s = 60000 ms): [30000, 15000, 7500, 3750, 1875]
 * (next halving 937.5 ms < 1000 ms, so no ticks fire below 1875 ms).
 *
 * @param {number} totalDurationMs
 * @param {number} [minIntervalMs=ADAPTIVE_MIN_INTERVAL_MS]
 * @returns {Array<number>}
 */
export function computeAdaptiveTickThresholds(
  totalDurationMs,
  minIntervalMs = ADAPTIVE_MIN_INTERVAL_MS
) {
  if (
    typeof totalDurationMs !== "number" ||
    !Number.isFinite(totalDurationMs) ||
    totalDurationMs <= 0 ||
    typeof minIntervalMs !== "number" ||
    !Number.isFinite(minIntervalMs) ||
    minIntervalMs <= 0
  ) {
    return [];
  }

  const thresholds = [];
  let nextMs = totalDurationMs / 2;
  while (nextMs >= minIntervalMs) {
    thresholds.push(nextMs);
    nextMs = nextMs / 2;
  }
  return thresholds;
}
