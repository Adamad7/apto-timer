/**
 * Lifecycle error-capture wrappers for Zepp OS App() and Page().
 * Zepp OS swallows errors thrown inside lifecycle hooks and truncates single-line stacks;
 * these wrappers catch and log stack traces line-by-line (per zepp-os-best-practices).
 */
import { log as Logger } from "@zos/utils";

const logger = Logger.getLogger("apto-lifecycle");

function logLifecycleError(scope, hookName, error) {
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

export function SafeApp(config) {
  return App(wrapHooks(config, "App", ["onCreate", "onDestroy"]));
}

export function SafePage(name, config) {
  return Page(wrapHooks(config, name || "Page", ["onInit", "build", "onDestroy"]));
}
