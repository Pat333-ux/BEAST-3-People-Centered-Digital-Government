
import { Router } from "express";

import {
  ResidentProtectionController
} from "../controllers/residentProtectionController";

import {
  ResidentProtectionService
} from "../services/residentProtectionService";

import type {
  ProtectionRepository
} from "../services/residentProtectionService";

/**
 * Middleware contract.
 *
 * Supply authentication and permission middleware from the
 * application's existing security layer.
 */
interface ResidentProtectionRouteMiddleware {
  authenticate: (
    req: any,
    res: any,
    next: any
  ) => unknown;

  requirePermission: (
    permission: string
  ) => (
    req: any,
    res: any,
    next: any
  ) => unknown;
}

/**
 * Create resident protection routes.
 *
 * The repository and middleware are injected so this module
 * does not create its own database connection or bypass
 * the application's authentication configuration.
 */
export function createResidentProtectionRoutes(
  repository: ProtectionRepository,
  middleware: ResidentProtectionRouteMiddleware
): Router {
  const router = Router();

  const service = new ResidentProtectionService(repository);

  const controller = new ResidentProtectionController(service);

  /**
   * All routes require an authenticated user.
   */
  router.use(middleware.authenticate);

  /**
   * Resident complaint submission.
   */
  router.post(
    "/complaints",
    middleware.requirePermission("resident_protection:submit"),
    controller.submitComplaint
  );

  /**
   * Retrieve complaints belonging to the authenticated resident.
   */
  router.get(
    "/complaints",
    middleware.requirePermission("resident_protection:submit"),
    controller.getResidentComplaints
  );

  /**
   * Retrieve a specific complaint.
   */
  router.get(
    "/complaints/:complaintId",
    middleware.requirePermission("resident_protection:submit"),
    controller.getComplaint
  );

  /**
   * Assign a complaint to a department and officer.
   */
  router.patch(
    "/complaints/:complaintId/assignment",
    middleware.requirePermission("resident_protection:manage"),
    controller.assignComplaint
  );

  /**
   * Update complaint status.
   */
  router.patch(
    "/complaints/:complaintId/status",
    middleware.requirePermission("resident_protection:manage"),
    controller.updateComplaintStatus
  );

  /**
   * Submit an appeal.
   */
  router.post(
    "/appeals",
    middleware.requirePermission("resident_protection:submit"),
    controller.submitAppeal
  );

  /**
   * Submit an appeal associated with a specific complaint.
   */
  router.post(
    "/complaints/:complaintId/appeals",
    middleware.requirePermission("resident_protection:submit"),
    controller.submitAppeal
  );

  /**
   * Retrieve an appeal.
   */
  router.get(
    "/appeals/:appealId",
    middleware.requirePermission("resident_protection:submit"),
    controller.getAppeal
  );

  /**
   * Update appeal status and reviewer decision.
   */
  router.patch(
    "/appeals/:appealId/status",
    middleware.requirePermission("resident_protection:review_appeal"),
    controller.updateAppealStatus
  );

  return router;
}

export default createResidentProtectionRoutes;
