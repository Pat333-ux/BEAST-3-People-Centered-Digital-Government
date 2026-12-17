
/**
 * BEAST 3.0 — People-Centered Digital Government
 *
 * Central type exports.
 *
 * This module provides a single import location for shared
 * application data structures.
 */

export type {
  GovernanceRecordId,
  GovernanceActorId,
  GovernanceDivision,
  GovernanceActor,
  GovernanceResponsibility,
  GovernanceDecision,
  GovernanceReview,
  GovernanceAction,
  GovernancePrincipleReference,
  ConflictOfInterestDisclosure,
  GovernanceAppeal,
  GovernanceAuditReference,
  GovernancePrincipleMapping,
  GovernancePolicy,
  GovernanceRecordMetadata,
  GovernanceOperationResult
} from "./governance.js";

export type {
  ResidentId,
  ResidentRequestId,
  ResidentAccountStatus,
  ResidentContactMethod,
  AccessibilityAccommodation,
  ResidentNeedCategory,
  ResidentRequestStatus,
  ResidentRequestPriority,
  ResidentProfile,
  ResidentServiceNeed,
  ResidentServiceRequest,
  ResidentServiceReferral,
  ResidentConsentRecord,
  ResidentCommunicationRecord,
  ResidentAccessibilityRecord,
  ResidentDataCorrectionRequest,
  ResidentRequestSummary,
  ResidentOperationResult
} from "./resident.js";

export type {
  AuditEventId,
  AuditCorrelationId,
  AuditEventCategory,
  AuditOutcome,
  AuditActor,
  AuditResource,
  AuditEvent,
  AuditIntegrityReference,
  IntegrityProtectedAuditEvent,
  AuditVerificationResult,
  AuditAccessEvent,
  AuditDecisionEvent,
  AuditInvestigation,
  AuditExportRequest,
  AuditOperationResult,
  AuditRetentionPolicy
} from "./audit.js";
