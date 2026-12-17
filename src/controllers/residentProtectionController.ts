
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

type AuthenticatedActor = {
  actorId: string;
  permissions: string[];
};

function getRequiredString(
  value: unknown,
  fieldName: string
): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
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

      const subject = getRequiredString(
        req.body?.subject,
        "Subject"
      );

      const description = getRequiredString(
        req.body?.description,
        "Description"
      );

      const category = getRequiredString(
        req.body?.category,
        "Category"
      );

      const relatedRecordId =
        req.body?.relatedRecordId === undefined
          ? undefined
          : getRequiredString(
              req.body.relatedRecordId,
              "Related record ID"
            );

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
        message: "Resident complaint submitted successfully.",
        data: complaint
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Retrieve a complaint.
   * Service-level authorization must verify record access.
   */
  getComplaint = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);

      const complaintId = getRequiredString(
        req.params.complaintId,
        "Complaint ID"
      );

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
   * Intended for authorized protection staff.
   */
  updateComplaintStatus = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);

      const complaintId = getRequiredString(
        req.params.complaintId,
        "Complaint ID"
      );

      const status = getRequiredString(
        req.body?.status,
        "Complaint status"
      );

      const explanation = getRequiredString(
        req.body?.explanation,
        "Status explanation"
      );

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
        message: "Complaint status updated.",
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

      const complaintId = getRequiredString(
        req.params.complaintId,
        "Complaint ID"
      );

      const reason = getRequiredString(
        req.body?.reason,
        "Appeal reason"
      );

      const appeal = await this.service.submitAppeal(
        actor,
        complaintId,
        reason
      );

      res.status(201).json({
        success: true,
        message: "Appeal submitted successfully.",
        data: appeal
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update appeal status.
   * Intended for authorized appeal reviewers.
   */
  updateAppealStatus = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);

      const appealId = getRequiredString(
        req.params.appealId,
        "Appeal ID"
      );

      const status = getRequiredString(
        req.body?.status,
        "Appeal status"
      );

      const explanation = getRequiredString(
        req.body?.explanation,
        "Status explanation"
      );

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
        message: "Appeal status updated.",
        data: appeal
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Resolve authenticated actor context.
   */
  private getActor(
    req: AuthenticatedRequest
  ): AuthenticatedActor {
    if (
      !req.user?.actorId ||
      !Array.isArray(req.user.permissions)
    ) {
      throw new Error(
        "Authenticated user context is required."
      );
    }

    return {
      actorId: req.user.actorId,
      permissions: req.user.permissions
    };
  }

  /**
   * Resolve the resident identity associated with the request.
   */
  private getResidentId(
    req: AuthenticatedRequest
  ): string {
    return getRequiredString(
      req.user?.residentId,
      "Authenticated resident identity"
    );
  }
}
