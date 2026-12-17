
import type { Request, Response, NextFunction } from "express";

import { residentService } from "../services/residentService.js";

function getString(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${fieldName} must be a non-empty string.`);
  }

  return value.trim();
}

function getOptionalString(
  value: unknown,
  fieldName: string,
): string | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  return getString(value, fieldName);
}

function getObjectBody(body: unknown): Record<string, unknown> {
  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body)
  ) {
    throw new Error("Request body must be a valid object.");
  }

  return body as Record<string, unknown>;
}

function parsePagination(query: Request["query"]): {
  limit: number;
  offset: number;
} {
  const limit = Number(query.limit ?? 100);
  const offset = Number(query.offset ?? 0);

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("Limit must be between 1 and 100.");
  }

  if (!Number.isInteger(offset) || offset < 0) {
    throw new Error("Offset must be non-negative.");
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

  next(new Error("An unexpected resident operation error occurred."));
}

export const residentController = {
  /**
   * Registers a new resident.
   */
  createResident(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const body = getObjectBody(req.body);

      const resident = residentService.createResident({
        firstName: getString(body.firstName, "First name"),
        lastName: getString(body.lastName, "Last name"),
        contactEmail: getOptionalString(
          body.contactEmail,
          "Contact email",
        ),
        contactPhone: getOptionalString(
          body.contactPhone,
          "Contact phone",
        ),
      });

      res.status(201).json({
        success: true,
        message: "Resident record created.",
        data: resident,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Retrieves a resident by ID.
   */
  getResident(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const residentId = getString(
        req.params.residentId,
        "Resident ID",
      );

      const resident = residentService.getResident(residentId);

      if (!resident) {
        res.status(404).json({
          success: false,
          error: "Resident record not found.",
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: resident,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Lists residents using pagination.
   */
  listResidents(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const pagination = parsePagination(req.query);

      const residents = residentService.listResidents(pagination);

      res.status(200).json({
        success: true,
        data: residents,
        pagination,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Updates an existing resident profile.
   */
  updateResident(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const residentId = getString(
        req.params.residentId,
        "Resident ID",
      );

      const body = getObjectBody(req.body);

      const allowedFields = [
        "firstName",
        "lastName",
        "contactEmail",
        "contactPhone",
      ];

      const updates: Record<string, string> = {};

      for (const field of allowedFields) {
        if (body[field] !== undefined) {
          updates[field] = getString(body[field], field);
        }
      }

      if (Object.keys(updates).length === 0) {
        throw new Error("At least one valid profile field is required.");
      }

      const resident = residentService.updateResident(
        residentId,
        updates,
      );

      res.status(200).json({
        success: true,
        message: "Resident profile updated.",
        data: resident,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },
};
