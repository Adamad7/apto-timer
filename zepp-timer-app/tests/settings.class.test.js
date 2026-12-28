import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { SettingsScreenLogic } from "../page/gt/settings/index.class.js";

describe("page/gt/settings/index.class - SettingsScreenLogic", () => {
  it("lists all 10 themes and updates selection cleanly", () => {
    const logic = new SettingsScreenLogic({ selectedThemeId: "amber" });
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
