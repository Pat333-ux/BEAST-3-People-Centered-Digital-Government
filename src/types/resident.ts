
/**
 * BEAST 3.0 — People-Centered Digital Government
 *
 * Resident service data structures.
 *
 * These interfaces support coordinated service delivery while
 * emphasizing privacy, dignity, accessibility, and accountability.
 *
 * This file defines data shapes only. It does not authorize access
 * to government records or establish eligibility for public benefits.
 */

/**
 * Internal identifier for a resident record.
 *
 * Use a generated identifier rather than exposing government
 * identification numbers in application URLs or public responses.
 */
export type ResidentId = string;

/**
 * Identifier for a resident service request.
 */
export type ResidentRequestId = string;

/**
 * Resident account status.
 */
export type ResidentAccountStatus =
  | "pending"
  | "active"
  | "suspended"
  | "closed";

/**
 * Preferred communication methods.
 */
export type ResidentContactMethod =
  | "email"
  | "phone"
  | "postal_mail"
  | "secure_portal"
  | "in_person";

/**
 * Accessibility accommodations that may be requested.
 */
export type AccessibilityAccommodation =
  | "screen_reader"
  | "large_print"
  | "language_interpretation"
  | "hearing_assistance"
  | "mobility_access"
  | "plain_language"
  | "alternative_communication"
  | "other";

/**
 * Categories of assistance that may be coordinated.
 */
export type ResidentNeedCategory =
  | "food_assistance"
  | "housing_support"
  | "healthcare_access"
  | "family_stability"
  | "disability_services"
  | "employment_support"
  | "utility_assistance"
  | "homelessness_prevention"
  | "legal_advocacy_referral"
  | "community_resources";

/**
 * Resident service request lifecycle.
 */
export type ResidentRequestStatus =
  | "received"
  | "awaiting_information"
  | "under_review"
  | "referred"
  | "service_in_progress"
  | "resolved"
  | "closed"
  | "withdrawn";

/**
 * General urgency classification.
 *
 * This is an administrative triage label, not a clinical
 * assessment or an automatic determination of eligibility.
 */
export type ResidentRequestPriority =
  | "routine"
  | "time_sensitive"
  | "urgent"
  | "emergency";

/**
 * Basic resident profile.
 *
 * Store only information necessary for an authorized service
 * purpose. Sensitive information belongs in separately protected
 * records with purpose-specific access controls.
 */
export interface ResidentProfile {
  id: ResidentId;
  preferredName?: string;
  legalName?: string;
  contactMethods: ResidentContactMethod[];
  preferredLanguage?: string;
  accessibilityNeeds?: AccessibilityAccommodation[];
  accountStatus: ResidentAccountStatus;
  consentRecorded: boolean;
  consentRecordedAt?: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Records a resident's stated need for assistance.
 */
export interface ResidentServiceNeed {
  id: string;
  residentId: ResidentId;
  category: ResidentNeedCategory;
  description: string;
  residentReported: boolean;
  priority: ResidentRequestPriority;
  createdAt: string;
  updatedAt: string;
}

/**
 * Represents a request for assistance.
 */
export interface ResidentServiceRequest {
  id: ResidentRequestId;
  residentId: ResidentId;
  needIds: string[];
  requestedServices: ResidentNeedCategory[];
  status: ResidentRequestStatus;
  priority: ResidentRequestPriority;
  assignedServiceCoordinatorId?: string;
  submittedAt: string;
  lastUpdatedAt: string;
  nextActionDueAt?: string;
  residentVisibleSummary?: string;
}

/**
 * Records an authorized referral to an external
 * agency or community service provider.
 */
export interface ResidentServiceReferral {
  id: string;
  residentId: ResidentId;
  requestId: ResidentRequestId;
  providerName: string;
  serviceCategory: ResidentNeedCategory;
  referralStatus:
    | "prepared"
    | "awaiting_resident_consent"
    | "sent"
    | "accepted"
    | "declined"
    | "completed";
  consentConfirmed: boolean;
  referredAt?: string;
  followUpAt?: string;
  outcomeSummary?: string;
}

/**
 * Records resident consent for a specific purpose.
 *
 * Consent should be specific, understandable, and revocable
 * where applicable. A general consent flag is not sufficient
 * for every disclosure or data-sharing activity.
 */
export interface ResidentConsentRecord {
  id: string;
  residentId: ResidentId;
  purpose: string;
  dataCategories: string[];
  recipient?: string;
  granted: boolean;
  recordedAt: string;
  expiresAt?: string;
  revokedAt?: string;
}

/**
 * Documents communication with a resident.
 *
 * Avoid placing unnecessary sensitive personal information
 * in communication summaries.
 */
export interface ResidentCommunicationRecord {
  id: string;
  residentId: ResidentId;
  method: ResidentContactMethod;
  direction: "inbound" | "outbound";
  subject: string;
  summary: string;
  sentAt: string;
  staffActorId?: string;
}

/**
 * Tracks an accessibility request.
 */
export interface ResidentAccessibilityRecord {
  id: string;
  residentId: ResidentId;
  accommodations: AccessibilityAccommodation[];
  additionalInstructions?: string;
  status: "requested" | "approved" | "arranged" | "completed";
  createdAt: string;
  updatedAt: string;
}

/**
 * Documents a resident's request for correction
 * of information held in the platform.
 */
export interface ResidentDataCorrectionRequest {
  id: string;
  residentId: ResidentId;
  recordReference: string;
  requestedCorrection: string;
  reason?: string;
  status:
    | "submitted"
    | "under_review"
    | "accepted"
    | "rejected"
    | "completed";
  submittedAt: string;
  resolvedAt?: string;
  resolutionExplanation?: string;
}

/**
 * Provides a resident-facing summary of a service request.
 *
 * This intentionally excludes internal notes and restricted
 * administrative information.
 */
export interface ResidentRequestSummary {
  requestId: ResidentRequestId;
  status: ResidentRequestStatus;
  requestedServices: ResidentNeedCategory[];
  priority: ResidentRequestPriority;
  submittedAt: string;
  lastUpdatedAt: string;
  nextActionDueAt?: string;
  residentMessage?: string;
}

/**
 * Standard result for resident service operations.
 */
export interface ResidentOperationResult<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
  correlationId: string;
  timestamp: string;
}
