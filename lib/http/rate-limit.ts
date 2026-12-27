import { isProduction } from "@/lib/env";
import { AppError } from "./errors";

/** Requests allowed per key per minute. */
const LIMITS = {
  login: 5,
  uploadSign: 30,
  write: 120,
} as const;

const WINDOW_MS = 60_000;

type RateLimitKind = keyof typeof LIMITS;

/**
 * Fixed one-minute windows, kept in this server instance's memory: they reset on restart, and on
 * Vercel each instance counts separately.
 */
const memoryHits = new Map<string, { count: number; resetAt: number }>();

export function memoryLimit(kind: RateLimitKind, key: string, now = Date.now()): boolean {
  if (memoryHits.size > 10_000) {
    for (const [k, v] of memoryHits) if (v.resetAt <= now) memoryHits.delete(k);
  }
  const id = `${kind}:${key}`;
  const entry = memoryHits.get(id);
  if (!entry || entry.resetAt <= now) {
    memoryHits.set(id, { count: 1, resetAt: now + WINDOW_MS });
    return true;
  }
  entry.count += 1;
  return entry.count <= LIMITS[kind];
}

/** Off in development and tests. */
export async function enforceRateLimit(kind: RateLimitKind, key: string): Promise<void> {
  if (isProduction() && !memoryLimit(kind, key)) {
    throw new AppError(429, "RATE_LIMITED", "Too many requests. Please try again shortly.");
  }
}

export function clientIp(headers: Headers): string {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
}
