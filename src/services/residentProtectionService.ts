
import { randomUUID } from "node:crypto";

/**
 * BEAST SYSTEM 3.0
 * People-Centered Digital Government
 *
 * File: src/services/residentProtectionService.ts
 *
 * Purpose:
 * Resident complaints, administrative reconsideration,
 * appeals, privacy safeguards, and accountability workflows.
 *
 * Production note:
 * A persistent repository, verified identity provider,
 * and authorization middleware must be connected before
 * production deployment.
 */

/* -----------------------------------------
   TYPES AND INTERFACES
----------------------------------------- */

export type ComplaintCategory =
  | "administrative_misconduct"
  | "service_denial"
  | "unreasonable_delay"
  | "privacy_concern"
  | "discrimination_concern"
  | "benefit_dispute"
  | "staff_conduct"
  | "other";

export type ComplaintStatus =
  | "submitted"
  | "under_review"
  | "awaiting_resident"
  | "escalated"
  | "resolved"
  | "closed";

export type AppealStatus =
  | "submitted"
  | "under_review"
  | "awaiting_documentation"
  | "decision_issued"
  | "withdrawn";

export interface ResidentReference {
  residentId: string;
}

export interface ProtectionActor {
  actorId: string;
  role: string;
  department: string;
  permissions: string[];
  active: boolean;
}

export interface ComplaintSubmission {
  resident: ResidentReference;
  category: ComplaintCategory;
  subject: string;
  description: string;
  agency?: string;
  relatedCaseId?: string;
  requestedResolution?: string;
}

export interface ResidentComplaint {
  complaintId: string;
  residentId: string;
  category: ComplaintCategory;
  subject: string;
  description: string;
  agency?: string;
  relatedCaseId?: string;
  requestedResolution?: string;
  status: ComplaintStatus;
  assignedDepartment?: string;
  assignedOfficerId?: string;
  resolution?: string;
  createdAt: string;
  updatedAt: string;
  history: ComplaintHistoryEntry[];
}

export interface ComplaintHistoryEntry {
  eventId: string;
  complaintId: string;
  action: string;
  previousStatus?: ComplaintStatus;
  newStatus: ComplaintStatus;
  actorId: string;
  timestamp: string;
  publicMessage?: string;
}

export interface AppealSubmission {
  residentId: string;
  complaintId?: string;
  originalDecisionId: string;
  grounds: string;
  requestedRelief: string;
}

export interface ResidentAppeal {
  appealId: string;
  residentId: string;
  complaintId?: string;
  originalDecisionId: string;
  grounds: string;
  requestedRelief: string;
  status: AppealStatus;
  assignedReviewerId?: string;
  reviewerDecision?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProtectionAuditEvent {
  eventId: string;
  actorId: string;
  resourceType: "complaint" | "appeal";
  resourceId: string;
  action: string;
  timestamp: string;
}

export interface ProtectionRepository {
  saveComplaint(
    complaint: ResidentComplaint
  ): Promise<void>;

  getComplaint(
    complaintId: string
  ): Promise<ResidentComplaint | undefined>;

  listResidentComplaints(
    residentId: string
  ): Promise<ResidentComplaint[]>;

  saveAppeal(
    appeal: ResidentAppeal
  ): Promise<void>;

  getAppeal(
    appealId: string
  ): Promise<ResidentAppeal | undefined>;

  saveAuditEvent(
    event: ProtectionAuditEvent
  ): Promise<void>;
}

/* -----------------------------------------
   VALIDATION CONSTANTS
----------------------------------------- */

const VALID_CATEGORIES: ComplaintCategory[] = [
  "administrative_misconduct",
  "service_denial",
  "unreasonable_delay",
  "privacy_concern",
  "discrimination_concern",
  "benefit_dispute",
  "staff_conduct",
  "other"
];

const VALID_COMPLAINT_STATUSES: ComplaintStatus[] = [
  "submitted",
  "under_review",
  "awaiting_resident",
  "escalated",
  "resolved",
  "closed"
];

const VALID_APPEAL_STATUSES: AppealStatus[] = [
  "submitted",
  "under_review",
  "awaiting_documentation",
  "decision_issued",
  "withdrawn"
];

const STAFF_PERMISSION =
  "resident_protection:manage";

const REVIEW_PERMISSION =
  "resident_protection:review_appeal";

const RESIDENT_PERMISSION =
  "resident_protection:submit";

/* -----------------------------------------
   SERVICE
----------------------------------------- */

export class ResidentProtectionService {
  constructor(
    private readonly repository: ProtectionRepository
  ) {}

  /**
   * Creates a resident complaint.
   */
  public async submitComplaint(
    submission: ComplaintSubmission,
    actor: ProtectionActor
  ): Promise<ResidentComplaint> {
    this.validateActor(actor);

    this.requirePermission(actor, RESIDENT_PERMISSION);

    if (
      !submission?.resident?.residentId?.trim() ||
      !submission.subject?.trim() ||
      !submission.description?.trim()
    ) {
      throw new Error(
        "Resident identification, subject, and description are required."
      );
    }

    if (!VALID_CATEGORIES.includes(submission.category)) {
      throw new Error("Invalid complaint category.");
    }

    if (actor.actorId !== submission.resident.residentId) {
      throw new Error(
        "Resident identity authorization is required."
      );
    }

    const now = new Date().toISOString();
    const complaintId = `BEAST-CMP-${randomUUID()}`;

    const complaint: ResidentComplaint = {
      complaintId,
      residentId: submission.resident.residentId,
      category: submission.category,
      subject: submission.subject.trim(),
      description: submission.description.trim(),
      agency: submission.agency?.trim(),
      relatedCaseId: submission.relatedCaseId?.trim(),
      requestedResolution: submission.requestedResolution?.trim(),
      status: "submitted",
      createdAt: now,
      updatedAt: now,
      history: [
        {
          eventId: randomUUID(),
          complaintId,
          action: "Complaint submitted",
          newStatus: "submitted",
          actorId: actor.actorId,
          timestamp: now,
          publicMessage:
            "Your complaint has been received."
        }
      ]
    };

    await this.repository.saveComplaint(complaint);

    await this.recordAudit(
      actor.actorId,
      "complaint",
      complaintId,
      "complaint_submitted"
    );

    return complaint;
  }

  /**
   * Retrieves a complaint.
   *
   * Residents may retrieve their own records.
   * Authorized staff require management permission.
   */
  public async getComplaint(
    complaintId: string,
    actor: ProtectionActor
  ): Promise<ResidentComplaint> {
    this.validateActor(actor);

    if (!complaintId?.trim()) {
      throw new Error("Complaint ID is required.");
    }

    const complaint =
      await this.repository.getComplaint(complaintId);

    if (!complaint) {
      throw new Error("Complaint not found.");
    }

    const isOwner =
      complaint.residentId === actor.actorId;

    const isAuthorizedStaff =
      actor.permissions.includes(STAFF_PERMISSION);

    if (!isOwner && !isAuthorizedStaff) {
      throw new Error(
        "Unauthorized access to resident complaint."
      );
    }

    await this.recordAudit(
      actor.actorId,
      "complaint",
      complaintId,
      "complaint_accessed"
    );

    return complaint;
  }

  /**
   * Lists complaints belonging to a resident.
   */
  public async getResidentComplaints(
    residentId: string,
    actor: ProtectionActor
  ): Promise<ResidentComplaint[]> {
    this.validateActor(actor);

    if (!residentId?.trim()) {
      throw new Error("Resident ID is required.");
    }

    const isOwner = actor.actorId === residentId;

    const isAuthorizedStaff =
      actor.permissions.includes(STAFF_PERMISSION);

    if (!isOwner && !isAuthorizedStaff) {
      throw new Error(
        "Unauthorized resident complaint search."
      );
    }

    const complaints =
      await this.repository.listResidentComplaints(
        residentId
      );

    await this.recordAudit(
      actor.actorId,
      "complaint",
      residentId,
      "resident_complaints_listed"
    );

    return complaints;
  }

  /**
   * Updates the status of a complaint.
   */
  public async updateComplaintStatus(
    complaintId: string,
    newStatus: ComplaintStatus,
    actor: ProtectionActor,
    publicMessage?: string
  ): Promise<ResidentComplaint> {
    this.validateActor(actor);
    this.requirePermission(actor, STAFF_PERMISSION);

    if (!VALID_COMPLAINT_STATUSES.includes(newStatus)) {
      throw new Error("Invalid complaint status.");
    }

    const complaint =
      await this.repository.getComplaint(complaintId);

    if (!complaint) {
      throw new Error("Complaint not found.");
    }

    if (
      complaint.status === "closed" ||
      complaint.status === "resolved"
    ) {
      throw new Error(
        "Closed or resolved complaints require an authorized reopening process."
      );
    }

    const previousStatus = complaint.status;
    const now = new Date().toISOString();

    complaint.status = newStatus;
    complaint.updatedAt = now;

    complaint.history.push({
      eventId: randomUUID(),
      complaintId,
      action: "Complaint status updated",
      previousStatus,
      newStatus,
      actorId: actor.actorId,
      timestamp: now,
      publicMessage: publicMessage?.trim()
    });

    await this.repository.saveComplaint(complaint);

    await this.recordAudit(
      actor.actorId,
      "complaint",
      complaintId,
      "complaint_status_updated"
    );

    return complaint;
  }

  /**
   * Assigns a complaint to an authorized department.
   */
  public async assignComplaint(
    complaintId: string,
    department: string,
    officerId: string,
    actor: ProtectionActor
  ): Promise<ResidentComplaint> {
    this.validateActor(actor);
    this.requirePermission(actor, STAFF_PERMISSION);

    if (!department?.trim() || !officerId?.trim()) {
      throw new Error(
        "Department and assigned officer are required."
      );
    }

    const complaint =
      await this.repository.getComplaint(complaintId);

    if (!complaint) {
      throw new Error("Complaint not found.");
    }

    complaint.assignedDepartment = department.trim();
    complaint.assignedOfficerId = officerId.trim();
    complaint.updatedAt = new Date().toISOString();

    await this.repository.saveComplaint(complaint);

    await this.recordAudit(
      actor.actorId,
      "complaint",
      complaintId,
      "complaint_assigned"
    );

    return complaint;
  }

  /**
   * Submits a formal reconsideration or appeal request.
   */
  public async submitAppeal(
    submission: AppealSubmission,
    actor: ProtectionActor
  ): Promise<ResidentAppeal> {
    this.validateActor(actor);
    this.requirePermission(actor, RESIDENT_PERMISSION);

    if (
      !submission?.residentId?.trim() ||
      !submission.originalDecisionId?.trim() ||
      !submission.grounds?.trim() ||
      !submission.requestedRelief?.trim()
    ) {
      throw new Error(
        "Appeal information is incomplete."
      );
    }

    if (actor.actorId !== submission.residentId) {
      throw new Error(
        "Resident identity authorization is required."
      );
    }

    if (submission.complaintId) {
      const complaint =
        await this.repository.getComplaint(
          submission.complaintId
        );

      if (
        !complaint ||
        complaint.residentId !== submission.residentId
      ) {
        throw new Error(
          "The associated complaint could not be verified."
        );
      }
    }

    const now = new Date().toISOString();

    const appeal: ResidentAppeal = {
      appealId: `BEAST-APL-${randomUUID()}`,
      residentId: submission.residentId,
      complaintId: submission.complaintId,
      originalDecisionId: submission.originalDecisionId,
      grounds: submission.grounds.trim(),
      requestedRelief: submission.requestedRelief.trim(),
      status: "submitted",
      createdAt: now,
      updatedAt: now
    };

    await this.repository.saveAppeal(appeal);

    await this.recordAudit(
      actor.actorId,
      "appeal",
      appeal.appealId,
      "appeal_submitted"
    );

    return appeal;
  }

  /**
   * Retrieves an appeal.
   */
  public async getAppeal(
    appealId: string,
    actor: ProtectionActor
  ): Promise<ResidentAppeal> {
    this.validateActor(actor);

    if (!appealId?.trim()) {
      throw new Error("Appeal ID is required.");
    }

    const appeal =
      await this.repository.getAppeal(appealId);

    if (!appeal) {
      throw new Error("Appeal not found.");
    }

    const isOwner =
      appeal.residentId === actor.actorId;

    const isAuthorizedReviewer =
      actor.permissions.includes(REVIEW_PERMISSION);

    if (!isOwner && !isAuthorizedReviewer) {
      throw new Error("Unauthorized access to appeal.");
    }

    await this.recordAudit(
      actor.actorId,
      "appeal",
      appealId,
      "appeal_accessed"
    );

    return appeal;
  }

  /**
   * Updates an appeal through an authorized reviewer.
   */
  public async updateAppealStatus(
    appealId: string,
    status: AppealStatus,
    reviewerDecision: string | undefined,
    actor: ProtectionActor
  ): Promise<ResidentAppeal> {
    this.validateActor(actor);
    this.requirePermission(actor, REVIEW_PERMISSION);

    if (!VALID_APPEAL_STATUSES.includes(status)) {
      throw new Error("Invalid appeal status.");
    }

    const appeal =
      await this.repository.getAppeal(appealId);

    if (!appeal) {
      throw new Error("Appeal not found.");
    }

    if (
      appeal.status === "decision_issued" ||
      appeal.status === "withdrawn"
    ) {
      throw new Error(
        "A finalized appeal cannot be modified through the ordinary status workflow."
      );
    }

    if (
      status === "decision_issued" &&
      !reviewerDecision?.trim()
    ) {
      throw new Error(
        "A written reviewer decision is required."
      );
    }

    appeal.status = status;
    appeal.reviewerDecision = reviewerDecision?.trim();
    appeal.assignedReviewerId = actor.actorId;
    appeal.updatedAt = new Date().toISOString();

    await this.repository.saveAppeal(appeal);

    await this.recordAudit(
      actor.actorId,
      "appeal",
      appealId,
      "appeal_status_updated"
    );

    return appeal;
  }

  /* -----------------------------------------
     PRIVATE SECURITY METHODS
  ----------------------------------------- */

  /**
   * Validates actor status and identity context.
   */
  private validateActor(
    actor: ProtectionActor
  ): void {
    if (
      !actor ||
      !actor.actorId?.trim() ||
      !actor.active ||
      !Array.isArray(actor.permissions)
    ) {
      throw new Error(
        "A verified active actor is required."
      );
    }
  }

  /**
   * Enforces service permissions.
   */
  private requirePermission(
    actor: ProtectionActor,
    permission: string
  ): void {
    if (!actor.permissions.includes(permission)) {
      throw new Error(
        `Missing required permission: ${permission}`
      );
    }
  }

  /**
   * Creates a privacy-conscious audit event.
   *
   * Complaint descriptions and sensitive resident
   * information are deliberately excluded.
   */
  private async recordAudit(
    actorId: string,
    resourceType: "complaint" | "appeal",
    resourceId: string,
    action: string
  ): Promise<void> {
    await this.repository.saveAuditEvent({
      eventId: randomUUID(),
      actorId,
      resourceType,
      resourceId,
      action,
      timestamp: new Date().toISOString()
    });
  }
}

export default ResidentProtectionService;
