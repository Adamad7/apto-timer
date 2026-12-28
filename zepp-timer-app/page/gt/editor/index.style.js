/**
 * Layout constants and geometry for the Add / Edit Timer screen.
 * Amazfit Balance: 480x480 round AMOLED, pure black background (0x000000).
 *
 * Vertical layout symmetry around screen center (240, 240):
 *  - Top (y 66..142): Larger Keep Screen On toggle pill above time pickers
 *  - Center (y 158..322, exact center = 240): Larger 3-column HH:MM:SS time pickers
 *  - Below center (y 330..400): Larger Ticking toggle + smooth horizontal interval carousel
 *  - Bottom (y 406..480): Full-width split Cancel & OK buttons filling the bottom cap
 */
import * as hmUI from "@zos/ui";
import { px } from "@zos/utils";

export const SCREEN_SIZE = px(480);

export const EDITOR_COLORS = {
  BG: 0x000000,
  SURFACE: 0x1a1a1d,
  SURFACE_ACTIVE: 0x24242a,
  STRIP_BG: 0x0d0d10,
  BORDER_IDLE: 0x2c2c32,
  TEXT_PRIMARY: 0xffffff,
  TEXT_DARK: 0x0c0c0e,
  TEXT_DIM: 0x6e6e73,
  TEXT_MUTED: 0x98989f,
  TOGGLE_OFF: 0x3a3a42,
  BTN_CANCEL: 0x242429,
  BTN_CANCEL_PRESS: 0x36363e,
  BTN_DISABLED: 0x1c1c20
};

export const EDITOR_LAYOUT = {
  // Subtle screen title at the very top curve
  TITLE_X: px(140),
  TITLE_Y: px(26),
  TITLE_W: px(200),
  TITLE_H: px(28),
  TITLE_SIZE: px(20),

  // Keep Screen On pill ABOVE the time pickers (larger target & larger switch)
  KEEP_X: px(68),
  KEEP_Y: px(66),
  KEEP_W: px(344),
  KEEP_H: px(76),
  KEEP_RADIUS: px(38),
  KEEP_ICON_X: px(90),
  KEEP_ICON_SIZE: px(26),
  KEEP_LABEL_X: px(126),
  KEEP_LABEL_W: px(178),
  KEEP_LABEL_SIZE: px(26),
  KEEP_TOGGLE_X: px(312),
  KEEP_TOGGLE_W: px(76),
  KEEP_TOGGLE_H: px(40),
  KEEP_TOGGLE_RADIUS: px(20),
  KEEP_KNOB_SIZE: px(32),
  KEEP_KNOB_PAD: px(4),

  // 3 larger looped time picker columns (HH : MM : SS), dead-centered at y = 240
  PICKER_Y: px(158),
  PICKER_H: px(164),
  COL_W: px(124),
  COL_X: [px(28), px(178), px(328)],
  COL_RADIUS: px(24),
  COLON_X: [px(152), px(302)],
  COLON_W: px(26),
  COLON_TEXT_SIZE: px(52),
  PREV_OFFSET_Y: px(8),
  PREV_H: px(36),
  PREV_TEXT_SIZE: px(26),
  CURR_OFFSET_Y: px(46),
  CURR_H: px(72),
  CURR_TEXT_SIZE: px(60),
  NEXT_OFFSET_Y: px(120),
  NEXT_H: px(36),
  NEXT_TEXT_SIZE: px(26),

  // Larger Ticking card: big ON/OFF toggle on left + smooth horizontal interval carousel on right
  TICK_X: px(58),
  TICK_Y: px(330),
  TICK_W: px(364),
  TICK_H: px(70),
  TICK_RADIUS: px(35),
  TICK_BTN_X: px(58),
  TICK_BTN_W: px(136),
  TICK_ICON_X: px(78),
  TICK_ICON_Y: px(337),
  TICK_ICON_SIZE: px(20),
  TICK_LABEL_X: px(102),
  TICK_LABEL_Y: px(336),
  TICK_LABEL_W: px(88),
  TICK_LABEL_H: px(22),
  TICK_LABEL_SIZE: px(18),
  TICK_TOGGLE_X: px(88),
  TICK_TOGGLE_Y: px(361),
  TICK_TOGGLE_W: px(76),
  TICK_TOGGLE_H: px(34),
  TICK_TOGGLE_RADIUS: px(17),
  TICK_KNOB_SIZE: px(26),
  TICK_KNOB_PAD: px(4),

  // Smooth horizontal scrolling interval container (1, 5, 10, 15, 30, 60s)
  STRIP_X: px(196),
  STRIP_Y: px(337),
  STRIP_W: px(218),
  STRIP_H: px(56),
  STRIP_RADIUS: px(28),
  STRIP_EDGE_PAD: px(2),
  STRIP_DRAG_THRESHOLD: px(6),
  STRIP_HIT_Y: px(332),
  STRIP_HIT_H: px(66),
  STRIP_CENTER_X: px(305),
  STRIP_ACTIVE_W: px(72),
  STRIP_ACTIVE_H: px(48),
  STRIP_ACTIVE_RADIUS: px(24),
  STRIP_ITEM_W: px(56),
  STRIP_ITEM_STRIDE: px(66),
  STRIP_SIDE_TEXT_SIZE: px(20),
  STRIP_ACTIVE_TEXT_SIZE: px(26),

  // Larger Cancel & OK buttons filling the entire bottom cap of the 480x480 screen
  BOTTOM_Y: px(406),
  BOTTOM_H: px(74),
  BOTTOM_BTN_RADIUS: px(12),
  CANCEL_X: px(0),
  CANCEL_W: px(238),
  OK_X: px(242),
  OK_W: px(238),
  BOTTOM_ICON_SIZE: px(32),
  CANCEL_ICON_X: px(160),
  OK_ICON_X: px(288),
  BOTTOM_ICON_Y: px(420)
};

export const CENTER_ALIGN = {
  align_h: hmUI.align.CENTER_H,
  align_v: hmUI.align.CENTER_V
};
