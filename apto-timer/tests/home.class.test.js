import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { HomeScreenLogic, shouldRedirectWakeParam } from "../page/gt/home/index.class.js";
import { createDefaultTimers, createRunningSession, MAX_TIMERS } from "../utils/timerStore.js";

describe("page/gt/home/index.class - HomeScreenLogic", () => {
  it("computes 2-column card view models with live countdown without per-timer feature icons", () => {
    const timers = [
      { id: "t1", durationSec: 300, lastUsedAt: 2000 },
      { id: "t2", durationSec: 30, lastUsedAt: 1000 }
    ];
    const sessions = {
      t1: createRunningSession(timers[0], 10000)
    };
    const logic = new HomeScreenLogic({ timers, sessions });
    const cards = logic.getCardViewModels(160000); // 150s elapsed -> 150s (2:30) left

    assert.equal(cards.length, 2);
    assert.equal(cards[0].id, "t1");
    assert.equal(cards[0].row, 0);
    assert.equal(cards[0].col, 0);
    assert.equal(cards[0].isActive, true);
    assert.equal(cards[0].isRunning, true);
    assert.equal(cards[0].displayTime, "2:30");
    assert.equal(cards[0].progress, 0.5);
    assert.equal("keepScreenOn" in cards[0], false);
    assert.equal("hasTicking" in cards[0], false);

    assert.equal(cards[1].id, "t2");
    assert.equal(cards[1].row, 0);
    assert.equal(cards[1].col, 1);
    assert.equal(cards[1].isActive, false);
    assert.equal(cards[1].displayTime, "0:30");

    // Active-only projection skips inactive cards for low-overhead periodic refreshes
    const activeOnly = logic.getActiveCardViewModels(160000);
    assert.equal(activeOnly.length, 1);
    assert.equal(activeOnly[0].id, "t1");
    assert.equal(activeOnly[0].displayTime, "2:30");
    assert.equal(activeOnly[0].progress, 0.5);

    // Zero-allocation active iteration and shortest running duration helpers
    assert.equal(logic.getShortestRunningDurationMs(160000), 300000);
    assert.equal(logic.getShortestRunningDurationMs(400000), null); // overdue excluded

    const visited = [];
    const evalBuf = {};
    logic.forEachActiveCard(160000, evalBuf, (c) => {
      assert.equal(c, evalBuf);
      visited.push({ id: c.id, secKey: c.secKey, isOverdue: c.isOverdue, progress: c.progress });
    });
    assert.deepEqual(visited, [{ id: "t1", secKey: 150, isOverdue: false, progress: 0.5 }]);
  });

  it("blocks Delete/Edit overlay on running timers and allows it on inactive timers", () => {
    const timers = createDefaultTimers(1000);
    const sessions = {
      "preset-30s": createRunningSession(timers[0], 1000)
    };
    const logic = new HomeScreenLogic({ timers, sessions });

    assert.equal(logic.openOverlay("preset-30s"), false);
    assert.equal(logic.getOverlayTarget(), null);

    assert.equal(logic.openOverlay("preset-1m"), true);
    assert.deepEqual(logic.getOverlayTarget(), {
      id: "preset-1m",
      formattedDuration: "1:00"
    });

    logic.closeOverlay();
    assert.equal(logic.getOverlayTarget(), null);
  });

  it("disables Add button at 20 timers and detects empty state", () => {
    const emptyLogic = new HomeScreenLogic({ timers: [] });
    assert.equal(emptyLogic.isEmpty, true);
    assert.equal(emptyLogic.canAddTimer, true);

    const twenty = Array.from({ length: MAX_TIMERS }, (_, i) => ({
      id: `t-${i}`,
      durationSec: 30,
      lastUsedAt: i
    }));
    const fullLogic = new HomeScreenLogic({ timers: twenty });
    assert.equal(fullLogic.isEmpty, false);
    assert.equal(fullLogic.canAddTimer, false);
  });

  it("closes overlay on back when open and exits app on back when root Home is active", () => {
    const timers = createDefaultTimers(1000);
    const logic = new HomeScreenLogic({ timers, sessions: {} });

    assert.equal(logic.getBackAction(), "exit_app");

    assert.equal(logic.openOverlay("preset-30s"), true);
    assert.equal(logic.getBackAction(), "close_overlay");

    logic.closeOverlay();
    assert.equal(logic.getBackAction(), "exit_app");
  });

  it("redirects cold-start alarm wake params ONLY when the referenced session is still active", () => {
    const timers = createDefaultTimers(1000);
    const activeSessions = {
      "preset-30s": createRunningSession(timers[0], 1000)
    };

    assert.equal(
      shouldRedirectWakeParam({ timerId: "preset-30s", fromAlarm: true }, activeSessions),
      true
    );
    // Canceled timer -> session removed -> must NOT reopen timer
    assert.equal(
      shouldRedirectWakeParam({ timerId: "preset-30s", fromAlarm: true }, {}),
      false
    );
    // Non-alarm or malformed params -> ignore
    assert.equal(
      shouldRedirectWakeParam({ timerId: "preset-30s", fromAlarm: false }, activeSessions),
      false
    );
    assert.equal(shouldRedirectWakeParam(null, activeSessions), false);
  });
});
