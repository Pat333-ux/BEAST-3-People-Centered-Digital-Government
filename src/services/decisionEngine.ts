
/**
 * BEAST SYSTEM 3.0
 * People-Centered Digital Government
 *
 * File: src/services/decisionEngine.ts
 *
 * Purpose:
 * Provides a deterministic, rights-centered decision evaluation
 * engine for authorized government operations.
 *
 * Core safeguards:
 * - No unchecked government authority.
 * - No automated adverse decisions affecting residents.
 * - Human authorization for consequential actions.
 * - Separation of authority and responsibility.
 * - Transparent decision explanations.
 * - Resident appeal protections.
 * - Complete decision audit records.
 */

export type DecisionImpact =
  | "routine"
  | "administrative"
  | "financial"
  | "eligibility"
  | "legal"
  | "public_safety"
  | "rights_affecting";

export type DecisionStatus =
  | "approved"
  | "denied"
  | "pending_human_review";

export interface GovernmentActor {
  actorId: string;
  role: string;
  department: string;
  authorizedActions: string[];
  active: boolean;
}

export interface DecisionRequest {
  requestId: string;
  action: string;
  description: string;
  impact: DecisionImpact;
  requestedBy: GovernmentActor;
  authorityReference: string;
  policyReference: string;
  residentAffected?: boolean;
  requiresHumanAuthorization?: boolean;
  humanApproval?: {
    approved: boolean;
    approverId: string;
    approverRole: string;
    justification: string;
  };
  submittedAt?: string;
}

export interface DecisionEvaluation {
  decisionId: string;
  requestId: string;
  status: DecisionStatus;
  approved: boolean;
  requiresHumanReview: boolean;
  reasons: string[];
  safeguards: string[];
  evaluatedAt: string;
  evaluatedBy: string;
}

export interface DecisionAuditRecord {
  eventId: string;
  decisionId: string;
  requestId: string;
  actorId: string;
  action: string;
  status: DecisionStatus;
  reasons: string[];
  timestamp: string;
}

const CONSEQUENTIONAL_IMPACTS: DecisionImpact[] = [
  "financial",
  "eligibility",
  "legal",
  "public_safety",
  "rights_affecting"
];

const VALID_IMPACTS: DecisionImpact[] = [
  "routine",
  "administrative",
  ...CONSEQUENTIONAL_IMPACTS
];

const ENGINE_ID = "BEAST-3-DECISION-ENGINE";

export class DecisionEngine {

  /**
   * Evaluates a government decision request.
   *
   * The engine evaluates authority, policy references,
   * impact classification, and required human authorization.
   *
   * It does not independently exercise legislative,
   * judicial, or executive powers.
   */
  public evaluate(
    request: DecisionRequest
  ): DecisionEvaluation {

    const reasons: string[] = [];
    const safeguards: string[] = [];

    const decisionId = this.createDecisionId(
      request.requestId
    );

    const evaluatedAt = new Date().toISOString();

    // 1. Validate request identity.

    if (
      !request.requestId ||
      !request.action ||
      !request.description
    ) {
      reasons.push(
        "Decision request is missing required identifying information."
      );
    }

    // 2. Validate requesting government actor.

    if (!request.requestedBy?.actorId) {
      reasons.push(
        "A verified requesting actor is required."
      );
    } else if (!request.requestedBy.active) {
      reasons.push(
        "Inactive government actors cannot initiate authorized decisions."
      );
    }

    // 3. Validate delegated authority.

    if (!request.authorityReference?.trim()) {
      reasons.push(
        "A documented legal or administrative authority reference is required."
      );
    }

    if (!request.policyReference?.trim()) {
      reasons.push(
        "A governing policy reference is required."
      );
    }

    // 4. Validate the decision classification.

    if (!VALID_IMPACTS.includes(request.impact)) {
      reasons.push(
        "The requested decision has an invalid impact classification."
      );
    }

    // 5. Verify the actor's assigned permissions.

    if (
      request.requestedBy?.authorizedActions &&
      !request.requestedBy.authorizedActions.includes(
        request.action
      )
    ) {
      reasons.push(
        "The requesting actor does not possess the required delegated permission."
      );
    }

    // 6. Identify decisions requiring human authorization.

    const consequential =
      CONSEQUENTIONAL_IMPACTS.includes(request.impact);

    const requiresHumanReview =
      consequential ||
      request.requiresHumanAuthorization === true;

    if (requiresHumanReview) {
      safeguards.push(
        "Independent human authorization is required."
      );

      safeguards.push(
        "Automated approval of consequential decisions is prohibited."
      );

      safeguards.push(
        "The affected resident must retain applicable review and appeal rights."
      );
    }

    // 7. Verify human authorization where required.

    if (requiresHumanReview) {

      const approval = request.humanApproval;

      if (!approval) {
        reasons.push(
          "Human authorization has not been supplied."
        );
      } else {

        if (!approval.approved) {
          reasons.push(
            "The designated human reviewer did not approve the request."
          );
        }

        if (!approval.approverId?.trim()) {
          reasons.push(
            "The identity of the human approver is missing."
          );
        }

        if (!approval.approverRole?.trim()) {
          reasons.push(
            "The authority of the human approver must be documented."
          );
        }

        if (!approval.justification?.trim()) {
          reasons.push(
            "A written human authorization justification is required."
          );
        }

        if (
          approval.approverId ===
          request.requestedBy?.actorId
        ) {
          reasons.push(
            "The requesting actor cannot independently authorize their own consequential decision."
          );
        }
      }
    }

    // 8. Establish resident protections.

    if (request.residentAffected) {
      safeguards.push(
        "Resident privacy and data minimization requirements apply."
      );

      safeguards.push(
        "A documented explanation of the decision must be available."
      );

      safeguards.push(
        "Applicable notice, reconsideration, and appeal procedures must remain accessible."
      );
    }

    // 9. Determine final evaluation status.

    let status: DecisionStatus;

    if (reasons.length > 0) {

      status = "denied";

    } else if (requiresHumanReview) {

      status = "approved";

    } else {

      status = "approved";

      safeguards.push(
        "Decision is limited to the requesting actor's documented authority."
      );
    }

    // 10. Return the evaluation record.

    return {
      decisionId,
      requestId: request.requestId,
      status,
      approved: status === "approved",
      requiresHumanReview,
      reasons,
      safeguards,
      evaluatedAt,
      evaluatedBy: ENGINE_ID
    };
  }

  /**
   * Creates a separate audit record for an evaluation.
   *
   * Persistence and cryptographic signing are handled
   * by the audit infrastructure.
   */
  public createAuditRecord(
    request: DecisionRequest,
    evaluation: DecisionEvaluation
  ): DecisionAuditRecord {

    return {
      eventId: this.createEventId(),
      decisionId: evaluation.decisionId,
      requestId: request.requestId,
      actorId: request.requestedBy.actorId,
      action: request.action,
      status: evaluation.status,
      reasons: [...evaluation.reasons],
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Determines whether a decision may proceed to
   * the next authorized workflow stage.
   *
   * This does not execute the government action itself.
   */
  public mayProceed(
    evaluation: DecisionEvaluation
  ): boolean {

    return (
      evaluation.status === "approved" &&
      evaluation.approved === true &&
      evaluation.reasons.length === 0
    );
  }

  /**
   * Generates a decision identifier.
   */
  private createDecisionId(
    requestId: string
  ): string {

    return `BEAST-DEC-${requestId}`;
  }

  /**
   * Generates an audit event identifier.
   */
  private createEventId(): string {

    return `BEAST-EVENT-${crypto.randomUUID()}`;
  }
}

export default DecisionEngine;
