
/**
 * BEAST SYSTEM 3.0
 * People-Centered Digital Government
 *
 * File: src/services/resourceAllocationService.ts
 *
 * Purpose:
 * Coordinates public and community resources using
 * documented household needs, program eligibility,
 * resource availability, and transparent allocation rules.
 *
 * Safeguards:
 * - No arbitrary resource distribution.
 * - No allocation without documented program authority.
 * - No allocation beyond available inventory.
 * - Human authorization for consequential allocations.
 * - Duplicate allocation protection.
 * - Complete allocation audit records.
 */

import { randomUUID } from "node:crypto";

/* -----------------------------------------
   TYPES
----------------------------------------- */

export type ResourceCategory =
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

export type ResourceStatus =
  | "available"
  | "limited"
  | "unavailable"
  | "suspended";

export type AllocationStatus =
  | "submitted"
  | "pending_review"
  | "approved"
  | "denied"
  | "fulfilled"
  | "cancelled";

export type HouseholdPriority =
  | "critical"
  | "high"
  | "moderate"
  | "standard";

export interface HouseholdNeeds {
  householdId: string;
  residentId: string;
  householdSize: number;
  requestedCategories: ResourceCategory[];
  priority: HouseholdPriority;
  needsDescription: string;
  emergency: boolean;
}

export interface AvailableResource {
  resourceId: string;
  name: string;
  category: ResourceCategory;
  provider: string;
  programId: string;
  availableQuantity: number;
  unit: string;
  status: ResourceStatus;
  eligibilityRequirements: string[];
  serviceArea: string[];
}

export interface AllocationRequest {
  requestId: string;
  householdId: string;
  residentId: string;
  resourceId: string;
  programId: string;
  requestedQuantity: number;
  justification: string;
  priority: HouseholdPriority;
  status: AllocationStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AllocationApproval {
  approved: boolean;
  approverId: string;
  approverRole: string;
  justification: string;
}

export interface ResourceAllocation {
  allocationId: string;
  requestId: string;
  householdId: string;
  residentId: string;
  resourceId: string;
  programId: string;
  quantity: number;
  unit: string;
  approvedBy: string;
  status: AllocationStatus;
  approvedAt: string;
}

export interface AllocationActor {
  actorId: string;
  role: string;
  department: string;
  permissions: string[];
  active: boolean;
}

export interface AllocationAuditEvent {
  eventId: string;
  actorId: string;
  requestId: string;
  action: string;
  timestamp: string;
}

export interface AllocationEvaluation {
  requestId: string;
  eligibleForReview: boolean;
  priority: HouseholdPriority;
  reasons: string[];
  safeguards: string[];
  evaluatedAt: string;
}

/* -----------------------------------------
   REPOSITORY CONTRACT
----------------------------------------- */

export interface ResourceAllocationRepository {

  getResource(
    resourceId: string
  ): Promise<AvailableResource | undefined>;

  saveRequest(
    request: AllocationRequest
  ): Promise<void>;

  getRequest(
    requestId: string
  ): Promise<AllocationRequest | undefined>;

  findExistingAllocation(
    householdId: string,
    resourceId: string,
    programId: string
  ): Promise<ResourceAllocation | undefined>;

  /**
   * Must execute atomically in a database transaction:
   * - Verify remaining inventory.
   * - Prevent duplicate allocation.
   * - Reserve inventory.
   * - Persist allocation.
   * - Update request status.
   *
   * Returns false if any condition cannot be satisfied.
   */
  commitAllocation(
    allocation: ResourceAllocation,
    request: AllocationRequest,
    resource: AvailableResource
  ): Promise<boolean>;

  saveAuditEvent(
    event: AllocationAuditEvent
  ): Promise<void>;
}

/* -----------------------------------------
   PERMISSIONS
----------------------------------------- */

const REQUEST_PERMISSION =
  "resources:request";

const REVIEW_PERMISSION =
  "resources:review";

const APPROVAL_PERMISSION =
  "resources:approve";

const VALID_PRIORITIES: HouseholdPriority[] = [
  "critical",
  "high",
  "moderate",
  "standard"
];

const VALID_CATEGORIES: ResourceCategory[] = [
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
   RESOURCE ALLOCATION SERVICE
----------------------------------------- */

export class ResourceAllocationService {

  constructor(
    private readonly repository:
      ResourceAllocationRepository
  ) {}

  /**
   * Creates a resident resource allocation request.
   *
   * Submission does not guarantee eligibility
   * or approval of assistance.
   */
  public async submitRequest(
    household: HouseholdNeeds,
    resourceId: string,
    programId: string,
    quantity: number,
    justification: string,
    actor: AllocationActor
  ): Promise<AllocationRequest> {

    this.validateActor(actor);

    this.requirePermission(
      actor,
      REQUEST_PERMISSION
    );

    this.validateHousehold(household);

    this.validateQuantity(quantity);

    if (
      !resourceId?.trim() ||
      !programId?.trim() ||
      !justification?.trim()
    ) {
      throw new Error(
        "Resource, program, and justification are required."
      );
    }

    if (
      actor.actorId !== household.residentId &&
      !actor.permissions.includes(REVIEW_PERMISSION)
    ) {
      throw new Error(
        "Actor cannot submit a request on behalf of this resident."
      );
    }

    const resource =
      await this.repository.getResource(resourceId);

    if (!resource) {
      throw new Error(
        "Requested resource was not found."
      );
    }

    if (resource.programId !== programId) {
      throw new Error(
        "Resource does not belong to the specified program."
      );
    }

    if (
      !household.requestedCategories.includes(
        resource.category
      )
    ) {
      throw new Error(
        "Resource category does not match the documented household need."
      );
    }

    if (resource.status === "unavailable" ||
        resource.status === "suspended") {
      throw new Error(
        "This resource is currently unavailable."
      );
    }

    if (
      resource.availableQuantity < quantity
    ) {
      throw new Error(
        "Requested quantity exceeds currently available inventory."
      );
    }

    const now = new Date().toISOString();

    const request: AllocationRequest = {

      requestId:
        `BEAST-ALLOC-REQ-${randomUUID()}`,

      householdId: household.householdId,

      residentId: household.residentId,

      resourceId,

      programId,

      requestedQuantity: quantity,

      justification: justification.trim(),

      priority: household.priority,

      status: "submitted",

      createdAt: now,

      updatedAt: now
    };

    await this.repository.saveRequest(request);

    await this.recordAudit(
      actor.actorId,
      request.requestId,
      "resource_request_submitted"
    );

    return request;
  }

  /**
   * Evaluates a resource request against
   * documented program and inventory requirements.
   */
  public async evaluateRequest(
    requestId: string,
    actor: AllocationActor
  ): Promise<AllocationEvaluation> {

    this.validateActor(actor);

    this.requirePermission(
      actor,
      REVIEW_PERMISSION
    );

    const request =
      await this.repository.getRequest(requestId);

    if (!request) {
      throw new Error(
        "Allocation request not found."
      );
    }

    const resource =
      await this.repository.getResource(
        request.resourceId
      );

    const reasons: string[] = [];

    const safeguards: string[] = [];

    if (!resource) {

      reasons.push(
        "The requested resource could not be verified."
      );

    } else {

      if (resource.programId !== request.programId) {
        reasons.push(
          "Program association does not match."
        );
      }

      if (
        resource.status !== "available" &&
        resource.status !== "limited"
      ) {
        reasons.push(
          "The resource is not currently available for allocation."
        );
      }

      if (
        resource.availableQuantity <
        request.requestedQuantity
      ) {
        reasons.push(
          "Insufficient inventory remains."
        );
      }
    }

    const existing =
      await this.repository.findExistingAllocation(
        request.householdId,
        request.resourceId,
        request.programId
      );

    if (existing) {
      reasons.push(
        "An existing allocation for this household, resource, and program requires review."
      );
    }

    safeguards.push(
      "Program-specific eligibility must be independently verified."
    );

    safeguards.push(
      "Priority classifications must follow documented program rules."
    );

    safeguards.push(
      "Inventory must be checked again during final allocation."
    );

    safeguards.push(
      "Residents must retain applicable reconsideration and appeal rights."
    );

    const evaluation: AllocationEvaluation = {

      requestId,

      eligibleForReview:
        reasons.length === 0,

      priority: request.priority,

      reasons,

      safeguards,

      evaluatedAt: new Date().toISOString()
    };

    await this.recordAudit(
      actor.actorId,
      requestId,
      "resource_request_evaluated"
    );

    return evaluation;
  }

  /**
   * Approves and commits a resource allocation.
   *
   * Approval must come from a separately authorized
   * human reviewer.
   */
  public async approveAllocation(
    requestId: string,
    approval: AllocationApproval,
    actor: AllocationActor
  ): Promise<ResourceAllocation> {

    this.validateActor(actor);

    this.requirePermission(
      actor,
      APPROVAL_PERMISSION
    );

    if (
      !approval?.approved ||
      !approval.approverId?.trim() ||
      !approval.approverRole?.trim() ||
      !approval.justification?.trim()
    ) {
      throw new Error(
        "Valid human approval and written justification are required."
      );
    }

    if (approval.approverId !== actor.actorId) {
      throw new Error(
        "Approval identity must match the authenticated actor."
      );
    }

    const request =
      await this.repository.getRequest(requestId);

    if (!request) {
      throw new Error(
        "Allocation request not found."
      );
    }

    if (
      request.status !== "submitted" &&
      request.status !== "pending_review"
    ) {
      throw new Error(
        "Request is not eligible for approval."
      );
    }

    if (request.residentId === actor.actorId) {
      throw new Error(
        "Residents cannot authorize their own resource allocation."
      );
    }

    const existing =
      await this.repository.findExistingAllocation(
        request.householdId,
        request.resourceId,
        request.programId
      );

    if (existing) {
      throw new Error(
        "Duplicate allocation detected."
      );
    }

    const resource =
      await this.repository.getResource(
        request.resourceId
      );

    if (!resource) {
      throw new Error(
        "Resource not found."
      );
    }

    if (
      resource.programId !== request.programId ||
      resource.status === "unavailable" ||
      resource.status === "suspended"
    ) {
      throw new Error(
        "Resource cannot be allocated under its current program status."
      );
    }

    if (
      resource.availableQuantity <
      request.requestedQuantity
    ) {
      throw new Error(
        "Insufficient inventory for requested allocation."
      );
    }

    const allocation: ResourceAllocation = {

      allocationId:
        `BEAST-ALLOC-${randomUUID()}`,

      requestId,

      householdId: request.householdId,

      residentId: request.residentId,

      resourceId: request.resourceId,

      programId: request.programId,

      quantity: request.requestedQuantity,

      unit: resource.unit,

      approvedBy: actor.actorId,

      status: "approved",

      approvedAt: new Date().toISOString()
    };

    const updatedRequest: AllocationRequest = {

      ...request,

      status: "approved",

      updatedAt: new Date().toISOString()
    };

    /**
     * The repository must enforce atomic inventory
     * reservation and duplicate prevention.
     */
    const committed =
      await this.repository.commitAllocation(
        allocation,
        updatedRequest,
        resource
      );

    if (!committed) {
      throw new Error(
        "Allocation could not be committed. Inventory or request state may have changed."
      );
    }

    await this.recordAudit(
      actor.actorId,
      requestId,
      "resource_allocation_approved"
    );

    return allocation;
  }

  /**
   * Records fulfillment after the provider
   * confirms delivery or service completion.
   */
  public async markFulfilled(
    requestId: string,
    actor: AllocationActor
  ): Promise<void> {

    this.validateActor(actor);

    this.requirePermission(
      actor,
      REVIEW_PERMISSION
    );

    const request =
      await this.repository.getRequest(requestId);

    if (!request) {
      throw new Error(
        "Allocation request not found."
      );
    }

    if (request.status !== "approved") {
      throw new Error(
        "Only approved allocations can be fulfilled."
      );
    }

    const updatedRequest: AllocationRequest = {

      ...request,

      status: "fulfilled",

      updatedAt: new Date().toISOString()
    };

    const resource =
      await this.repository.getResource(
        request.resourceId
      );

    if (!resource) {
      throw new Error(
        "Associated resource not found."
      );
    }

    const allocation: ResourceAllocation = {
      allocationId: "",
      requestId,
      householdId: request.householdId,
      residentId: request.residentId,
      resourceId: request.resourceId,
      programId: request.programId,
      quantity: request.requestedQuantity,
      unit: resource.unit,
      approvedBy: actor.actorId,
      status: "fulfilled",
      approvedAt: request.updatedAt
    };

    /**
     * The repository should update the existing
     * allocation and request in one transaction.
     */
    const committed =
      await this.repository.commitAllocation(
        allocation,
        updatedRequest,
        resource
      );

    if (!committed) {
      throw new Error(
        "Fulfillment update could not be committed."
      );
    }

    await this.recordAudit(
      actor.actorId,
      requestId,
      "resource_allocation_fulfilled"
    );
  }

  /**
   * Returns a transparent priority ordering.
   *
   * Priority determines review order only.
   * It does not guarantee eligibility or approval.
   */
  public getPriorityWeight(
    priority: HouseholdPriority
  ): number {

    const weights: Record<
      HouseholdPriority,
      number
    > = {

      critical: 4,

      high: 3,

      moderate: 2,

      standard: 1

    };

    return weights[priority];
  }

  /**
   * Validates household information.
   */
  private validateHousehold(
    household: HouseholdNeeds
  ): void {

    if (
      !household?.householdId ||
      !household.residentId
    ) {
      throw new Error(
        "Household and resident identifiers are required."
      );
    }

    if (
      !Number.isInteger(household.householdSize) ||
      household.householdSize < 1
    ) {
      throw new Error(
        "Household size must be a positive integer."
      );
    }

    if (
      !VALID_PRIORITIES.includes(
        household.priority
      )
    ) {
      throw new Error(
        "Invalid household priority."
      );
    }

    if (
      !household.requestedCategories.length ||
      household.requestedCategories.some(
        category => !VALID_CATEGORIES.includes(category)
      )
    ) {
      throw new Error(
        "At least one valid resource category is required."
      );
    }

    if (!household.needsDescription?.trim()) {
      throw new Error(
        "Documented household needs are required."
      );
    }
  }

  /**
   * Validates allocation quantity.
   */
  private validateQuantity(
    quantity: number
  ): void {

    if (
      !Number.isFinite(quantity) ||
      quantity <= 0
    ) {
      throw new Error(
        "Allocation quantity must be a positive number."
      );
    }
  }

  /**
   * Validates authenticated actor status.
   */
  private validateActor(
    actor: AllocationActor
  ): void {

    if (!actor?.actorId || !actor.active) {
      throw new Error(
        "An active authenticated actor is required."
      );
    }
  }

  /**
   * Enforces permission requirements.
   */
  private requirePermission(
    actor: AllocationActor,
    permission: string
  ): void {

    if (!actor.permissions.includes(permission)) {
      throw new Error(
        `Missing required permission: ${permission}`
      );
    }
  }

  /**
   * Records allocation activity.
   */
  private async recordAudit(
    actorId: string,
    requestId: string,
    action: string
  ): Promise<void> {

    await this.repository.saveAuditEvent({

      eventId: randomUUID(),

      actorId,

      requestId,

      action,

      timestamp: new Date().toISOString()
    });
  }
}

export default ResourceAllocationService;
