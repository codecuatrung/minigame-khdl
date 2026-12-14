export type LogLevel = "info" | "warn" | "error";

export interface LogContext {
  requestId?: string;
  method?: string;
  path?: string;
  status?: number;
  durationMs?: number;
  user?: string;
  [key: string]: unknown;
}

export function logEvent(
  level: LogLevel,
  message: string,
  context: LogContext = {}
): void {
  const entry = {
    ts: new Date().toISOString(),
    level,
    service: "huph-winter-quest",
    msg: message,
    ...context,
  };
  const line = JSON.stringify(entry);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else if (process.env.NODE_ENV !== "test") {
    console.info(line);
  }
}
