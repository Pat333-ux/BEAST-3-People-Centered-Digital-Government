
import express, {
  type Request,
  type Response,
  type NextFunction,
  type RequestHandler
} from "express";

import helmet from "helmet";
import cors from "cors";
import dotenv from "dotenv";
import pino from "pino";
import pinoHttp from "pino-http";

import {
  createResidentProtectionRoutes
} from "./routes/residentProtectionRoutes";

import type {
  ProtectionRepository
} from "./services/residentProtectionService";

dotenv.config();

const app = express();

const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  name: "BEAST-3-People-Centered-Digital-Government"
});

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || "0.0.0.0";

if (!Number.isInteger(PORT) || PORT < 1 || PORT > 65535) {
  throw new Error("Invalid PORT configuration.");
}

/**
 * Resident Protection authentication dependencies.
 */
export interface ResidentProtectionAuthentication {
  authenticate: RequestHandler;

  requirePermission: (
    permission: string
  ) => RequestHandler;
}

/**
 * Register Resident Protection routes.
 *
 * The actual repository and authentication middleware must
 * be supplied by the application's infrastructure layer.
 */
export function registerResidentProtection(
  repository: ProtectionRepository,
  authentication: ResidentProtectionAuthentication
): void {
  app.use(
    "/api/v1/resident-protection",
    createResidentProtectionRoutes(
      repository,
      authentication
    )
  );

  logger.info(
    "Resident Protection API routes registered"
  );
}

/**
 * Security middleware.
 */
app.disable("x-powered-by");

app.use(helmet());

app.use(cors({
  origin: process.env.CORS_ORIGIN || false,
  methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization"
  ]
}));

/**
 * Request parsing and logging.
 */
app.use(express.json({
  limit: "1mb"
}));

app.use(express.urlencoded({
  extended: false,
  limit: "1mb"
}));

app.use(pinoHttp({
  logger
}));

/**
 * Application identity.
 */
app.get("/", (_req: Request, res: Response) => {
  res.status(200).json({
    system: "BEAST 3.0",
    platform: "People-Centered Digital Government",
    status: "operational",
    version: "1.0.0",
    mission: "Transparent administration and human wellbeing",
    governance: {
      accountability: true,
      auditability: "foundation",
      residentRights: "foundational principle",
      independentOversight: "required design objective"
    }
  });
});

/**
 * Operational health endpoint.
 */
app.get("/health", (_req: Request, res: Response) => {
  res.status(200).json({
    status: "healthy",
    service: "BEAST-3-Core",
    timestamp: new Date().toISOString()
  });
});

/**
 * API discovery.
 */
app.get("/api/v1", (_req: Request, res: Response) => {
  res.status(200).json({
    name: "BEAST 3.0 Government Operations API",
    version: "1.0.0",
    endpoints: {
      root: "/",
      health: "/health",
      api: "/api/v1",
      residentProtection: {
        base: "/api/v1/resident-protection",
        complaints: "/api/v1/resident-protection/complaints",
        appeals: "/api/v1/resident-protection/appeals"
      }
    }
  });
});

/**
 * Unknown route handler.
 */
app.use((_req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: "Requested endpoint was not found."
  });
});

/**
 * Centralized error handler.
 */
app.use((
  error: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  logger.error({
    err: error
  }, "Application request failure");

  res.status(500).json({
    success: false,
    error: "Internal server error",
    message: "The request could not be completed."
  });
});

/**
 * Start application.
 */
const server = app.listen(PORT, HOST, () => {
  logger.info(
    {
      host: HOST,
      port: PORT
    },
    "BEAST 3.0 application started"
  );
});

/**
 * Graceful shutdown.
 */
function shutdown(signal: string): void {
  logger.info({
    signal
  }, "Shutdown initiated");

  server.close((error) => {
    if (error) {
      logger.error({
        err: error
      }, "Shutdown failed");

      process.exitCode = 1;
      return;
    }

    logger.info("BEAST 3.0 application stopped");
  });
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

export {
  app,
  server,
  logger
};

export default app;
