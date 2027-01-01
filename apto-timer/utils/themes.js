/**
 * Predefined 10-color AMOLED theme palette & pure color helpers (Pure JS).
 * Zero @zos/* imports.
 */

export const APP_BG_COLOR = 0x000000;
export const DEFAULT_THEME_ID = "cyan";

export const THEMES = Object.freeze([
  Object.freeze({ id: "cyan", nameKey: "theme_cyan", name: "Cyan", hex: 0x00e5ff }),
  Object.freeze({ id: "blue", nameKey: "theme_blue", name: "Electric Blue", hex: 0x2979ff }),
  Object.freeze({ id: "mint", nameKey: "theme_mint", name: "Mint Green", hex: 0x00e676 }),
  Object.freeze({ id: "lime", nameKey: "theme_lime", name: "Lime Pulse", hex: 0xc6ff00 }),
  Object.freeze({ id: "amber", nameKey: "theme_amber", name: "Amber Gold", hex: 0xffc400 }),
  Object.freeze({ id: "orange", nameKey: "theme_orange", name: "Sunset Orange", hex: 0xff6d00 }),
  Object.freeze({ id: "coral", nameKey: "theme_coral", name: "Coral Red", hex: 0xff5252 }),
  Object.freeze({ id: "pink", nameKey: "theme_pink", name: "Hot Pink", hex: 0xff4081 }),
  Object.freeze({ id: "violet", nameKey: "theme_violet", name: "Soft Violet", hex: 0xb388ff }),
  Object.freeze({ id: "silver", nameKey: "theme_silver", name: "Pure Silver", hex: 0xe0e0e0 })
]);

/**
 * Returns the theme definition for a given id, falling back to the default Cyan theme.
 *
 * @param {string} [themeId]
 * @returns {{ id: string, nameKey: string, name: string, hex: number }}
 */
export function getThemeById(themeId) {
  if (typeof themeId === "string") {
    for (let i = 0; i < THEMES.length; i++) {
      if (THEMES[i].id === themeId) {
        return THEMES[i];
      }
    }
  }
  return THEMES[0];
}

/**
 * Determines whether a 0xRRGGBB color has high luminance so dark foreground glyphs
 * provide better legibility than white glyphs.
 *
 * @param {number} hex
 * @returns {boolean}
 */
export function isLightColor(hex) {
  const r = (hex >> 16) & 0xff;
  const g = (hex >> 8) & 0xff;
  const b = hex & 0xff;
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  return luminance >= 150;
}

/**
 * Scales a 0xRRGGBB color toward black by factor [0..1] for readable progress fills.
 *
 * @param {number} hex
 * @param {number} [factor=0.3]
 * @returns {number}
 */
export function dimColor(hex, factor = 0.3) {
  const f = factor < 0 ? 0 : factor > 1 ? 1 : factor;
  const r = Math.round(((hex >> 16) & 0xff) * f);
  const g = Math.round(((hex >> 8) & 0xff) * f);
  const b = Math.round((hex & 0xff) * f);
  return (r << 16) | (g << 8) | b;
}

/**
 * Linearly interpolates between two 0xRRGGBB colors.
 *
 * @param {number} colorA
 * @param {number} colorB
 * @param {number} t - Interpolation ratio in [0..1]
 * @returns {number}
 */
export function blendColors(colorA, colorB, t) {
  const clamped = t < 0 ? 0 : t > 1 ? 1 : t;
  const rA = (colorA >> 16) & 0xff;
  const gA = (colorA >> 8) & 0xff;
  const bA = colorA & 0xff;
  const rB = (colorB >> 16) & 0xff;
  const gB = (colorB >> 8) & 0xff;
  const bB = colorB & 0xff;

  const r = Math.round(rA + (rB - rA) * clamped);
  const g = Math.round(gA + (gB - gA) * clamped);
  const b = Math.round(bA + (bB - bA) * clamped);
  return (r << 16) | (g << 8) | b;
}
