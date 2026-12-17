
import type {
  Request,
  Response,
  NextFunction
} from "express";

import {
  AgencyCoordinationService
} from "../services/agencyCoordinationService";

interface AuthenticatedRequest extends Request {
  user?: {
    actorId: string;
    permissions: string[];
    agencyId?: string;
  };
}

export class AgencyController {
  constructor(
    private readonly service: AgencyCoordinationService
  ) {}

  registerAgency = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);

      const {
        agencyName,
        agencyType,
        jurisdiction,
        contactName,
        contactEmail,
        contactPhone,
        services
      } = req.body ?? {};

      if (
        !this.nonEmpty(agencyName) ||
        !this.nonEmpty(agencyType) ||
        !this.nonEmpty(jurisdiction) ||
        !this.nonEmpty(contactName) ||
        !this.validEmail(contactEmail) ||
        !Array.isArray(services) ||
        !services.every(this.nonEmpty)
      ) {
        res.status(400).json({
          success: false,
          error: "Valid agency registration information is required."
        });
        return;
      }

      const agency = await this.service.registerAgency(actor, {
        agencyName,
        agencyType,
        jurisdiction,
        contactName,
        contactEmail,
        contactPhone,
        services
      });

      res.status(201).json({
        success: true,
        data: agency
      });
    } catch (error) {
      next(error);
    }
  };

  getAgency = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);
      const agencyId = req.params.agencyId;

      if (!this.nonEmpty(agencyId)) {
        res.status(400).json({
          success: false,
          error: "Agency ID is required."
        });
        return;
      }

      const agency = await this.service.getAgency(actor, agencyId);

      res.status(200).json({
        success: true,
        data: agency
      });
    } catch (error) {
      next(error);
    }
  };

  updateAgencyStatus = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);
      const agencyId = req.params.agencyId;
      const { status, explanation } = req.body ?? {};

      const allowedStatuses = [
        "pending",
        "verified",
        "suspended",
        "rejected"
      ] as const;

      if (
        !this.nonEmpty(agencyId) ||
        typeof status !== "string" ||
        !allowedStatuses.includes(
          status as typeof allowedStatuses[number]
        ) ||
        !this.nonEmpty(explanation)
      ) {
        res.status(400).json({
          success: false,
          error: "Valid agency status and explanation are required."
        });
        return;
      }

      const agency = await this.service.updateAgencyStatus(
        actor,
        agencyId,
        status as Parameters<
          AgencyCoordinationService["updateAgencyStatus"]
        >[2],
        explanation
      );

      res.status(200).json({
        success: true,
        data: agency
      });
    } catch (error) {
      next(error);
    }
  };

  createReferral = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);

      const {
        residentId,
        receivingAgencyId,
        serviceType,
        consentReference,
        notes
      } = req.body ?? {};

      if (
        !this.nonEmpty(residentId) ||
        !this.nonEmpty(receivingAgencyId) ||
        !this.nonEmpty(serviceType) ||
        !this.nonEmpty(consentReference) ||
        (notes !== undefined && typeof notes !== "string")
      ) {
        res.status(400).json({
          success: false,
          error: "Valid referral information is required."
        });
        return;
      }

      const referral = await this.service.createReferral(actor, {
        residentId,
        receivingAgencyId,
        serviceType,
        consentReference,
        notes
      });

      res.status(201).json({
        success: true,
        data: referral
      });
    } catch (error) {
      next(error);
    }
  };

  respondToReferral = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);
      const referralId = req.params.referralId;
      const { response, explanation } = req.body ?? {};

      if (
        !this.nonEmpty(referralId) ||
        (response !== "accepted" && response !== "declined") ||
        !this.nonEmpty(explanation)
      ) {
        res.status(400).json({
          success: false,
          error: "Valid referral response and explanation are required."
        });
        return;
      }

      const referral = await this.service.respondToReferral(
        actor,
        referralId,
        response,
        explanation
      );

      res.status(200).json({
        success: true,
        data: referral
      });
    } catch (error) {
      next(error);
    }
  };

  updateServiceDelivery = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);
      const referralId = req.params.referralId;

      const {
        status,
        serviceDate,
        outcome,
        explanation
      } = req.body ?? {};

      if (
        !this.nonEmpty(referralId) ||
        !this.nonEmpty(status) ||
        !this.nonEmpty(explanation) ||
        (serviceDate !== undefined &&
          (typeof serviceDate !== "string" ||
           Number.isNaN(Date.parse(serviceDate)))) ||
        (outcome !== undefined && typeof outcome !== "string")
      ) {
        res.status(400).json({
          success: false,
          error: "Valid service delivery information is required."
        });
        return;
      }

      const referral = await this.service.updateServiceDelivery(
        actor,
        referralId,
        {
          status,
          serviceDate,
          outcome,
          explanation
        }
      );

      res.status(200).json({
        success: true,
        data: referral
      });
    } catch (error) {
      next(error);
    }
  };

  private nonEmpty(value: unknown): value is string {
    return typeof value === "string" && value.trim().length > 0;
  }

  private validEmail(value: unknown): value is string {
    return (
      typeof value === "string" &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
    );
  }

  private getActor(req: AuthenticatedRequest): {
    actorId: string;
    permissions: string[];
  } {
    if (
      !this.nonEmpty(req.user?.actorId) ||
      !Array.isArray(req.user?.permissions)
    ) {
      throw new Error("Authenticated user context is required.");
    }

    return {
      actorId: req.user.actorId,
      permissions: req.user.permissions
    };
  }
}
