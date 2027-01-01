/**
 * Layout constants and geometry for the Add / Edit Timer screen.
 * Amazfit Balance: 480x480 round AMOLED, pure black background (0x000000).
 *
 * Clean focused layout after moving Keep Screen On & Ticking to global Settings:
 *  - Top (y 48..84): Screen title
 *  - Center (y 122..338, center = 230): Spacious 3-column HH:MM:SS looped pickers
 *  - Bottom (y 382..480): Full-width split Cancel & OK icon buttons
 */
import * as hmUI from "@zos/ui";
import { px } from "../../../services/px.js";

export const SCREEN_SIZE = px(480);

export const EDITOR_COLORS = {
  BG: 0x000000,
  SURFACE: 0x1a1a1d,
  SURFACE_ACTIVE: 0x24242a,
  BORDER_IDLE: 0x2c2c32,
  TEXT_PRIMARY: 0xffffff,
  TEXT_DIM: 0x6e6e73,
  TEXT_MUTED: 0x98989f,
  BTN_CANCEL: 0x242429,
  BTN_CANCEL_PRESS: 0x36363e,
  BTN_DISABLED: 0x1c1c20
};

export const EDITOR_LAYOUT = {
  // Screen title at top curve
  TITLE_X: px(100),
  TITLE_Y: px(48),
  TITLE_W: px(280),
  TITLE_H: px(36),
  TITLE_SIZE: px(24),

  // 3 spacious looped time picker columns (HH : MM : SS)
  PICKER_Y: px(122),
  PICKER_H: px(216),
  COL_W: px(120),
  COL_X: [px(34), px(180), px(326)],
  COL_RADIUS: px(28),
  COLON_X: [px(154), px(300)],
  COLON_W: px(26),
  COLON_TEXT_SIZE: px(56),
  PREV_OFFSET_Y: px(14),
  PREV_H: px(44),
  PREV_TEXT_SIZE: px(30),
  CURR_OFFSET_Y: px(66),
  CURR_H: px(84),
  CURR_TEXT_SIZE: px(66),
  NEXT_OFFSET_Y: px(158),
  NEXT_H: px(44),
  NEXT_TEXT_SIZE: px(30),

  // Large Cancel & OK buttons filling the bottom cap of the 480x480 screen (48x48 icons)
  BOTTOM_Y: px(382),
  BOTTOM_H: px(98),
  BOTTOM_BTN_RADIUS: px(14),
  CANCEL_X: px(0),
  CANCEL_W: px(238),
  OK_X: px(242),
  OK_W: px(238),
  CANCEL_ICON_X: px(142),
  OK_ICON_X: px(290),
  BOTTOM_ICON_Y: px(401)
};

export const CENTER_ALIGN = {
  align_h: hmUI.align.CENTER_H,
  align_v: hmUI.align.CENTER_V
};
