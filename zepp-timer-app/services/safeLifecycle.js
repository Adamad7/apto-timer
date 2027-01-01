/**
 * Lifecycle error-capture helpers for Zepp OS App() and Page() configs.
 * Always pass the returned object directly to top-level App(...) / Page(...) in entry files
 * so the Zepp OS bundler/runtime registers the app and pages properly.
 * Logger is lazily instantiated only if an actual lifecycle error occurs.
 */
import { log as Logger } from "@zos/utils";

let cachedLogger = null;

function getLogger() {
  if (!cachedLogger) {
    cachedLogger = Logger.getLogger("apto-lifecycle");
  }
  return cachedLogger;
}

function logLifecycleError(scope, hookName, error) {
  const logger = getLogger();
  logger.error(`Lifecycle error in ${scope}.${hookName}: ${String(error)}`);
  if (error && typeof error.stack === "string") {
    const lines = error.stack.split(/\n/);
    for (let i = 0; i < lines.length; i++) {
      logger.error(`  ${lines[i]}`);
    }
  }
}

function wrapHooks(config, scope, hookNames) {
  const wrapped = { ...config };
  for (let i = 0; i < hookNames.length; i++) {
    const hookName = hookNames[i];
    const fn = config[hookName];
    if (typeof fn !== "function") continue;
    wrapped[hookName] = function wrappedLifecycleHook(...args) {
      try {
        return fn.apply(this, args);
      } catch (e) {
        logLifecycleError(scope, hookName, e);
        return undefined;
      }
    };
  }
  return wrapped;
}

export function wrapAppLifecycle(config) {
  return wrapHooks(config, "App", ["onCreate", "onDestroy"]);
}

export function wrapPageLifecycle(name, config) {
  return wrapHooks(config, name || "Page", ["onInit", "build", "onDestroy"]);
}
