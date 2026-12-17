
import type {
  Request,
  Response,
  NextFunction
} from "express";

import {
  auditService
} from "../services/auditService.js";

function getString(
  value: unknown,
  fieldName: string
): string {
  if (
    typeof value !== "string" ||
    !value.trim()
  ) {
    throw new Error(
      `${fieldName} must be a non-empty string.`
    );
  }

  return value.trim();
}

function parseOptionalString(
  value: unknown
): string | undefined {
  if (value === undefined) {
    return undefined;
  }

  if (typeof value !== "string") {
    throw new Error(
      "Query parameters must be strings."
    );
  }

  return value.trim() || undefined;
}

function parsePagination(
  query: Request["query"]
): {
  limit: number;
  offset: number;
} {
  const limit = Number(query.limit ?? 100);
  const offset = Number(query.offset ?? 0);

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
    throw new Error(
      "Limit must be between 1 and 100."
    );
  }

  if (
    !Number.isInteger(offset) ||
    offset < 0
  ) {
    throw new Error(
      "Offset must be a non-negative integer."
    );
  }

  return { limit, offset };
}

function handleControllerError(
  error: unknown,
  next: NextFunction
): void {
  if (error instanceof Error) {
    next(error);
    return;
  }

  next(
    new Error(
      "An unexpected audit operation error occurred."
    )
  );
}

export const auditController = {

  /**
   * Retrieve audit records using supported filters.
   */
  listEvents(
    req: Request,
    res: Response,
    next: NextFunction
  ): void {
    try {
      const pagination = parsePagination(
        req.query
      );

      const from = parseOptionalString(
        req.query.from
      );

      const to = parseOptionalString(
        req.query.to
      );

      if (
        from &&
        Number.isNaN(Date.parse(from))
      ) {
        throw new Error(
          "The from filter must be a valid date."
        );
      }

      if (
        to &&
        Number.isNaN(Date.parse(to))
      ) {
        throw new Error(
          "The to filter must be a valid date."
        );
      }

      if (
        from &&
        to &&
        Date.parse(from) > Date.parse(to)
      ) {
        throw new Error(
          "The start date cannot be after the end date."
        );
      }

      const events = auditService.getEvents({
        ...pagination,
        eventType: parseOptionalString(
          req.query.eventType
        ) as never,
        category: parseOptionalString(
          req.query.category
        ) as never,
        actorId: parseOptionalString(
          req.query.actorId
        ),
        resourceId: parseOptionalString(
          req.query.resourceId
        ),
        from,
        to
      });

      res.status(200).json({
        success: true,
        data: events,
        pagination
      });

    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Retrieve an individual audit event.
   */
  getEvent(
    req: Request,
    res: Response,
    next: NextFunction
  ): void {
    try {
      const eventId = getString(
        req.params.eventId,
        "Event ID"
      );

      const event = auditService
        .getEvents({
          limit: auditService.getEventCount() || 1
        })
        .find(
          record => record.id === eventId
        );

      if (!event) {
        res.status(404).json({
          success: false,
          error: "Audit event not found."
        });

        return;
      }

      res.status(200).json({
        success: true,
        data: event
      });

    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Verify audit hash-chain integrity.
   */
  verifyIntegrity(
    _req: Request,
    res: Response,
    next: NextFunction
  ): void {
    try {
      const result =
        auditService.verifyIntegrity();

      res.status(
        result.valid ? 200 : 409
      ).json({
        success: result.valid,
        data: result,
        message: result.valid
          ? "Audit integrity verification passed."
          : "Audit integrity verification detected an issue."
      });

    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Retrieve audit system statistics.
   */
  getStatistics(
    _req: Request,
    res: Response,
    next: NextFunction
  ): void {
    try {
      res.status(200).json({
        success: true,
        data: {
          totalEvents:
            auditService.getEventCount()
        }
      });

    } catch (error) {
      handleControllerError(error, next);
    }
  }

};
