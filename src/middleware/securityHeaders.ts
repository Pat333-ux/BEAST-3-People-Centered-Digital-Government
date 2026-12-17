
/**
 * BEAST 3.0 — People-Centered Digital Government
 *
 * HTTP security headers middleware.
 *
 * Provides additional browser security protections.
 * This middleware supplements, rather than replaces, Helmet.
 */

import type {
  Request,
  Response,
  NextFunction
} from "express";

/**
 * Applies additional security headers to HTTP responses.
 *
 * Content Security Policy should be configured according
 * to the actual frontend and deployment architecture.
 */
export function securityHeaders(
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  // Prevent browsers from interpreting files as a different MIME type.
  res.setHeader("X-Content-Type-Options", "nosniff");

  // Reduce the amount of referrer information shared with other sites.
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");

  // Prevent the application from being embedded in external frames.
  res.setHeader("X-Frame-Options", "DENY");

  // Restrict browser access to sensitive device capabilities.
  res.setHeader(
    "Permissions-Policy",
    [
      "camera=()",
      "microphone=()",
      "geolocation=()",
      "payment=()",
      "usb=()"
    ].join(", ")
  );

  // Disable legacy browser cross-domain policy mechanisms.
  res.setHeader("X-Permitted-Cross-Domain-Policies", "none");

  // Prevent browsers from caching potentially sensitive API responses.
  res.setHeader("Cache-Control", "no-store");

  // Prevent legacy browser cross-site scripting filters from changing content.
  res.setHeader("X-XSS-Protection", "0");

  // Require secure transport in production.
  // Enable only when HTTPS is correctly configured.
  if (process.env.NODE_ENV === "production") {
    res.setHeader(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains"
    );
  }

  next();
}
