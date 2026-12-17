
import type {
  ResidentProfile,
  ResidentServiceRequest,
  ResidentServiceReferral,
} from "../types/resident.js";

export interface ResidentServiceQuery {
  residentId?: string;
  limit?: number;
  offset?: number;
}

export class ResidentService {
  private readonly profiles = new Map<string, ResidentProfile>();
  private readonly serviceRequests = new Map<string, ResidentServiceRequest>();
  private readonly referrals = new Map<string, ResidentServiceReferral>();

  /**
   * Registers a resident profile.
   *
   * Existing profiles cannot be silently overwritten.
   * A separate update operation should be used for changes.
   */
  public registerProfile(profile: ResidentProfile): ResidentProfile {
    if (!profile.id?.trim()) {
      throw new Error("A resident profile must have an ID.");
    }

    if (this.profiles.has(profile.id)) {
      throw new Error("A resident profile with this ID already exists.");
    }

    const storedProfile = structuredClone(profile);
    this.profiles.set(storedProfile.id, storedProfile);

    return structuredClone(storedProfile);
  }

  /**
   * Retrieves one resident profile by its internal ID.
   */
  public getProfile(residentId: string): ResidentProfile | undefined {
    const profile = this.profiles.get(residentId);

    return profile ? structuredClone(profile) : undefined;
  }

  /**
   * Returns registered resident profiles.
   */
  public listProfiles(
    options: ResidentServiceQuery = {},
  ): ResidentProfile[] {
    const offset = Math.max(0, options.offset ?? 0);
    const limit = Math.max(1, options.limit ?? 100);

    let results = Array.from(this.profiles.values());

    if (options.residentId) {
      results = results.filter(
        (profile) => profile.id === options.residentId,
      );
    }

    return structuredClone(results.slice(offset, offset + limit));
  }

  /**
   * Registers a resident service request.
   */
  public createServiceRequest(
    request: ResidentServiceRequest,
  ): ResidentServiceRequest {
    if (!request.id?.trim()) {
      throw new Error("A service request must have an ID.");
    }

    if (!request.residentId?.trim()) {
      throw new Error("A service request must identify a resident.");
    }

    if (!this.profiles.has(request.residentId)) {
      throw new Error(
        "The resident must be registered before creating a service request.",
      );
    }

    if (this.serviceRequests.has(request.id)) {
      throw new Error("A service request with this ID already exists.");
    }

    const storedRequest = structuredClone(request);
    this.serviceRequests.set(storedRequest.id, storedRequest);

    return structuredClone(storedRequest);
  }

  /**
   * Retrieves a service request by its ID.
   */
  public getServiceRequest(
    requestId: string,
  ): ResidentServiceRequest | undefined {
    const request = this.serviceRequests.get(requestId);

    return request ? structuredClone(request) : undefined;
  }

  /**
   * Lists service requests, optionally limited to one resident.
   */
  public listServiceRequests(
    options: ResidentServiceQuery = {},
  ): ResidentServiceRequest[] {
    const offset = Math.max(0, options.offset ?? 0);
    const limit = Math.max(1, options.limit ?? 100);

    let results = Array.from(this.serviceRequests.values());

    if (options.residentId) {
      results = results.filter(
        (request) => request.residentId === options.residentId,
      );
    }

    return structuredClone(results.slice(offset, offset + limit));
  }

  /**
   * Records a referral associated with a registered resident.
   */
  public createReferral(
    referral: ResidentServiceReferral,
  ): ResidentServiceReferral {
    if (!referral.id?.trim()) {
      throw new Error("A referral must have an ID.");
    }

    if (!referral.residentId?.trim()) {
      throw new Error("A referral must identify a resident.");
    }

    if (!this.profiles.has(referral.residentId)) {
      throw new Error(
        "A referral cannot be created for an unregistered resident.",
      );
    }

    if (this.referrals.has(referral.id)) {
      throw new Error("A referral with this ID already exists.");
    }

    const storedReferral = structuredClone(referral);
    this.referrals.set(storedReferral.id, storedReferral);

    return structuredClone(storedReferral);
  }

  /**
   * Retrieves a referral by its ID.
   */
  public getReferral(
    referralId: string,
  ): ResidentServiceReferral | undefined {
    const referral = this.referrals.get(referralId);

    return referral ? structuredClone(referral) : undefined;
  }

  /**
   * Lists referrals, optionally filtered by resident.
   */
  public listReferrals(
    options: ResidentServiceQuery = {},
  ): ResidentServiceReferral[] {
    const offset = Math.max(0, options.offset ?? 0);
    const limit = Math.max(1, options.limit ?? 100);

    let results = Array.from(this.referrals.values());

    if (options.residentId) {
      results = results.filter(
        (referral) => referral.residentId === options.residentId,
      );
    }

    return structuredClone(results.slice(offset, offset + limit));
  }

  /**
   * Provides basic operational counts without exposing resident data.
   */
  public getServiceStatistics(): {
    registeredResidents: number;
    serviceRequests: number;
    referrals: number;
  } {
    return {
      registeredResidents: this.profiles.size,
      serviceRequests: this.serviceRequests.size,
      referrals: this.referrals.size,
    };
  }

  /**
   * Development and test reset.
   * This method must not be exposed through production endpoints.
   */
  public clearForTesting(): void {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "Resident records cannot be cleared through this operation in production.",
      );
    }

    this.profiles.clear();
    this.serviceRequests.clear();
    this.referrals.clear();
  }
}

export const residentService = new ResidentService();
