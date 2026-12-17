
/**
 * BEAST SYSTEM 3.0
 * People-Centered Digital Government
 *
 * File: src/services/governmentAccountabilityService.ts
 *
 * Purpose:
 * Establishes government accountability, administrative
 * oversight, departmental performance monitoring,
 * investigation referrals, and obligation tracking.
 *
 * Safeguards:
 * - Evidence-based accountability.
 * - No automatic findings of misconduct.
 * - Independent review of serious allegations.
 * - Protection against unauthorized record alteration.
 * - Documented responsibility for administrative actions.
 * - Appropriate privacy and confidentiality controls.
 */

import { randomUUID } from "node:crypto";

/* -----------------------------------------
   TYPES
----------------------------------------- */

export type AccountabilityCategory =
  | "administrative_failure"
  | "policy_violation"
  | "service_delay"
  | "resource_mismanagement"
  | "privacy_incident"
  | "resident_rights_concern"
  | "employee_conduct"
  | "financial_irregularity"
  | "other";

export type AccountabilityStatus =
  | "reported"
  | "under_review"
  | "awaiting_information"
  | "referred"
  | "resolved"
  | "closed";

export type ObligationStatus =
  | "pending"
  | "in_progress"
  | "completed"
  | "overdue"
  | "cancelled";

export type ReferralStatus =
  | "prepared"
  | "submitted"
  | "accepted"
  | "declined"
  | "completed";

export interface AccountabilityActor {
  actorId: string;
  role: string;
  department: string;
  permissions: string[];
  active: boolean;
}

export interface AccountabilityReport {
  reportId: string;
  reportingActorId: string;
  department: string;
  category: AccountabilityCategory;
  subject: string;
  description: string;
  relatedComplaintId?: string;
  relatedDecisionId?: string;
  evidenceReferences: string[];
  reportedAt: string;
}

export interface AccountabilityCase {
  caseId: string;
  department: string;
  category: AccountabilityCategory;
  subject: string;
  description: string;
  reportingActorId: string;
  relatedComplaintId?: string;
  relatedDecisionId?: string;
  evidenceReferences: string[];
  status: AccountabilityStatus;
  assignedReviewerId?: string;
  findings?: string;
  resolution?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DepartmentObligation {
  obligationId: string;
  department: string;
  responsibleOfficerId: string;
  description: string;
  dueDate: string;
  status: ObligationStatus;
  completionNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface OversightReferral {
  referralId: string;
  accountabilityCaseId: string;
  originatingDepartment: string;
  receivingAuthority: string;
  referralReason: string;
  evidenceReferences: string[];
  status: ReferralStatus;
  submittedAt?: string;
  createdAt: string;
}

export interface DepartmentPerformance {
  department: string;
  totalCases: number;
  resolvedCases: number;
  pendingCases: number;
  overdueObligations: number;
  completionRate: number;
  reportingPeriodStart: string;
  reportingPeriodEnd: string;
  generatedAt: string;
}

export interface AccountabilityAuditEvent {
  eventId: string;
  actorId: string;
  resourceType:
    | "accountability_case"
    | "obligation"
    | "oversight_referral";
  resourceId: string;
  action: string;
  timestamp: string;
}

export interface AccountabilityRepository {

  saveCase(
    record: AccountabilityCase
  ): Promise<void>;

  getCase(
    caseId: string
  ): Promise<AccountabilityCase | undefined>;

  listDepartmentCases(
    department: string
  ): Promise<AccountabilityCase[]>;

  saveObligation(
    obligation: DepartmentObligation
  ): Promise<void>;

  getObligation(
    obligationId: string
  ): Promise<DepartmentObligation | undefined>;

  listDepartmentObligations(
    department: string
  ): Promise<DepartmentObligation[]>;

  saveReferral(
    referral: OversightReferral
  ): Promise<void>;

  saveAuditEvent(
    event: AccountabilityAuditEvent
  ): Promise<void>;
}

/* -----------------------------------------
   PERMISSIONS
----------------------------------------- */

const REPORT_PERMISSION =
  "accountability:report";

const REVIEW_PERMISSION =
  "accountability:review";

const OBLIGATION_PERMISSION =
  "accountability:manage_obligations";

const REFERRAL_PERMISSION =
  "accountability:create_referral";

const PERFORMANCE_PERMISSION =
  "accountability:view_performance";

const VALID_CATEGORIES: AccountabilityCategory[] = [
  "administrative_failure",
  "policy_violation",
  "service_delay",
  "resource_mismanagement",
  "privacy_incident",
  "resident_rights_concern",
  "employee_conduct",
  "financial_irregularity",
  "other"
];

const VALID_STATUSES: AccountabilityStatus[] = [
  "reported",
  "under_review",
  "awaiting_information",
  "referred",
  "resolved",
  "closed"
];

/* -----------------------------------------
   SERVICE
----------------------------------------- */

export class GovernmentAccountabilityService {

  constructor(
    private readonly repository: AccountabilityRepository
  ) {}

  /**
   * Submit an accountability report.
   *
   * Reports represent allegations or concerns.
   * Submission does not establish misconduct.
   */
  public async submitReport(
    report: AccountabilityReport,
    actor: AccountabilityActor
  ): Promise<AccountabilityCase> {

    this.validateActor(actor);
    this.requirePermission(actor, REPORT_PERMISSION);

    if (
      !report.department?.trim() ||
      !report.subject?.trim() ||
      !report.description?.trim()
    ) {
      throw new Error(
        "Department, subject, and description are required."
      );
    }

    if (
      !VALID_CATEGORIES.includes(report.category)
    ) {
      throw new Error(
        "Invalid accountability category."
      );
    }

    if (
      report.reportingActorId !== actor.actorId
    ) {
      throw new Error(
        "Reporting actor identity does not match the authenticated actor."
      );
    }

    const now = new Date().toISOString();

    const record: AccountabilityCase = {

      caseId: `BEAST-ACC-${randomUUID()}`,

      department: report.department,

      category: report.category,

      subject: report.subject.trim(),

      description: report.description.trim(),

      reportingActorId: actor.actorId,

      relatedComplaintId: report.relatedComplaintId,

      relatedDecisionId: report.relatedDecisionId,

      evidenceReferences: [
        ...report.evidenceReferences
      ],

      status: "reported",

      createdAt: now,

      updatedAt: now
    };

    await this.repository.saveCase(record);

    await this.recordAudit(
      actor.actorId,
      "accountability_case",
      record.caseId,
      "accountability_report_submitted"
    );

    return record;
  }

  /**
   * Retrieve an accountability case.
   */
  public async getCase(
    caseId: string,
    actor: AccountabilityActor
  ): Promise<AccountabilityCase> {

    this.validateActor(actor);
    this.requirePermission(actor, REVIEW_PERMISSION);

    const record =
      await this.repository.getCase(caseId);

    if (!record) {
      throw new Error(
        "Accountability case not found."
      );
    }

    await this.recordAudit(
      actor.actorId,
      "accountability_case",
      caseId,
      "accountability_case_accessed"
    );

    return record;
  }

  /**
   * Update an accountability case.
   *
   * Findings must be documented and supported
   * by the appropriate review process.
   */
  public async updateCaseStatus(
    caseId: string,
    status: AccountabilityStatus,
    findings: string | undefined,
    actor: AccountabilityActor
  ): Promise<AccountabilityCase> {

    this.validateActor(actor);
    this.requirePermission(actor, REVIEW_PERMISSION);

    if (!VALID_STATUSES.includes(status)) {
      throw new Error(
        "Invalid accountability status."
      );
    }

    const record =
      await this.repository.getCase(caseId);

    if (!record) {
      throw new Error(
        "Accountability case not found."
      );
    }

    if (
      record.status === "closed" ||
      record.status === "resolved"
    ) {
      throw new Error(
        "Finalized cases require an authorized reopening process."
      );
    }

    if (
      status === "resolved" &&
      !findings?.trim()
    ) {
      throw new Error(
        "Documented findings are required before resolution."
      );
    }

    record.status = status;

    if (findings !== undefined) {
      record.findings = findings;
    }

    record.updatedAt = new Date().toISOString();

    await this.repository.saveCase(record);

    await this.recordAudit(
      actor.actorId,
      "accountability_case",
      caseId,
      "accountability_case_status_updated"
    );

    return record;
  }

  /**
   * Assign a reviewer to an accountability case.
   */
  public async assignReviewer(
    caseId: string,
    reviewerId: string,
    actor: AccountabilityActor
  ): Promise<AccountabilityCase> {

    this.validateActor(actor);
    this.requirePermission(actor, REVIEW_PERMISSION);

    if (!reviewerId?.trim()) {
      throw new Error(
        "A reviewer identity is required."
      );
    }

    if (reviewerId === actor.actorId) {
      throw new Error(
        "A reviewer cannot independently assign themselves to a case."
      );
    }

    const record =
      await this.repository.getCase(caseId);

    if (!record) {
      throw new Error(
        "Accountability case not found."
      );
    }

    record.assignedReviewerId = reviewerId;

    record.status = "under_review";

    record.updatedAt = new Date().toISOString();

    await this.repository.saveCase(record);

    await this.recordAudit(
      actor.actorId,
      "accountability_case",
      caseId,
      "accountability_reviewer_assigned"
    );

    return record;
  }

  /**
   * Create a departmental obligation.
   */
  public async createObligation(
    department: string,
    responsibleOfficerId: string,
    description: string,
    dueDate: string,
    actor: AccountabilityActor
  ): Promise<DepartmentObligation> {

    this.validateActor(actor);
    this.requirePermission(
      actor,
      OBLIGATION_PERMISSION
    );

    if (
      !department?.trim() ||
      !responsibleOfficerId?.trim() ||
      !description?.trim()
    ) {
      throw new Error(
        "Department, responsible officer, and description are required."
      );
    }

    const parsedDueDate = new Date(dueDate);

    if (
      !dueDate ||
      Number.isNaN(parsedDueDate.getTime())
    ) {
      throw new Error(
        "A valid obligation due date is required."
      );
    }

    const now = new Date().toISOString();

    const obligation: DepartmentObligation = {

      obligationId:
        `BEAST-OBL-${randomUUID()}`,

      department,

      responsibleOfficerId,

      description,

      dueDate: parsedDueDate.toISOString(),

      status: "pending",

      createdAt: now,

      updatedAt: now
    };

    await this.repository.saveObligation(obligation);

    await this.recordAudit(
      actor.actorId,
      "obligation",
      obligation.obligationId,
      "department_obligation_created"
    );

    return obligation;
  }

  /**
   * Update a departmental obligation.
   */
  public async updateObligation(
    obligationId: string,
    status: ObligationStatus,
    completionNotes: string | undefined,
    actor: AccountabilityActor
  ): Promise<DepartmentObligation> {

    this.validateActor(actor);

    this.requirePermission(
      actor,
      OBLIGATION_PERMISSION
    );

    const validStatuses: ObligationStatus[] = [
      "pending",
      "in_progress",
      "completed",
      "overdue",
      "cancelled"
    ];

    if (!validStatuses.includes(status)) {
      throw new Error(
        "Invalid obligation status."
      );
    }

    const obligation =
      await this.repository.getObligation(
        obligationId
      );

    if (!obligation) {
      throw new Error(
        "Departmental obligation not found."
      );
    }

    if (
      obligation.status === "completed" ||
      obligation.status === "cancelled"
    ) {
      throw new Error(
        "Finalized obligations cannot be modified through the ordinary workflow."
      );
    }

    if (
      status === "completed" &&
      !completionNotes?.trim()
    ) {
      throw new Error(
        "Completion documentation is required."
      );
    }

    obligation.status = status;

    if (completionNotes !== undefined) {
      obligation.completionNotes = completionNotes;
    }

    obligation.updatedAt = new Date().toISOString();

    await this.repository.saveObligation(obligation);

    await this.recordAudit(
      actor.actorId,
      "obligation",
      obligationId,
      "department_obligation_updated"
    );

    return obligation;
  }

  /**
   * Create a referral for independent oversight.
   *
   * Creating a referral does not mean that an
   * oversight authority has accepted jurisdiction.
   */
  public async createOversightReferral(
    caseId: string,
    receivingAuthority: string,
    referralReason: string,
    actor: AccountabilityActor
  ): Promise<OversightReferral> {

    this.validateActor(actor);

    this.requirePermission(
      actor,
      REFERRAL_PERMISSION
    );

    const record =
      await this.repository.getCase(caseId);

    if (!record) {
      throw new Error(
        "Accountability case not found."
      );
    }

    if (
      !receivingAuthority?.trim() ||
      !referralReason?.trim()
    ) {
      throw new Error(
        "Receiving authority and referral reason are required."
      );
    }

    const referral: OversightReferral = {

      referralId:
        `BEAST-REF-${randomUUID()}`,

      accountabilityCaseId: caseId,

      originatingDepartment: record.department,

      receivingAuthority,

      referralReason,

      evidenceReferences: [
        ...record.evidenceReferences
      ],

      status: "prepared",

      createdAt: new Date().toISOString()
    };

    await this.repository.saveReferral(referral);

    record.status = "referred";

    record.updatedAt = new Date().toISOString();

    await this.repository.saveCase(record);

    await this.recordAudit(
      actor.actorId,
      "oversight_referral",
      referral.referralId,
      "oversight_referral_prepared"
    );

    return referral;
  }

  /**
   * Generate departmental performance metrics.
   *
   * Metrics are administrative indicators, not
   * determinations of employee wrongdoing.
   */
  public async generateDepartmentPerformance(
    department: string,
    periodStart: string,
    periodEnd: string,
    actor: AccountabilityActor
  ): Promise<DepartmentPerformance> {

    this.validateActor(actor);

    this.requirePermission(
      actor,
      PERFORMANCE_PERMISSION
    );

    const start = new Date(periodStart);
    const end = new Date(periodEnd);

    if (
      !department?.trim() ||
      Number.isNaN(start.getTime()) ||
      Number.isNaN(end.getTime()) ||
      start > end
    ) {
      throw new Error(
        "A valid department and reporting period are required."
      );
    }

    const [cases, obligations] = await Promise.all([

      this.repository.listDepartmentCases(
        department
      ),

      this.repository.listDepartmentObligations(
        department
      )

    ]);

    const filteredCases = cases.filter(record => {

      const created = new Date(record.createdAt);

      return created >= start && created <= end;
    });

    const completed = filteredCases.filter(
      record =>
        record.status === "resolved" ||
        record.status === "closed"
    ).length;

    const pending = filteredCases.length - completed;

    const now = new Date();

    const overdue = obligations.filter(
      obligation =>
        obligation.status !== "completed" &&
        obligation.status !== "cancelled" &&
        new Date(obligation.dueDate) < now
    ).length;

    const completionRate =
      filteredCases.length === 0
        ? 0
        : Number(
            (
              completed /
              filteredCases.length
            ).toFixed(4)
          );

    return {

      department,

      totalCases: filteredCases.length,

      resolvedCases: completed,

      pendingCases: pending,

      overdueObligations: overdue,

      completionRate,

      reportingPeriodStart: start.toISOString(),

      reportingPeriodEnd: end.toISOString(),

      generatedAt: now.toISOString()
    };
  }

  /**
   * Validate active government actor.
   */
  private validateActor(
    actor: AccountabilityActor
  ): void {

    if (!actor?.actorId || !actor.active) {
      throw new Error(
        "A verified active government actor is required."
      );
    }
  }

  /**
   * Enforce assigned service permissions.
   */
  private requirePermission(
    actor: AccountabilityActor,
    permission: string
  ): void {

    if (!actor.permissions.includes(permission)) {
      throw new Error(
        `Missing required permission: ${permission}`
      );
    }
  }

  /**
   * Create an audit event.
   */
  private async recordAudit(
    actorId: string,
    resourceType:
      AccountabilityAuditEvent["resourceType"],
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

export default GovernmentAccountabilityService;
