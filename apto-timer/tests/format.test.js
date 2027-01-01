import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  formatDurationSec,
  formatCountdownMs,
  getCountdownSecKey,
  formatClockTime,
  splitDurationSec,
  combineDurationSec,
  formatTime,
  formatTimeWithTenths
} from "../utils/format.js";

describe("utils/format - formatDurationSec", () => {
  it("formats durations under 1 minute without leading zeros", () => {
    assert.equal(formatDurationSec(0), "0:00");
    assert.equal(formatDurationSec(5), "0:05");
    assert.equal(formatDurationSec(30), "0:30");
    assert.equal(formatDurationSec(59), "0:59");
  });

  it("formats minutes and seconds without unnecessary leading zeros", () => {
    assert.equal(formatDurationSec(60), "1:00");
    assert.equal(formatDurationSec(300), "5:00");
    assert.equal(formatDurationSec(1800), "30:00");
    assert.equal(formatDurationSec(3599), "59:59");
  });

  it("formats hours, minutes, and seconds cleanly up to 23:59:59", () => {
    assert.equal(formatDurationSec(3600), "1:00:00");
    assert.equal(formatDurationSec(10800), "3:00:00");
    assert.equal(formatDurationSec(3665), "1:01:05");
    assert.equal(formatDurationSec(86399), "23:59:59");
  });

  it("handles negative, NaN, and non-finite inputs safely", () => {
    assert.equal(formatDurationSec(-10), "0:00");
    assert.equal(formatDurationSec(NaN), "0:00");
    assert.equal(formatDurationSec(Infinity), "0:00");
  });
});

describe("utils/format - formatCountdownMs", () => {
  it("rounds positive milliseconds up with Math.ceil for natural countdown", () => {
    assert.equal(formatCountdownMs(30000), "0:30");
    assert.equal(formatCountdownMs(1001), "0:02");
    assert.equal(formatCountdownMs(1), "0:01");
    assert.equal(formatCountdownMs(300000), "5:00");
    assert.equal(formatCountdownMs(10800000), "3:00:00");
  });

  it("shows 0:00 at zero and transitions smoothly into negative overdue values", () => {
    assert.equal(formatCountdownMs(0), "0:00");
    assert.equal(formatCountdownMs(-500), "0:00");
    assert.equal(formatCountdownMs(-999), "0:00");
    assert.equal(formatCountdownMs(-1000), "-0:01");
    assert.equal(formatCountdownMs(-5400), "-0:05");
    assert.equal(formatCountdownMs(-65000), "-1:05");
    assert.equal(formatCountdownMs(-3661000), "-1:01:01");
  });

  it("handles invalid inputs safely", () => {
    assert.equal(formatCountdownMs(NaN), "0:00");
    assert.equal(formatCountdownMs(undefined), "0:00");
  });

  it("produces consistent integer secKeys matching displayed countdown second boundaries", () => {
    assert.equal(getCountdownSecKey(30000), 30);
    assert.equal(getCountdownSecKey(29001), 30);
    assert.equal(getCountdownSecKey(29000), 29);
    assert.equal(getCountdownSecKey(1), 1);
    assert.equal(getCountdownSecKey(0), 0);
    assert.equal(getCountdownSecKey(-999), 0);
    assert.equal(getCountdownSecKey(-1000), -1);
    assert.equal(getCountdownSecKey(-1999), -1);
    assert.equal(getCountdownSecKey(-2000), -2);
    assert.equal(getCountdownSecKey(NaN), 0);
  });
});

describe("utils/format - formatClockTime", () => {
  it("formats 24-hour clock times with leading zeros", () => {
    assert.equal(formatClockTime(0, 5, false), "00:05");
    assert.equal(formatClockTime(9, 30, false), "09:30");
    assert.equal(formatClockTime(14, 7, false), "14:07");
    assert.equal(formatClockTime(23, 59, false), "23:59");
  });

  it("formats 12-hour clock times with AM/PM", () => {
    assert.equal(formatClockTime(0, 5, true), "12:05 AM");
    assert.equal(formatClockTime(9, 30, true), "9:30 AM");
    assert.equal(formatClockTime(12, 0, true), "12:00 PM");
    assert.equal(formatClockTime(14, 7, true), "2:07 PM");
    assert.equal(formatClockTime(23, 59, true), "11:59 PM");
  });
});

describe("utils/format - splitDurationSec & combineDurationSec", () => {
  it("splits and recombines durations accurately and clamps to 23:59:59", () => {
    assert.deepEqual(splitDurationSec(0), { hours: 0, minutes: 0, seconds: 0 });
    assert.deepEqual(splitDurationSec(3665), { hours: 1, minutes: 1, seconds: 5 });
    assert.deepEqual(splitDurationSec(999999), { hours: 23, minutes: 59, seconds: 59 });
    assert.equal(combineDurationSec(23, 59, 59), 86399);
    assert.equal(combineDurationSec(99, 99, 99), 86399);
    assert.equal(combineDurationSec(-1, -5, -2), 0);
  });
});

describe("utils/format - legacy helpers", () => {
  it("keeps formatTime and formatTimeWithTenths working", () => {
    assert.equal(formatTime(15000), "00:15");
    assert.equal(formatTime(0), "00:00");
    assert.equal(formatTimeWithTenths(15500), "00:15.5");
  });
});
