/**
 * Persistent storage adapter backed by Zepp OS LocalStorage (@zos/storage).
 */
import { LocalStorage } from "@zos/storage";
import { log as Logger } from "@zos/utils";

import { getThemeById } from "../utils/themes.js";
import {
  parseTimersPayload,
  parseSessionsPayload,
  parseSettingsPayload
} from "../utils/timerStore.js";

const logger = Logger.getLogger("apto-storage");

const KEYS = {
  TIMERS: "apto_timers_v1",
  SESSIONS: "apto_sessions_v1",
  SETTINGS: "apto_settings_v1"
};

class StorageService {
  constructor() {
    this.store = null;
    try {
      this.store = new LocalStorage();
    } catch (e) {
      logger.warn("LocalStorage initialization error:", e);
      this.store = null;
    }
  }

  getRaw(key) {
    if (!this.store) return null;
    try {
      const val = this.store.getItem(key);
      return val === undefined ? null : val;
    } catch (e) {
      logger.warn(`LocalStorage getItem(${key}) error:`, e);
      return null;
    }
  }

  setRaw(key, value) {
    if (!this.store) return;
    try {
      this.store.setItem(key, value);
    } catch (e) {
      logger.warn(`LocalStorage setItem(${key}) error:`, e);
    }
  }

  loadTimers(nowMs = Date.now()) {
    const raw = this.getRaw(KEYS.TIMERS);
    const timers = parseTimersPayload(raw, nowMs);
    if (raw === null || raw === "") {
      this.saveTimers(timers);
    }
    return timers;
  }

  saveTimers(timers) {
    this.setRaw(KEYS.TIMERS, JSON.stringify(Array.isArray(timers) ? timers : []));
  }

  loadSessions() {
    const raw = this.getRaw(KEYS.SESSIONS);
    return parseSessionsPayload(raw);
  }

  saveSessions(sessionsMap) {
    this.setRaw(KEYS.SESSIONS, JSON.stringify(sessionsMap || {}));
  }

  loadSettings() {
    const raw = this.getRaw(KEYS.SETTINGS);
    return parseSettingsPayload(raw);
  }

  saveSettings(settings) {
    const clean = parseSettingsPayload(settings);
    this.setRaw(KEYS.SETTINGS, JSON.stringify(clean));
    return clean;
  }

  updateSettings(patch) {
    const current = this.loadSettings();
    return this.saveSettings({
      ...current,
      ...(patch && typeof patch === "object" ? patch : {})
    });
  }

  getActiveTheme() {
    const settings = this.loadSettings();
    return getThemeById(settings.themeId);
  }

  setActiveTheme(themeId) {
    const theme = getThemeById(themeId);
    this.updateSettings({ themeId: theme.id });
    return theme;
  }

  setKeepScreenOn(keepScreenOn) {
    return this.updateSettings({ keepScreenOn: Boolean(keepScreenOn) });
  }

  setTickIntervalSec(tickIntervalSec) {
    return this.updateSettings({ tickIntervalSec });
  }
}

export const storage = new StorageService();
