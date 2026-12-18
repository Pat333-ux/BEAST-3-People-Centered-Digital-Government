
/**
 * BEAST 3.0 — People-Centered Digital Government
 *
 * API rate-limiting middleware.
 *
 * Protects platform availability by limiting repeated
 * requests from individual clients.
 *
 * IMPORTANT:
 * This implementation uses in-memory storage and is intended
 * for development or single-instance deployments.
 *
 * Production deployments with multiple application instances
 * must use a shared, atomic rate-limit store such as Redis.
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
 * Maximum number of entries retained in memory.
 */
const MAX_STORE_ENTRIES = 100_000;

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
 * Identifies a client using the direct socket address.
 *
 * Forwarded headers are intentionally not trusted here.
 * Configure Express proxy trust only when the deployment
 * environment has a known, trusted reverse proxy.
 */
function getClientIdentifier(req: Request): string {
  return req.socket.remoteAddress || "unknown-client";
}

/**
 * Validates rate-limit configuration.
 */
function validateOptions(
  settings: RateLimitOptions
): void {
  if (
    !Number.isSafeInteger(settings.windowMs) ||
    settings.windowMs < 1000 ||
    !Number.isSafeInteger(settings.maxRequests) ||
    settings.maxRequests < 1 ||
    typeof settings.message !== "string" ||
    settings.message.trim().length === 0
  ) {
    throw new Error("Invalid rate-limiter configuration.");
  }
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

  validateOptions(settings);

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
      if (requestStore.size >= MAX_STORE_ENTRIES) {
        res.status(503).json({
          success: false,
          error: {
            code: "RATE_LIMIT_CAPACITY_EXCEEDED",
            message: "Request protection is temporarily unavailable."
          },
          timestamp: new Date().toISOString()
        });

        return;
      }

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
      res.setHeader(
        "Retry-After",
        resetSeconds.toString()
      );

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
 * Restrictive rate limiter for authentication endpoints.
 */
export const authenticationRateLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 10,
  message:
    "Too many authentication attempts. Please wait before trying again."
});

/**
 * Restrictive rate limiter for resource-intensive operations.
 */
export const resourceOperationRateLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 20,
  message:
    "The operation limit has been reached. Please try again shortly."
});
