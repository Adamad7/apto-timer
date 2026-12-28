import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  clamp,
  calculateProgress,
  calculateEndAngle,
  calculateEndAngleFromMs,
  calculateCardProgressRect,
  calculateDigitAnimation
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
