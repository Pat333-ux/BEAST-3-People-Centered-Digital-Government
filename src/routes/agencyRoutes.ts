
import { Router } from "express";

import {
  AgencyController
} from "../controllers/agencyController";

import {
  authenticate
} from "../middleware/authorization";

export function createAgencyRoutes(
  controller: AgencyController
): Router {
  const router = Router();

  // All agency routes require authenticated users.
  router.use(authenticate);

  // Agency registration.
  router.post(
    "/",
    controller.registerAgency
  );

  // Retrieve an agency record.
  router.get(
    "/:agencyId",
    controller.getAgency
  );

  // Update agency verification or suspension status.
  router.patch(
    "/:agencyId/status",
    controller.updateAgencyStatus
  );

  // Create a resident service referral.
  router.post(
    "/referrals",
    controller.createReferral
  );

  // Accept or decline a referral.
  router.patch(
    "/referrals/:referralId/response",
    controller.respondToReferral
  );

  // Update service delivery progress.
  router.patch(
    "/referrals/:referralId/delivery",
    controller.updateServiceDelivery
  );

  return router;
}
