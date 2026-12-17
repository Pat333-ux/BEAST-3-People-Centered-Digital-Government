
/**
 * BEAST SYSTEM 3.0
 * People-Centered Digital Government
 *
 * File: src/services/constitutionEngine.ts
 *
 * Purpose:
 * Establishes constitutional governance safeguards,
 * separation of powers, resident protections,
 * and government accountability requirements.
 *
 * IMPORTANT:
 * This engine is an administrative governance control.
 * It does not replace the United States Constitution,
 * Indiana Constitution, applicable statutes, court orders,
 * or legally established governmental authority.
 */

export type GovernmentBranch =
  | "executive"
  | "legislative"
  | "judicial"
  | "independent";

export type ConstitutionalPrinciple =
  | "separation_of_powers"
  | "due_process"
  | "equal_protection"
  | "privacy"
  | "transparency"
  | "accountability"
  | "public_participation"
  | "access_to_services"
  | "right_to_appeal"
  | "limited_government";

export type GovernanceAction =
  | "administrative"
  | "legislative"
  | "judicial"
  | "enforcement"
  | "benefit_determination"
  | "resident_data_access"
  | "public_resource_allocation";

export interface GovernanceActor {
  actorId: string;
  title: string;
  department: string;
  branch: GovernmentBranch;
  authorizedActions: GovernanceAction[];
  active: boolean;
}

export interface ConstitutionalRequest {
  requestId: string;
  action: GovernanceAction;
  description: string;
  actor: GovernanceActor;

  authorityReference: string;

  affectedResidents?: boolean;

  involvesAdverseAction?: boolean;

  providesNotice?: boolean;

  providesOpportunityToRespond?: boolean;

  providesAppealProcess?: boolean;

  involvesResidentData?: boolean;

  hasPrivacyAuthorization?: boolean;

  hasPublicAccountabilityRecord?: boolean;

  hasIndependentReview?: boolean;
}

export interface ConstitutionalEvaluation {
  evaluationId: string;
  requestId: string;

  compliant: boolean;

  status:
    | "approved_for_workflow"
    | "rejected"
    | "requires_review";

  principlesEvaluated: ConstitutionalPrinciple[];

  violations: string[];

  safeguards: string[];

  evaluatedAt: string;
}

export interface GovernanceRule {
  principle: ConstitutionalPrinciple;
  description: string;
  mandatory: boolean;
}

const GOVERNANCE_RULES: GovernanceRule[] = [

  {
    principle: "separation_of_powers",
    description:
      "Government actors must operate within their legally assigned authority.",
    mandatory: true
  },

  {
    principle: "due_process",
    description:
      "Applicable procedural protections must be respected before adverse government action.",
    mandatory: true
  },

  {
    principle: "equal_protection",
    description:
      "Government services and decisions must comply with applicable nondiscrimination and equal protection requirements.",
    mandatory: true
  },

  {
    principle: "privacy",
    description:
      "Resident information must receive appropriate privacy and security protections.",
    mandatory: true
  },

  {
    principle: "transparency",
    description:
      "Government decisions must maintain appropriate explanations and records.",
    mandatory: true
  },

  {
    principle: "accountability",
    description:
      "Government actions must be attributable to authorized actors.",
    mandatory: true
  },

  {
    principle: "public_participation",
    description:
      "Applicable public participation requirements must be respected.",
    mandatory: true
  },

  {
    principle: "access_to_services",
    description:
      "Administrative systems should support accessible and equitable resident services.",
    mandatory: true
  },

  {
    principle: "right_to_appeal",
    description:
      "Applicable administrative and judicial review rights must remain available.",
    mandatory: true
  },

  {
    principle: "limited_government",
    description:
      "Government authority must remain within legally established boundaries.",
    mandatory: true
  }
];

export class ConstitutionEngine {

  /**
   * Evaluates a proposed government action against
   * BEAST 3.0 governance safeguards.
   */
  public evaluate(
    request: ConstitutionalRequest
  ): ConstitutionalEvaluation {

    const violations: string[] = [];
    const safeguards: string[] = [];

    const evaluationId =
      `BEAST-CONSTITUTION-${request.requestId}`;

    const principlesEvaluated =
      GOVERNANCE_RULES.map(rule => rule.principle);

    // 1. Validate request information.

    if (
      !request.requestId ||
      !request.description ||
      !request.authorityReference?.trim()
    ) {
      violations.push(
        "Request information or documented authority is incomplete."
      );
    }

    // 2. Validate government actor.

    if (!request.actor?.actorId) {

      violations.push(
        "An identified government actor is required."
      );

    } else {

      if (!request.actor.active) {
        violations.push(
          "Inactive government actors cannot initiate government actions."
        );
      }

      if (
        !request.actor.authorizedActions?.includes(
          request.action
        )
      ) {
        violations.push(
          "The government actor lacks the required assigned action permission."
        );
      }
    }

    // 3. Evaluate separation of powers.

    if (request.actor) {

      const branchRestrictions: Partial<
        Record<GovernanceAction, GovernmentBranch[]>
      > = {

        legislative: ["legislative"],

        judicial: ["judicial"],

        enforcement: ["executive"],

        administrative: ["executive"],

        benefit_determination: ["executive"],

        resident_data_access: [
          "executive",
          "independent"
        ],

        public_resource_allocation: [
          "executive",
          "legislative"
        ]
      };

      const permittedBranches =
        branchRestrictions[request.action];

      if (
        permittedBranches &&
        !permittedBranches.includes(request.actor.branch)
      ) {

        violations.push(
          "The requested action appears inconsistent with the actor's assigned government branch."
        );
      }
    }

    safeguards.push(
      "Legislative, executive, and judicial responsibilities must remain institutionally distinct."
    );

    safeguards.push(
      "No administrative system may independently exercise judicial authority."
    );

    // 4. Evaluate due process.

    if (request.involvesAdverseAction) {

      if (!request.providesNotice) {
        violations.push(
          "Required notice safeguards have not been demonstrated."
        );
      }

      if (!request.providesOpportunityToRespond) {
        violations.push(
          "Applicable opportunity-to-respond safeguards have not been demonstrated."
        );
      }

      if (!request.providesAppealProcess) {
        violations.push(
          "Applicable administrative or judicial review procedures have not been demonstrated."
        );
      }

      safeguards.push(
        "Adverse decisions must follow applicable notice, hearing, and review requirements."
      );
    }

    // 5. Evaluate resident privacy.

    if (request.involvesResidentData) {

      if (!request.hasPrivacyAuthorization) {

        violations.push(
          "Resident information access lacks documented authorization."
        );

      }

      safeguards.push(
        "Resident information must be accessed only for authorized purposes."
      );

      safeguards.push(
        "Data minimization, access restrictions, and audit logging must be enforced."
      );
    }

    // 6. Evaluate public accountability.

    if (!request.hasPublicAccountabilityRecord) {

      safeguards.push(
        "An appropriate accountability record should be established before execution."
      );

    }

    // 7. Require additional review where necessary.

    if (
      request.involvesAdverseAction &&
      !request.hasIndependentReview
    ) {

      safeguards.push(
        "Independent review should be considered before consequential action."
      );

    }

    // 8. Establish resident protections.

    if (request.affectedResidents) {

      safeguards.push(
        "Resident rights and applicable statutory protections must be preserved."
      );

      safeguards.push(
        "Residents must have access to appropriate complaint and reconsideration channels."
      );

      safeguards.push(
        "Automated systems must not replace legally required human judgment."
      );
    }

    // 9. Determine evaluation outcome.

    let status:
      ConstitutionalEvaluation["status"];

    if (violations.length > 0) {

      status = "rejected";

    } else if (
      request.involvesAdverseAction ||
      request.involvesResidentData ||
      !request.hasPublicAccountabilityRecord
    ) {

      status = "requires_review";

    } else {

      status = "approved_for_workflow";

    }

    return {

      evaluationId,

      requestId: request.requestId,

      compliant: violations.length === 0,

      status,

      principlesEvaluated,

      violations,

      safeguards,

      evaluatedAt: new Date().toISOString()

    };
  }

  /**
   * Returns the governance principles used by the engine.
   */
  public getGovernanceRules(): GovernanceRule[] {

    return GOVERNANCE_RULES.map(rule => ({
      ...rule
    }));

  }

  /**
   * Checks whether an evaluation can advance
   * to the next administrative workflow.
   */
  public canProceed(
    evaluation: ConstitutionalEvaluation
  ): boolean {

    return (
      evaluation.status === "approved_for_workflow" &&
      evaluation.compliant &&
      evaluation.violations.length === 0
    );
  }

  /**
   * Returns the safeguards associated with
   * a particular constitutional principle.
   */
  public getPrinciple(
    principle: ConstitutionalPrinciple
  ): GovernanceRule | undefined {

    const rule = GOVERNANCE_RULES.find(
      item => item.principle === principle
    );

    return rule ? { ...rule } : undefined;
  }
}

export default ConstitutionEngine;
