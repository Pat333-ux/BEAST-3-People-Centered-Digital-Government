
import type { Request, Response, NextFunction } from "express";

import { governanceService } from "../services/governanceService.js";

function getString(value: unknown, fieldName: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${fieldName} must be a non-empty string.`);
  }

  return value.trim();
}

function getObjectBody(body: unknown): Record<string, unknown> {
  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body)
  ) {
    throw new Error("Request body must be a valid object.");
  }

  return body as Record<string, unknown>;
}

function parsePagination(query: Request["query"]): {
  limit: number;
  offset: number;
} {
  const limit = Number(query.limit ?? 100);
  const offset = Number(query.offset ?? 0);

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

  next(new Error("An unexpected governance operation error occurred."));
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
        submittedBy: getString(body.submittedBy, "Submitting actor"),
        category: getString(body.category, "Category"),
        supportingInformation:
          typeof body.supportingInformation === "object" &&
          body.supportingInformation !== null &&
          !Array.isArray(body.supportingInformation)
            ? body.supportingInformation as Record<string, unknown>
            : undefined,
      });

      res.status(201).json({
        success: true,
        data: decision,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Retrieves a governance decision.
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
   * Lists governance decisions.
   */
  listDecisions(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const pagination = parsePagination(req.query);

      const status =
        typeof req.query.status === "string"
          ? req.query.status
          : undefined;

      const submittedBy =
        typeof req.query.submittedBy === "string"
          ? req.query.submittedBy
          : undefined;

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
   * Updates a decision's workflow status.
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
      const status = getString(body.status, "Decision status");

      const updated = governanceService.updateDecisionStatus(
        decisionId,
        status as never,
      );

      res.status(200).json({
        success: true,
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
        decisionId: getString(body.decisionId, "Decision ID"),
        reviewerId: getString(body.reviewerId, "Reviewer ID"),
        findings: getString(body.findings, "Review findings"),
        recommendation: getString(
          body.recommendation,
          "Review recommendation",
        ),
      });

      res.status(201).json({
        success: true,
        data: review,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Retrieves reviews associated with a decision.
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

      if (!governanceService.getDecision(decisionId)) {
        res.status(404).json({
          success: false,
          error: "Governance decision not found.",
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: governanceService.getReviewsForDecision(decisionId),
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
        decisionId: getString(body.decisionId, "Decision ID"),
        appellantId: getString(body.appellantId, "Appellant ID"),
        grounds: getString(body.grounds, "Appeal grounds"),
        requestedOutcome: getString(
          body.requestedOutcome,
          "Requested outcome",
        ),
      });

      res.status(201).json({
        success: true,
        data: appeal,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Retrieves appeals associated with a decision.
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

      if (!governanceService.getDecision(decisionId)) {
        res.status(404).json({
          success: false,
          error: "Governance decision not found.",
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: governanceService.getAppealsForDecision(decisionId),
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

      const disclosure = governanceService.recordConflictDisclosure(
        body as never,
      );

      res.status(201).json({
        success: true,
        data: disclosure,
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Retrieves conflict disclosures for an actor.
   */
  getConflictDisclosures(
    req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      const actorId = getString(req.params.actorId, "Actor ID");

      res.status(200).json({
        success: true,
        data: governanceService.getConflictDisclosures(actorId),
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },

  /**
   * Returns governance workflow counts.
   */
  getStatistics(
    _req: Request,
    res: Response,
    next: NextFunction,
  ): void {
    try {
      res.status(200).json({
        success: true,
        data: governanceService.getGovernanceStatistics(),
      });
    } catch (error) {
      handleControllerError(error, next);
    }
  },
};
