
/**
 * BEAST 3.0 — People-Centered Digital Government
 *
 * Authentication and authorization middleware.
 *
 * Establishes trusted identity validation, role-based access,
 * agency boundaries, and resident privacy protections.
 *
 * IMPORTANT:
 * Roles and permissions are application controls. They do not
 * independently establish legal or governmental authority.
 */

import type {
  NextFunction,
  Request,
  Response
} from "express";

/**
 * Supported BEAST platform roles.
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
 * This object must be populated exclusively by a trusted
 * authentication provider.
 *
 * Never accept identity, roles, or permissions from request bodies.
 */
export interface AuthenticatedActor {
  id: string;
  roles: BeastRole[];
  agencyId?: string;
  residentId?: string;
  permissions?: string[];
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
 * Trusted authentication provider contract.
 *
 * Production implementations must validate:
 * - Token or session signatures.
 * - Issuer and audience.
 * - Expiration and not-before claims.
 * - Revocation and session status.
 * - Identity and authorization claims.
 */
export interface AuthenticationProvider {
  authenticate(
    authorizationHeader: string | undefined
  ): Promise<AuthenticatedActor | null>;
}

const VALID_ROLES: readonly BeastRole[] = [
  "resident",
  "case_worker",
  "agency_worker",
  "agency_admin",
  "oversight",
  "platform_admin"
];

/**
 * Standard authentication error response.
 */
function sendUnauthorized(
  res: Response,
  code: string,
  message: string
): void {
  res.status(401).json({
    success: false,
    error: {
      code,
      message
    },
    timestamp: new Date().toISOString()
  });
}

/**
 * Standard authorization error response.
 */
function sendForbidden(
  res: Response,
  code: string,
  message: string
): void {
  res.status(403).json({
    success: false,
    error: {
      code,
      message
    },
    timestamp: new Date().toISOString()
  });
}

/**
 * Validates identity data returned by the trusted provider.
 */
function isValidActor(
  actor: AuthenticatedActor | null
): actor is AuthenticatedActor {
  if (!actor || typeof actor !== "object") {
    return false;
  }

  if (
    typeof actor.id !== "string" ||
    actor.id.trim().length === 0 ||
    actor.id.length > 256 ||
    actor.active !== true ||
    !Array.isArray(actor.roles) ||
    actor.roles.length === 0
  ) {
    return false;
  }

  if (
    !actor.roles.every(
      role =>
        typeof role === "string" &&
        VALID_ROLES.includes(role)
    )
  ) {
    return false;
  }

  if (
    actor.permissions !== undefined &&
    (
      !Array.isArray(actor.permissions) ||
      !actor.permissions.every(
        permission =>
          typeof permission === "string" &&
          permission.trim().length > 0 &&
          permission.length <= 128
      )
    )
  ) {
    return false;
  }

  if (
    actor.agencyId !== undefined &&
    (
      typeof actor.agencyId !== "string" ||
      actor.agencyId.trim().length === 0
    )
  ) {
    return false;
  }

  if (
    actor.residentId !== undefined &&
    (
      typeof actor.residentId !== "string" ||
      actor.residentId.trim().length === 0
    )
  ) {
    return false;
  }

  return true;
}

/**
 * Checks whether an authenticated actor has a specific permission.
 *
 * Permissions must come from the trusted identity provider.
 */
function hasPermission(
  actor: AuthenticatedActor,
  permission: string
): boolean {
  return actor.permissions?.includes(permission) === true;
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

      if (!actor || actor.active !== true) {
        sendUnauthorized(
          res,
          "UNAUTHENTICATED",
          "Authentication is required."
        );
        return;
      }

      if (!isValidActor(actor)) {
        sendUnauthorized(
          res,
          "INVALID_IDENTITY",
          "The authenticated identity is invalid."
        );
        return;
      }

      req.actor = actor;
      next();
    } catch {
      sendUnauthorized(
        res,
        "AUTHENTICATION_FAILED",
        "Authentication could not be verified."
      );
    }
  };
}

/**
 * Default authentication provider.
 *
 * Intentionally fails closed until a trusted provider
 * is configured during application startup.
 */
let authenticateMiddleware: ReturnType<
  typeof createAuthenticate
> = createAuthenticate({
  async authenticate() {
    return null;
  }
});

/**
 * Configures the trusted authentication provider.
 *
 * Call during application startup before accepting requests.
 */
export function configureAuthentication(
  provider: AuthenticationProvider
): void {
  authenticateMiddleware = createAuthenticate(provider);
}

/**
 * Authentication middleware used by application routes.
 */
export const authenticate = (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  return authenticateMiddleware(req, res, next);
};

/**
 * Restricts an endpoint to actors with at least one required role.
 */
export function authorize(
  ...requiredRoles: BeastRole[]
) {
  if (
    requiredRoles.length === 0 ||
    !requiredRoles.every(role =>
      VALID_ROLES.includes(role)
    )
  ) {
    throw new Error(
      "Authorization requires at least one valid platform role."
    );
  }

  return (
    req: Request,
    res: Response,
    next: NextFunction
  ): void => {
    const actor = req.actor;

    if (!actor) {
      sendUnauthorized(
        res,
        "UNAUTHENTICATED",
        "Authentication is required."
      );
      return;
    }

    const permitted = requiredRoles.some(role =>
      actor.roles.includes(role)
    );

    if (!permitted) {
      sendForbidden(
        res,
        "FORBIDDEN",
        "You do not have permission to perform this operation."
      );
      return;
    }

    next();
  };
}

/**
 * Restricts access to an agency-specific resource.
 *
 * Ordinary agency personnel must belong to the same agency.
 *
 * Platform administrators and oversight personnel require
 * explicit trusted permissions for cross-agency access.
 * Such privileged access must also be audited by the service layer.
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
    const actor = req.actor;

    if (!actor) {
      sendUnauthorized(
        res,
        "UNAUTHENTICATED",
        "Authentication is required."
      );
      return;
    }

    try {
      const resourceAgencyId =
        await getResourceAgencyId(req);

      if (!resourceAgencyId) {
        res.status(404).json({
          success: false,
          error: {
            code: "AGENCY_RESOURCE_NOT_FOUND",
            message: "The requested agency resource could not be found."
          }
        });
        return;
      }

      if (
        actor.roles.includes("platform_admin") &&
        hasPermission(actor, "agency:access:any")
      ) {
        next();
        return;
      }

      if (
        actor.roles.includes("oversight") &&
        hasPermission(actor, "oversight:agency:read:any")
      ) {
        next();
        return;
      }

      const agencyRoles: BeastRole[] = [
        "case_worker",
        "agency_worker",
        "agency_admin"
      ];

      const hasAgencyRole = actor.roles.some(role =>
        agencyRoles.includes(role)
      );

      if (!hasAgencyRole || !actor.agencyId) {
        sendForbidden(
          res,
          "AGENCY_IDENTITY_REQUIRED",
          "An authorized agency identity is required."
        );
        return;
      }

      if (resourceAgencyId !== actor.agencyId) {
        sendForbidden(
          res,
          "AGENCY_ACCESS_DENIED",
          "Access to this agency resource is denied."
        );
        return;
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Restricts residents to their own verified resident identity.
 *
 * Cross-resident access requires explicit trusted permissions.
 * Privileged access must be purpose-limited and audited by the
 * receiving service before resident information is disclosed.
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
    const actor = req.actor;

    if (!actor) {
      sendUnauthorized(
        res,
        "UNAUTHENTICATED",
        "Authentication is required."
      );
      return;
    }

    try {
      const resourceResidentId =
        await getResourceResidentId(req);

      if (!resourceResidentId) {
        res.status(404).json({
          success: false,
          error: {
            code: "RESIDENT_RESOURCE_NOT_FOUND",
            message: "The requested resident resource could not be found."
          }
        });
        return;
      }

      // Residents may access only their own verified records.
      if (
        actor.roles.includes("resident") &&
        actor.residentId === resourceResidentId
      ) {
        next();
        return;
      }

      // Explicit cross-resident access for platform administration.
      if (
        actor.roles.includes("platform_admin") &&
        hasPermission(actor, "resident:access:any")
      ) {
        next();
        return;
      }

      // Explicit oversight access. Service-level audit is required.
      if (
        actor.roles.includes("oversight") &&
        hasPermission(actor, "oversight:resident:read:any")
      ) {
        next();
        return;
      }

      sendForbidden(
        res,
        "RESIDENT_ACCESS_DENIED",
        "Access to this resident resource is denied."
      );
    } catch (error) {
      next(error);
    }
  };
}
