/**
 * Layout constants and geometry for the main Settings screen (4 scrollable global rows).
 * Pure black AMOLED background (0x000000), 480x480 round display.
 */
import * as hmUI from "@zos/ui";
import { px } from "../../../services/px.js";

export const SCREEN_SIZE = px(480);

export const SETTINGS_COLORS = {
  BG: 0x000000,
  ROW_BG: 0x1a1a1d,
  ROW_PRESS: 0x2c2c30,
  ROW_BORDER_IDLE: 0x2c2c32,
  TEXT_PRIMARY: 0xffffff,
  TEXT_DARK: 0x0c0c0e,
  TEXT_MUTED: 0x98989f,
  TOGGLE_OFF: 0x3a3a42,
  BACK_BTN_BG: 0x242429,
  BACK_BTN_PRESS: 0x383842,
  BACK_DIVIDER: 0x34343c
};

export const SETTINGS_LAYOUT = {
  TITLE_X: px(60),
  TITLE_Y: px(30),
  TITLE_W: px(360),
  TITLE_H: px(44),
  TITLE_SIZE: px(32),

  LIST_START_Y: px(88),
  LIST_CONTAINER_H: px(382),
  ROW_X: px(46),
  ROW_W: px(388),
  ROW_H: px(80),
  ROW_RADIUS: px(40),
  ROW_STRIDE: px(92),
  BOTTOM_PADDING: px(28),

  ICON_OFFSET_X: px(20),
  ICON_SIZE: px(26),
  SWATCH_RADIUS: px(14),

  // Rows 1 & 2: Keep screen on toggles (icon + title/subtitle + animated toggle switch)
  TOGGLE_LABEL_OFFSET_X: px(54),
  TOGGLE_LABEL_W: px(232),
  TOGGLE_TITLE_OFFSET_Y: px(11),
  TOGGLE_TITLE_H: px(32),
  TOGGLE_TITLE_SIZE: px(25),
  TOGGLE_SUB_OFFSET_Y: px(44),
  TOGGLE_SUB_H: px(25),
  TOGGLE_SUB_SIZE: px(20),
  LABEL_SIZE: px(28),
  TOGGLE_X: px(340),
  TOGGLE_W: px(76),
  TOGGLE_H: px(40),
  TOGGLE_RADIUS: px(20),
  TOGGLE_KNOB_SIZE: px(32),
  TOGGLE_KNOB_PAD: px(4),

  // Rows 3 & 4: Navigation rows (icon/swatch + label + optional value + chevron)
  NAV_LABEL_OFFSET_X: px(54),
  NAV_LABEL_W: px(124),
  THEME_LABEL_W: px(280),
  VALUE_OFFSET_X: px(176),
  VALUE_W: px(168),
  VALUE_SIZE: px(24),
  CHEVRON_OFFSET_X: px(346),
  CHEVRON_W: px(30),
  CHEVRON_SIZE: px(34),

  // Full-width bottom Back button filling the bottom cap of the 480x480 screen
  BACK_BTN_X: px(0),
  BACK_BTN_Y: px(382),
  BACK_BTN_W: px(480),
  BACK_BTN_H: px(98),
  BACK_ICON_X: px(218),
  BACK_ICON_Y: px(403)
};

export function getMainSettingsContentHeight(rowCount) {
  if (rowCount <= 0) {
    return SETTINGS_LAYOUT.LIST_CONTAINER_H;
  }
  return Math.max(
    SETTINGS_LAYOUT.LIST_CONTAINER_H,
    SETTINGS_LAYOUT.LIST_START_Y +
      (rowCount - 1) * SETTINGS_LAYOUT.ROW_STRIDE +
      SETTINGS_LAYOUT.ROW_H +
      SETTINGS_LAYOUT.BOTTOM_PADDING
  );
}

export const TITLE_ALIGN = {
  align_h: hmUI.align.CENTER_H,
  align_v: hmUI.align.CENTER_V
};
