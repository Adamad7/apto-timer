import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  TimerEditorLogic,
  EDITOR_COLUMN,
  TOUCH_DRAG_STEP_Y_PX,
  CROWN_STEP_DEGREE,
  CROWN_STEP_COOLDOWN_MS,
  CROWN_IDLE_RESET_MS,
  TICK_STRIP_STRIDE_PX,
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

  it("pre-fills edit mode and handles keepScreenOn + horizontal ticking intervals", () => {
    const logic = new TimerEditorLogic({
      mode: "edit",
      initialTimer: {
        id: "t-edit",
        durationSec: 3665,
        keepScreenOn: true,
        tickIntervalSec: 15
      }
    });

    assert.equal(logic.mode, "edit");
    assert.equal(logic.hours, 1);
    assert.equal(logic.minutes, 1);
    assert.equal(logic.seconds, 5);
    assert.equal(logic.keepScreenOn, true);
    assert.equal(logic.tickIntervalSec, 15);

    // Step forward through [1, 5, 10, 15, 30, 60] with looping
    assert.equal(logic.stepTickInterval(1), 30);
    assert.equal(logic.stepTickInterval(1), 60);
    assert.equal(logic.stepTickInterval(1), 1); // wraps around!

    // Disable ticking -> returns 0 (never null)
    logic.toggleTicking();
    assert.equal(logic.tickIntervalSec, 0);
    assert.deepEqual(logic.buildPayload(), {
      durationSec: 3665,
      keepScreenOn: true,
      tickIntervalSec: 0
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

  it("accumulates digital crown micro-events so 1 detent (20-30 events) steps by 1", () => {
    const logic = new TimerEditorLogic({ mode: "create" }); // 00:01:00, active = MINUTES
    let totalSteps = 0;

    // Simulate 28 high-frequency 1-degree callbacks within 42 ms (1 physical crown unit)
    for (let i = 0; i < 28; i++) {
      totalSteps += logic.processCrownInput(1, 1000 + i * 1.5);
    }
    assert.equal(totalSteps, 1);
    assert.equal(logic.minutes, 2);

    // Simulate 25 callbacks of 5 degrees each within 40 ms -> cooldown prevents runaway jump
    let burstSteps = 0;
    for (let i = 0; i < 25; i++) {
      burstSteps += logic.processCrownInput(5, 2000 + i * 1.5);
    }
    assert.equal(burstSteps, 1);
    assert.equal(logic.minutes, 3);

    // Deliberate consecutive detents spaced past cooldown step cleanly 1-by-1
    assert.equal(
      logic.processCrownInput(-CROWN_STEP_DEGREE, 3000),
      -1
    );
    assert.equal(logic.minutes, 2);
    assert.equal(
      logic.processCrownInput(-CROWN_STEP_DEGREE, 3000 + CROWN_STEP_COOLDOWN_MS + 10),
      -1
    );
    assert.equal(logic.minutes, 1);
  });

  it("resets crown accumulator on direction reversal, idle timeout, and column switch", () => {
    const logic = new TimerEditorLogic({ mode: "create" });

    // Partial positive accumulation (< threshold)
    assert.equal(logic.processCrownInput(CROWN_STEP_DEGREE - 5, 1000), 0);

    // Reverse direction resets accumulator instead of cancelling slowly
    assert.equal(logic.processCrownInput(-(CROWN_STEP_DEGREE - 2), 1020), 0);
    assert.equal(logic.processCrownInput(-2, 1030), -1);
    assert.equal(logic.minutes, 0);

    // Partial accumulation discarded after idle timeout
    assert.equal(logic.processCrownInput(CROWN_STEP_DEGREE - 2, 2000), 0);
    assert.equal(logic.processCrownInput(5, 2000 + CROWN_IDLE_RESET_MS + 50), 0);
    assert.equal(logic.minutes, 0);

    // Switching column resets accumulator
    assert.equal(logic.processCrownInput(CROWN_STEP_DEGREE - 2, 3000), 0);
    logic.selectColumn(EDITOR_COLUMN.SECONDS);
    assert.equal(logic.processCrownInput(5, 3010), 0);
    assert.equal(logic.seconds, 0);
  });

  it("animates horizontal ticking carousel smoothly with continuous drag, wrap, and snap", () => {
    const logic = new TimerEditorLogic({ mode: "create" }); // ticking off, default index 2 (10s)
    assert.equal(logic.tickingEnabled, false);

    // Continuous left drag by 1 full stride auto-enables ticking and advances 10s -> 15s
    const dragRes = logic.dragTickScroll(-TICK_STRIP_STRIDE_PX, TICK_STRIP_STRIDE_PX);
    assert.equal(dragRes.enabledChanged, true);
    assert.equal(dragRes.changed, true);
    assert.equal(dragRes.activeValue, 15);
    assert.equal(logic.tickingEnabled, true);

    // Fractional drag moves scroll position smoothly and projects 4 carousel slots
    logic.dragTickScroll(-TICK_STRIP_STRIDE_PX * 0.4, TICK_STRIP_STRIDE_PX);
    const slots = logic.getTickCarouselSlots();
    assert.equal(slots.length, 4);
    assert.ok(slots.some((s) => s.label === "15s" && s.visible));
    assert.ok(slots.some((s) => s.label === "30s" && s.visible));

    // Snapping and stepping the animation converges cleanly to integer index
    logic.snapTickScroll();
    let frames = 0;
    while (logic.advanceTickScrollAnimation() && frames < 60) {
      frames++;
    }
    assert.ok(frames > 0 && frames < 60);
    assert.equal(logic.tickScrollPos, logic.tickTargetScrollPos);
    assert.equal(logic.tickIntervalSec, 15);

    // Stepping forward via tap animates smoothly across loop boundary (60s -> 1s)
    logic.selectTickIntervalIndex(5); // 60s
    assert.equal(logic.stepTickInterval(1), 1);
    assert.equal(logic.tickScrollPos, 5);
    assert.equal(logic.tickTargetScrollPos, 6);
    assert.equal(logic.advanceTickScrollAnimation(), true);
    assert.ok(logic.tickScrollPos > 5 && logic.tickScrollPos < 6);
  });
});
