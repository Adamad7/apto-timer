import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  TimerEditorLogic,
  EDITOR_COLUMN,
  TOUCH_DRAG_STEP_Y_PX,
  CROWN_STEP_DEGREE,
  CROWN_STEP_COOLDOWN_MS,
  CROWN_IDLE_RESET_MS,
  computeColumnDragSteps
} from "../page/gt/editor/index.class.js";

describe("page/gt/editor/index.class - TimerEditorLogic", () => {
  it("supports looped scrolling in all 3 columns (0-23, 0-59, 0-59)", () => {
    const logic = new TimerEditorLogic({ mode: "create" });
    // Default create is 00:01:00
    assert.equal(logic.hours, 0);
    assert.equal(logic.minutes, 1);
    assert.equal(logic.seconds, 0);

    // Hours wrap 0 -> 23 -> 0
    logic.stepColumn(EDITOR_COLUMN.HOURS, -1);
    assert.equal(logic.hours, 23);
    logic.stepColumn(EDITOR_COLUMN.HOURS, 1);
    assert.equal(logic.hours, 0);

    // Minutes wrap 0 -> 59
    logic.stepColumn(EDITOR_COLUMN.MINUTES, -2);
    assert.equal(logic.minutes, 59);

    // Seconds wrap 0 -> 59 -> 0
    logic.stepColumn(EDITOR_COLUMN.SECONDS, -1);
    assert.equal(logic.seconds, 59);
    assert.deepEqual(logic.getColumnDisplay(EDITOR_COLUMN.SECONDS), {
      prev: "58",
      current: "59",
      next: "00",
      focused: true
    });

    // Zero-allocation buffer variant populates target object in place
    const colBuf = {};
    const reused = logic.getColumnDisplayInto(EDITOR_COLUMN.SECONDS, colBuf);
    assert.equal(reused, colBuf);
    assert.deepEqual(reused, {
      prev: "58",
      current: "59",
      next: "00",
      focused: true
    });
  });

  it("disables saving when selected time is 0:00:00 and allows up to 23:59:59", () => {
    const logic = new TimerEditorLogic({ mode: "create" });
    logic.stepColumn(EDITOR_COLUMN.MINUTES, -1); // 0:00:00
    assert.equal(logic.durationSec, 0);
    assert.equal(logic.canSave, false);

    logic.stepColumn(EDITOR_COLUMN.HOURS, -1); // 23
    logic.stepColumn(EDITOR_COLUMN.MINUTES, -1); // 59
    logic.stepColumn(EDITOR_COLUMN.SECONDS, -1); // 59
    assert.equal(logic.durationSec, 86399);
    assert.equal(logic.canSave, true);
  });

  it("pre-fills edit mode and builds duration-only payload", () => {
    const logic = new TimerEditorLogic({
      mode: "edit",
      initialTimer: {
        id: "t-edit",
        durationSec: 3665
      }
    });

    assert.equal(logic.mode, "edit");
    assert.equal(logic.hours, 1);
    assert.equal(logic.minutes, 1);
    assert.equal(logic.seconds, 5);
    assert.deepEqual(logic.buildPayload(), {
      durationSec: 3665
    });
  });

  it("controls touch drag stepping speed and clamps extreme single-frame jumps", () => {
    // Small wobble under threshold does not scroll
    assert.deepEqual(computeColumnDragSteps(TOUCH_DRAG_STEP_Y_PX - 1), {
      steps: 0,
      consumedPx: 0
    });
    assert.deepEqual(computeColumnDragSteps(-(TOUCH_DRAG_STEP_Y_PX - 1)), {
      steps: 0,
      consumedPx: 0
    });

    // Swiping up (negative deltaY) increments by +1; swiping down decrements by -1
    assert.deepEqual(computeColumnDragSteps(-TOUCH_DRAG_STEP_Y_PX), {
      steps: 1,
      consumedPx: -TOUCH_DRAG_STEP_Y_PX
    });
    assert.deepEqual(computeColumnDragSteps(TOUCH_DRAG_STEP_Y_PX), {
      steps: -1,
      consumedPx: TOUCH_DRAG_STEP_Y_PX
    });

    // Huge erratic single-event jump is clamped to at most 2 steps
    const huge = computeColumnDragSteps(-TOUCH_DRAG_STEP_Y_PX * 10);
    assert.equal(huge.steps, 2);
    assert.equal(huge.consumedPx, -TOUCH_DRAG_STEP_Y_PX * 10);

    // Invalid inputs return 0 safely
    assert.deepEqual(computeColumnDragSteps(NaN), { steps: 0, consumedPx: 0 });
    assert.deepEqual(computeColumnDragSteps(100, 0), { steps: 0, consumedPx: 0 });
  });

  it("accumulates digital crown micro-events with reversed direction (clockwise negative -> +1, counterclockwise positive -> -1)", () => {
    const logic = new TimerEditorLogic({ mode: "create" }); // 00:01:00, active = MINUTES
    let totalSteps = 0;

    // Simulate 28 high-frequency -1-degree clockwise callbacks within 42 ms -> increments by +1
    for (let i = 0; i < 28; i++) {
      totalSteps += logic.processCrownInput(-1, 1000 + i * 1.5);
    }
    assert.equal(totalSteps, 1);
    assert.equal(logic.minutes, 2);

    // Simulate 25 callbacks of -5 degrees each within 40 ms -> cooldown prevents runaway jump
    let burstSteps = 0;
    for (let i = 0; i < 25; i++) {
      burstSteps += logic.processCrownInput(-5, 2000 + i * 1.5);
    }
    assert.equal(burstSteps, 1);
    assert.equal(logic.minutes, 3);

    // Positive (counterclockwise) detents spaced past cooldown decrement cleanly 1-by-1
    assert.equal(logic.processCrownInput(CROWN_STEP_DEGREE, 3000), -1);
    assert.equal(logic.minutes, 2);
    assert.equal(
      logic.processCrownInput(CROWN_STEP_DEGREE, 3000 + CROWN_STEP_COOLDOWN_MS + 10),
      -1
    );
    assert.equal(logic.minutes, 1);
  });

  it("resets crown accumulator on direction reversal, idle timeout, and column switch", () => {
    const logic = new TimerEditorLogic({ mode: "create" }); // 00:01:00

    // Partial negative accumulation (< threshold)
    assert.equal(logic.processCrownInput(-(CROWN_STEP_DEGREE - 5), 1000), 0);

    // Reverse direction (positive -> decrement) resets accumulator instead of cancelling slowly
    assert.equal(logic.processCrownInput(CROWN_STEP_DEGREE - 2, 1020), 0);
    assert.equal(logic.processCrownInput(2, 1030), -1);
    assert.equal(logic.minutes, 0);

    // Partial accumulation discarded after idle timeout
    assert.equal(logic.processCrownInput(-(CROWN_STEP_DEGREE - 2), 2000), 0);
    assert.equal(logic.processCrownInput(-5, 2000 + CROWN_IDLE_RESET_MS + 50), 0);
    assert.equal(logic.minutes, 0);

    // Switching column resets accumulator
    assert.equal(logic.processCrownInput(-(CROWN_STEP_DEGREE - 2), 3000), 0);
    logic.selectColumn(EDITOR_COLUMN.SECONDS);
    assert.equal(logic.processCrownInput(-5, 3010), 0);
    assert.equal(logic.seconds, 0);
  });
});
