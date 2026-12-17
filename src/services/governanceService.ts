
import { randomUUID } from "node:crypto";

import type {
  GovernanceDecision,
  GovernanceReview,
  GovernanceAppeal,
  ConflictOfInterestDisclosure,
} from "../types/governance.js";

export interface GovernanceQuery {
  status?: GovernanceDecision["status"];
  submittedBy?: string;
  limit?: number;
  offset?: number;
}

export interface CreateGovernanceDecisionInput {
  title: string;
  description: string;
  submittedBy: string;
  category: string;
  supportingInformation?: Record<string, unknown>;
}

export interface CreateGovernanceReviewInput {
  decisionId: string;
  reviewerId: string;
  findings: string;
  recommendation: string;
}

export interface CreateGovernanceAppealInput {
  decisionId: string;
  appellantId: string;
  grounds: string;
  requestedOutcome: string;
}

export class GovernanceService {
  private readonly decisions = new Map<string, GovernanceDecision>();
  private readonly reviews = new Map<string, GovernanceReview>();
  private readonly appeals = new Map<string, GovernanceAppeal>();
  private readonly disclosures = new Map<
    string,
    ConflictOfInterestDisclosure
  >();

  /**
   * Creates a governance decision record.
   * Creation does not mean the proposal has been approved.
   */
  public createDecision(
    input: CreateGovernanceDecisionInput,
  ): GovernanceDecision {
    if (!input.title.trim() || !input.description.trim()) {
      throw new Error("A decision requires a title and description.");
    }

    if (!input.submittedBy.trim()) {
      throw new Error("A decision must identify its submitting actor.");
    }

    const now = new Date().toISOString();

    const decision = {
      id: randomUUID(),
      title: input.title.trim(),
      description: input.description.trim(),
      submittedBy: input.submittedBy,
      category: input.category,
      supportingInformation: input.supportingInformation
        ? structuredClone(input.supportingInformation)
        : undefined,
      status: "proposed",
      createdAt: now,
      updatedAt: now,
    } as GovernanceDecision;

    this.decisions.set(decision.id, decision);

    return structuredClone(decision);
  }

  /**
   * Retrieves a governance decision.
   */
  public getDecision(
    decisionId: string,
  ): GovernanceDecision | undefined {
    const decision = this.decisions.get(decisionId);

    return decision ? structuredClone(decision) : undefined;
  }

  /**
   * Lists governance decisions with optional filtering.
   */
  public listDecisions(
    options: GovernanceQuery = {},
  ): GovernanceDecision[] {
    const offset = Math.max(0, options.offset ?? 0);
    const limit = Math.max(1, options.limit ?? 100);

    let results = Array.from(this.decisions.values());

    if (options.status) {
      results = results.filter(
        (decision) => decision.status === options.status,
      );
    }

    if (options.submittedBy) {
      results = results.filter(
        (decision) => decision.submittedBy === options.submittedBy,
      );
    }

    return structuredClone(results.slice(offset, offset + limit));
  }

  /**
   * Changes a decision's workflow status.
   * Authorization and legal approval rules must be enforced by
   * the API/controller layer before this method is called.
   */
  public updateDecisionStatus(
    decisionId: string,
    status: GovernanceDecision["status"],
  ): GovernanceDecision {
    const decision = this.decisions.get(decisionId);

    if (!decision) {
      throw new Error("Governance decision not found.");
    }

    const updated = {
      ...decision,
      status,
      updatedAt: new Date().toISOString(),
    };

    this.decisions.set(decisionId, updated);

    return structuredClone(updated);
  }

  /**
   * Records an independent or assigned review.
   */
  public createReview(
    input: CreateGovernanceReviewInput,
  ): GovernanceReview {
    const decision = this.decisions.get(input.decisionId);

    if (!decision) {
      throw new Error("Cannot review a decision that does not exist.");
    }

    if (!input.reviewerId.trim()) {
      throw new Error("A review must identify its reviewer.");
    }

    if (input.reviewerId === decision.submittedBy) {
      throw new Error(
        "The submitting actor cannot serve as the sole reviewer of the same decision.",
      );
    }

    if (!input.findings.trim() || !input.recommendation.trim()) {
      throw new Error("A review requires findings and a recommendation.");
    }

    const review = {
      id: randomUUID(),
      decisionId: input.decisionId,
      reviewerId: input.reviewerId,
      findings: input.findings,
      recommendation: input.recommendation,
      createdAt: new Date().toISOString(),
    } as GovernanceReview;

    this.reviews.set(review.id, review);

    return structuredClone(review);
  }

  /**
   * Retrieves reviews associated with a decision.
   */
  public getReviewsForDecision(
    decisionId: string,
  ): GovernanceReview[] {
    const results = Array.from(this.reviews.values()).filter(
      (review) => review.decisionId === decisionId,
    );

    return structuredClone(results);
  }

  /**
   * Creates an appeal record.
   * Filing an appeal does not automatically change the decision.
   */
  public createAppeal(
    input: CreateGovernanceAppealInput,
  ): GovernanceAppeal {
    if (!this.decisions.has(input.decisionId)) {
      throw new Error("Cannot appeal a decision that does not exist.");
    }

    if (!input.appellantId.trim()) {
      throw new Error("An appeal must identify the appellant.");
    }

    if (!input.grounds.trim() || !input.requestedOutcome.trim()) {
      throw new Error("An appeal requires grounds and a requested outcome.");
    }

    const appeal = {
      id: randomUUID(),
      decisionId: input.decisionId,
      appellantId: input.appellantId,
      grounds: input.grounds,
      requestedOutcome: input.requestedOutcome,
      status: "submitted",
      createdAt: new Date().toISOString(),
    } as GovernanceAppeal;

    this.appeals.set(appeal.id, appeal);

    return structuredClone(appeal);
  }

  /**
   * Retrieves appeals associated with a decision.
   */
  public getAppealsForDecision(
    decisionId: string,
  ): GovernanceAppeal[] {
    const results = Array.from(this.appeals.values()).filter(
      (appeal) => appeal.decisionId === decisionId,
    );

    return structuredClone(results);
  }

  /**
   * Records a conflict-of-interest disclosure.
   */
  public recordConflictDisclosure(
    disclosure: ConflictOfInterestDisclosure,
  ): ConflictOfInterestDisclosure {
    if (!disclosure.id?.trim()) {
      throw new Error("A conflict disclosure must have an ID.");
    }

    if (this.disclosures.has(disclosure.id)) {
      throw new Error("This conflict disclosure already exists.");
    }

    const stored = structuredClone(disclosure);
    this.disclosures.set(stored.id, stored);

    return structuredClone(stored);
  }

  /**
   * Retrieves conflict disclosures for a governance actor.
   */
  public getConflictDisclosures(
    actorId: string,
  ): ConflictOfInterestDisclosure[] {
    const results = Array.from(this.disclosures.values()).filter(
      (disclosure) => disclosure.actorId === actorId,
    );

    return structuredClone(results);
  }

  /**
   * Returns governance workflow counts.
   */
  public getGovernanceStatistics(): {
    decisions: number;
    reviews: number;
    appeals: number;
    conflictDisclosures: number;
  } {
    return {
      decisions: this.decisions.size,
      reviews: this.reviews.size,
      appeals: this.appeals.size,
      conflictDisclosures: this.disclosures.size,
    };
  }

  /**
   * Development and testing reset.
   */
  public clearForTesting(): void {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "Governance records cannot be cleared in production.",
      );
    }

    this.decisions.clear();
    this.reviews.clear();
    this.appeals.clear();
    this.disclosures.clear();
  }
}

export const governanceService = new GovernanceService();
