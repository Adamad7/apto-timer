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
  BTN_CANCEL_BG: 0x26262a,
  BTN_CANCEL_PRESS: 0x3a3a40,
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

export const TIMER_LAYOUT = {
  CLOCK_X: px(110),
  CLOCK_Y: px(46),
  CLOCK_W: px(260),
  CLOCK_H: px(34),
  CLOCK_SIZE: px(24),

  COUNTDOWN_X: px(36),
  COUNTDOWN_BASE_Y: px(152),
  COUNTDOWN_W: px(408),
  COUNTDOWN_H: px(92),

  ORIGINAL_X: px(90),
  ORIGINAL_Y: px(248),
  ORIGINAL_W: px(300),
  ORIGINAL_H: px(34),
  ORIGINAL_SIZE: px(26),

  STATUS_X: px(100),
  STATUS_Y: px(284),
  STATUS_W: px(280),
  STATUS_H: px(28),
  STATUS_SIZE: px(20),

  // Two bottom action buttons side by side: Cancel | Pause/Resume
  BTN_Y: px(332),
  BTN_W: px(124),
  BTN_H: px(76),
  BTN_RADIUS: px(38),
  CANCEL_X: px(104),
  TOGGLE_X: px(252),
  BTN_ICON_SIZE: px(32)
};

export function getCountdownTextSize(formattedTime) {
  if (typeof formattedTime !== "string") return px(74);
  if (formattedTime.length >= 8) return px(54); // e.g. -23:59:59
  if (formattedTime.length >= 7) return px(60); // e.g. 23:59:59 or -1:00:00
  if (formattedTime.length >= 6) return px(66); // e.g. -10:00
  return px(76); // e.g. 0:30, 5:00, -0:05
}

export const CENTER_ALIGN = {
  align_h: hmUI.align.CENTER_H,
  align_v: hmUI.align.CENTER_V
};
