
/**
 * BEAST 3.0 — People-Centered Digital Government
 *
 * Central configuration entry point.
 *
 * Combines validated environment settings and shared platform
 * constants into a consistent configuration interface.
 */

import { config } from "./environment.js";

import {
  PLATFORM,
  API,
  GOVERNANCE_PRINCIPLES,
  GOVERNANCE_ROLES,
  DECISION_STATUS,
  REVIEW_STATUS,
  AUDIT_EVENT_TYPES,
  SECURITY,
  RESIDENT_SERVICE_CATEGORIES,
  SYSTEM_STATUS,
  DATA_CLASSIFICATION,
  DEFAULTS
} from "./constants.js";

/**
 * Application configuration.
 *
 * Environment-specific values come from the validated environment
 * configuration. Shared platform definitions come from constants.
 */
export const applicationConfig = Object.freeze({
  application: Object.freeze({
    name: PLATFORM.NAME,
    serviceName: config.serviceName,
    version: PLATFORM.VERSION,
    description: PLATFORM.DESCRIPTION,
    mission: PLATFORM.MISSION
  }),

  server: Object.freeze({
    host: config.host,
    port: config.port,
    environment: config.nodeEnv,
    isProduction: config.isProduction,
    isDevelopment: config.isDevelopment,
    isTest: config.isTest
  }),

  api: Object.freeze({
    version: config.apiVersion,
    basePath: API.BASE_PATH,
    healthPath: API.HEALTH_PATH,
    rootPath: API.ROOT_PATH,
    maxRequestBodySize: API.MAX_REQUEST_BODY_SIZE,
    defaultPageSize: API.DEFAULT_PAGE_SIZE,
    maxPageSize: API.MAX_PAGE_SIZE
  }),

  security: Object.freeze({
    auditLoggingEnabled: config.auditLoggingEnabled,
    rateLimitingEnabled: config.rateLimitingEnabled,
    maxLoginAttempts: SECURITY.MAX_LOGIN_ATTEMPTS,
    accountLockoutMinutes: SECURITY.ACCOUNT_LOCKOUT_MINUTES,
    sessionMaxAgeMinutes: SECURITY.SESSION_MAX_AGE_MINUTES,
    minimumPasswordLength: SECURITY.PASSWORD_MIN_LENGTH,
    requestTimeoutMs: SECURITY.REQUEST_TIMEOUT_MS
  }),

  governance: Object.freeze({
    principles: GOVERNANCE_PRINCIPLES,
    roles: GOVERNANCE_ROLES,
    decisionStatuses: DECISION_STATUS,
    reviewStatuses: REVIEW_STATUS,
    auditEventTypes: AUDIT_EVENT_TYPES
  }),

  residentServices: Object.freeze({
    categories: RESIDENT_SERVICE_CATEGORIES
  }),

  operations: Object.freeze({
    systemStatuses: SYSTEM_STATUS,
    dataClassifications: DATA_CLASSIFICATION
  }),

  defaults: DEFAULTS
});

/**
 * Public-safe configuration.
 *
 * Deliberately excludes database credentials, secrets, and other
 * private deployment information.
 */
export function getPublicApplicationConfig() {
  return Object.freeze({
    name: applicationConfig.application.name,
    serviceName: applicationConfig.application.serviceName,
    version: applicationConfig.application.version,
    environment: applicationConfig.server.environment,
    apiVersion: applicationConfig.api.version,
    governancePrinciples:
      applicationConfig.governance.principles,
    residentServiceCategories:
      applicationConfig.residentServices.categories
  });
}

/**
 * Returns deployment information for internal operational use.
 *
 * Do not expose this object through public API endpoints without
 * reviewing the information for sensitive deployment details.
 */
export function getInternalApplicationConfig() {
  return applicationConfig;
}

/**
 * Central configuration type.
 */
export type ApplicationConfig = typeof applicationConfig;

/**
 * Re-export validated environment configuration for modules
 * that need direct access to environment-specific settings.
 */
export { config };
