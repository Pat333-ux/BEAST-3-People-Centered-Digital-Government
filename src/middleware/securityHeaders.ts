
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

const IS_PRODUCTION = process.env.NODE_ENV === "production";

/**
 * Applies additional security headers to HTTP responses.
 *
 * Content Security Policy and cross-origin policies should
 * be configured according to the actual frontend architecture.
 *
 * Helmet should remain enabled as the primary security-header layer.
 */
export function securityHeaders(
  _req: Request,
  res: Response,
  next: NextFunction
): void {
  // Prevent MIME-type sniffing.
  res.setHeader("X-Content-Type-Options", "nosniff");

  // Limit referrer information shared with other origins.
  res.setHeader(
    "Referrer-Policy",
    "strict-origin-when-cross-origin"
  );

  // Prevent external sites from embedding BEAST pages.
  res.setHeader("X-Frame-Options", "DENY");

  // Restrict access to browser device capabilities.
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

  // Disable legacy cross-domain policy mechanisms.
  res.setHeader(
    "X-Permitted-Cross-Domain-Policies",
    "none"
  );

  // Prevent sensitive API responses from being cached.
  res.setHeader(
    "Cache-Control",
    "no-store, no-cache, must-revalidate, private"
  );

  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");

  // Disable obsolete browser XSS filtering.
  // Modern protection should use output encoding and CSP.
  res.setHeader("X-XSS-Protection", "0");

  // Enforce HTTPS in production deployments.
  // Only enable when HTTPS is correctly configured.
  if (IS_PRODUCTION) {
    res.setHeader(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains"
    );
  }

  next();
}
