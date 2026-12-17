
/**
 * BEAST 3.0 — People-Centered Digital Government
 *
 * Centralized application constants.
 *
 * These values define shared platform terminology and baseline
 * operating limits. They do not independently grant governmental
 * authority or establish legal rights.
 */

export const PLATFORM = Object.freeze({
  NAME: "BEAST 3.0",
  SERVICE_NAME: "BEAST-3-People-Centered-Digital-Government",
  VERSION: "1.0.0",
  DESCRIPTION:
    "A people-centered digital governance architecture for transparent administration, resident rights, institutional accountability, and human wellbeing.",
  MISSION:
    "Serve residents through accountable administration and coordinated services.",
  DEFAULT_HOST: "0.0.0.0",
  DEFAULT_PORT: 3000
});

export const API = Object.freeze({
  DEFAULT_VERSION: "v1",
  BASE_PATH: "/api",
  HEALTH_PATH: "/health",
  ROOT_PATH: "/",
  MAX_REQUEST_BODY_SIZE: "1mb",
  DEFAULT_PAGE_SIZE: 25,
  MAX_PAGE_SIZE: 100
});

export const GOVERNANCE_PRINCIPLES = Object.freeze([
  "PEOPLE_BEFORE_BUREAUCRACY",
  "EQUAL_TREATMENT",
  "RIGHTS_PROTECTION",
  "TRANSPARENT_ADMINISTRATION",
  "SEPARATION_OF_POWERS",
  "INDEPENDENT_OVERSIGHT",
  "FINANCIAL_ACCOUNTABILITY",
  "PRIVACY_AND_SECURITY",
  "ACCESSIBLE_PUBLIC_SERVICES",
  "HUMAN_WELLBEING"
] as const);

export const GOVERNANCE_ROLES = Object.freeze({
  SYSTEM_ADMINISTRATOR: "system_administrator",
  EXECUTIVE_ADMINISTRATOR: "executive_administrator",
  LEGISLATIVE_REVIEWER: "legislative_reviewer",
  INDEPENDENT_AUDITOR: "independent_auditor",
  RIGHTS_REVIEWER: "rights_reviewer",
  RESIDENT_SERVICES_OPERATOR: "resident_services_operator",
  RESIDENT: "resident"
} as const);

export const DECISION_STATUS = Object.freeze({
  PENDING: "pending",
  UNDER_REVIEW: "under_review",
  APPROVED: "approved",
  DENIED: "denied",
  APPEALED: "appealed",
  REVERSED: "reversed",
  CANCELLED: "cancelled"
} as const);

export const REVIEW_STATUS = Object.freeze({
  NOT_REQUIRED: "not_required",
  REQUIRED: "required",
  IN_PROGRESS: "in_progress",
  COMPLETED: "completed",
  ESCALATED: "escalated"
} as const);

export const AUDIT_EVENT_TYPES = Object.freeze({
  AUTHENTICATION: "authentication",
  AUTHORIZATION: "authorization",
  RECORD_CREATED: "record_created",
  RECORD_UPDATED: "record_updated",
  RECORD_ACCESSED: "record_accessed",
  RECORD_EXPORT: "record_export",
  DECISION_RECORDED: "decision_recorded",
  APPEAL_SUBMITTED: "appeal_submitted",
  REVIEW_COMPLETED: "review_completed",
  ADMINISTRATIVE_ACTION: "administrative_action",
  SECURITY_EVENT: "security_event"
} as const);

export const SECURITY = Object.freeze({
  MAX_LOGIN_ATTEMPTS: 5,
  ACCOUNT_LOCKOUT_MINUTES: 15,
  SESSION_MAX_AGE_MINUTES: 30,
  PASSWORD_MIN_LENGTH: 12,
  REQUEST_TIMEOUT_MS: 15000
});

export const RESIDENT_SERVICE_CATEGORIES = Object.freeze([
  "FOOD_ASSISTANCE",
  "HOUSING_SUPPORT",
  "HEALTHCARE_ACCESS",
  "FAMILY_STABILITY",
  "DISABILITY_SERVICES",
  "EMPLOYMENT_SUPPORT",
  "UTILITY_ASSISTANCE",
  "HOMELESSNESS_PREVENTION",
  "LEGAL_ADVOCACY_REFERRAL",
  "COMMUNITY_RESOURCES"
] as const);

export const SYSTEM_STATUS = Object.freeze({
  RUNNING: "running",
  DEGRADED: "degraded",
  MAINTENANCE: "maintenance",
  UNAVAILABLE: "unavailable"
} as const);

export const DATA_CLASSIFICATION = Object.freeze({
  PUBLIC: "public",
  INTERNAL: "internal",
  CONFIDENTIAL: "confidential",
  RESTRICTED: "restricted"
} as const);

export const DEFAULTS = Object.freeze({
  TIMEZONE: "UTC",
  DATE_FORMAT: "ISO-8601",
  CURRENCY: "USD",
  LANGUAGE: "en",
  PAGINATION_LIMIT: 25
});

export type GovernancePrinciple =
  (typeof GOVERNANCE_PRINCIPLES)[number];

export type GovernanceRole =
  (typeof GOVERNANCE_ROLES)[keyof typeof GOVERNANCE_ROLES];

export type DecisionStatus =
  (typeof DECISION_STATUS)[keyof typeof DECISION_STATUS];

export type ReviewStatus =
  (typeof REVIEW_STATUS)[keyof typeof REVIEW_STATUS];

export type SystemStatus =
  (typeof SYSTEM_STATUS)[keyof typeof SYSTEM_STATUS];

export type DataClassification =
  (typeof DATA_CLASSIFICATION)[keyof typeof DATA_CLASSIFICATION];
