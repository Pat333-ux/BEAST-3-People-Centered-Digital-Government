
import type {
  Request,
  Response,
  NextFunction
} from "express";

import {
  ResidentProtectionService,
  type ProtectionActor,
  type ComplaintCategory,
  type ComplaintStatus,
  type AppealStatus
} from "../services/residentProtectionService";

interface AuthenticatedRequest extends Request {
  user?: {
    actorId: string;
    permissions: string[];
    residentId?: string;
    agencyId?: string;
    role?: string;
    department?: string;
    active?: boolean;
  };
}

function getRequiredString(
  value: unknown,
  fieldName: string
): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${fieldName} is required.`);
  }

  return value.trim();
}

function getOptionalString(
  value: unknown,
  fieldName: string
): string | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  return getRequiredString(value, fieldName);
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

      const complaint = await this.service.submitComplaint(
        {
          resident: {
            residentId: this.getResidentId(req)
          },
          category: getRequiredString(
            req.body?.category,
            "Complaint category"
          ) as ComplaintCategory,
          subject: getRequiredString(
            req.body?.subject,
            "Subject"
          ),
          description: getRequiredString(
            req.body?.description,
            "Description"
          ),
          agency: getOptionalString(
            req.body?.agency,
            "Agency"
          ),
          relatedCaseId: getOptionalString(
            req.body?.relatedCaseId,
            "Related case ID"
          ),
          requestedResolution: getOptionalString(
            req.body?.requestedResolution,
            "Requested resolution"
          )
        },
        actor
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
   */
  getComplaint = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);

      const complaint = await this.service.getComplaint(
        getRequiredString(
          req.params.complaintId,
          "Complaint ID"
        ),
        actor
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
   * Retrieve complaints belonging to the authenticated resident.
   */
  getResidentComplaints = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);

      const complaints =
        await this.service.getResidentComplaints(
          this.getResidentId(req),
          actor
        );

      res.status(200).json({
        success: true,
        data: complaints
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update complaint status.
   */
  updateComplaintStatus = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);

      const complaint = await this.service.updateComplaintStatus(
        getRequiredString(
          req.params.complaintId,
          "Complaint ID"
        ),
        getRequiredString(
          req.body?.status,
          "Complaint status"
        ) as ComplaintStatus,
        actor,
        getOptionalString(
          req.body?.publicMessage,
          "Public message"
        )
      );

      res.status(200).json({
        success: true,
        message: "Complaint status updated successfully.",
        data: complaint
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Assign a complaint to a department and officer.
   */
  assignComplaint = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);

      const complaint = await this.service.assignComplaint(
        getRequiredString(
          req.params.complaintId,
          "Complaint ID"
        ),
        getRequiredString(
          req.body?.department,
          "Department"
        ),
        getRequiredString(
          req.body?.officerId,
          "Officer ID"
        ),
        actor
      );

      res.status(200).json({
        success: true,
        message: "Complaint assignment completed successfully.",
        data: complaint
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Submit an appeal concerning a decision or complaint.
   */
  submitAppeal = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);

      const appeal = await this.service.submitAppeal(
        {
          residentId: this.getResidentId(req),
          complaintId: getOptionalString(
            req.body?.complaintId ?? req.params.complaintId,
            "Complaint ID"
          ),
          originalDecisionId: getOptionalString(
            req.body?.originalDecisionId,
            "Original decision ID"
          ),
          grounds: getRequiredString(
            req.body?.grounds ?? req.body?.reason,
            "Appeal grounds"
          ),
          requestedRelief: getOptionalString(
            req.body?.requestedRelief,
            "Requested relief"
          )
        },
        actor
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
   * Retrieve an appeal.
   */
  getAppeal = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);

      const appeal = await this.service.getAppeal(
        getRequiredString(
          req.params.appealId,
          "Appeal ID"
        ),
        actor
      );

      res.status(200).json({
        success: true,
        data: appeal
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Update appeal status and reviewer decision.
   */
  updateAppealStatus = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);

      const appeal = await this.service.updateAppealStatus(
        getRequiredString(
          req.params.appealId,
          "Appeal ID"
        ),
        getRequiredString(
          req.body?.status,
          "Appeal status"
        ) as AppealStatus,
        getRequiredString(
          req.body?.reviewerDecision ?? req.body?.explanation,
          "Reviewer decision"
        ),
        actor
      );

      res.status(200).json({
        success: true,
        message: "Appeal status updated successfully.",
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
  ): ProtectionActor {
    const user = req.user;

    if (
      !user?.actorId ||
      !Array.isArray(user.permissions) ||
      !user.role ||
      !user.department ||
      user.active !== true
    ) {
      throw new Error(
        "An active authenticated user context is required."
      );
    }

    return {
      actorId: user.actorId,
      permissions: user.permissions,
      role: user.role,
      department: user.department,
      active: user.active
    };
  }

  /**
   * Resolve the resident identity associated with the request.
   */
  private getResidentId(
    req: AuthenticatedRequest
  ): string {
    const user = req.user;

    if (!user) {
      throw new Error(
        "Authenticated user context is required."
      );
    }

    return getRequiredString(
      user.residentId ?? user.actorId,
      "Authenticated resident identity"
    );
  }
}

export default ResidentProtectionController;
