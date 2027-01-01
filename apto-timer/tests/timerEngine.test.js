import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  clamp,
  calculateProgress,
  calculateEndAngle,
  calculateEndAngleFromMs,
  calculateCardProgressRect,
  calculateCardProgressRectInto,
  calculateDigitAnimation,
  RING_BULK_SEGMENT_MAX_DEG,
  computeAdaptiveFrameIntervalMs,
  computeHomeRefreshIntervalMs,
  computeOverdueNextTickDelayMs,
  toArcEndAngle,
  splitArcSegments,
  fillRingQuadPoints,
  planIncrementalRingUpdate,
  planIncrementalRingUpdateInto,
  computeAdaptiveTickThresholds
} from "../utils/timerEngine.js";

describe("utils/timerEngine - clamp & progress & arc angles", () => {
  it("clamps numbers within bounds", () => {
    assert.equal(clamp(5, 0, 10), 5);
    assert.equal(clamp(-3, 0, 10), 0);
    assert.equal(clamp(99, 0, 10), 10);
  });

  it("calculates progress ratio safely in [0, 1]", () => {
    assert.equal(calculateProgress(15000, 30000), 0.5);
    assert.equal(calculateProgress(0, 30000), 0);
    assert.equal(calculateProgress(-5000, 30000), 0);
    assert.equal(calculateProgress(45000, 30000), 1);
    assert.equal(calculateProgress(1000, 0), 0);
  });

  it("maps progress to arc angles (-90 deg to 270 deg)", () => {
    assert.equal(calculateEndAngle(1.0), 270);
    assert.equal(calculateEndAngle(0.5), 90);
    assert.equal(calculateEndAngle(0.0), -90);
    assert.equal(calculateEndAngleFromMs(15000, 60000), 0);
    assert.equal(calculateEndAngleFromMs(-2000, 60000), -90);
  });
});

describe("utils/timerEngine - calculateCardProgressRect (left-to-right shrink)", () => {
  it("starts full width at progress 1.0 and shrinks from left to right", () => {
    const full = calculateCardProgressRect(42, 190, 1.0, 24);
    assert.deepEqual(full, { x: 42, w: 190, radius: 24 });

    const half = calculateCardProgressRect(42, 190, 0.5, 24);
    assert.deepEqual(half, { x: 137, w: 95, radius: 24 });

    const tiny = calculateCardProgressRect(42, 190, 0.05, 24);
    assert.equal(tiny.w, 10);
    assert.equal(tiny.x, 42 + 180);
    assert.equal(tiny.radius, 5); // clamped to floor(w/2)

    const empty = calculateCardProgressRect(42, 190, 0.0, 24);
    assert.deepEqual(empty, { x: 232, w: 0, radius: 0 });

    // Zero-allocation buffer variant populates target object in place
    const rectBuf = {};
    const out = calculateCardProgressRectInto(42, 190, 0.5, 24, rectBuf);
    assert.equal(out, rectBuf);
    assert.deepEqual(out, { x: 137, w: 95, radius: 24 });
  });
});

describe("utils/timerEngine - calculateDigitAnimation", () => {
  it("returns active ease-out offset and highlight at start and finishes cleanly", () => {
    const start = calculateDigitAnimation(0, 180, 10);
    assert.equal(start.active, true);
    assert.equal(start.offsetY, 10);
    assert.equal(start.highlightRatio, 0.6);

    const mid = calculateDigitAnimation(90, 180, 10);
    assert.equal(mid.active, true);
    assert.ok(mid.offsetY > 0 && mid.offsetY < 10);
    assert.ok(mid.highlightRatio > 0 && mid.highlightRatio < 0.6);

    const done = calculateDigitAnimation(180, 180, 10);
    assert.deepEqual(done, { active: false, offsetY: 0, highlightRatio: 0 });

    const invalid = calculateDigitAnimation(-10, 180, 10);
    assert.deepEqual(invalid, { active: false, offsetY: 0, highlightRatio: 0 });
  });
});

describe("utils/timerEngine - sub-pixel canvas ring geometry", () => {
  it("splits arc spans into overlapping segments covering the full range", () => {
    assert.deepEqual(splitArcSegments(10, 10), []);
    assert.deepEqual(splitArcSegments(20, 10), []);

    const full = splitArcSegments(-90, 270, 3, 0.25);
    assert.equal(full.length, 120);
    assert.equal(full[0].startDeg, -90);
    assert.equal(full[full.length - 1].endDeg, 270);
    assert.ok(full[0].endDeg > full[1].startDeg); // slight overlap prevents hairline seams

    const bulk = splitArcSegments(-90, 270, RING_BULK_SEGMENT_MAX_DEG, 0.25);
    assert.equal(bulk.length, 60);
    assert.equal(bulk[0].startDeg, -90);
    assert.equal(bulk[bulk.length - 1].endDeg, 270);
  });

  it("populates a closed 5-point annular quad into a reusable buffer without reallocating", () => {
    const buf = [
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 },
      { x: 0, y: 0 }
    ];
    const out = fillRingQuadPoints(240, 240, 223, 237, 0, 90, buf);
    assert.equal(out, buf);
    assert.equal(Math.round(out[0].x), 240 + 223);
    assert.equal(Math.round(out[0].y), 240);
    assert.equal(Math.round(out[1].x), 240 + 237);
    assert.equal(Math.round(out[2].x), 240);
    assert.equal(Math.round(out[2].y), 240 + 237);
    assert.equal(Math.round(out[3].y), 240 + 223);
    assert.deepEqual(out[4], out[0]); // closed loop
  });

  it("plans sub-degree incremental updates, protects 12-o'clock start edge, and handles restarts", () => {
    // Sub-threshold delta -> skip redraw
    assert.equal(planIncrementalRingUpdate(100, 99.9, -90, 270, 0.2), null);

    // 0.25 deg shrink near 270 deg -> incremental erase clamped to 270 + start boundary guard
    const nearTop = planIncrementalRingUpdate(270, 269.75, -90, 270, 0.2);
    assert.equal(nearTop.mode, "incremental");
    assert.equal(nearTop.eraseStart, 269.75);
    assert.equal(nearTop.eraseEnd, 270);
    assert.equal(nearTop.activeTipEnd, 269.75);
    assert.equal(nearTop.startGuardStart, -90);
    assert.ok(nearTop.startGuardEnd > -90);

    // Mid-circle shrink -> no start guard needed
    const mid = planIncrementalRingUpdate(120, 119.5, -90, 270, 0.2);
    assert.equal(mid.mode, "incremental");
    assert.equal(mid.eraseStart, 119.5);
    assert.ok(mid.eraseEnd > 120);
    assert.equal(mid.startGuardStart, null);

    // Angle increasing (e.g., Restart) -> full redraw
    const restart = planIncrementalRingUpdate(45, 270, -90, 270, 0.2);
    assert.deepEqual(restart, { mode: "full", endAngle: 270 });

    // Zero-allocation buffer variant reuses caller object
    const planBuf = {};
    const reused = planIncrementalRingUpdateInto(120, 119.5, -90, 270, 0.2, planBuf);
    assert.equal(reused, planBuf);
    assert.equal(reused.mode, "incremental");
    assert.equal(reused.eraseStart, 119.5);
    assert.equal(planIncrementalRingUpdateInto(100, 99.9, -90, 270, 0.2, planBuf), null);
  });
});

describe("utils/timerEngine - computeAdaptiveTickThresholds", () => {
  it("halves remaining time repeatedly until the interval drops below 1 second", () => {
    // 1 minute (60s): 30s, 15s, 7.5s, 3.75s, 1.875s (next 0.9375s < 1s -> stops)
    assert.deepEqual(computeAdaptiveTickThresholds(60000), [30000, 15000, 7500, 3750, 1875]);

    // 30s: 15s, 7.5s, 3.75s, 1.875s
    assert.deepEqual(computeAdaptiveTickThresholds(30000), [15000, 7500, 3750, 1875]);

    // 2s: single tick at 1s (gap 1s >= 1s)
    assert.deepEqual(computeAdaptiveTickThresholds(2000), [1000]);

    // 1s: half is 500ms < 1000ms -> no ticks
    assert.deepEqual(computeAdaptiveTickThresholds(1000), []);

    // Edge inputs
    assert.deepEqual(computeAdaptiveTickThresholds(0), []);
    assert.deepEqual(computeAdaptiveTickThresholds(-5000), []);
    assert.deepEqual(computeAdaptiveTickThresholds(NaN), []);
  });

  it("scales active frame interval at >=2x Nyquist rate for 1-deg ARC steps from 16ms up to 50ms", () => {
    assert.equal(computeAdaptiveFrameIntervalMs(5000), 16); // 5s -> 6.9ms -> clamped 16ms (60 FPS)
    assert.equal(computeAdaptiveFrameIntervalMs(10000), 16); // 10s -> 13.8ms -> clamped 16ms (60 FPS)
    assert.equal(computeAdaptiveFrameIntervalMs(30000), 41); // 30s -> 41ms (~24 FPS, 2x Nyquist for 83ms/deg)
    assert.equal(computeAdaptiveFrameIntervalMs(60000), 50); // 1m -> 83ms -> clamped 50ms (20 FPS)
    assert.equal(computeAdaptiveFrameIntervalMs(300000), 50); // 5m -> clamped 50ms
    assert.equal(computeAdaptiveFrameIntervalMs(300000, 16, 100), 100); // custom maxMs override
    assert.equal(computeAdaptiveFrameIntervalMs(60000, 16, 50, 0.2), 16); // custom stepDeg override
    assert.equal(computeAdaptiveFrameIntervalMs(0), 16);
    assert.equal(computeAdaptiveFrameIntervalMs(NaN), 16);
  });

  it("quantizes continuous end angles for native widget.ARC smoothly with Math.round and 1-deg sliver before 0", () => {
    assert.equal(toArcEndAngle(270), 270);
    assert.equal(toArcEndAngle(275), 270);
    assert.equal(toArcEndAngle(269.4), 269); // starts moving after 0.5 deg instead of waiting a full degree
    assert.equal(toArcEndAngle(90.6), 91);
    assert.equal(toArcEndAngle(90.4), 90);
    assert.equal(toArcEndAngle(-89.9), -89); // preserves 1-deg sliver until remainingMs <= 0
    assert.equal(toArcEndAngle(-90), -90);
    assert.equal(toArcEndAngle(-120), -90);
    assert.equal(toArcEndAngle(NaN), -90);
  });

  it("computes adaptive Home card refresh interval and exact overdue 1Hz tick delays", () => {
    assert.equal(computeHomeRefreshIntervalMs(30000, 190), 200); // 157ms/px -> clamped 200ms
    assert.equal(computeHomeRefreshIntervalMs(60000, 190), 315); // 315ms/px
    assert.equal(computeHomeRefreshIntervalMs(300000, 190), 500); // 1578ms/px -> clamped 500ms
    assert.equal(computeHomeRefreshIntervalMs(null, 190), 500);
    assert.equal(computeHomeRefreshIntervalMs(0, 190), 500);

    assert.equal(computeOverdueNextTickDelayMs(0), 1020);
    assert.equal(computeOverdueNextTickDelayMs(-250), 770);
    assert.equal(computeOverdueNextTickDelayMs(-1200), 820);
    assert.equal(computeOverdueNextTickDelayMs(-1990), 50); // clamped to minDelayMs
    assert.equal(computeOverdueNextTickDelayMs(500), 50);
  });
});
