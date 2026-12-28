import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  MAX_TIMERS,
  MAX_DURATION_SEC,
  ALLOWED_TICK_INTERVALS,
  SESSION_STATE,
  sanitizeTickInterval,
  createDefaultTimers,
  parseTimersPayload,
  addTimer,
  updateTimer,
  deleteTimer,
  touchTimerLastUsed,
  parseSessionsPayload,
  createRunningSession,
  computeSessionRemainingMs,
  pauseSession,
  resumeSession,
  findDueFinishedSessions,
  parseSettingsPayload
} from "../utils/timerStore.js";

describe("utils/timerStore - presets, schema validation & limits", () => {
  it("provides 3 default presets (30s, 1m, 5m) on first launch", () => {
    const timers = parseTimersPayload(null, 10000);
    assert.equal(timers.length, 3);
    assert.deepEqual(
      timers.map((t) => t.durationSec),
      [30, 60, 300]
    );
    timers.forEach((t) => {
      assert.equal(t.tickIntervalSec, 0);
      assert.equal(t.keepScreenOn, false);
    });
  });

  it("preserves explicit empty timer list when all timers are deleted", () => {
    const empty = parseTimersPayload("[]", 10000);
    assert.deepEqual(empty, []);
  });

  it("recovers gracefully from malformed JSON and invalid records", () => {
    const fallback = parseTimersPayload("{broken-json", 10000);
    assert.equal(fallback.length, 3);

    const mixed = parseTimersPayload(
      JSON.stringify([
        { id: "a", durationSec: 120, keepScreenOn: 1, tickIntervalSec: null, lastUsedAt: 500 },
        { id: "bad-zero", durationSec: 0, lastUsedAt: 900 },
        { id: "b", durationSec: 999999, keepScreenOn: false, tickIntervalSec: 15, lastUsedAt: 800 },
        { id: "a", durationSec: 60, lastUsedAt: 999 } // duplicate id skipped
      ]),
      1000
    );
    assert.equal(mixed.length, 2);
    assert.equal(mixed[0].id, "b"); // sorted descending by lastUsedAt
    assert.equal(mixed[0].durationSec, MAX_DURATION_SEC);
    assert.equal(mixed[0].tickIntervalSec, 15);
    assert.equal(mixed[1].id, "a");
    assert.equal(mixed[1].tickIntervalSec, 0); // never null
    assert.equal(mixed[1].keepScreenOn, true);
  });

  it("sanitizes tickIntervalSec strictly to 0 or allowed intervals", () => {
    ALLOWED_TICK_INTERVALS.forEach((val) => {
      assert.equal(sanitizeTickInterval(val), val);
    });
    assert.equal(sanitizeTickInterval(null), 0);
    assert.equal(sanitizeTickInterval(undefined), 0);
    assert.equal(sanitizeTickInterval(7), 0);
    assert.equal(sanitizeTickInterval(-5), 0);
  });

  it("enforces MAX_TIMERS (20) limit on addTimer and rejects 0 duration", () => {
    let list = createDefaultTimers(1000);
    for (let i = list.length; i < MAX_TIMERS; i++) {
      const res = addTimer(list, { durationSec: 10 + i }, 2000 + i);
      assert.equal(res.ok, true);
      list = res.timers;
    }
    assert.equal(list.length, MAX_TIMERS);

    const overflow = addTimer(list, { durationSec: 60 }, 9999);
    assert.equal(overflow.ok, false);
    assert.equal(overflow.error, "MAX_LIMIT_REACHED");
    assert.equal(overflow.timers.length, MAX_TIMERS);

    const zeroRes = addTimer([], { durationSec: 0 }, 9999);
    assert.equal(zeroRes.ok, false);
    assert.equal(zeroRes.error, "INVALID_DURATION");
  });

  it("updates, deletes, and re-sorts timers by lastUsedAt", () => {
    const initial = createDefaultTimers(1000);
    const touched = touchTimerLastUsed(initial, "preset-5m", 5000);
    assert.equal(touched[0].id, "preset-5m");

    const edited = updateTimer(touched, "preset-1m", {
      durationSec: 90,
      keepScreenOn: true,
      tickIntervalSec: 10
    });
    assert.equal(edited.ok, true);
    assert.equal(edited.timer.durationSec, 90);
    assert.equal(edited.timer.keepScreenOn, true);
    assert.equal(edited.timer.tickIntervalSec, 10);

    const afterDelete = deleteTimer(edited.timers, "preset-30s");
    assert.equal(afterDelete.length, 2);
    assert.equal(
      afterDelete.some((t) => t.id === "preset-30s"),
      false
    );
  });
});

describe("utils/timerStore - active sessions & background recovery", () => {
  it("tracks running, paused, resumed, and negative overdue time accurately", () => {
    const t = { id: "t1", durationSec: 10 };
    const session = createRunningSession(t, 10000, 42);
    assert.equal(session.state, SESSION_STATE.RUNNING);
    assert.equal(session.endAt, 20000);
    assert.equal(computeSessionRemainingMs(session, 14000), 6000);

    const paused = pauseSession(session, 14000);
    assert.equal(paused.state, SESSION_STATE.PAUSED);
    assert.equal(paused.pausedRemainingMs, 6000);
    assert.equal(paused.alarmId, 0);
    assert.equal(computeSessionRemainingMs(paused, 99999), 6000);

    const resumed = resumeSession(paused, 30000, 55);
    assert.equal(resumed.state, SESSION_STATE.RUNNING);
    assert.equal(resumed.endAt, 36000);
    assert.equal(resumed.alarmId, 55);
    assert.equal(computeSessionRemainingMs(resumed, 41000), -5000); // -0:05 overdue!
  });

  it("finds due finished sessions oldest-first and parses malformed sessions/settings", () => {
    const map = {
      a: { timerId: "a", state: SESSION_STATE.RUNNING, durationSec: 10, endAt: 5000, alarmFired: false },
      b: { timerId: "b", state: SESSION_STATE.RUNNING, durationSec: 10, endAt: 3000, alarmFired: false },
      c: { timerId: "c", state: SESSION_STATE.RUNNING, durationSec: 10, endAt: 2000, alarmFired: true },
      d: { timerId: "d", state: SESSION_STATE.PAUSED, durationSec: 10, endAt: 1000, alarmFired: false }
    };
    const due = findDueFinishedSessions(map, 6000);
    assert.deepEqual(
      due.map((s) => s.timerId),
      ["b", "a"]
    );

    assert.deepEqual(parseSessionsPayload("invalid"), {});
    assert.deepEqual(parseSettingsPayload("invalid"), { themeId: "cyan" });
    assert.deepEqual(parseSettingsPayload(JSON.stringify({ themeId: "coral" })), {
      themeId: "coral"
    });
  });
});
