/**
 * Layout constants and widget geometry for the Active Timer Countdown screen.
 * Amazfit Balance: 480x480 round AMOLED, center (240, 240), pure black background (0x000000).
 */
import * as hmUI from "@zos/ui";
import { px } from "@zos/utils";

export const SCREEN_SIZE = px(480);
export const CENTER_X = SCREEN_SIZE / 2;
export const CENTER_Y = SCREEN_SIZE / 2;

export const TIMER_COLORS = {
  BG: 0x000000,
  TRACK_ARC: 0x1e1e22,
  TEXT_PRIMARY: 0xffffff,
  TEXT_CLOCK: 0xaaaaaa,
  TEXT_ORIGINAL: 0x8e8e93,
  OVERDUE_RED: 0xff5252,
  BTN_CANCEL_BG: 0x4a4a52,
  BTN_CANCEL_PRESS: 0x62626c,
  BTN_PAUSE_BG: 0x2a2a30
};

export const RING_STYLE = {
  x: 0,
  y: 0,
  w: SCREEN_SIZE,
  h: SCREEN_SIZE,
  radius: px(226),
  line_width: px(14),
  start_angle: -90,
  end_angle: 270
};

export const RING_CANVAS_GEOMETRY = {
  CX: CENTER_X,
  CY: CENTER_Y,
  INNER_R: px(223),
  OUTER_R: px(237),
  ERASE_INNER_R: px(220),
  ERASE_OUTER_R: px(240)
};

export const TIMER_LAYOUT = {
  CLOCK_X: px(90),
  CLOCK_Y: px(38),
  CLOCK_W: px(300),
  CLOCK_H: px(44),
  CLOCK_SIZE: px(34),

  COUNTDOWN_X: px(22),
  COUNTDOWN_BASE_Y: px(122),
  COUNTDOWN_W: px(436),
  COUNTDOWN_H: px(114),

  ORIGINAL_X: px(90),
  ORIGINAL_Y: px(238),
  ORIGINAL_W: px(300),
  ORIGINAL_H: px(34),
  ORIGINAL_SIZE: px(26),

  STATUS_X: px(100),
  STATUS_Y: px(272),
  STATUS_W: px(280),
  STATUS_H: px(28),
  STATUS_SIZE: px(20),

  // Two enlarged bottom action buttons side by side: Cancel | Pause/Resume/Restart
  BTN_Y: px(312),
  BTN_W: px(152),
  BTN_H: px(98),
  BTN_RADIUS: px(49),
  CANCEL_X: px(80),
  TOGGLE_X: px(248),
  BTN_ICON_SIZE: px(48)
};

export function getCountdownTextSize(formattedTime) {
  if (typeof formattedTime !== "string") return px(98);
  if (formattedTime.length >= 8) return px(64); // e.g. 23:59:59, -1:00:00, -23:59:59
  if (formattedTime.length >= 7) return px(74); // e.g. 1:00:00
  if (formattedTime.length >= 6) return px(84); // e.g. -10:00
  if (formattedTime.length >= 5) return px(98); // e.g. 12:34, -0:05
  return px(104); // e.g. 0:30, 5:00
}

export const CENTER_ALIGN = {
  align_h: hmUI.align.CENTER_H,
  align_v: hmUI.align.CENTER_V
};
