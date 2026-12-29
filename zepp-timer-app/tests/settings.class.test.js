import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { SettingsScreenLogic } from "../page/gt/settings/index.class.js";
import { TickingSettingsLogic, TICKING_OPTIONS } from "../page/gt/settings-ticking/index.class.js";
import { ThemeSettingsLogic } from "../page/gt/settings-theme/index.class.js";
import { ALLOWED_TICK_INTERVALS, TICK_INTERVAL_ADAPTIVE } from "../utils/timerStore.js";

describe("page/gt/settings/index.class - SettingsScreenLogic", () => {
  it("loads global settings, toggles keepScreenOn, and exposes ticking/theme summaries", () => {
    const logic = new SettingsScreenLogic({
      settings: { themeId: "amber", keepScreenOn: false, tickIntervalSec: 10 }
    });
    assert.equal(logic.selectedTheme.id, "amber");
    assert.equal(logic.keepScreenOn, false);
    assert.equal(logic.isTickingEnabled, true);
    assert.deepEqual(logic.getTickingSummary(), {
      enabled: true,
      isAdaptive: false,
      intervalSec: 10,
      valueText: "10s"
    });

    assert.equal(logic.toggleKeepScreenOn(), true);
    assert.deepEqual(logic.getSettingsPayload(), {
      themeId: "amber",
      keepScreenOn: true,
      tickIntervalSec: 10
    });

    // Adaptive ticking summary
    const adaptive = new SettingsScreenLogic({
      settings: { themeId: "mint", keepScreenOn: false, tickIntervalSec: TICK_INTERVAL_ADAPTIVE }
    });
    assert.equal(adaptive.isTickingEnabled, true);
    assert.deepEqual(adaptive.getTickingSummary(), {
      enabled: true,
      isAdaptive: true,
      intervalSec: TICK_INTERVAL_ADAPTIVE,
      valueText: null
    });

    // Defaults when settings are missing or invalid
    const fallback = new SettingsScreenLogic({ settings: null });
    assert.equal(fallback.selectedTheme.id, "cyan");
    assert.equal(fallback.keepScreenOn, false);
    assert.deepEqual(fallback.getTickingSummary(), {
      enabled: false,
      isAdaptive: false,
      intervalSec: 0,
      valueText: null
    });
  });
});

describe("page/gt/settings-ticking/index.class - TickingSettingsLogic", () => {
  it("lists Off, Adaptive, plus all allowed ticking intervals and sanitizes selections", () => {
    assert.deepEqual(TICKING_OPTIONS, [0, TICK_INTERVAL_ADAPTIVE, ...ALLOWED_TICK_INTERVALS]);

    const logic = new TickingSettingsLogic({ tickIntervalSec: 15 });
    const rows = logic.getIntervalRows();
    assert.equal(rows.length, 8);
    assert.equal(rows[0].value, 0);
    assert.equal(rows[0].isOff, true);
    assert.equal(rows[0].isAdaptive, false);
    assert.equal(rows[0].label, null);
    assert.equal(rows[1].value, TICK_INTERVAL_ADAPTIVE);
    assert.equal(rows[1].isOff, false);
    assert.equal(rows[1].isAdaptive, true);
    assert.equal(rows[1].label, null);
    assert.equal(rows.filter((r) => r.selected).length, 1);
    assert.equal(rows.find((r) => r.selected).value, 15);
    assert.equal(rows.find((r) => r.selected).label, "15 s");

    assert.equal(logic.selectInterval(TICK_INTERVAL_ADAPTIVE), TICK_INTERVAL_ADAPTIVE);
    assert.equal(logic.getIntervalRows().find((r) => r.selected).isAdaptive, true);

    assert.equal(logic.selectInterval(60), 60);
    assert.equal(logic.getIntervalRows().find((r) => r.selected).value, 60);

    // Invalid interval falls back to 0 (Off)
    assert.equal(logic.selectInterval(999), 0);
    assert.equal(logic.getIntervalRows().find((r) => r.selected).isOff, true);
  });
});

describe("page/gt/settings-theme/index.class - ThemeSettingsLogic", () => {
  it("lists all 10 themes and updates selection cleanly", () => {
    const logic = new ThemeSettingsLogic({ selectedThemeId: "amber" });
    assert.equal(logic.selectedTheme.id, "amber");
    assert.equal(logic.selectedTheme.hex, 0xffc400);

    const rows = logic.getThemeRows();
    assert.equal(rows.length, 10);
    assert.equal(rows.filter((r) => r.selected).length, 1);
    assert.equal(rows.find((r) => r.selected).id, "amber");

    const next = logic.selectTheme("violet");
    assert.equal(next.id, "violet");
    assert.equal(next.hex, 0xb388ff);
    assert.equal(logic.getThemeRows().find((r) => r.selected).id, "violet");

    // Invalid theme falls back to default cyan
    const fallback = logic.selectTheme("unknown");
    assert.equal(fallback.id, "cyan");
  });
});
