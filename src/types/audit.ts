
/**
 * BEAST 3.0 — People-Centered Digital Government
 *
 * Audit and accountability data structures.
 *
 * These interfaces define the structure of audit records.
 * Tamper resistance, access control, retention, and verification
 * must be implemented by the audit service and storage layer.
 */

import type { DataClassification } from "../config/constants.js";

/**
 * Unique identifier for an audit event.
 */
export type AuditEventId = string;

/**
 * Identifier connecting related events across services.
 */
export type AuditCorrelationId = string;

/**
 * Categories of auditable platform activity.
 */
export type AuditEventCategory =
  | "authentication"
  | "authorization"
  | "resident_record"
  | "administrative_decision"
  | "governance_review"
  | "appeal"
  | "financial_activity"
  | "security"
  | "configuration"
  | "system_operation";

/**
 * Outcome of an audited operation.
 */
export type AuditOutcome =
  | "success"
  | "failure"
  | "denied"
  | "pending"
  | "review_required";

/**
 * Describes the actor responsible for an event.
 */
export interface AuditActor {
  actorId?: string;
  actorType: "resident" | "staff" | "administrator" | "system" | "external_service";
  role?: string;
  division?: string;
}

/**
 * Describes the resource affected by an event.
 */
export interface AuditResource {
  resourceType: string;
  resourceId: string;
  classification: DataClassification;
}

/**
 * Core audit event.
 *
 * Do not place passwords, access tokens, full payment details,
 * or unnecessary sensitive resident information in event metadata.
 */
export interface AuditEvent {
  id: AuditEventId;
  category: AuditEventCategory;
  action: string;
  description: string;
  actor: AuditActor;
  resource?: AuditResource;
  outcome: AuditOutcome;
  occurredAt: string;
  correlationId: AuditCorrelationId;
  sourceService: string;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, string | number | boolean | null>;
}

/**
 * Represents a cryptographic integrity reference.
 *
 * Hashes can help detect modification, but a hash alone does not
 * prove who created an event or prevent an administrator from
 * replacing both a record and its hash.
 */
export interface AuditIntegrityReference {
  algorithm: "SHA-256";
  eventHash: string;
  previousEventHash?: string;
  chainPosition: number;
  createdAt: string;
}

/**
 * Audit event together with its integrity reference.
 */
export interface IntegrityProtectedAuditEvent {
  event: AuditEvent;
  integrity: AuditIntegrityReference;
}

/**
 * Documents a verification operation against audit records.
 */
export interface AuditVerificationResult {
  verified: boolean;
  checkedEvents: number;
  failedEventIds: AuditEventId[];
  verificationTimestamp: string;
  verificationMethod: string;
}

/**
 * Records an attempt to access a protected resource.
 */
export interface AuditAccessEvent {
  id: AuditEventId;
  actorId: string;
  resourceType: string;
  resourceId: string;
  accessType: "read" | "create" | "update" | "delete" | "export";
  permitted: boolean;
  reason?: string;
  occurredAt: string;
  correlationId: AuditCorrelationId;
}

/**
 * Documents an administrative decision for audit purposes.
 */
export interface AuditDecisionEvent {
  id: AuditEventId;
  decisionId: string;
  decisionStatus: string;
  responsibleActorId: string;
  responsibleDivision: string;
  rationaleRecorded: boolean;
  evidenceReferencesRecorded: boolean;
  independentReviewRequired: boolean;
  appealAvailable: boolean;
  occurredAt: string;
  correlationId: AuditCorrelationId;
}

/**
 * Records an audit-related investigation or review.
 */
export interface AuditInvestigation {
  id: string;
  subjectEventIds: AuditEventId[];
  initiatedBy: string;
  assignedReviewerId?: string;
  reason: string;
  status:
    | "opened"
    | "assigned"
    | "in_progress"
    | "completed"
    | "referred";
  findings?: string;
  correctiveActions?: string[];
  openedAt: string;
  closedAt?: string;
}

/**
 * Defines a controlled audit export request.
 */
export interface AuditExportRequest {
  id: string;
  requestedBy: string;
  purpose: string;
  dateRangeStart: string;
  dateRangeEnd: string;
  categories?: AuditEventCategory[];
  classification: DataClassification;
  approvalRequired: boolean;
  approvedBy?: string;
  approvedAt?: string;
  status:
    | "requested"
    | "under_review"
    | "approved"
    | "rejected"
    | "completed";
  createdAt: string;
}

/**
 * Standard result returned by audit operations.
 */
export interface AuditOperationResult<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
  correlationId: AuditCorrelationId;
  timestamp: string;
}

/**
 * Audit retention policy definition.
 *
 * Retention periods must be configured according to applicable
 * legal, contractual, privacy, and records-management requirements.
 */
export interface AuditRetentionPolicy {
  id: string;
  recordCategory: AuditEventCategory;
  retentionDays: number;
  archivalRequired: boolean;
  deletionRequiresApproval: boolean;
  policyReference?: string;
}
