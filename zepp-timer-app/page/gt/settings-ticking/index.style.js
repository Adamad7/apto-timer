/**
 * Layout constants and geometry for the Ticking Interval Settings screen.
 * Pure black AMOLED background (0x000000), 480x480 round display.
 */
import * as hmUI from "@zos/ui";
import { px } from "../../../services/px.js";

export const SCREEN_SIZE = px(480);

export const TICKING_COLORS = {
  BG: 0x000000,
  ROW_BG: 0x1a1a1d,
  ROW_PRESS: 0x2c2c30,
  ROW_BORDER_IDLE: 0x2c2c30,
  TEXT_PRIMARY: 0xffffff,
  TEXT_MUTED: 0x98989f,
  BACK_BTN_BG: 0x242429,
  BACK_BTN_PRESS: 0x383842,
  BACK_DIVIDER: 0x34343c
};

export const TICKING_LAYOUT = {
  TITLE_X: px(60),
  TITLE_Y: px(36),
  TITLE_W: px(360),
  TITLE_H: px(46),
  TITLE_SIZE: px(34),
  LIST_START_Y: px(98),
  LIST_CONTAINER_H: px(382),
  ROW_X: px(56),
  ROW_W: px(368),
  ROW_H: px(76),
  ROW_RADIUS: px(38),
  ROW_STRIDE: px(90),
  BORDER_SELECTED_W: px(3),
  BORDER_IDLE_W: px(1),
  LABEL_OFFSET_X: px(32),
  LABEL_W: px(268),
  LABEL_SIZE: px(30),
  CHECK_OFFSET_X: px(312),
  CHECK_SIZE: px(32),
  BOTTOM_PADDING: px(24),

  // Fixed full-width bottom Back button filling the bottom cap of the 480x480 screen
  BACK_BTN_X: px(0),
  BACK_BTN_Y: px(382),
  BACK_BTN_W: px(480),
  BACK_BTN_H: px(98),
  BACK_ICON_X: px(218),
  BACK_ICON_Y: px(403)
};

export function getTickingContentHeight(rowCount) {
  return Math.max(
    TICKING_LAYOUT.LIST_CONTAINER_H,
    TICKING_LAYOUT.LIST_START_Y +
      rowCount * TICKING_LAYOUT.ROW_STRIDE +
      TICKING_LAYOUT.BOTTOM_PADDING
  );
}

export const TITLE_ALIGN = {
  align_h: hmUI.align.CENTER_H,
  align_v: hmUI.align.CENTER_V
};
