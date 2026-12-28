import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { ActiveTimerLogic } from "../page/gt/timer/index.class.js";
import { createRunningSession, pauseSession, resumeSession } from "../utils/timerStore.js";

describe("page/gt/timer/index.class - ActiveTimerLogic", () => {
  it("tracks arc angle, original duration, digit animation, and negative overdue time", () => {
    const timer = { id: "t1", durationSec: 10, keepScreenOn: true, tickIntervalSec: 0 };
    const session = createRunningSession(timer, 1000);
    const logic = new ActiveTimerLogic({ timer, session, nowMs: 1000 });

    const s0 = logic.evaluate(1000);
    assert.equal(s0.formattedTime, "0:10");
    assert.equal(s0.originalDurationText, "0:10");
    assert.equal(s0.endAngle, 270);
    assert.equal(s0.isOverdue, false);
    assert.equal(s0.shouldFinishVibrate, false);

    // At 1050ms -> 9950ms left -> still "0:10"; at 2001ms -> 8999ms left -> "0:09" triggers digit anim
    const sChange = logic.evaluate(2001);
    assert.equal(sChange.formattedTime, "0:09");
    assert.equal(sChange.digitAnim.active, true);
    assert.equal(sChange.digitAnim.offsetY, 10);

    // At halfway (6000ms -> 5000ms left)
    const sHalf = logic.evaluate(6000);
    assert.equal(sHalf.progress, 0.5);
    assert.equal(sHalf.endAngle, 90);

    // Crossing zero at 11000ms fires finish alert ONCE
    const sZero = logic.evaluate(11000);
    assert.equal(sZero.formattedTime, "0:00");
    assert.equal(sZero.isOverdue, true);
    assert.equal(sZero.endAngle, -90);
    assert.equal(sZero.shouldFinishVibrate, true);

    // 5 seconds overdue -> -0:05 and does NOT re-trigger finish vibration
    const sOver = logic.evaluate(16000);
    assert.equal(sOver.formattedTime, "-0:05");
    assert.equal(sOver.isOverdue, true);
    assert.equal(sOver.shouldFinishVibrate, false);
  });

  it("triggers interval ticking ONLY while running and remainingMs > 0", () => {
    const timer = { id: "t2", durationSec: 15, keepScreenOn: false, tickIntervalSec: 5 };
    const session = createRunningSession(timer, 0);
    const logic = new ActiveTimerLogic({ timer, session, nowMs: 0 });

    assert.equal(logic.evaluate(0).shouldTickVibrate, false);
    assert.equal(logic.evaluate(4999).shouldTickVibrate, false);
    assert.equal(logic.evaluate(5000).shouldTickVibrate, true); // 5s elapsed
    assert.equal(logic.evaluate(5033).shouldTickVibrate, false); // does not double-fire
    assert.equal(logic.evaluate(10000).shouldTickVibrate, true); // 10s elapsed

    // Pause before 15s -> no ticking while paused
    const paused = pauseSession(session, 12000);
    logic.syncSession(paused, 12000);
    assert.equal(logic.evaluate(20000).shouldTickVibrate, false);

    // Resume and pass 0 -> finish vibrates, ticking does NOT fire in negative time
    const resumed = resumeSession(paused, 20000);
    logic.syncSession(resumed, 20000);
    const fin = logic.evaluate(23000);
    assert.equal(fin.shouldFinishVibrate, true);
    assert.equal(fin.shouldTickVibrate, false);
    assert.equal(logic.evaluate(28000).shouldTickVibrate, false);
  });

  it("triggers finish alert immediately when opened via pendingFinishAlert (from alarm)", () => {
    const timer = { id: "t3", durationSec: 30, keepScreenOn: false, tickIntervalSec: 0 };
    const session = createRunningSession(timer, 0);
    session.alarmFired = true;
    const logic = new ActiveTimerLogic({
      timer,
      session,
      nowMs: 32000,
      pendingFinishAlert: true
    });

    const first = logic.evaluate(32000);
    assert.equal(first.formattedTime, "-0:02");
    assert.equal(first.shouldFinishVibrate, true);

    const second = logic.evaluate(32033);
    assert.equal(second.shouldFinishVibrate, false);
  });
});
