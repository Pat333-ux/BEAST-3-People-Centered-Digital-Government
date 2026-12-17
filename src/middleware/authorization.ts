
import {
  NextFunction,
  Request,
  Response
} from "express";

/**
 * Supported BEAST platform roles.
 *
 * These roles are application permissions, not independent grants
 * of legal or governmental authority.
 */
export type BeastRole =
  | "resident"
  | "case_worker"
  | "agency_worker"
  | "agency_admin"
  | "oversight"
  | "platform_admin";

/**
 * Authenticated actor information.
 *
 * This object must be populated by a trusted authentication provider.
 * Never accept actor identity or roles directly from request bodies.
 */
export interface AuthenticatedActor {
  id: string;
  roles: BeastRole[];
  agencyId?: string;
  residentId?: string;
  active: boolean;
}

/**
 * Extend Express Request with authenticated actor information.
 */
declare global {
  namespace Express {
    interface Request {
      actor?: AuthenticatedActor;
    }
  }
}

/**
 * Authentication provider contract.
 *
 * A production implementation must validate session or token signatures,
 * issuer, audience, expiration, revocation, and relevant identity claims.
 */
export interface AuthenticationProvider {
  authenticate(
    authorizationHeader: string | undefined
  ): Promise<AuthenticatedActor | null>;
}

/**
 * Creates authentication middleware.
 */
export function createAuthenticate(
  provider: AuthenticationProvider
) {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = await provider.authenticate(
        req.headers.authorization
      );

      if (!actor || !actor.active) {
        res.status(401).json({
          error: "Authentication required",
          code: "UNAUTHENTICATED"
        });
        return;
      }

      if (
        !actor.id ||
        !Array.isArray(actor.roles) ||
        actor.roles.length === 0
      ) {
        res.status(401).json({
          error: "Invalid authenticated identity",
          code: "INVALID_IDENTITY"
        });
        return;
      }

      req.actor = actor;
      next();
    } catch {
      res.status(401).json({
        error: "Authentication could not be verified",
        code: "AUTHENTICATION_FAILED"
      });
    }
  };
}

/**
 * Default authentication middleware.
 *
 * It intentionally fails closed until a real provider is configured.
 * Replace the provider through configureAuthentication().
 */
let authenticateMiddleware: ReturnType<
  typeof createAuthenticate
> = createAuthenticate({
  async authenticate() {
    return null;
  }
});

/**
 * Configure the trusted authentication provider during application startup.
 */
export function configureAuthentication(
  provider: AuthenticationProvider
): void {
  authenticateMiddleware = createAuthenticate(provider);
}

/**
 * Middleware used by route files.
 */
export const authenticate: (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<void> = (req, res, next) =>
  authenticateMiddleware(req, res, next);

/**
 * Restricts an endpoint to actors with at least one required role.
 */
export function authorize(
  ...requiredRoles: BeastRole[]
) {
  return (
    req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    if (!req.actor) {
      res.status(401).json({
        error: "Authentication required",
        code: "UNAUTHENTICATED"
      });
      return;
    }

    const permitted = requiredRoles.some(role =>
      req.actor?.roles.includes(role)
    );

    if (!permitted) {
      res.status(403).json({
        error: "You do not have permission to perform this operation",
        code: "FORBIDDEN"
      });
      return;
    }

    next();
  };
}

/**
 * Restricts access to an agency-specific resource.
 */
export function authorizeAgencyAccess(
  getResourceAgencyId: (
    req: Request
  ) => Promise<string | null>
) {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = req.actor;

      if (!actor) {
        res.status(401).json({
          error: "Authentication required"
        });
        return;
      }

      if (
        actor.roles.includes("platform_admin") ||
        actor.roles.includes("oversight")
      ) {
        next();
        return;
      }

      if (!actor.agencyId) {
        res.status(403).json({
          error: "Agency identity required",
          code: "AGENCY_ID_REQUIRED"
        });
        return;
      }

      const resourceAgencyId =
        await getResourceAgencyId(req);

      if (
        !resourceAgencyId ||
        resourceAgencyId !== actor.agencyId
      ) {
        res.status(403).json({
          error: "Agency resource access denied",
          code: "AGENCY_ACCESS_DENIED"
        });
        return;
      }

      next();
    } catch {
      res.status(500).json({
        error: "Unable to verify agency access",
        code: "AUTHORIZATION_CHECK_FAILED"
      });
    }
  };
}

/**
 * Restricts residents to their own verified resident identity.
 */
export function authorizeResidentAccess(
  getResourceResidentId: (
    req: Request
  ) => Promise<string | null>
) {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const actor = req.actor;

      if (!actor) {
        res.status(401).json({
          error: "Authentication required"
        });
        return;
      }

      if (
        actor.roles.includes("platform_admin") ||
        actor.roles.includes("oversight")
      ) {
        next();
        return;
      }

      if (
        !actor.roles.includes("resident") ||
        !actor.residentId
      ) {
        res.status(403).json({
          error: "Resident identity required",
          code: "RESIDENT_ID_REQUIRED"
        });
        return;
      }

      const resourceResidentId =
        await getResourceResidentId(req);

      if (
        !resourceResidentId ||
        resourceResidentId !== actor.residentId
      ) {
        res.status(403).json({
          error: "Resident resource access denied",
          code: "RESIDENT_ACCESS_DENIED"
        });
        return;
      }

      next();
    } catch {
      res.status(500).json({
        error: "Unable to verify resident access",
        code: "AUTHORIZATION_CHECK_FAILED"
      });
    }
  };
}
