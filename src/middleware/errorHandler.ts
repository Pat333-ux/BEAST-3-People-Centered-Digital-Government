
/**
 * BEAST 3.0 — People-Centered Digital Government
 *
 * Centralized API error handling.
 *
 * Provides consistent error responses, structured logging,
 * and correlation identifiers for troubleshooting.
 */

import type {
  ErrorRequestHandler,
  Request,
  Response
} from "express";

import { randomUUID } from "node:crypto";
import pino from "pino";

const logger = pino({
  name: "BEAST-3-Error-Handler",
  level: process.env.LOG_LEVEL || "info"
});

/**
 * Standard application error.
 *
 * Internal details are retained for controlled server-side
 * logging and are not automatically exposed to API clients.
 */
export class ApplicationError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: string;
  public readonly exposeMessage: boolean;

  constructor(
    message: string,
    statusCode = 500,
    errorCode = "INTERNAL_SERVER_ERROR",
    exposeMessage = false
  ) {
    super(message);

    this.name = "ApplicationError";
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.exposeMessage = exposeMessage;

    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * Standard public API error response.
 */
interface ErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
  };
  correlationId: string;
  timestamp: string;
}

/**
 * Retrieves a valid incoming correlation ID or creates one.
 */
function getCorrelationId(req: Request): string {
  const existingId = req.headers["x-correlation-id"];

  if (
    typeof existingId === "string" &&
    /^[a-zA-Z0-9_-]{1,100}$/.test(existingId)
  ) {
    return existingId;
  }

  return randomUUID();
}

/**
 * Determines whether an error message is safe to expose.
 */
function getPublicErrorMessage(error: unknown): string {
  if (
    error instanceof ApplicationError &&
    error.exposeMessage
  ) {
    return error.message;
  }

  return "The request could not be completed.";
}

/**
 * Determines the appropriate HTTP response status.
 */
function getStatusCode(error: unknown): number {
  if (
    error instanceof ApplicationError &&
    Number.isInteger(error.statusCode) &&
    error.statusCode >= 400 &&
    error.statusCode <= 599
  ) {
    return error.statusCode;
  }

  return 500;
}

/**
 * Determines the public error code.
 */
function getErrorCode(error: unknown): string {
  if (
    error instanceof ApplicationError &&
    /^[A-Z0-9_]{1,100}$/.test(error.errorCode)
  ) {
    return error.errorCode;
  }

  return "INTERNAL_SERVER_ERROR";
}

/**
 * Central Express error-handling middleware.
 *
 * Register after all application routes and the 404 handler.
 */
export const errorHandler: ErrorRequestHandler = (
  error: unknown,
  req: Request,
  res: Response,
  _next
): void => {
  const correlationId = getCorrelationId(req);
  const statusCode = getStatusCode(error);
  const errorCode = getErrorCode(error);
  const timestamp = new Date().toISOString();

  logger.error(
    {
      correlationId,
      statusCode,
      errorCode,
      method: req.method,
      path: req.path,
      error:
        error instanceof Error
          ? {
              name: error.name,
              message: error.message,
              stack: error.stack
            }
          : String(error)
    },
    "API request failed"
  );

  if (res.headersSent) {
    return;
  }

  const response: ErrorResponse = {
    success: false,
    error: {
      code: errorCode,
      message: getPublicErrorMessage(error)
    },
    correlationId,
    timestamp
  };

  res.status(statusCode).json(response);
};

/**
 * Handles requests for routes that do not exist.
 */
export function notFoundHandler(
  req: Request,
  res: Response
): void {
  const correlationId = getCorrelationId(req);

  res.status(404).json({
    success: false,
    error: {
      code: "ROUTE_NOT_FOUND",
      message: "The requested resource could not be found."
    },
    path: req.path,
    correlationId,
    timestamp: new Date().toISOString()
  });
}
