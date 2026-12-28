import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { HomeScreenLogic } from "../page/gt/home/index.class.js";
import { createDefaultTimers, createRunningSession, MAX_TIMERS } from "../utils/timerStore.js";

describe("page/gt/home/index.class - HomeScreenLogic", () => {
  it("computes 2-column card view models with live countdown & feature icons", () => {
    const timers = [
      { id: "t1", durationSec: 300, keepScreenOn: true, tickIntervalSec: 10, lastUsedAt: 2000 },
      { id: "t2", durationSec: 30, keepScreenOn: false, tickIntervalSec: 0, lastUsedAt: 1000 }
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
    assert.equal(cards[0].keepScreenOn, true);
    assert.equal(cards[0].hasTicking, true);

    assert.equal(cards[1].id, "t2");
    assert.equal(cards[1].row, 0);
    assert.equal(cards[1].col, 1);
    assert.equal(cards[1].isActive, false);
    assert.equal(cards[1].displayTime, "0:30");
    assert.equal(cards[1].keepScreenOn, false);
    assert.equal(cards[1].hasTicking, false);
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
      keepScreenOn: false,
      tickIntervalSec: 0,
      lastUsedAt: i
    }));
    const fullLogic = new HomeScreenLogic({ timers: twenty });
    assert.equal(fullLogic.isEmpty, false);
    assert.equal(fullLogic.canAddTimer, false);
  });
});
