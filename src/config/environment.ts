
/**
 * BEAST 3.0 — People-Centered Digital Government
 *
 * Central environment configuration.
 *
 * Validates application settings before startup and provides
 * a single immutable configuration interface.
 */

import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

/**
 * Converts environment boolean strings into actual booleans.
 */
const BooleanEnvironmentValue = z
  .enum(["true", "false"])
  .default("true")
  .transform(value => value === "true");

/**
 * Environment variable validation schema.
 */
const EnvironmentSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),

  PORT: z.coerce
    .number()
    .int()
    .min(1)
    .max(65535)
    .default(3000),

  HOST: z
    .string()
    .trim()
    .min(1)
    .default("0.0.0.0"),

  LOG_LEVEL: z
    .enum([
      "fatal",
      "error",
      "warn",
      "info",
      "debug",
      "trace",
      "silent"
    ])
    .default("info"),

  /**
   * Comma-separated list of approved browser origins.
   *
   * Example:
   * https://example.gov,https://portal.example.gov
   */
  CORS_ORIGIN: z
    .string()
    .default(""),

  /**
   * Database connection string.
   *
   * Optional until a database adapter is configured.
   */
  DATABASE_URL: z
    .string()
    .trim()
    .min(1)
    .optional(),

  API_VERSION: z
    .string()
    .trim()
    .regex(
      /^[a-zA-Z0-9._-]+$/,
      "API_VERSION contains invalid characters."
    )
    .default("v1"),

  SERVICE_NAME: z
    .string()
    .trim()
    .min(1)
    .max(150)
    .default("BEAST-3-People-Centered-Digital-Government"),

  ENABLE_AUDIT_LOGGING: BooleanEnvironmentValue,

  ENABLE_RATE_LIMITING: BooleanEnvironmentValue
});

/**
 * Validate environment configuration.
 */
const parsedEnvironment =
  EnvironmentSchema.safeParse(process.env);

if (!parsedEnvironment.success) {
  console.error(
    "BEAST 3.0 environment configuration validation failed:",
    z.treeifyError(parsedEnvironment.error)
  );

  throw new Error(
    "Application startup aborted due to invalid environment configuration."
  );
}

const environment = parsedEnvironment.data;

/**
 * Parse approved CORS origins.
 */
const corsOrigins = environment.CORS_ORIGIN
  .split(",")
  .map(origin => origin.trim())
  .filter(origin => origin.length > 0);

/**
 * Prevent wildcard CORS configuration in production.
 *
 * A wildcard origin is not suitable for a platform handling
 * sensitive resident and administrative information.
 */
if (
  environment.NODE_ENV === "production" &&
  corsOrigins.includes("*")
) {
  throw new Error(
    "Wildcard CORS origins are not permitted in production."
  );
}

/**
 * Immutable application configuration.
 *
 * Existing property names are preserved to minimize
 * disruption to existing application modules.
 */
export const config = Object.freeze({
  nodeEnv: environment.NODE_ENV,
  port: environment.PORT,
  host: environment.HOST,
  logLevel: environment.LOG_LEVEL,

  corsOrigin: environment.CORS_ORIGIN,
  corsOrigins: Object.freeze(corsOrigins),

  databaseUrl: environment.DATABASE_URL,

  apiVersion: environment.API_VERSION,
  serviceName: environment.SERVICE_NAME,

  auditLoggingEnabled:
    environment.ENABLE_AUDIT_LOGGING,

  rateLimitingEnabled:
    environment.ENABLE_RATE_LIMITING,

  isProduction:
    environment.NODE_ENV === "production",

  isDevelopment:
    environment.NODE_ENV === "development",

  isTest:
    environment.NODE_ENV === "test"
});

export type EnvironmentConfig = typeof config;

/**
 * Returns configuration safe for public API discovery.
 *
 * Never expose database credentials, internal secrets,
 * or deployment-specific infrastructure settings here.
 */
export function getPublicConfiguration() {
  return {
    environment: config.nodeEnv,
    service: config.serviceName,
    apiVersion: config.apiVersion,
    auditLoggingEnabled: config.auditLoggingEnabled,
    rateLimitingEnabled: config.rateLimitingEnabled
  };
}
