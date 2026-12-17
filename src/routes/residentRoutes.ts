
import { Router } from "express";

import { residentController } from "../controllers/residentController.js";
import {
  apiRateLimiter,
  resourceOperationRateLimiter,
} from "../middleware/index.js";

const router = Router();

/**
 * Resident profile endpoints.
 */

// Register a resident.
router.post(
  "/",
  apiRateLimiter,
  resourceOperationRateLimiter,
  residentController.registerResident,
);

// List resident profiles.
router.get(
  "/",
  apiRateLimiter,
  residentController.listResidents,
);

// Retrieve an individual resident.
router.get(
  "/:residentId",
  apiRateLimiter,
  residentController.getResident,
);

/**
 * Resident service request endpoints.
 */

// Create a service request.
router.post(
  "/service-requests",
  apiRateLimiter,
  resourceOperationRateLimiter,
  residentController.createServiceRequest,
);

// List service requests.
router.get(
  "/service-requests",
  apiRateLimiter,
  residentController.listServiceRequests,
);

// Retrieve an individual service request.
router.get(
  "/service-requests/:requestId",
  apiRateLimiter,
  residentController.getServiceRequest,
);

/**
 * Resident referral endpoints.
 */

// Create a referral.
router.post(
  "/referrals",
  apiRateLimiter,
  resourceOperationRateLimiter,
  residentController.createReferral,
);

// Retrieve a referral.
router.get(
  "/referrals/:referralId",
  apiRateLimiter,
  residentController.getReferral,
);

/**
 * Resident service statistics.
 */
router.get(
  "/statistics",
  apiRateLimiter,
  residentController.getStatistics,
);

export default router;
