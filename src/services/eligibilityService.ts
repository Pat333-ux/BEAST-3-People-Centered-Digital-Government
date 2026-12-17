
import { randomUUID } from "node:crypto";

export type EligibilityStatus =
  | "eligible"
  | "potentially_eligible"
  | "ineligible"
  | "pending_review"
  | "incomplete";

export type EligibilityReviewStatus =
  | "submitted"
  | "under_review"
  | "approved"
  | "denied"
  | "returned_for_information";

export interface HouseholdMember {
  memberId: string;
  age?: number;
  relationship?: string;
  income?: number;
  isDependent?: boolean;
}

export interface HouseholdEligibilityProfile {
  householdId: string;
  residentId: string;
  householdSize: number;
  members: HouseholdMember[];
  monthlyHouseholdIncome?: number;
  monthlyHousingCost?: number;
  monthlyUtilityCost?: number;
  state: string;
  county?: string;
  postalCode?: string;
  profileUpdatedAt: string;
}

export interface EligibilityProgram {
  programId: string;
  programName: string;
  jurisdiction: string;
  description: string;
  requiredDocuments: string[];
  active: boolean;
  rulesVersion: string;
  effectiveDate: string;
  expirationDate?: string;
}

export interface EligibilityRuleResult {
  ruleId: string;
  description: string;
  passed: boolean | null;
  explanation: string;
  sourceReference: string;
}

export interface EligibilityAssessment {
  assessmentId: string;
  residentId: string;
  householdId: string;
  programId: string;
  status: EligibilityStatus;
  ruleResults: EligibilityRuleResult[];
  missingDocuments: string[];
  explanation: string;
  rulesVersion: string;
  assessedAt: string;
  requiresHumanReview: boolean;
}

export interface EligibilityReview {
  reviewId: string;
  assessmentId: string;
  reviewerId?: string;
  status: EligibilityReviewStatus;
  decisionReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface EligibilityActor {
  actorId: string;
  permissions: string[];
}

export interface EligibilityAuditEvent {
  id: string;
  actorId: string;
  action: string;
  assessmentId: string;
  timestamp: string;
  details: Record<string, unknown>;
}

export interface EligibilityRepository {
  getHouseholdProfile(
    householdId: string
  ): Promise<HouseholdEligibilityProfile | null>;

  getProgram(
    programId: string
  ): Promise<EligibilityProgram | null>;

  getExistingAssessment(
    residentId: string,
    programId: string,
    rulesVersion: string
  ): Promise<EligibilityAssessment | null>;

  createAssessment(
    assessment: EligibilityAssessment
  ): Promise<EligibilityAssessment>;

  getAssessment(
    assessmentId: string
  ): Promise<EligibilityAssessment | null>;

  createReview(
    review: EligibilityReview
  ): Promise<EligibilityReview>;

  getReview(
    reviewId: string
  ): Promise<EligibilityReview | null>;

  updateReview(
    review: EligibilityReview
  ): Promise<EligibilityReview>;

  appendAuditEvent(
    event: EligibilityAuditEvent
  ): Promise<void>;
}

/**
 * Program-specific eligibility logic must be supplied by an
 * authorized, versioned rules implementation.
 *
 * Do not use a generic income threshold or household formula
 * as a substitute for official program rules.
 */
export interface EligibilityRulesProvider {
  evaluate(input: {
    profile: HouseholdEligibilityProfile;
    program: EligibilityProgram;
  }): Promise<EligibilityRuleResult[]>;
}

export class EligibilityService {
  constructor(
    private readonly repository: EligibilityRepository,
    private readonly rulesProvider: EligibilityRulesProvider
  ) {}

  async assessProgramEligibility(
    actor: EligibilityActor,
    householdId: string,
    programId: string
  ): Promise<EligibilityAssessment> {
    this.requirePermission(actor, "eligibility:assess");

    if (!householdId?.trim() || !programId?.trim()) {
      throw new Error(
        "Household ID and program ID are required."
      );
    }

    const profile = await this.repository.getHouseholdProfile(
      householdId
    );

    if (!profile) {
      throw new Error("Household eligibility profile was not found.");
    }

    const program = await this.repository.getProgram(programId);

    if (!program || !program.active) {
      throw new Error("Program is unavailable for eligibility assessment.");
    }

    this.validateProgramDates(program);
    this.validateHouseholdProfile(profile);

    const existing = await this.repository.getExistingAssessment(
      profile.residentId,
      program.programId,
      program.rulesVersion
    );

    if (existing) {
      return existing;
    }

    const ruleResults = await this.rulesProvider.evaluate({
      profile,
      program
    });

    if (!Array.isArray(ruleResults) || ruleResults.length === 0) {
      throw new Error(
        "The program rules provider returned no evaluation results."
      );
    }

    const missingDocuments = this.getMissingDocuments(
      program.requiredDocuments,
      profile
    );

    const hasFailedRule = ruleResults.some(
      (rule) => rule.passed === false
    );

    const hasUnknownRule = ruleResults.some(
      (rule) => rule.passed === null
    );

    let status: EligibilityStatus;

    if (missingDocuments.length > 0) {
      status = "incomplete";
    } else if (hasUnknownRule) {
      status = "pending_review";
    } else if (hasFailedRule) {
      status = "potentially_eligible";
    } else {
      status = "potentially_eligible";
    }

    const assessment: EligibilityAssessment = {
      assessmentId: randomUUID(),
      residentId: profile.residentId,
      householdId: profile.householdId,
      programId: program.programId,
      status,
      ruleResults,
      missingDocuments,
      explanation: this.buildExplanation(
        status,
        ruleResults,
        missingDocuments
      ),
      rulesVersion: program.rulesVersion,
      assessedAt: new Date().toISOString(),
      requiresHumanReview: true
    };

    const saved = await this.repository.createAssessment(
      assessment
    );

    await this.audit(
      actor.actorId,
      "eligibility.assessment_created",
      saved.assessmentId,
      {
        programId,
        rulesVersion: program.rulesVersion,
        status: saved.status,
        missingDocumentCount: missingDocuments.length
      }
    );

    return saved;
  }

  async submitForHumanReview(
    actor: EligibilityActor,
    assessmentId: string
  ): Promise<EligibilityReview> {
    this.requirePermission(actor, "eligibility:submit_review");

    const assessment = await this.repository.getAssessment(
      assessmentId
    );

    if (!assessment) {
      throw new Error("Eligibility assessment was not found.");
    }

    const review: EligibilityReview = {
      reviewId: randomUUID(),
      assessmentId,
      status: "submitted",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const saved = await this.repository.createReview(review);

    await this.audit(
      actor.actorId,
      "eligibility.review_submitted",
      assessmentId,
      {
        reviewId: saved.reviewId
      }
    );

    return saved;
  }

  async assignReviewer(
    actor: EligibilityActor,
    reviewId: string,
    reviewerId: string
  ): Promise<EligibilityReview> {
    this.requirePermission(actor, "eligibility:assign_reviewer");

    if (!reviewerId?.trim()) {
      throw new Error("Reviewer ID is required.");
    }

    const review = await this.repository.getReview(reviewId);

    if (!review) {
      throw new Error("Eligibility review was not found.");
    }

    if (
      review.status === "approved" ||
      review.status === "denied"
    ) {
      throw new Error(
        "A completed eligibility review cannot be reassigned."
      );
    }

    const updated: EligibilityReview = {
      ...review,
      reviewerId,
      status: "under_review",
      updatedAt: new Date().toISOString()
    };

    const saved = await this.repository.updateReview(updated);

    await this.audit(
      actor.actorId,
      "eligibility.reviewer_assigned",
      review.assessmentId,
      {
        reviewId,
        reviewerId
      }
    );

    return saved;
  }

  async recordHumanReviewDecision(
    actor: EligibilityActor,
    reviewId: string,
    decision: "approved" | "denied" | "returned_for_information",
    reason: string
  ): Promise<EligibilityReview> {
    this.requirePermission(actor, "eligibility:decide");

    const review = await this.repository.getReview(reviewId);

    if (!review) {
      throw new Error("Eligibility review was not found.");
    }

    if (review.reviewerId !== actor.actorId) {
      throw new Error(
        "Only the assigned reviewer may record this decision."
      );
    }

    if (review.status !== "under_review") {
      throw new Error(
        "Review must be under review before a decision can be recorded."
      );
    }

    if (!reason?.trim() || reason.length > 2000) {
      throw new Error(
        "A decision explanation is required and must not exceed 2,000 characters."
      );
    }

    const updated: EligibilityReview = {
      ...review,
      status: decision,
      decisionReason: reason.trim(),
      updatedAt: new Date().toISOString()
    };

    const saved = await this.repository.updateReview(updated);

    await this.audit(
      actor.actorId,
      "eligibility.human_decision_recorded",
      review.assessmentId,
      {
        reviewId,
        decision,
        reason: reason.trim()
      }
    );

    return saved;
  }

  private validateHouseholdProfile(
    profile: HouseholdEligibilityProfile
  ): void {
    if (!profile.residentId?.trim()) {
      throw new Error("Resident identity reference is required.");
    }

    if (
      !Number.isInteger(profile.householdSize) ||
      profile.householdSize < 1
    ) {
      throw new Error("Household size must be a positive integer.");
    }

    if (profile.members.length !== profile.householdSize) {
      throw new Error(
        "Household member count does not match household size."
      );
    }

    if (
      profile.monthlyHouseholdIncome !== undefined &&
      (!Number.isFinite(profile.monthlyHouseholdIncome) ||
        profile.monthlyHouseholdIncome < 0)
    ) {
      throw new Error("Household income must be a nonnegative number.");
    }

    if (
      profile.monthlyHousingCost !== undefined &&
      (!Number.isFinite(profile.monthlyHousingCost) ||
        profile.monthlyHousingCost < 0)
    ) {
      throw new Error("Housing cost must be a nonnegative number.");
    }

    if (
      profile.monthlyUtilityCost !== undefined &&
      (!Number.isFinite(profile.monthlyUtilityCost) ||
        profile.monthlyUtilityCost < 0)
    ) {
      throw new Error("Utility cost must be a nonnegative number.");
    }

    if (!profile.state?.trim()) {
      throw new Error("Household state is required.");
    }
  }

  private validateProgramDates(
    program: EligibilityProgram
  ): void {
    const now = Date.now();
    const effective = Date.parse(program.effectiveDate);

    if (Number.isNaN(effective)) {
      throw new Error("Program effective date is invalid.");
    }

    if (effective > now) {
      throw new Error("Program rules are not yet effective.");
    }

    if (program.expirationDate) {
      const expiration = Date.parse(program.expirationDate);

      if (Number.isNaN(expiration)) {
        throw new Error("Program expiration date is invalid.");
      }

      if (expiration <= now) {
        throw new Error("Program rules have expired.");
      }
    }

    if (!program.rulesVersion?.trim()) {
      throw new Error("Program rules version is required.");
    }
  }

  private getMissingDocuments(
    requiredDocuments: string[],
    profile: HouseholdEligibilityProfile
  ): string[] {
    /*
     * The household profile currently contains no verified
     * document inventory. Until a document-verification
     * provider is integrated, required documents remain
     * unverified and must be requested or checked by staff.
     */
    if (requiredDocuments.length === 0) {
      return [];
    }

    return [...requiredDocuments];
  }

  private buildExplanation(
    status: EligibilityStatus,
    rules: EligibilityRuleResult[],
    missingDocuments: string[]
  ): string {
    const explanations = rules.map(
      (rule) => `${rule.ruleId}: ${rule.explanation}`
    );

    const documentNote =
      missingDocuments.length > 0
        ? `Required documents have not yet been verified: ${missingDocuments.join(", ")}.`
        : "No required documents were listed by the program configuration.";

    return [
      `Assessment status: ${status}.`,
      ...explanations,
      documentNote,
      "This is a preliminary system assessment, not an official benefits determination."
    ].join(" ");
  }

  private requirePermission(
    actor: EligibilityActor,
    permission: string
  ): void {
    if (
      !actor?.actorId ||
      !Array.isArray(actor.permissions) ||
      !actor.permissions.includes(permission)
    ) {
      throw new Error("Unauthorized eligibility operation.");
    }
  }

  private async audit(
    actorId: string,
    action: string,
    assessmentId: string,
    details: Record<string, unknown>
  ): Promise<void> {
    await this.repository.appendAuditEvent({
      id: randomUUID(),
      actorId,
      action,
      assessmentId,
      timestamp: new Date().toISOString(),
      details
    });
  }
}
