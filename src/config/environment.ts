
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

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

  HOST: z.string().min(1).default("0.0.0.0"),

  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"])
    .default("info"),

  CORS_ORIGIN: z.string().default(""),

  DATABASE_URL: z.string().optional(),

  API_VERSION: z.string().default("v1"),

  SERVICE_NAME: z
    .string()
    .default("BEAST-3-People-Centered-Digital-Government"),

  ENABLE_AUDIT_LOGGING: z
    .enum(["true", "false"])
    .default("true")
    .transform((value) => value === "true"),

  ENABLE_RATE_LIMITING: z
    .enum(["true", "false"])
    .default("true")
    .transform((value) => value === "true")
});

const parsedEnvironment = EnvironmentSchema.safeParse(process.env);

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

export const config = Object.freeze({
  nodeEnv: environment.NODE_ENV,
  port: environment.PORT,
  host: environment.HOST,
  logLevel: environment.LOG_LEVEL,
  corsOrigin: environment.CORS_ORIGIN,
  databaseUrl: environment.DATABASE_URL,
  apiVersion: environment.API_VERSION,
  serviceName: environment.SERVICE_NAME,
  auditLoggingEnabled: environment.ENABLE_AUDIT_LOGGING,
  rateLimitingEnabled: environment.ENABLE_RATE_LIMITING,

  isProduction: environment.NODE_ENV === "production",
  isDevelopment: environment.NODE_ENV === "development",
  isTest: environment.NODE_ENV === "test"
});

export type EnvironmentConfig = typeof config;

export function getPublicConfiguration() {
  return {
    environment: config.nodeEnv,
    service: config.serviceName,
    apiVersion: config.apiVersion,
    auditLoggingEnabled: config.auditLoggingEnabled,
    rateLimitingEnabled: config.rateLimitingEnabled
  };
}
