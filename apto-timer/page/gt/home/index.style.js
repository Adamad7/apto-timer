/**
 * Layout constants and widget geometry for the Home (Timer List) screen.
 * Amazfit Balance: 480x480 round AMOLED, pure black background (0x000000).
 */
import * as hmUI from "@zos/ui";
import { px } from "../../../services/px.js";

export const SCREEN_SIZE = px(480);

export const HOME_COLORS = {
  BG: 0x000000,
  CARD_BG: 0x1a1a1d,
  CARD_PRESS: 0x2c2c30,
  CARD_BORDER: 0x2e2e32,
  BTN_NEUTRAL: 0x242428,
  BTN_NEUTRAL_PRESS: 0x36363c,
  BTN_DISABLED: 0x1c1c1e,
  TEXT_PRIMARY: 0xffffff,
  TEXT_MUTED: 0x8e8e93,
  OVERDUE_ACCENT: 0xff5252,
  OVERDUE_FILL: 0x4d1717,
  DELETE_BG: 0xd32f2f,
  DELETE_PRESS: 0xb71c1c,
  OVERLAY_SCRIM: 0x000000,
  OVERLAY_PANEL: 0x161618,
  BACK_BTN_BG: 0x242429,
  BACK_BTN_PRESS: 0x383842,
  BACK_DIVIDER: 0x34343c
};

export const HEADER_LAYOUT = {
  Y: px(62),
  BTN_W: px(104),
  BTN_H: px(72),
  BTN_RADIUS: px(36),
  SETTINGS_X: px(128),
  ADD_X: px(248),
  ICON_SIZE: px(36)
};

export const GRID_LAYOUT = {
  START_Y: px(154),
  COL_X: [px(42), px(248)],
  CARD_W: px(190),
  CARD_H: px(116),
  CARD_RADIUS: px(24),
  ROW_STRIDE: px(132),
  BOTTOM_PADDING: px(120),
  TEXT_PAD_X: px(8),
  TEXT_H: px(58),
  TEXT_OFFSET_Y_CENTER: px(29),
  BORDER_ACTIVE_W: px(2),
  BORDER_IDLE_W: px(1)
};

export const EMPTY_STATE_LAYOUT = {
  ICON_X: px(192),
  ICON_Y: px(188),
  ICON_SIZE: px(96),
  TEXT_X: px(60),
  TEXT_Y: px(298),
  TEXT_W: px(360),
  TEXT_H: px(40),
  TEXT_SIZE: px(26)
};

export const OVERLAY_LAYOUT = {
  TITLE_X: px(60),
  TITLE_Y: px(74),
  TITLE_W: px(360),
  TITLE_H: px(48),
  TITLE_SIZE: px(36),
  BTN_X: px(90),
  BTN_W: px(300),
  BTN_H: px(80),
  BTN_RADIUS: px(40),
  DELETE_Y: px(152),
  EDIT_Y: px(252),
  ICON_SIZE: px(32),
  ICON_OFFSET_X: px(32),
  LABEL_OFFSET_X: px(76),
  LABEL_RIGHT_PAD: px(24),
  LABEL_SIZE: px(28),
  // Full-width bottom Back button matching Settings screens
  BACK_BTN_X: px(0),
  BACK_BTN_Y: px(382),
  BACK_BTN_W: px(480),
  BACK_BTN_H: px(98),
  BACK_ICON_X: px(218),
  BACK_ICON_Y: px(403)
};

export function getCardTextSize(displayTime) {
  if (typeof displayTime === "string" && displayTime.length >= 7) {
    return px(28);
  }
  if (typeof displayTime === "string" && displayTime.length >= 6) {
    return px(32);
  }
  return px(36);
}

export function getTotalContentHeight(timerCount) {
  if (timerCount <= 0) {
    return SCREEN_SIZE;
  }
  const rows = Math.ceil(timerCount / 2);
  const contentBottom = GRID_LAYOUT.START_Y + rows * GRID_LAYOUT.ROW_STRIDE + GRID_LAYOUT.BOTTOM_PADDING;
  return Math.max(SCREEN_SIZE, contentBottom);
}

export const TEXT_CENTER_ALIGN = {
  align_h: hmUI.align.CENTER_H,
  align_v: hmUI.align.CENTER_V
};
