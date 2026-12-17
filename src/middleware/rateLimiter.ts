
/**
 * BEAST 3.0 — People-Centered Digital Government
 *
 * API rate-limiting middleware.
 *
 * Establishes request limits to reduce automated abuse
 * and protect platform availability.
 *
 * Important:
 * This in-memory implementation is suitable for initial
 * development only. Production deployments with multiple
 * application instances should use a shared rate-limit store.
 */

import type {
  Request,
  Response,
  NextFunction
} from "express";

import { config } from "../config/environment.js";

/**
 * Rate-limit configuration.
 */
interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  message: string;
}

/**
 * Tracks request counts for a client during a time window.
 */
interface RateLimitEntry {
  count: number;
  resetAt: number;
}

/**
 * In-memory request tracking.
 */
const requestStore = new Map<string, RateLimitEntry>();

/**
 * Default API rate-limit settings.
 */
const DEFAULT_OPTIONS: RateLimitOptions = {
  windowMs: 60 * 1000,
  maxRequests: 100,
  message: "Too many requests. Please try again later."
};

/**
 * Removes expired entries to prevent unbounded memory growth.
 */
function removeExpiredEntries(now: number): void {
  for (const [key, entry] of requestStore.entries()) {
    if (entry.resetAt <= now) {
      requestStore.delete(key);
    }
  }
}

/**
 * Identifies a client for rate-limiting purposes.
 *
 * By default, uses the direct socket address rather than trusting
 * arbitrary forwarded headers.
 */
function getClientIdentifier(req: Request): string {
  return req.socket.remoteAddress || "unknown-client";
}

/**
 * Creates rate-limiting middleware.
 */
export function createRateLimiter(
  options: Partial<RateLimitOptions> = {}
) {
  const settings: RateLimitOptions = {
    ...DEFAULT_OPTIONS,
    ...options
  };

  if (
    !Number.isInteger(settings.windowMs) ||
    settings.windowMs < 1000 ||
    !Number.isInteger(settings.maxRequests) ||
    settings.maxRequests < 1
  ) {
    throw new Error("Invalid rate-limiter configuration.");
  }

  return (
    req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    if (!config.rateLimitingEnabled) {
      next();
      return;
    }

    const now = Date.now();

    removeExpiredEntries(now);

    const clientId = getClientIdentifier(req);
    const existingEntry = requestStore.get(clientId);

    let entry: RateLimitEntry;

    if (!existingEntry || existingEntry.resetAt <= now) {
      entry = {
        count: 1,
        resetAt: now + settings.windowMs
      };

      requestStore.set(clientId, entry);
    } else {
      existingEntry.count += 1;
      entry = existingEntry;
    }

    const remaining = Math.max(
      0,
      settings.maxRequests - entry.count
    );

    const resetSeconds = Math.max(
      0,
      Math.ceil((entry.resetAt - now) / 1000)
    );

    res.setHeader(
      "RateLimit-Limit",
      settings.maxRequests.toString()
    );

    res.setHeader(
      "RateLimit-Remaining",
      remaining.toString()
    );

    res.setHeader(
      "RateLimit-Reset",
      resetSeconds.toString()
    );

    if (entry.count > settings.maxRequests) {
      res.setHeader("Retry-After", resetSeconds.toString());

      res.status(429).json({
        success: false,
        error: {
          code: "RATE_LIMIT_EXCEEDED",
          message: settings.message
        },
        timestamp: new Date().toISOString()
      });

      return;
    }

    next();
  };
}

/**
 * General API rate limiter.
 */
export const apiRateLimiter = createRateLimiter();

/**
 * More restrictive rate limiter for authentication endpoints.
 */
export const authenticationRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 10,
  message:
    "Too many authentication attempts. Please wait before trying again."
});

/**
 * More restrictive rate limiter for resource-intensive operations.
 */
export const resourceOperationRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 20,
  message:
    "The operation limit has been reached. Please try again shortly."
});
