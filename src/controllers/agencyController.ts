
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

  /**
   * Register an agency in the coordination network.
   */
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
        typeof agencyName !== "string" ||
        typeof agencyType !== "string" ||
        typeof jurisdiction !== "string" ||
        typeof contactName !== "string" ||
        typeof contactEmail !== "string" ||
        !Array.isArray(services)
      ) {
        res.status(400).json({
          success: false,
          error: "Required agency registration information is missing."
        });
        return;
      }

      const agency = await this.service.registerAgency(
        actor,
        {
          agencyName,
          agencyType,
          jurisdiction,
          contactName,
          contactEmail,
          contactPhone,
          services
        }
      );

      res.status(201).json({
        success: true,
        data: agency
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Retrieve an agency record.
   */
  getAgency = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);
      const agencyId = req.params.agencyId;

      if (!agencyId) {
        res.status(400).json({
          success: false,
          error: "Agency ID is required."
        });
        return;
      }

      const agency = await this.service.getAgency(
        actor,
        agencyId
      );

      res.status(200).json({
        success: true,
        data: agency
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Verify or suspend an agency.
   */
  updateAgencyStatus = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);
      const agencyId = req.params.agencyId;
      const { status, explanation } = req.body ?? {};

      if (
        !agencyId ||
        typeof status !== "string" ||
        typeof explanation !== "string"
      ) {
        res.status(400).json({
          success: false,
          error: "Agency ID, status, and explanation are required."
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

  /**
   * Create a resident service referral.
   */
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
        typeof residentId !== "string" ||
        typeof receivingAgencyId !== "string" ||
        typeof serviceType !== "string" ||
        typeof consentReference !== "string"
      ) {
        res.status(400).json({
          success: false,
          error: "Required referral information is missing."
        });
        return;
      }

      const referral = await this.service.createReferral(
        actor,
        {
          residentId,
          receivingAgencyId,
          serviceType,
          consentReference,
          notes
        }
      );

      res.status(201).json({
        success: true,
        data: referral
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Accept or decline a referral.
   */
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
        !referralId ||
        (response !== "accepted" && response !== "declined") ||
        typeof explanation !== "string"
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

  /**
   * Record service delivery progress.
   */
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
        !referralId ||
        typeof status !== "string" ||
        typeof explanation !== "string"
      ) {
        res.status(400).json({
          success: false,
          error: "Referral ID, status, and explanation are required."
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
}
