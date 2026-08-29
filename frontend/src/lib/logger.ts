type LogMeta = Record<string, unknown> | unknown;

const isDev = process.env.NODE_ENV === "development";

/**
 * App logger — avoids console.error (Next.js treats it as a runtime Console Error overlay).
 * Expected API/validation failures stay in toasts; details go here in development only.
 */
function write(
  level: "debug" | "info" | "warn" | "error",
  message: string,
  meta?: LogMeta,
) {
  if (!isDev && level === "debug") return;

  const payload = meta === undefined ? undefined : meta;
  const line = `[${level}] ${message}`;

  // Prefer info/debug so expected failures do not trigger Next.js error overlays.
  if (level === "warn") {
    if (payload !== undefined) console.warn(line, payload);
    else console.warn(line);
    return;
  }

  if (payload !== undefined) console.info(line, payload);
  else console.info(line);
}

export const logger = {
  debug(message: string, meta?: LogMeta) {
    write("debug", message, meta);
  },
  info(message: string, meta?: LogMeta) {
    write("info", message, meta);
  },
  warn(message: string, meta?: LogMeta) {
    write("warn", message, meta);
  },
  error(message: string, meta?: LogMeta) {
    write("error", message, meta);
  },
};
