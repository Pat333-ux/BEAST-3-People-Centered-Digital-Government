
import type { Request, Response, NextFunction } from "express";

import { auditService } from "../services/auditService.js";

function getString(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${fieldName} must be a non-empty string.`);
  }

  return value.trim();
}

function parseOptionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim()
    ? value.trim()
    : undefined;
}

function parsePagination(query: Request["query"]): {
  limit: number;
  offset: number;
} {
  const limit = Number(query.limit ?? 100);
  const offset = Number(query.offset ?? 0);

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("Limit must be an integer between 1 and 100.");
  }

  if (!Number.isInteger(offset) || offset < 0) {
    throw new Error("Offset must be a non-negative integer.");
  }

  return { limit, offset };
}

function handleControllerError(
  error: unknown,
  next: NextFunction,
): void {
  if (error instanceof Error) {
    next(error);
    return;
  }

  next(new Error("An unexpected audit operation error occurred."));
}

export const auditController = {
  /**
   * Retrieves audit records using supported filters.
   */
  listEvents(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const pagination = parsePagination(req.query);

      const from = parseOptionalString(req.query.from);
      const to = parseOptionalString(req.query.to);

      if (from && Number.isNaN(Date.parse(from))) {
        throw new Error("The 'from' filter must be a valid date.");
      }

      if (to && Number.isNaN(Date.parse(to))) {
        throw new Error("The 'to' filter must be a valid date.");
      }

      const events = auditService.getEvents({
        ...pagination,
        eventType: parseOptionalString(
          req.query.eventType,
        ) as never,
        category: parseOptionalString(
          req.query.category,
        ) as never,
        actorId: parseOptionalString(req.query.actorId),
        resourceId: parseOptionalString(req.query.resourceId),
        from,
        to,
      });

      res.status(200).json({
        success: true,
        data: events,
        pagination,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Retrieves an audit event by its ID.
   */
  getEvent(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const eventId = getString(req.params.eventId, "Event ID");

      const event = auditService
        .getEvents({ limit: auditService.getEventCount() || 1 })
        .find((record) => record.id === eventId);

      if (!event) {
        res.status(404).json({
          success: false,
          error: "Audit event not found.",
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: event,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Verifies the available audit hash chain.
   */
  verifyIntegrity(
    _req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const result = auditService.verifyIntegrity();

      res.status(result.valid ? 200 : 409).json({
        success: result.valid,
        data: result,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Returns the number of available audit events.
   */
  getStatistics(
    _req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      res.status(200).json({
        success: true,
        data: {
          totalEvents: auditService.getEventCount(),
        },
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },
};
