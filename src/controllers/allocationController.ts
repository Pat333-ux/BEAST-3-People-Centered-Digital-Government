
import type {
  Request,
  Response,
  NextFunction
} from "express";

import {
  AllocationService
} from "../services/allocationService";

interface AuthenticatedRequest extends Request {
  user?: {
    actorId: string;
    permissions: string[];
    agencyId?: string;
  };
}

export class AllocationController {
  constructor(
    private readonly service: AllocationService
  ) {}

  /**
   * Create a resource allocation request.
   */
  createAllocation = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);

      const {
        residentId,
        programId,
        resourceType,
        requestedAmount,
        householdReference,
        justification
      } = req.body ?? {};

      if (
        !this.nonEmpty(residentId) ||
        !this.nonEmpty(programId) ||
        !this.nonEmpty(resourceType) ||
        typeof requestedAmount !== "number" ||
        !Number.isFinite(requestedAmount) ||
        requestedAmount <= 0 ||
        !this.nonEmpty(householdReference) ||
        !this.nonEmpty(justification)
      ) {
        res.status(400).json({
          success: false,
          error: "Valid resource allocation information is required."
        });
        return;
      }

      const allocation = await this.service.createAllocation(
        actor,
        {
          residentId,
          programId,
          resourceType,
          requestedAmount,
          householdReference,
          justification
        }
      );

      res.status(201).json({
        success: true,
        data: allocation
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Retrieve an allocation record.
   */
  getAllocation = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);
      const allocationId = req.params.allocationId;

      if (!this.nonEmpty(allocationId)) {
        res.status(400).json({
          success: false,
          error: "Allocation ID is required."
        });
        return;
      }

      const allocation = await this.service.getAllocation(
        actor,
        allocationId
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
   * Review and approve or reject an allocation.
   */
  reviewAllocation = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);
      const allocationId = req.params.allocationId;

      const {
        decision,
        explanation
      } = req.body ?? {};

      if (
        !this.nonEmpty(allocationId) ||
        !["approved", "rejected"].includes(decision) ||
        !this.nonEmpty(explanation)
      ) {
        res.status(400).json({
          success: false,
          error: "A valid allocation decision and explanation are required."
        });
        return;
      }

      const allocation = await this.service.reviewAllocation(
        actor,
        allocationId,
        decision,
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
  fulfillAllocation = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);
      const allocationId = req.params.allocationId;

      const {
        fulfilledAmount,
        fulfillmentReference,
        explanation
      } = req.body ?? {};

      if (
        !this.nonEmpty(allocationId) ||
        typeof fulfilledAmount !== "number" ||
        !Number.isFinite(fulfilledAmount) ||
        fulfilledAmount <= 0 ||
        !this.nonEmpty(fulfillmentReference) ||
        !this.nonEmpty(explanation)
      ) {
        res.status(400).json({
          success: false,
          error: "Valid allocation fulfillment information is required."
        });
        return;
      }

      const allocation = await this.service.fulfillAllocation(
        actor,
        allocationId,
        {
          fulfilledAmount,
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

  /**
   * Cancel an allocation request.
   */
  cancelAllocation = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = this.getActor(req);
      const allocationId = req.params.allocationId;
      const { explanation } = req.body ?? {};

      if (
        !this.nonEmpty(allocationId) ||
        !this.nonEmpty(explanation)
      ) {
        res.status(400).json({
          success: false,
          error: "Allocation ID and cancellation explanation are required."
        });
        return;
      }

      const allocation = await this.service.cancelAllocation(
        actor,
        allocationId,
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

  private nonEmpty(value: unknown): value is string {
    return (
      typeof value === "string" &&
      value.trim().length > 0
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
      throw new Error(
        "Authenticated user context is required."
      );
    }

    return {
      actorId: req.user.actorId,
      permissions: req.user.permissions
    };
  }
}
