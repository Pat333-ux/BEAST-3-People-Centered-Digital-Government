
/**
 * BEAST SYSTEM 3.0
 * People-Centered Digital Government
 *
 * File: src/services/agencyCoordinationService.ts
 *
 * Purpose:
 * Establishes multi-agency coordination, agency
 * registration, service referrals, interagency
 * responsibilities, and service delivery tracking.
 *
 * Supports:
 * - Government departments
 * - Nonprofit organizations
 * - Community service providers
 * - Approved partner agencies
 *
 * Security:
 * - Permission-based access
 * - Verified agency registration
 * - Controlled resident referrals
 * - Referral accountability
 * - Audit event recording
 */

import { randomUUID } from "node:crypto";

/* -----------------------------------------
   TYPES
----------------------------------------- */

export type AgencyType =
  | "government"
  | "nonprofit"
  | "community_provider"
  | "healthcare_provider"
  | "educational_provider"
  | "other";

export type AgencyStatus =
  | "pending_verification"
  | "active"
  | "suspended"
  | "inactive";

export type ReferralCategory =
  | "housing"
  | "food"
  | "healthcare"
  | "utilities"
  | "transportation"
  | "employment"
  | "education"
  | "childcare"
  | "emergency_assistance"
  | "other";

export type ReferralStatus =
  | "submitted"
  | "accepted"
  | "declined"
  | "in_progress"
  | "awaiting_resident"
  | "completed"
  | "cancelled";

export interface ParticipatingAgency {
  agencyId: string;
  name: string;
  type: AgencyType;
  description: string;
  serviceCategories: ReferralCategory[];
  serviceAreas: string[];
  contactEmail: string;
  status: AgencyStatus;
  verifiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AgencyActor {
  actorId: string;
  agencyId: string;
  role: string;
  permissions: string[];
  active: boolean;
}

export interface AgencyReferral {
  referralId: string;
  residentId: string;
  originatingAgencyId: string;
  receivingAgencyId: string;
  category: ReferralCategory;
  description: string;
  consentReference: string;
  status: ReferralStatus;
  assignedOfficerId?: string;
  responseNotes?: string;
  completionNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReferralSubmission {
  residentId: string;
  originatingAgencyId: string;
  receivingAgencyId: string;
  category: ReferralCategory;
  description: string;
  consentReference: string;
}

export interface AgencyServiceRecord {
  serviceRecordId: string;
  referralId: string;
  agencyId: string;
  serviceDescription: string;
  outcome: string;
  recordedBy: string;
  recordedAt: string;
}

export interface AgencyAuditEvent {
  eventId: string;
  actorId: string;
  agencyId: string;
  resourceType: "agency" | "referral" | "service";
  resourceId: string;
  action: string;
  timestamp: string;
}

export interface AgencyCoordinationRepository {

  saveAgency(
    agency: ParticipatingAgency
  ): Promise<void>;

  getAgency(
    agencyId: string
  ): Promise<ParticipatingAgency | undefined>;

  listAgencies(): Promise<ParticipatingAgency[]>;

  saveReferral(
    referral: AgencyReferral
  ): Promise<void>;

  getReferral(
    referralId: string
  ): Promise<AgencyReferral | undefined>;

  listAgencyReferrals(
    agencyId: string
  ): Promise<AgencyReferral[]>;

  saveServiceRecord(
    record: AgencyServiceRecord
  ): Promise<void>;

  saveAuditEvent(
    event: AgencyAuditEvent
  ): Promise<void>;
}

/* -----------------------------------------
   PERMISSIONS
----------------------------------------- */

const REGISTER_AGENCY =
  "agency:register";

const VERIFY_AGENCY =
  "agency:verify";

const CREATE_REFERRAL =
  "agency:referral:create";

const MANAGE_REFERRAL =
  "agency:referral:manage";

const VIEW_REFERRALS =
  "agency:referral:view";

const RECORD_SERVICE =
  "agency:service:record";

const VALID_AGENCY_TYPES: AgencyType[] = [
  "government",
  "nonprofit",
  "community_provider",
  "healthcare_provider",
  "educational_provider",
  "other"
];

const VALID_CATEGORIES: ReferralCategory[] = [
  "housing",
  "food",
  "healthcare",
  "utilities",
  "transportation",
  "employment",
  "education",
  "childcare",
  "emergency_assistance",
  "other"
];

/* -----------------------------------------
   SERVICE
----------------------------------------- */

export class AgencyCoordinationService {

  constructor(
    private readonly repository:
      AgencyCoordinationRepository
  ) {}

  /**
   * Register an agency as a prospective
   * BEAST 3.0 participating organization.
   *
   * Registration does not automatically
   * establish verified partner status.
   */
  public async registerAgency(
    input: Omit<
      ParticipatingAgency,
      | "agencyId"
      | "status"
      | "verifiedAt"
      | "createdAt"
      | "updatedAt"
    >,
    actor: AgencyActor
  ): Promise<ParticipatingAgency> {

    this.validateActor(actor);

    this.requirePermission(
      actor,
      REGISTER_AGENCY
    );

    if (
      !input.name?.trim() ||
      !input.description?.trim() ||
      !input.contactEmail?.trim() ||
      !input.serviceAreas?.length ||
      !input.serviceCategories?.length
    ) {
      throw new Error(
        "Agency registration information is incomplete."
      );
    }

    if (!VALID_AGENCY_TYPES.includes(input.type)) {
      throw new Error(
        "Invalid agency classification."
      );
    }

    if (
      input.serviceCategories.some(
        category => !VALID_CATEGORIES.includes(category)
      )
    ) {
      throw new Error(
        "Invalid agency service category."
      );
    }

    const now = new Date().toISOString();

    const agency: ParticipatingAgency = {

      ...input,

      agencyId: `BEAST-AGENCY-${randomUUID()}`,

      status: "pending_verification",

      createdAt: now,

      updatedAt: now
    };

    await this.repository.saveAgency(agency);

    await this.recordAudit(
      actor,
      "agency",
      agency.agencyId,
      "agency_registration_submitted"
    );

    return agency;
  }

  /**
   * Verify a prospective participating agency.
   */
  public async verifyAgency(
    agencyId: string,
    actor: AgencyActor
  ): Promise<ParticipatingAgency> {

    this.validateActor(actor);

    this.requirePermission(
      actor,
      VERIFY_AGENCY
    );

    const agency =
      await this.repository.getAgency(agencyId);

    if (!agency) {
      throw new Error(
        "Agency registration not found."
      );
    }

    if (agency.status !== "pending_verification") {
      throw new Error(
        "Only pending agencies can be verified."
      );
    }

    const now = new Date().toISOString();

    agency.status = "active";
    agency.verifiedAt = now;
    agency.updatedAt = now;

    await this.repository.saveAgency(agency);

    await this.recordAudit(
      actor,
      "agency",
      agencyId,
      "agency_verified"
    );

    return agency;
  }

  /**
   * Suspend an agency's participation.
   */
  public async suspendAgency(
    agencyId: string,
    reason: string,
    actor: AgencyActor
  ): Promise<ParticipatingAgency> {

    this.validateActor(actor);

    this.requirePermission(
      actor,
      VERIFY_AGENCY
    );

    if (!reason?.trim()) {
      throw new Error(
        "A documented suspension reason is required."
      );
    }

    const agency =
      await this.repository.getAgency(agencyId);

    if (!agency) {
      throw new Error(
        "Agency not found."
      );
    }

    if (agency.status !== "active") {
      throw new Error(
        "Only active agencies can be suspended."
      );
    }

    agency.status = "suspended";
    agency.updatedAt = new Date().toISOString();

    await this.repository.saveAgency(agency);

    await this.recordAudit(
      actor,
      "agency",
      agencyId,
      "agency_suspended"
    );

    return agency;
  }

  /**
   * List active participating agencies.
   */
  public async getActiveAgencies():
    Promise<ParticipatingAgency[]> {

    const agencies =
      await this.repository.listAgencies();

    return agencies.filter(
      agency => agency.status === "active"
    );
  }

  /**
   * Identify participating agencies that
   * offer a particular category of service.
   */
  public async findServiceProviders(
    category: ReferralCategory,
    serviceArea: string
  ): Promise<ParticipatingAgency[]> {

    if (!VALID_CATEGORIES.includes(category)) {
      throw new Error(
        "Invalid service category."
      );
    }

    if (!serviceArea?.trim()) {
      throw new Error(
        "A service area is required."
      );
    }

    const agencies =
      await this.repository.listAgencies();

    return agencies.filter(agency => {

      return (
        agency.status === "active" &&
        agency.serviceCategories.includes(category) &&
        agency.serviceAreas.some(
          area =>
            area.toLowerCase() ===
            serviceArea.toLowerCase()
        )
      );
    });
  }

  /**
   * Create a resident service referral.
   *
   * A valid consent reference is required.
   * Actual consent must be independently verified
   * by the identity and consent infrastructure.
   */
  public async createReferral(
    input: ReferralSubmission,
    actor: AgencyActor
  ): Promise<AgencyReferral> {

    this.validateActor(actor);

    this.requirePermission(
      actor,
      CREATE_REFERRAL
    );

    if (
      !input.residentId?.trim() ||
      !input.description?.trim() ||
      !input.consentReference?.trim()
    ) {
      throw new Error(
        "Resident, description, and consent reference are required."
      );
    }

    if (
      !VALID_CATEGORIES.includes(input.category)
    ) {
      throw new Error(
        "Invalid referral category."
      );
    }

    if (
      actor.agencyId !== input.originatingAgencyId
    ) {
      throw new Error(
        "Actor is not authorized to represent the originating agency."
      );
    }

    const [origin, receiving] = await Promise.all([

      this.repository.getAgency(
        input.originatingAgencyId
      ),

      this.repository.getAgency(
        input.receivingAgencyId
      )

    ]);

    if (
      !origin ||
      origin.status !== "active"
    ) {
      throw new Error(
        "Originating agency is not active."
      );
    }

    if (
      !receiving ||
      receiving.status !== "active"
    ) {
      throw new Error(
        "Receiving agency is not an active participant."
      );
    }

    if (
      !receiving.serviceCategories.includes(
        input.category
      )
    ) {
      throw new Error(
        "Receiving agency does not offer the requested service category."
      );
    }

    const referral: AgencyReferral = {

      referralId:
        `BEAST-REFERRAL-${randomUUID()}`,

      residentId: input.residentId,

      originatingAgencyId:
        input.originatingAgencyId,

      receivingAgencyId:
        input.receivingAgencyId,

      category: input.category,

      description: input.description.trim(),

      consentReference: input.consentReference,

      status: "submitted",

      createdAt: new Date().toISOString(),

      updatedAt: new Date().toISOString()
    };

    await this.repository.saveReferral(referral);

    await this.recordAudit(
      actor,
      "referral",
      referral.referralId,
      "interagency_referral_created"
    );

    return referral;
  }

  /**
   * Accept or decline a referral.
   */
  public async respondToReferral(
    referralId: string,
    accepted: boolean,
    notes: string,
    actor: AgencyActor
  ): Promise<AgencyReferral> {

    this.validateActor(actor);

    this.requirePermission(
      actor,
      MANAGE_REFERRAL
    );

    const referral =
      await this.repository.getReferral(referralId);

    if (!referral) {
      throw new Error(
        "Referral not found."
      );
    }

    if (
      referral.receivingAgencyId !== actor.agencyId
    ) {
      throw new Error(
        "Only the receiving agency can respond to this referral."
      );
    }

    if (referral.status !== "submitted") {
      throw new Error(
        "Referral has already received a response."
      );
    }

    if (!notes?.trim()) {
      throw new Error(
        "A written response is required."
      );
    }

    referral.status = accepted
      ? "accepted"
      : "declined";

    referral.responseNotes = notes.trim();

    referral.updatedAt = new Date().toISOString();

    await this.repository.saveReferral(referral);

    await this.recordAudit(
      actor,
      "referral",
      referralId,
      accepted
        ? "referral_accepted"
        : "referral_declined"
    );

    return referral;
  }

  /**
   * Update referral service progress.
   */
  public async updateReferralStatus(
    referralId: string,
    status: ReferralStatus,
    notes: string,
    actor: AgencyActor
  ): Promise<AgencyReferral> {

    this.validateActor(actor);

    this.requirePermission(
      actor,
      MANAGE_REFERRAL
    );

    const referral =
      await this.repository.getReferral(referralId);

    if (!referral) {
      throw new Error(
        "Referral not found."
      );
    }

    const isOriginatingAgency =
      referral.originatingAgencyId === actor.agencyId;

    const isReceivingAgency =
      referral.receivingAgencyId === actor.agencyId;

    if (
      !isOriginatingAgency &&
      !isReceivingAgency
    ) {
      throw new Error(
        "Actor's agency is not authorized to manage this referral."
      );
    }

    const transitions: Record<
      ReferralStatus,
      ReferralStatus[]
    > = {

      submitted: [
        "accepted",
        "declined",
        "cancelled"
      ],

      accepted: [
        "in_progress",
        "cancelled"
      ],

      declined: [],

      in_progress: [
        "awaiting_resident",
        "completed",
        "cancelled"
      ],

      awaiting_resident: [
        "in_progress",
        "cancelled"
      ],

      completed: [],

      cancelled: []
    };

    if (!transitions[referral.status].includes(status)) {
      throw new Error(
        "Invalid referral status transition."
      );
    }

    if (!notes?.trim()) {
      throw new Error(
        "A status update explanation is required."
      );
    }

    if (
      status === "completed" &&
      !isReceivingAgency
    ) {
      throw new Error(
        "Only the receiving agency can confirm service completion."
      );
    }

    referral.status = status;

    if (status === "completed") {
      referral.completionNotes = notes.trim();
    } else {
      referral.responseNotes = notes.trim();
    }

    referral.updatedAt = new Date().toISOString();

    await this.repository.saveReferral(referral);

    await this.recordAudit(
      actor,
      "referral",
      referralId,
      "referral_status_updated"
    );

    return referral;
  }

  /**
   * Record a completed service delivery.
   */
  public async recordServiceDelivery(
    referralId: string,
    serviceDescription: string,
    outcome: string,
    actor: AgencyActor
  ): Promise<AgencyServiceRecord> {

    this.validateActor(actor);

    this.requirePermission(
      actor,
      RECORD_SERVICE
    );

    const referral =
      await this.repository.getReferral(referralId);

    if (!referral) {
      throw new Error(
        "Referral not found."
      );
    }

    if (
      referral.receivingAgencyId !== actor.agencyId
    ) {
      throw new Error(
        "Only the receiving agency can record service delivery."
      );
    }

    if (referral.status !== "completed") {
      throw new Error(
        "Referral must be marked completed before recording final service delivery."
      );
    }

    if (
      !serviceDescription?.trim() ||
      !outcome?.trim()
    ) {
      throw new Error(
        "Service description and outcome are required."
      );
    }

    const record: AgencyServiceRecord = {

      serviceRecordId:
        `BEAST-SERVICE-${randomUUID()}`,

      referralId,

      agencyId: actor.agencyId,

      serviceDescription: serviceDescription.trim(),

      outcome: outcome.trim(),

      recordedBy: actor.actorId,

      recordedAt: new Date().toISOString()
    };

    await this.repository.saveServiceRecord(record);

    await this.recordAudit(
      actor,
      "service",
      record.serviceRecordId,
      "service_delivery_recorded"
    );

    return record;
  }

  /**
   * Retrieve referrals associated with an agency.
   */
  public async getAgencyReferrals(
    agencyId: string,
    actor: AgencyActor
  ): Promise<AgencyReferral[]> {

    this.validateActor(actor);

    this.requirePermission(
      actor,
      VIEW_REFERRALS
    );

    if (actor.agencyId !== agencyId) {
      throw new Error(
        "Cross-agency referral access requires separate authorization."
      );
    }

    const referrals =
      await this.repository.listAgencyReferrals(
        agencyId
      );

    return referrals.filter(
      referral =>
        referral.originatingAgencyId === agencyId ||
        referral.receivingAgencyId === agencyId
    );
  }

  /**
   * Validate actor.
   */
  private validateActor(
    actor: AgencyActor
  ): void {

    if (
      !actor?.actorId ||
      !actor.agencyId ||
      !actor.active
    ) {
      throw new Error(
        "An authenticated active agency actor is required."
      );
    }
  }

  /**
   * Enforce permissions.
   */
  private requirePermission(
    actor: AgencyActor,
    permission: string
  ): void {

    if (!actor.permissions.includes(permission)) {
      throw new Error(
        `Missing required permission: ${permission}`
      );
    }
  }

  /**
   * Create an agency audit event.
   */
  private async recordAudit(
    actor: AgencyActor,
    resourceType: AgencyAuditEvent["resourceType"],
    resourceId: string,
    action: string
  ): Promise<void> {

    await this.repository.saveAuditEvent({

      eventId: randomUUID(),

      actorId: actor.actorId,

      agencyId: actor.agencyId,

      resourceType,

      resourceId,

      action,

      timestamp: new Date().toISOString()
    });
  }
}

export default AgencyCoordinationService;
