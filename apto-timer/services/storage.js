/**
 * Persistent storage adapter backed by Zepp OS LocalStorage (@zos/storage)
 * with a shared app-lifetime in-memory cache in App globalData so page
 * transitions avoid repeated synchronous flash I/O and JSON parsing.
 */
import { LocalStorage } from "@zos/storage";
import { log as Logger } from "@zos/utils";

import { getAppGlobalData } from "./appState.js";
import { getThemeById } from "../utils/themes.js";
import {
  parseTimersPayload,
  parseSessionsPayload,
  parseSettingsPayload
} from "../utils/timerStore.js";

let cachedLogger = null;
function warn(msg, err) {
  if (!cachedLogger) {
    cachedLogger = Logger.getLogger("apto-storage");
  }
  cachedLogger.warn(msg, err);
}

const KEYS = {
  TIMERS: "apto_timers_v1",
  SESSIONS: "apto_sessions_v1",
  SETTINGS: "apto_settings_v1"
};

function createEmptyCache() {
  return {
    timers: null,
    timersRaw: null,
    sessions: null,
    sessionsRaw: null,
    settings: null,
    settingsRaw: null
  };
}

const DEFERRED_FLUSH_DELAY_MS = 120;

class StorageService {
  constructor() {
    this.store = null;
    this.storeInitialized = false;
    this.fallbackCache = createEmptyCache();
    this.pendingWrites = {
      timers: false,
      sessions: false,
      settings: false
    };
    this.flushTimer = null;
  }

  getCache() {
    const globalData = getAppGlobalData();
    if (globalData) {
      if (!globalData.storageCache) {
        globalData.storageCache = createEmptyCache();
      }
      return globalData.storageCache;
    }
    return this.fallbackCache;
  }

  getStore() {
    if (!this.storeInitialized) {
      this.storeInitialized = true;
      try {
        this.store = new LocalStorage();
      } catch (e) {
        warn("LocalStorage initialization error:", e);
        this.store = null;
      }
    }
    return this.store;
  }

  scheduleFlush(delayMs = DEFERRED_FLUSH_DELAY_MS) {
    if (this.flushTimer !== null) {
      return;
    }
    this.flushTimer = setTimeout(() => {
      this.flushTimer = null;
      this.flushPending();
    }, delayMs);
  }

  cancelScheduledFlush() {
    if (this.flushTimer !== null) {
      clearTimeout(this.flushTimer);
      this.flushTimer = null;
    }
  }

  hasPendingWrites() {
    return Boolean(
      this.pendingWrites.timers ||
        this.pendingWrites.sessions ||
        this.pendingWrites.settings
    );
  }

  flushKey(keyName, storageKey, rawField) {
    if (!this.pendingWrites[keyName]) {
      return false;
    }
    this.pendingWrites[keyName] = false;
    const cache = this.getCache();
    if (cache[keyName] === null) {
      return false;
    }
    const serialized = JSON.stringify(cache[keyName]);
    if (cache[rawField] !== serialized) {
      cache[rawField] = serialized;
      this.setRaw(storageKey, serialized);
      return true;
    }
    return false;
  }

  /**
   * Flushes pending sessions & settings now while optionally deferring a pending
   * timers-order write to a separate tick so startup never stacks multiple flash writes.
   */
  flushCriticalPending(staggerTimersMs = 0) {
    this.cancelScheduledFlush();
    this.flushKey("sessions", KEYS.SESSIONS, "sessionsRaw");
    this.flushKey("settings", KEYS.SETTINGS, "settingsRaw");
    if (this.pendingWrites.timers) {
      if (staggerTimersMs > 0) {
        this.scheduleFlush(staggerTimersMs);
      } else {
        this.flushKey("timers", KEYS.TIMERS, "timersRaw");
      }
    }
  }

  flushPending() {
    this.cancelScheduledFlush();
    this.flushKey("timers", KEYS.TIMERS, "timersRaw");
    this.flushKey("sessions", KEYS.SESSIONS, "sessionsRaw");
    this.flushKey("settings", KEYS.SETTINGS, "settingsRaw");
  }

  invalidateCache() {
    this.flushPending();
    const cache = this.getCache();
    cache.timers = null;
    cache.timersRaw = null;
    cache.sessions = null;
    cache.sessionsRaw = null;
    cache.settings = null;
    cache.settingsRaw = null;
  }

  getRaw(key) {
    const store = this.getStore();
    if (!store) return null;
    try {
      const val = store.getItem(key);
      return val === undefined ? null : val;
    } catch (e) {
      warn(`LocalStorage getItem(${key}) error:`, e);
      return null;
    }
  }

  setRaw(key, value) {
    const store = this.getStore();
    if (!store) return;
    try {
      store.setItem(key, value);
    } catch (e) {
      warn(`LocalStorage setItem(${key}) error:`, e);
    }
  }

  loadTimers(nowMs = Date.now()) {
    const cache = this.getCache();
    if (cache.timers !== null) {
      return cache.timers;
    }
    const raw = this.getRaw(KEYS.TIMERS);
    const timers = parseTimersPayload(raw, nowMs);
    if (raw === null || raw === "") {
      this.saveTimers(timers);
    } else {
      cache.timers = timers;
      cache.timersRaw = typeof raw === "string" ? raw : null;
    }
    return timers;
  }

  saveTimers(timers, { defer = false, schedule = true } = {}) {
    const clean = Array.isArray(timers) ? timers : [];
    const cache = this.getCache();
    cache.timers = clean;
    if (defer) {
      this.pendingWrites.timers = true;
      if (schedule) {
        this.scheduleFlush();
      }
      return;
    }
    this.pendingWrites.timers = false;
    const serialized = JSON.stringify(clean);
    if (cache.timersRaw === serialized) {
      return;
    }
    cache.timersRaw = serialized;
    this.setRaw(KEYS.TIMERS, serialized);
  }

  loadSessions() {
    const cache = this.getCache();
    if (cache.sessions !== null) {
      return cache.sessions;
    }
    const raw = this.getRaw(KEYS.SESSIONS);
    const sessions = parseSessionsPayload(raw);
    cache.sessions = sessions;
    cache.sessionsRaw = typeof raw === "string" ? raw : null;
    return sessions;
  }

  saveSessions(sessionsMap, { defer = false, schedule = true } = {}) {
    const clean = sessionsMap && typeof sessionsMap === "object" ? { ...sessionsMap } : {};
    const cache = this.getCache();
    cache.sessions = clean;
    if (defer) {
      this.pendingWrites.sessions = true;
      if (schedule) {
        this.scheduleFlush();
      }
      return;
    }
    this.pendingWrites.sessions = false;
    const serialized = JSON.stringify(clean);
    if (cache.sessionsRaw === serialized) {
      return;
    }
    cache.sessionsRaw = serialized;
    this.setRaw(KEYS.SESSIONS, serialized);
  }

  loadSettings() {
    const cache = this.getCache();
    if (cache.settings !== null) {
      return cache.settings;
    }
    const raw = this.getRaw(KEYS.SETTINGS);
    const settings = parseSettingsPayload(raw);
    cache.settings = settings;
    cache.settingsRaw = typeof raw === "string" ? raw : null;
    return settings;
  }

  saveSettings(settings, { defer = false } = {}) {
    const clean = parseSettingsPayload(settings);
    const cache = this.getCache();
    cache.settings = clean;
    if (defer) {
      this.pendingWrites.settings = true;
      this.scheduleFlush();
      return clean;
    }
    this.pendingWrites.settings = false;
    const serialized = JSON.stringify(clean);
    if (cache.settingsRaw !== serialized) {
      cache.settingsRaw = serialized;
      this.setRaw(KEYS.SETTINGS, serialized);
    }
    return clean;
  }

  updateSettings(patch, opts) {
    const current = this.loadSettings();
    return this.saveSettings(
      {
        ...current,
        ...(patch && typeof patch === "object" ? patch : {})
      },
      opts
    );
  }

  getActiveTheme() {
    const settings = this.loadSettings();
    return getThemeById(settings.themeId);
  }

  setActiveTheme(themeId, opts) {
    const theme = getThemeById(themeId);
    this.updateSettings({ themeId: theme.id }, opts);
    return theme;
  }

  setKeepScreenOn(keepScreenOn, opts) {
    return this.updateSettings({ keepScreenOn: Boolean(keepScreenOn) }, opts);
  }

  setKeepOtherScreensOn(keepOtherScreensOn, opts) {
    return this.updateSettings({ keepOtherScreensOn: Boolean(keepOtherScreensOn) }, opts);
  }

  setTickIntervalSec(tickIntervalSec, opts) {
    return this.updateSettings({ tickIntervalSec }, opts);
  }
}

export const storage = new StorageService();
