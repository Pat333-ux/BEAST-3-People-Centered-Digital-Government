
import { Router } from "express";
import { AllocationController } from "../controllers/allocationController";
import { authenticate } from "../middleware/authorization";

/**
 * Creates routes for the resource allocation system.
 *
 * Authentication is applied to every route. Fine-grained authorization
 * must also be enforced by the controller/service using trusted actor
 * permissions obtained from the authenticated session.
 */
export function createAllocationRoutes(
  controller: AllocationController
): Router {
  const router = Router();

  // Require an authenticated user for all allocation operations.
  router.use(authenticate);

  /**
   * POST /
   * Submit a household resource request.
   *
   * The controller/service must verify that the authenticated resident
   * is authorized to represent the household.
   */
  router.post("/", controller.createRequest);

  /**
   * POST /:requestId/evaluate
   * Evaluate a submitted request against applicable program rules
   * and available resources.
   *
   * Evaluation must not independently constitute a final government
   * eligibility or benefits determination.
   */
  router.post("/:requestId/evaluate", controller.evaluateRequest);

  /**
   * POST /:requestId/approve
   * Record an authorized human approval decision.
   *
   * Approval authority must be verified independently of client input.
   */
  router.post("/:requestId/approve", controller.approveAllocation);

  /**
   * PATCH /:allocationId/fulfillment
   * Record completion of an approved allocation.
   *
   * The service and persistence layer must verify the responsible
   * agency, fulfillment evidence, and allocation status.
   */
  router.patch("/:allocationId/fulfillment", controller.markFulfilled);

  return router;
}
