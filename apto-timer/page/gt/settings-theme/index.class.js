/**
 * Pure state logic for the Theme Color Settings sub-screen (Pure JS).
 * Lists all 10 predefined AMOLED theme colors.
 * Zero @zos/* imports — 100% testable in Node.js.
 */

import { THEMES, getThemeById } from "../../../utils/themes.js";

export class ThemeSettingsLogic {
  /**
   * @param {{ selectedThemeId?: string }} [options]
   */
  constructor({ selectedThemeId } = {}) {
    this.selectedThemeId = getThemeById(selectedThemeId).id;
  }

  get selectedTheme() {
    return getThemeById(this.selectedThemeId);
  }

  /**
   * Selects a theme by id and returns the normalized theme object.
   *
   * @param {string} themeId
   * @returns {{ id: string, nameKey: string, name: string, hex: number }}
   */
  selectTheme(themeId) {
    const theme = getThemeById(themeId);
    this.selectedThemeId = theme.id;
    return theme;
  }

  /**
   * Returns view models for all 10 theme rows.
   *
   * @returns {Array<{ id: string, nameKey: string, name: string, hex: number, selected: boolean }>}
   */
  getThemeRows() {
    return THEMES.map((t) => ({
      id: t.id,
      nameKey: t.nameKey,
      name: t.name,
      hex: t.hex,
      selected: t.id === this.selectedThemeId
    }));
  }
}
