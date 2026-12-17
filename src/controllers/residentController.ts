
import type { Request, Response, NextFunction } from "express";

import { residentService } from "../services/residentService.js";

function getString(
  value: unknown,
  fieldName: string,
): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${fieldName} must be a non-empty string.`);
  }

  return value.trim();
}

function getObjectBody(
  body: unknown,
): Record<string, unknown> {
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

  if (
    !Number.isInteger(limit) ||
    limit < 1 ||
    limit > 100
  ) {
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

  next(new Error("An unexpected resident operation error occurred."));
}

export const residentController = {
  /**
   * Registers a new resident profile.
   */
  registerResident(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const body = getObjectBody(req.body);

      const profile = residentService.registerProfile(
        body as never,
      );

      res.status(201).json({
        success: true,
        data: profile,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Retrieves one resident profile.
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

      const profile = residentService.getProfile(residentId);

      if (!profile) {
        res.status(404).json({
          success: false,
          error: "Resident profile not found.",
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: profile,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Lists resident profiles using pagination.
   */
  listResidents(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const pagination = parsePagination(req.query);

      const residents = residentService.listProfiles(pagination);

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
   * Creates a service request for a resident.
   */
  createServiceRequest(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const body = getObjectBody(req.body);

      const request = residentService.createServiceRequest(
        body as never,
      );

      res.status(201).json({
        success: true,
        data: request,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Retrieves one resident service request.
   */
  getServiceRequest(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const requestId = getString(
        req.params.requestId,
        "Service request ID",
      );

      const request = residentService.getServiceRequest(requestId);

      if (!request) {
        res.status(404).json({
          success: false,
          error: "Service request not found.",
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: request,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Lists service requests, optionally filtered by resident.
   */
  listServiceRequests(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const pagination = parsePagination(req.query);
      const residentId =
        typeof req.query.residentId === "string"
          ? req.query.residentId
          : undefined;

      const requests = residentService.listServiceRequests({
        ...pagination,
        residentId,
      });

      res.status(200).json({
        success: true,
        data: requests,
        pagination,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Creates a referral for a registered resident.
   */
  createReferral(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const body = getObjectBody(req.body);

      const referral = residentService.createReferral(
        body as never,
      );

      res.status(201).json({
        success: true,
        data: referral,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Retrieves one referral.
   */
  getReferral(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const referralId = getString(
        req.params.referralId,
        "Referral ID",
      );

      const referral = residentService.getReferral(referralId);

      if (!referral) {
        res.status(404).json({
          success: false,
          error: "Referral not found.",
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: referral,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Returns operational counts without returning resident records.
   */
  getStatistics(
    _req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      res.status(200).json({
        success: true,
        data: residentService.getServiceStatistics(),
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },
};
