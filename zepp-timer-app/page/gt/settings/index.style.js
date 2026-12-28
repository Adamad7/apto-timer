/**
 * Layout constants and geometry for the Settings (Theme Color) screen.
 * Pure black AMOLED background (0x000000), 480x480 round display.
 */
import * as hmUI from "@zos/ui";
import { px } from "@zos/utils";

export const SCREEN_SIZE = px(480);

export const SETTINGS_COLORS = {
  BG: 0x000000,
  ROW_BG: 0x1a1a1d,
  ROW_PRESS: 0x2c2c30,
  ROW_BORDER_IDLE: 0x2c2c30,
  TEXT_PRIMARY: 0xffffff
};

export const SETTINGS_LAYOUT = {
  TITLE_X: px(60),
  TITLE_Y: px(46),
  TITLE_W: px(360),
  TITLE_H: px(42),
  TITLE_SIZE: px(28),
  LIST_START_Y: px(106),
  ROW_X: px(64),
  ROW_W: px(352),
  ROW_H: px(70),
  ROW_RADIUS: px(35),
  ROW_STRIDE: px(84),
  BORDER_SELECTED_W: px(3),
  BORDER_IDLE_W: px(1),
  SWATCH_OFFSET_X: px(22),
  SWATCH_RADIUS: px(17),
  LABEL_OFFSET_X: px(76),
  LABEL_W: px(216),
  LABEL_SIZE: px(24),
  CHECK_OFFSET_X: px(300),
  CHECK_SIZE: px(32),
  BOTTOM_PADDING: px(110)
};

export function getSettingsContentHeight(rowCount) {
  return Math.max(
    SCREEN_SIZE,
    SETTINGS_LAYOUT.LIST_START_Y +
      rowCount * SETTINGS_LAYOUT.ROW_STRIDE +
      SETTINGS_LAYOUT.BOTTOM_PADDING
  );
}

export const TITLE_ALIGN = {
  align_h: hmUI.align.CENTER_H,
  align_v: hmUI.align.CENTER_V
};
