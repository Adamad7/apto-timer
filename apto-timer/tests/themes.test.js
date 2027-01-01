import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  APP_BG_COLOR,
  DEFAULT_THEME_ID,
  THEMES,
  getThemeById,
  isLightColor,
  dimColor,
  blendColors
} from "../utils/themes.js";

describe("utils/themes - 10 predefined AMOLED themes", () => {
  it("defines pure black background and exact 10 themes from SPEC.md", () => {
    assert.equal(APP_BG_COLOR, 0x000000);
    assert.equal(DEFAULT_THEME_ID, "cyan");
    assert.equal(THEMES.length, 10);

    const expected = [
      ["cyan", 0x00e5ff],
      ["blue", 0x2979ff],
      ["mint", 0x00e676],
      ["lime", 0xc6ff00],
      ["amber", 0xffc400],
      ["orange", 0xff6d00],
      ["coral", 0xff5252],
      ["pink", 0xff4081],
      ["violet", 0xb388ff],
      ["silver", 0xe0e0e0]
    ];

    expected.forEach(([id, hex], i) => {
      assert.equal(THEMES[i].id, id);
      assert.equal(THEMES[i].hex, hex);
    });
  });

  it("falls back to Cyan for unknown or missing theme ids", () => {
    assert.equal(getThemeById("mint").hex, 0x00e676);
    assert.equal(getThemeById("nonexistent").id, "cyan");
    assert.equal(getThemeById(undefined).id, "cyan");
  });

  it("computes color contrast, dimming, and blending accurately", () => {
    assert.equal(isLightColor(0xc6ff00), true);
    assert.equal(isLightColor(0xe0e0e0), true);
    assert.equal(isLightColor(0x2979ff), false);
    assert.equal(dimColor(0xffffff, 0.5), 0x808080);
    assert.equal(dimColor(0x00e5ff, 0), 0x000000);
    assert.equal(blendColors(0x000000, 0xffffff, 0), 0x000000);
    assert.equal(blendColors(0x000000, 0xffffff, 1), 0xffffff);
  });
});
