
import type { Request, Response, NextFunction } from "express";

import { governanceService } from "../services/governanceService.js";

type ObjectBody = Record<string, unknown>;

function getString(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${fieldName} must be a non-empty string.`);
  }

  return value.trim();
}

function getOptionalString(
  value: unknown,
  fieldName: string,
): string | undefined {
  if (value === undefined || value === null || value === "") {
    return undefined;
  }

  return getString(value, fieldName);
}

function getObjectBody(body: unknown): ObjectBody {
  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body)
  ) {
    throw new Error("Request body must be a valid object.");
  }

  return body as ObjectBody;
}

function getOptionalObject(
  value: unknown,
  fieldName: string,
): ObjectBody | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (
    typeof value !== "object" ||
    Array.isArray(value)
  ) {
    throw new Error(`${fieldName} must be a valid object.`);
  }

  return value as ObjectBody;
}

function parsePagination(query: Request["query"]): {
  limit: number;
  offset: number;
} {
  const rawLimit = query.limit ?? "100";
  const rawOffset = query.offset ?? "0";

  if (
    typeof rawLimit !== "string" &&
    typeof rawLimit !== "number"
  ) {
    throw new Error("Limit must be a valid number.");
  }

  if (
    typeof rawOffset !== "string" &&
    typeof rawOffset !== "number"
  ) {
    throw new Error("Offset must be a valid number.");
  }

  const limit = Number(rawLimit);
  const offset = Number(rawOffset);

  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new Error("Limit must be an integer between 1 and 100.");
  }

  if (!Number.isInteger(offset) || offset < 0) {
    throw new Error("Offset must be a non-negative integer.");
  }

  return { limit, offset };
}

function handleControllerError(
  error: unknown,
  next: NextFunction,
): void {
  if (error instanceof Error) {
    next(error);
    return;
  }

  next(
    new Error(
      "An unexpected governance operation error occurred.",
    ),
  );
}

export const governanceController = {
  /**
   * Submits a governance proposal.
   */
  createDecision(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const body = getObjectBody(req.body);

      const decision = governanceService.createDecision({
        title: getString(body.title, "Title"),
        description: getString(body.description, "Description"),
        submittedBy: getString(
          body.submittedBy,
          "Submitting actor",
        ),
        category: getString(body.category, "Category"),
        supportingInformation: getOptionalObject(
          body.supportingInformation,
          "Supporting information",
        ),
      });

      res.status(201).json({
        success: true,
        message: "Governance proposal submitted successfully.",
        data: decision,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Retrieves an individual governance decision.
   */
  getDecision(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const decisionId = getString(
        req.params.decisionId,
        "Decision ID",
      );

      const decision = governanceService.getDecision(decisionId);

      if (!decision) {
        res.status(404).json({
          success: false,
          error: "Governance decision not found.",
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: decision,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Lists governance decisions with pagination and optional filters.
   */
  listDecisions(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const pagination = parsePagination(req.query);

      const status = getOptionalString(
        req.query.status,
        "Decision status",
      );

      const submittedBy = getOptionalString(
        req.query.submittedBy,
        "Submitting actor",
      );

      const decisions = governanceService.listDecisions({
        ...pagination,
        status: status as never,
        submittedBy,
      });

      res.status(200).json({
        success: true,
        data: decisions,
        pagination,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Updates a governance decision's workflow status.
   */
  updateDecisionStatus(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const decisionId = getString(
        req.params.decisionId,
        "Decision ID",
      );

      const body = getObjectBody(req.body);
      const status = getString(
        body.status,
        "Decision status",
      );

      const updated = governanceService.updateDecisionStatus(
        decisionId,
        status as never,
      );

      res.status(200).json({
        success: true,
        message: "Governance decision status updated.",
        data: updated,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Records a governance review.
   */
  createReview(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const body = getObjectBody(req.body);

      const review = governanceService.createReview({
        decisionId: getString(
          body.decisionId,
          "Decision ID",
        ),
        reviewerId: getString(
          body.reviewerId,
          "Reviewer ID",
        ),
        findings: getString(
          body.findings,
          "Review findings",
        ),
        recommendation: getString(
          body.recommendation,
          "Review recommendation",
        ),
      });

      res.status(201).json({
        success: true,
        message: "Governance review recorded.",
        data: review,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Retrieves reviews associated with a governance decision.
   */
  getReviews(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const decisionId = getString(
        req.params.decisionId,
        "Decision ID",
      );

      const decision = governanceService.getDecision(decisionId);

      if (!decision) {
        res.status(404).json({
          success: false,
          error: "Governance decision not found.",
        });
        return;
      }

      const reviews =
        governanceService.getReviewsForDecision(decisionId);

      res.status(200).json({
        success: true,
        data: reviews,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Files an appeal against a governance decision.
   */
  createAppeal(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const body = getObjectBody(req.body);

      const appeal = governanceService.createAppeal({
        decisionId: getString(
          body.decisionId,
          "Decision ID",
        ),
        appellantId: getString(
          body.appellantId,
          "Appellant ID",
        ),
        grounds: getString(
          body.grounds,
          "Appeal grounds",
        ),
        requestedOutcome: getString(
          body.requestedOutcome,
          "Requested outcome",
        ),
      });

      res.status(201).json({
        success: true,
        message: "Governance appeal submitted.",
        data: appeal,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Retrieves appeals associated with a governance decision.
   */
  getAppeals(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const decisionId = getString(
        req.params.decisionId,
        "Decision ID",
      );

      const decision = governanceService.getDecision(decisionId);

      if (!decision) {
        res.status(404).json({
          success: false,
          error: "Governance decision not found.",
        });
        return;
      }

      const appeals =
        governanceService.getAppealsForDecision(decisionId);

      res.status(200).json({
        success: true,
        data: appeals,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Records a conflict-of-interest disclosure.
   */
  createConflictDisclosure(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const body = getObjectBody(req.body);

      const disclosure =
        governanceService.recordConflictDisclosure(
          body as never,
        );

      res.status(201).json({
        success: true,
        message: "Conflict-of-interest disclosure recorded.",
        data: disclosure,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Retrieves conflict disclosures for a specific actor.
   */
  getConflictDisclosures(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const actorId = getString(
        req.params.actorId,
        "Actor ID",
      );

      const disclosures =
        governanceService.getConflictDisclosures(actorId);

      res.status(200).json({
        success: true,
        data: disclosures,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Returns governance workflow statistics.
   */
  getStatistics(
    _req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const statistics =
        governanceService.getGovernanceStatistics();

      res.status(200).json({
        success: true,
        data: statistics,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },
};
