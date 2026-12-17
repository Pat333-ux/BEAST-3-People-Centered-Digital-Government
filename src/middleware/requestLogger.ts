
/**
 * BEAST 3.0 — People-Centered Digital Government
 *
 * HTTP request logging middleware.
 *
 * Records operational request information while avoiding
 * unnecessary exposure of sensitive resident information.
 */

import type {
  Request,
  Response,
  NextFunction
} from "express";

import { randomUUID } from "node:crypto";
import pino from "pino";

const logger = pino({
  name: "BEAST-3-Request-Logger",
  level: process.env.LOG_LEVEL || "info"
});

/**
 * Request information used for operational traceability.
 */
interface RequestLogContext {
  correlationId: string;
  method: string;
  path: string;
  userAgent?: string;
  statusCode?: number;
  durationMs?: number;
}

/**
 * Validates an externally supplied correlation identifier.
 */
function getCorrelationId(req: Request): string {
  const suppliedId = req.headers["x-correlation-id"];

  if (
    typeof suppliedId === "string" &&
    /^[a-zA-Z0-9_-]{1,100}$/.test(suppliedId)
  ) {
    return suppliedId;
  }

  return randomUUID();
}

/**
 * Express request logging middleware.
 *
 * Logs request completion and response status.
 * Does not log request bodies, authorization headers,
 * cookies, or resident personal information.
 */
export function requestLogger(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  const startTime = process.hrtime.bigint();
  const correlationId = getCorrelationId(req);

  const context: RequestLogContext = {
    correlationId,
    method: req.method,
    path: req.path,
    userAgent:
      typeof req.headers["user-agent"] === "string"
        ? req.headers["user-agent"]
        : undefined
  };

  res.setHeader("X-Correlation-ID", correlationId);

  logger.info(
    context,
    "Incoming API request"
  );

  res.on("finish", () => {
    const endTime = process.hrtime.bigint();

    const durationMs =
      Number(endTime - startTime) / 1_000_000;

    const completionContext: RequestLogContext = {
      ...context,
      statusCode: res.statusCode,
      durationMs: Number(durationMs.toFixed(2))
    };

    if (res.statusCode >= 500) {
      logger.error(
        completionContext,
        "API request completed with server error"
      );

      return;
    }

    if (res.statusCode >= 400) {
      logger.warn(
        completionContext,
        "API request completed with client error"
      );

      return;
    }

    logger.info(
      completionContext,
      "API request completed"
    );
  });

  next();
}
