
/**
 * BEAST 3.0 — People-Centered Digital Government
 *
 * Foundational governance types.
 *
 * These interfaces define application data structures. They do not
 * independently establish legal authority, public office, or
 * governmental jurisdiction.
 */

import type {
  GovernancePrinciple,
  GovernanceRole,
  DecisionStatus,
  ReviewStatus,
  DataClassification
} from "../config/constants.js";

/**
 * Unique identifier used for governance records.
 */
export type GovernanceRecordId = string;

/**
 * Unique identifier for an individual or system actor.
 */
export type GovernanceActorId = string;

/**
 * Identifies the institutional division responsible for an action.
 */
export type GovernanceDivision =
  | "executive"
  | "legislative"
  | "judicial"
  | "resident_services"
  | "independent_oversight"
  | "financial_administration"
  | "multi_agency_coordination";

/**
 * Represents an actor participating in a governance workflow.
 */
export interface GovernanceActor {
  id: GovernanceActorId;
  displayName: string;
  role: GovernanceRole;
  division: GovernanceDivision;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

/**
 * Documents the scope of an assigned responsibility.
 */
export interface GovernanceResponsibility {
  id: GovernanceRecordId;
  title: string;
  description: string;
  assignedRole: GovernanceRole;
  division: GovernanceDivision;
  requiresIndependentReview: boolean;
  effectiveFrom: string;
  effectiveUntil?: string;
}

/**
 * Represents a proposed or completed administrative decision.
 */
export interface GovernanceDecision {
  id: GovernanceRecordId;
  title: string;
  description: string;
  status: DecisionStatus;
  submittedBy: GovernanceActorId;
  responsibleDivision: GovernanceDivision;
  affectedResidentId?: string;
  createdAt: string;
  updatedAt: string;
  rationale?: string;
  evidenceReferences?: string[];
  reviewRequired: boolean;
  appealAvailable: boolean;
}

/**
 * Documents an independent or supervisory review.
 */
export interface GovernanceReview {
  id: GovernanceRecordId;
  decisionId: GovernanceRecordId;
  reviewerId: GovernanceActorId;
  reviewerDivision: GovernanceDivision;
  status: ReviewStatus;
  findings?: string;
  recommendations?: string[];
  completedAt?: string;
  createdAt: string;
}

/**
 * Represents a documented governance action.
 */
export interface GovernanceAction {
  id: GovernanceRecordId;
  actorId: GovernanceActorId;
  actionType: string;
  division: GovernanceDivision;
  targetRecordId?: GovernanceRecordId;
  description: string;
  timestamp: string;
  classification: DataClassification;
}

/**
 * Documents the governance principle associated with a policy
 * or administrative procedure.
 */
export interface GovernancePrincipleReference {
  principle: GovernancePrinciple;
  explanation: string;
  implementationReference?: string;
}

/**
 * Records a conflict-of-interest disclosure.
 */
export interface ConflictOfInterestDisclosure {
  id: GovernanceRecordId;
  actorId: GovernanceActorId;
  relatedRecordId: GovernanceRecordId;
  disclosed: boolean;
  description: string;
  submittedAt: string;
  requiresIndependentAssessment: boolean;
  assessmentCompletedAt?: string;
}

/**
 * Represents a resident appeal or request for reconsideration.
 */
export interface GovernanceAppeal {
  id: GovernanceRecordId;
  decisionId: GovernanceRecordId;
  residentId: string;
  reason: string;
  status:
    | "submitted"
    | "acknowledged"
    | "under_review"
    | "resolved"
    | "withdrawn";
  submittedAt: string;
  assignedReviewerId?: GovernanceActorId;
  resolution?: string;
  resolvedAt?: string;
}

/**
 * Establishes the minimum information needed to trace
 * a governance-related event.
 */
export interface GovernanceAuditReference {
  eventId: GovernanceRecordId;
  actorId?: GovernanceActorId;
  action: string;
  resourceType: string;
  resourceId: GovernanceRecordId;
  occurredAt: string;
  classification: DataClassification;
  correlationId?: string;
}

/**
 * A governance record may be linked to one or more
 * foundational principles.
 */
export interface GovernancePrincipleMapping {
  recordId: GovernanceRecordId;
  principles: GovernancePrincipleReference[];
}

/**
 * Represents a documented governance policy.
 */
export interface GovernancePolicy {
  id: GovernanceRecordId;
  title: string;
  description: string;
  version: string;
  status: "draft" | "proposed" | "active" | "suspended" | "retired";
  responsibleDivision: GovernanceDivision;
  principles: GovernancePrinciple[];
  approvedBy?: GovernanceActorId;
  approvedAt?: string;
  effectiveAt?: string;
  reviewDate?: string;
}

/**
 * Shared metadata for records requiring accountability.
 */
export interface GovernanceRecordMetadata {
  createdAt: string;
  createdBy: GovernanceActorId;
  updatedAt: string;
  updatedBy: GovernanceActorId;
  classification: DataClassification;
  version: number;
}

/**
 * Standard response for governance workflow operations.
 */
export interface GovernanceOperationResult<T> {
  success: boolean;
  record?: T;
  error?: {
    code: string;
    message: string;
  };
  correlationId: string;
  timestamp: string;
}
