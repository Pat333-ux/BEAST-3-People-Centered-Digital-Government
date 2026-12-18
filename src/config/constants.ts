
/**
 * BEAST 3.0 — People-Centered Digital Government
 *
 * Centralized application constants.
 *
 * These values define shared platform terminology,
 * operating limits, and baseline security settings.
 *
 * Constants do not independently grant governmental
 * authority or establish legal rights.
 */

/* =========================================================
   PLATFORM IDENTITY
========================================================= */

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

/* =========================================================
   API CONFIGURATION
========================================================= */

export const API = Object.freeze({
  DEFAULT_VERSION: "v1",
  BASE_PATH: "/api",
  HEALTH_PATH: "/health",
  ROOT_PATH: "/",

  MAX_REQUEST_BODY_SIZE: "1mb",

  DEFAULT_PAGE_SIZE: 25,
  MAX_PAGE_SIZE: 100,

  DEFAULT_REQUEST_TIMEOUT_MS: 15000
});

/* =========================================================
   GOVERNANCE PRINCIPLES
========================================================= */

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

/* =========================================================
   GOVERNANCE ROLES
========================================================= */

export const GOVERNANCE_ROLES = Object.freeze({
  SYSTEM_ADMINISTRATOR: "system_administrator",
  EXECUTIVE_ADMINISTRATOR: "executive_administrator",
  LEGISLATIVE_REVIEWER: "legislative_reviewer",
  INDEPENDENT_AUDITOR: "independent_auditor",
  RIGHTS_REVIEWER: "rights_reviewer",
  RESIDENT_SERVICES_OPERATOR: "resident_services_operator",
  RESIDENT: "resident"
} as const);

/* =========================================================
   AUTHORIZATION ROLES
========================================================= */

export const AUTHORIZATION_ROLES = Object.freeze({
  RESIDENT: "resident",
  CASE_WORKER: "case_worker",
  AGENCY_WORKER: "agency_worker",
  AGENCY_ADMIN: "agency_admin",
  OVERSIGHT: "oversight",
  PLATFORM_ADMIN: "platform_admin"
} as const);

/**
 * These permissions are identifiers, not automatic grants.
 * Actual access must be assigned and verified by the
 * configured authentication and authorization provider.
 */
export const PERMISSIONS = Object.freeze({
  RESIDENT_READ: "resident:read",
  RESIDENT_UPDATE: "resident:update",
  RESIDENT_ACCESS_ANY: "resident:access:any",

  AGENCY_READ: "agency:read",
  AGENCY_UPDATE: "agency:update",
  AGENCY_ACCESS_ANY: "agency:access:any",

  OVERSIGHT_AGENCY_READ_ANY: "oversight:agency:read:any",
  OVERSIGHT_RESIDENT_READ_ANY: "oversight:resident:read:any",

  AUDIT_READ: "audit:read",
  AUDIT_EXPORT: "audit:export",

  GOVERNANCE_READ: "governance:read",
  GOVERNANCE_MANAGE: "governance:manage",

  RESIDENT_PROTECTION_SUBMIT: "resident_protection:submit",
  RESIDENT_PROTECTION_MANAGE: "resident_protection:manage",
  RESIDENT_PROTECTION_REVIEW_APPEAL:
    "resident_protection:review_appeal"
} as const);

/* =========================================================
   DECISION MANAGEMENT
========================================================= */

export const DECISION_STATUS = Object.freeze({
  PENDING: "pending",
  UNDER_REVIEW: "under_review",
  APPROVED: "approved",
  DENIED: "denied",
  APPEALED: "appealed",
  REVERSED: "reversed",
  CANCELLED: "cancelled"
} as const);

/* =========================================================
   REVIEW MANAGEMENT
========================================================= */

export const REVIEW_STATUS = Object.freeze({
  NOT_REQUIRED: "not_required",
  REQUIRED: "required",
  IN_PROGRESS: "in_progress",
  COMPLETED: "completed",
  ESCALATED: "escalated"
} as const);

/* =========================================================
   AUDIT EVENT TYPES
========================================================= */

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
  SECURITY_EVENT: "security_event",

  RESIDENT_PROTECTION_ACTION: "resident_protection_action",
  AGENCY_COORDINATION_ACTION: "agency_coordination_action",
  RESOURCE_ALLOCATION_ACTION: "resource_allocation_action"
} as const);

/* =========================================================
   SECURITY BASELINES
========================================================= */

export const SECURITY = Object.freeze({
  MAX_LOGIN_ATTEMPTS: 5,
  ACCOUNT_LOCKOUT_MINUTES: 15,
  SESSION_MAX_AGE_MINUTES: 30,

  PASSWORD_MIN_LENGTH: 12,

  REQUEST_TIMEOUT_MS: 15000,

  MAX_REQUEST_BODY_SIZE: "1mb",

  MAX_CORRELATION_ID_LENGTH: 100,

  MAX_USER_AGENT_LENGTH: 300,

  DEFAULT_RATE_LIMIT_WINDOW_MS: 60000,
  DEFAULT_RATE_LIMIT_REQUESTS: 100,

  AUTH_RATE_LIMIT_WINDOW_MS: 900000,
  AUTH_RATE_LIMIT_REQUESTS: 10
});

/* =========================================================
   RESIDENT SERVICE CATEGORIES
========================================================= */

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

/* =========================================================
   SYSTEM HEALTH
========================================================= */

export const SYSTEM_STATUS = Object.freeze({
  RUNNING: "running",
  DEGRADED: "degraded",
  MAINTENANCE: "maintenance",
  UNAVAILABLE: "unavailable"
} as const);

/* =========================================================
   DATA CLASSIFICATION
========================================================= */

export const DATA_CLASSIFICATION = Object.freeze({
  PUBLIC: "public",
  INTERNAL: "internal",
  CONFIDENTIAL: "confidential",
  RESTRICTED: "restricted"
} as const);

/* =========================================================
   DEFAULT APPLICATION SETTINGS
========================================================= */

export const DEFAULTS = Object.freeze({
  TIMEZONE: "UTC",
  DATE_FORMAT: "ISO-8601",
  CURRENCY: "USD",
  LANGUAGE: "en",

  PAGINATION_LIMIT: 25,
  MAX_PAGINATION_LIMIT: 100
});

/* =========================================================
   SHARED TYPES
========================================================= */

export type GovernancePrinciple =
  (typeof GOVERNANCE_PRINCIPLES)[number];

export type GovernanceRole =
  (typeof GOVERNANCE_ROLES)[keyof typeof GOVERNANCE_ROLES];

export type AuthorizationRole =
  (typeof AUTHORIZATION_ROLES)[keyof typeof AUTHORIZATION_ROLES];

export type Permission =
  (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export type DecisionStatus =
  (typeof DECISION_STATUS)[keyof typeof DECISION_STATUS];

export type ReviewStatus =
  (typeof REVIEW_STATUS)[keyof typeof REVIEW_STATUS];

export type SystemStatus =
  (typeof SYSTEM_STATUS)[keyof typeof SYSTEM_STATUS];

export type DataClassification =
  (typeof DATA_CLASSIFICATION)[keyof typeof DATA_CLASSIFICATION];
