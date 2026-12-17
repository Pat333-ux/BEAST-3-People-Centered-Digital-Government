
/**
 * BEAST 3.0 — Service Layer
 *
 * Central exports for the platform's application services.
 *
 * Services currently included:
 * - AuditService: operational and governance audit records.
 * - ResidentService: resident profiles, service requests, and referrals.
 * - GovernanceService: decisions, reviews, appeals, and disclosures.
 */

export {
  AuditService,
  auditService,
} from "./auditService.js";

export type {
  NewAuditEvent,
  AuditQueryOptions,
} from "./auditService.js";

export {
  ResidentService,
  residentService,
} from "./residentService.js";

export type {
  ResidentServiceQuery,
} from "./residentService.js";

export {
  GovernanceService,
  governanceService,
} from "./governanceService.js";

export type {
  GovernanceQuery,
  CreateGovernanceDecisionInput,
  CreateGovernanceReviewInput,
  CreateGovernanceAppealInput,
} from "./governanceService.js";
