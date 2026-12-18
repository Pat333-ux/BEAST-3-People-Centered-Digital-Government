
/**
 * BEAST 3.0 — People-Centered Digital Government
 *
 * Central middleware exports.
 *
 * Provides a unified import location for application middleware,
 * authentication, authorization, request protection, and logging.
 */

// Authentication and authorization
export {
  authenticate,
  configureAuthentication,
  createAuthenticate,
  authorize,
  authorizeAgencyAccess,
  authorizeResidentAccess
} from "./authorization.js";

export type {
  BeastRole,
  AuthenticatedActor,
  AuthenticationProvider
} from "./authorization.js";

// Error handling
export {
  ApplicationError,
  errorHandler,
  notFoundHandler
} from "./errorHandler.js";

// HTTP request logging
export {
  requestLogger
} from "./requestLogger.js";

// Additional HTTP security headers
export {
  securityHeaders
} from "./securityHeaders.js";

// Request-rate protection
export {
  createRateLimiter,
  apiRateLimiter,
  authenticationRateLimiter,
  resourceOperationRateLimiter
} from "./rateLimiter.js";
