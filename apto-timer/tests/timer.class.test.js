import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  ActiveTimerLogic,
  resolveTimerEntryAction,
  resolveTimerExitNavigation
} from "../page/gt/timer/index.class.js";
import {
  TICK_INTERVAL_ADAPTIVE,
  createRunningSession,
  pauseSession,
  resumeSession
} from "../utils/timerStore.js";

describe("page/gt/timer/index.class - ActiveTimerLogic", () => {
  it("tracks arc angle, original duration, global keepScreenOn, negative overdue time, and Pause->Restart transition", () => {
    const timer = { id: "t1", durationSec: 10 };
    const session = createRunningSession(timer, 1000);
    const logic = new ActiveTimerLogic({
      timer,
      session,
      settings: { keepScreenOn: true, tickIntervalSec: 0 },
      nowMs: 1000
    });

    assert.equal(logic.keepScreenOn, true);
    assert.equal(logic.tickIntervalSec, 0);

    const s0 = logic.evaluate(1000);
    assert.equal(s0.formattedTime, "0:10");
    assert.equal(s0.originalDurationText, "0:10");
    assert.equal(s0.endAngle, 270);
    assert.equal(s0.isOverdue, false);
    assert.equal(s0.secondaryAction, "pause");
    assert.equal(s0.shouldFinishVibrate, false);
    assert.equal("digitAnim" in s0, false);

    // At 2001ms -> 8999ms left -> "0:09" directly without digit animation
    const sChange = logic.evaluate(2001);
    assert.equal(sChange.formattedTime, "0:09");
    assert.equal(sChange.secondaryAction, "pause");

    // Pausing switches secondaryAction to "resume"
    const paused = pauseSession(session, 6000);
    logic.syncSession(paused, 6000);
    const sPaused = logic.evaluate(6000);
    assert.equal(sPaused.progress, 0.5);
    assert.equal(sPaused.endAngle, 90);
    assert.equal(sPaused.secondaryAction, "resume");

    // Resuming switches secondaryAction back to "pause"
    const resumed = resumeSession(paused, 6000);
    logic.syncSession(resumed, 6000);
    assert.equal(logic.evaluate(6000).secondaryAction, "pause");

    // Crossing zero at 11000ms fires finish alert ONCE and turns Pause into Restart
    const sZero = logic.evaluate(11000);
    assert.equal(sZero.formattedTime, "0:00");
    assert.equal(sZero.isOverdue, true);
    assert.equal(sZero.secondaryAction, "restart");
    assert.equal(sZero.endAngle, -90);
    assert.equal(sZero.shouldFinishVibrate, true);

    // 5 seconds overdue -> -0:05, still "restart", does NOT re-trigger finish vibration
    const sOver = logic.evaluate(16000);
    assert.equal(sOver.formattedTime, "-0:05");
    assert.equal(sOver.isOverdue, true);
    assert.equal(sOver.secondaryAction, "restart");
    assert.equal(sOver.shouldFinishVibrate, false);

    // Pressing Restart resets session from full duration and re-arms finish alert
    const restartedSession = createRunningSession(timer, 20000);
    logic.resetSession(restartedSession, 20000);
    const sFresh = logic.evaluate(20000);
    assert.equal(sFresh.formattedTime, "0:10");
    assert.equal(sFresh.isOverdue, false);
    assert.equal(sFresh.endAngle, 270);
    assert.equal(sFresh.secondaryAction, "pause");
    assert.equal(sFresh.shouldFinishVibrate, false);

    // Reaching 0 again after restart fires finish alert again
    const sSecondFinish = logic.evaluate(30000);
    assert.equal(sSecondFinish.isOverdue, true);
    assert.equal(sSecondFinish.secondaryAction, "restart");
    assert.equal(sSecondFinish.shouldFinishVibrate, true);
  });

  it("triggers global interval ticking ONLY while running and remainingMs > 0", () => {
    const timer = { id: "t2", durationSec: 15 };
    const session = createRunningSession(timer, 0);
    const logic = new ActiveTimerLogic({
      timer,
      session,
      settings: { keepScreenOn: false, keepOtherScreensOn: true, tickIntervalSec: 5 },
      nowMs: 0
    });

    assert.equal(logic.keepScreenOn, false);
    assert.equal(logic.tickIntervalSec, 5);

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

  it("triggers adaptive ticking at half remaining time down to 1s minimum interval and stops below that", () => {
    const timer = { id: "t-adapt", durationSec: 60 };
    const session = createRunningSession(timer, 0);
    const logic = new ActiveTimerLogic({
      timer,
      session,
      settings: { keepScreenOn: false, tickIntervalSec: TICK_INTERVAL_ADAPTIVE },
      nowMs: 0
    });

    assert.equal(logic.tickIntervalSec, TICK_INTERVAL_ADAPTIVE);

    // Collect every tick timestamp across a 60s countdown (sampled every 125ms)
    const tickRemainingMs = [];
    for (let t = 0; t <= 62000; t += 125) {
      const snap = logic.evaluate(t);
      if (snap.shouldTickVibrate) {
        tickRemainingMs.push(snap.remainingMs);
      }
    }
    assert.deepEqual(tickRemainingMs, [30000, 15000, 7500, 3750, 1875]);

    // Opening mid-timer at remaining 10s (elapsed 50s) must NOT spuriously tick immediately
    const midLogic = new ActiveTimerLogic({
      timer,
      session,
      settings: { keepScreenOn: false, tickIntervalSec: TICK_INTERVAL_ADAPTIVE },
      nowMs: 50000
    });
    assert.equal(midLogic.evaluate(50000).shouldTickVibrate, false);
    assert.equal(midLogic.evaluate(52500).shouldTickVibrate, true); // 7.5s remaining
    assert.equal(midLogic.evaluate(56250).shouldTickVibrate, true); // 3.75s remaining
    assert.equal(midLogic.evaluate(58125).shouldTickVibrate, true); // 1.875s remaining
    assert.equal(midLogic.evaluate(59000).shouldTickVibrate, false); // below 1.875s -> no tick

    // Restarting re-arms adaptive ticks from the beginning
    const restarted = createRunningSession(timer, 100000);
    midLogic.resetSession(restarted, 100000);
    assert.equal(midLogic.evaluate(100000).shouldTickVibrate, false);
    assert.equal(midLogic.evaluate(130000).shouldTickVibrate, true); // 30s remaining
  });

  it("triggers finish alert immediately when opened via pendingFinishAlert (from alarm)", () => {
    const timer = { id: "t3", durationSec: 30 };
    const session = createRunningSession(timer, 0);
    session.alarmFired = true;
    const logic = new ActiveTimerLogic({
      timer,
      session,
      settings: { keepScreenOn: false, tickIntervalSec: 0 },
      nowMs: 32000,
      pendingFinishAlert: true
    });

    const first = logic.evaluate(32000);
    assert.equal(first.formattedTime, "-0:02");
    assert.equal(first.shouldFinishVibrate, true);

    const second = logic.evaluate(32033);
    assert.equal(second.shouldFinishVibrate, false);
  });

  it("never restarts a canceled/missing timer on entry and resolves Home exit navigation cleanly", () => {
    const timerDef = { id: "t1", durationSec: 30 };
    const session = createRunningSession(timerDef, 1000);

    // Active session -> render normally
    assert.deepEqual(
      resolveTimerEntryAction({ timerDef, session, launchedFromAlarm: false, returnToHome: false }),
      { action: "render", navigation: null }
    );

    // Missing session (e.g., stale Timer page in history after Cancel) -> redirect, NEVER restart
    assert.deepEqual(
      resolveTimerEntryAction({ timerDef, session: null, launchedFromAlarm: false, returnToHome: false }),
      { action: "redirect_home", navigation: "back" }
    );

    // Missing session on alarm wakeup -> replace with Home
    assert.deepEqual(
      resolveTimerEntryAction({ timerDef, session: null, launchedFromAlarm: true, returnToHome: true }),
      { action: "redirect_home", navigation: "replace_home" }
    );

    // Missing timer definition -> redirect
    assert.deepEqual(
      resolveTimerEntryAction({ timerDef: null, session: null, launchedFromAlarm: false, returnToHome: true }),
      { action: "redirect_home", navigation: "replace_home" }
    );

    // Exit navigation helper
    assert.equal(resolveTimerExitNavigation({ launchedFromAlarm: false, returnToHome: false }), "back");
    assert.equal(resolveTimerExitNavigation({ launchedFromAlarm: true, returnToHome: false }), "replace_home");
    assert.equal(resolveTimerExitNavigation({ launchedFromAlarm: false, returnToHome: true }), "replace_home");
  });

  it("supports zero-allocation evaluateInto() into a reusable buffer with cached second formatting", () => {
    const timer = { id: "t-buf", durationSec: 10 };
    const session = createRunningSession(timer, 1000);
    const logic = new ActiveTimerLogic({ timer, session, nowMs: 1000 });
    const buf = {};

    const first = logic.evaluateInto(1200, buf);
    assert.equal(first, buf);
    assert.equal(first.formattedTime, "0:10");

    // Same displayed second -> reuses cached string & same buffer object
    const second = logic.evaluateInto(1800, buf);
    assert.equal(second, buf);
    assert.equal(second.formattedTime, "0:10");

    // Next second -> updates formattedTime cleanly
    const third = logic.evaluateInto(2100, buf);
    assert.equal(third, buf);
    assert.equal(third.formattedTime, "0:09");

    // Overdue transition -> updates formattedTime to 0:00 then -0:01
    assert.equal(logic.evaluateInto(11500, buf).formattedTime, "0:00");
    assert.equal(logic.evaluateInto(12100, buf).formattedTime, "-0:01");
  });
});
