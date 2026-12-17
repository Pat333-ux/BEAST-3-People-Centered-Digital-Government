
import type {
  Request,
  Response,
  NextFunction
} from "express";

import {
  ResourceAllocationService
} from "../services/resourceAllocationService";

interface AuthenticatedRequest extends Request {
  user?: {
    actorId: string;
    permissions: string[];
    residentId?: string;
    agencyId?: string;
  };
}

export class AllocationController {
  constructor(
    private readonly service: ResourceAllocationService
  ) {}

  /**
   * Submit a household resource request.
   */
  createRequest = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);

      const {
        householdId,
        resourceType,
        quantity,
        urgency,
        description
      } = req.body ?? {};

      if (
        typeof householdId !== "string" ||
        typeof resourceType !== "string" ||
        typeof quantity !== "number" ||
        typeof urgency !== "string" ||
        typeof description !== "string"
      ) {
        res.status(400).json({
          success: false,
          error: "Required resource request information is missing."
        });
        return;
      }

      const allocationRequest =
        await this.service.createRequest(
          actor,
          {
            householdId,
            resourceType,
            quantity,
            urgency,
            description
          }
        );

      res.status(201).json({
        success: true,
        data: allocationRequest
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Evaluate a pending resource request.
   */
  evaluateRequest = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);
      const requestId = req.params.requestId;

      if (!requestId) {
        res.status(400).json({
          success: false,
          error: "Resource request ID is required."
        });
        return;
      }

      const evaluation =
        await this.service.evaluateRequest(
          actor,
          requestId
        );

      res.status(200).json({
        success: true,
        data: evaluation
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Approve a resource allocation.
   */
  approveAllocation = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);
      const requestId = req.params.requestId;
      const { explanation } = req.body ?? {};

      if (
        !requestId ||
        typeof explanation !== "string" ||
        !explanation.trim()
      ) {
        res.status(400).json({
          success: false,
          error: "Request ID and approval explanation are required."
        });
        return;
      }

      const allocation =
        await this.service.approveAllocation(
          actor,
          requestId,
          explanation
        );

      res.status(200).json({
        success: true,
        data: allocation
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Record fulfillment of an approved allocation.
   */
  markFulfilled = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);
      const allocationId = req.params.allocationId;

      const {
        fulfillmentReference,
        explanation
      } = req.body ?? {};

      if (
        !allocationId ||
        typeof fulfillmentReference !== "string" ||
        typeof explanation !== "string"
      ) {
        res.status(400).json({
          success: false,
          error: "Allocation ID and fulfillment details are required."
        });
        return;
      }

      const allocation =
        await this.service.markFulfilled(
          actor,
          allocationId,
          {
            fulfillmentReference,
            explanation
          }
        );

      res.status(200).json({
        success: true,
        data: allocation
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
