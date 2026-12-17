
import type {
  Request,
  Response,
  NextFunction
} from "express";

import {
  ResidentProtectionService
} from "../services/residentProtectionService";

interface AuthenticatedRequest extends Request {
  user?: {
    actorId: string;
    permissions: string[];
    residentId?: string;
    agencyId?: string;
  };
}

export class ResidentProtectionController {
  constructor(
    private readonly service: ResidentProtectionService
  ) {}

  /**
   * Submit a resident complaint.
   */
  submitComplaint = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);

      const {
        subject,
        description,
        category,
        relatedRecordId
      } = req.body ?? {};

      if (
        typeof subject !== "string" ||
        typeof description !== "string" ||
        typeof category !== "string"
      ) {
        res.status(400).json({
          success: false,
          error: "Subject, description, and category are required."
        });
        return;
      }

      const complaint = await this.service.submitComplaint(
        actor,
        {
          residentId: this.getResidentId(req),
          subject,
          description,
          category,
          relatedRecordId
        }
      );

      res.status(201).json({
        success: true,
        data: complaint
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Retrieve a complaint.
   * Service-level access checks must verify that the
   * authenticated actor is permitted to view the record.
   */
  getComplaint = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);
      const complaintId = req.params.complaintId;

      if (!complaintId) {
        res.status(400).json({
          success: false,
          error: "Complaint ID is required."
        });
        return;
      }

      const complaint = await this.service.getComplaint(
        actor,
        complaintId
      );

      res.status(200).json({
        success: true,
        data: complaint
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update complaint status.
   * This endpoint is intended for authorized staff.
   */
  updateComplaintStatus = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);
      const complaintId = req.params.complaintId;

      const { status, explanation } = req.body ?? {};

      if (
        typeof complaintId !== "string" ||
        typeof status !== "string" ||
        typeof explanation !== "string"
      ) {
        res.status(400).json({
          success: false,
          error: "Complaint ID, status, and explanation are required."
        });
        return;
      }

      const complaint =
        await this.service.updateComplaintStatus(
          actor,
          complaintId,
          status as Parameters<
            ResidentProtectionService["updateComplaintStatus"]
          >[2],
          explanation
        );

      res.status(200).json({
        success: true,
        data: complaint
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Submit an appeal concerning a complaint.
   */
  submitAppeal = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);
      const complaintId = req.params.complaintId;
      const { reason } = req.body ?? {};

      if (
        !complaintId ||
        typeof reason !== "string" ||
        !reason.trim()
      ) {
        res.status(400).json({
          success: false,
          error: "Complaint ID and appeal reason are required."
        });
        return;
      }

      const appeal = await this.service.submitAppeal(
        actor,
        complaintId,
        reason
      );

      res.status(201).json({
        success: true,
        data: appeal
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update appeal status.
   * Only authorized appeal reviewers should reach this method.
   */
  updateAppealStatus = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);
      const appealId = req.params.appealId;

      const { status, explanation } = req.body ?? {};

      if (
        !appealId ||
        typeof status !== "string" ||
        typeof explanation !== "string"
      ) {
        res.status(400).json({
          success: false,
          error: "Appeal ID, status, and explanation are required."
        });
        return;
      }

      const appeal = await this.service.updateAppealStatus(
        actor,
        appealId,
        status as Parameters<
          ResidentProtectionService["updateAppealStatus"]
        >[2],
        explanation
      );

      res.status(200).json({
        success: true,
        data: appeal
      });
    } catch (error) {
      next(error);
    }
  };

  private getActor(req: AuthenticatedRequest): {
    actorId: string;
    permissions: string[];
  } {
    if (
      !req.user?.actorId ||
      !Array.isArray(req.user.permissions)
    ) {
      throw new Error("Authenticated user context is required.");
    }

    return {
      actorId: req.user.actorId,
      permissions: req.user.permissions
    };
  }

  private getResidentId(
    req: AuthenticatedRequest
  ): string {
    if (!req.user?.residentId) {
      throw new Error(
        "Authenticated resident identity is required."
      );
    }

    return req.user.residentId;
  }
}
