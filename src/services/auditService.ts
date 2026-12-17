
import { createHash, randomUUID } from "node:crypto";

import type {
  AuditActor,
  AuditEvent,
  AuditIntegrityReference,
  AuditResource,
  AuditVerificationResult,
  IntegrityProtectedAuditEvent,
} from "../types/audit.js";

export interface NewAuditEvent {
  eventType: AuditEvent["eventType"];
  category: AuditEvent["category"];
  action: string;
  description: string;
  actor: AuditActor;
  resource?: AuditResource;
  metadata?: Record<string, unknown>;
  correlationId?: string;
  occurredAt?: string;
}

export interface AuditQueryOptions {
  eventType?: AuditEvent["eventType"];
  category?: AuditEvent["category"];
  actorId?: string;
  resourceId?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

/**
 * Creates a consistent representation of an event for hashing.
 * The integrity reference is excluded because it is calculated
 * from the event itself.
 */
function serializeForHash(
  event: AuditEvent,
  previousEventHash: string | null,
): string {
  return JSON.stringify({
    event,
    previousEventHash,
  });
}

function calculateHash(
  event: AuditEvent,
  previousEventHash: string | null,
): string {
  return createHash("sha256")
    .update(serializeForHash(event, previousEventHash))
    .digest("hex");
}

function isValidDate(value: string): boolean {
  return !Number.isNaN(Date.parse(value));
}

export class AuditService {
  private readonly events: IntegrityProtectedAuditEvent[] = [];

  /**
   * Records an event and links it to the previous event hash.
   *
   * This implementation uses in-memory storage. It is intended
   * for development and testing, not production audit retention.
   */
  public recordEvent(input: NewAuditEvent): IntegrityProtectedAuditEvent {
    const occurredAt = input.occurredAt ?? new Date().toISOString();

    if (!isValidDate(occurredAt)) {
      throw new Error("Audit event occurredAt must be a valid date.");
    }

    const previousRecord = this.events.at(-1);
    const previousEventHash =
      previousRecord?.integrity.eventHash ?? null;

    const event: AuditEvent = {
      id: randomUUID(),
      eventType: input.eventType,
      category: input.category,
      action: input.action,
      description: input.description,
      actor: clone(input.actor),
      resource: input.resource ? clone(input.resource) : undefined,
      metadata: input.metadata ? clone(input.metadata) : undefined,
      correlationId: input.correlationId ?? randomUUID(),
      occurredAt,
    };

    const integrity: AuditIntegrityReference = {
      algorithm: "SHA-256",
      eventHash: calculateHash(event, previousEventHash),
      previousEventHash,
      chainPosition: this.events.length + 1,
      createdAt: new Date().toISOString(),
    };

    const protectedEvent: IntegrityProtectedAuditEvent = {
      ...event,
      integrity,
    };

    this.events.push(protectedEvent);

    return clone(protectedEvent);
  }

  /**
   * Returns matching audit records without exposing the
   * service's internal event array.
   */
  public getEvents(
    options: AuditQueryOptions = {},
  ): IntegrityProtectedAuditEvent[] {
    const offset = Math.max(0, options.offset ?? 0);
    const limit = Math.max(1, options.limit ?? 100);

    let results = [...this.events];

    if (options.eventType) {
      results = results.filter(
        (event) => event.eventType === options.eventType,
      );
    }

    if (options.category) {
      results = results.filter(
        (event) => event.category === options.category,
      );
    }

    if (options.actorId) {
      results = results.filter(
        (event) => event.actor.id === options.actorId,
      );
    }

    if (options.resourceId) {
      results = results.filter(
        (event) => event.resource?.id === options.resourceId,
      );
    }

    if (options.from) {
      const fromTime = Date.parse(options.from);

      if (Number.isNaN(fromTime)) {
        throw new Error("Audit query 'from' must be a valid date.");
      }

      results = results.filter(
        (event) => Date.parse(event.occurredAt) >= fromTime,
      );
    }

    if (options.to) {
      const toTime = Date.parse(options.to);

      if (Number.isNaN(toTime)) {
        throw new Error("Audit query 'to' must be a valid date.");
      }

      results = results.filter(
        (event) => Date.parse(event.occurredAt) <= toTime,
      );
    }

    return clone(results.slice(offset, offset + limit));
  }

  /**
   * Checks event hashes, chain positions, and previous-event links.
   *
   * This detects certain alterations within the current in-memory
   * chain. It does not prove that the chain has never been replaced
   * or that records are durably preserved.
   */
  public verifyIntegrity(): AuditVerificationResult {
    let verifiedEvents = 0;
    let previousEventHash: string | null = null;

    for (let index = 0; index < this.events.length; index += 1) {
      const record = this.events[index];

      if (!record) {
        return {
          valid: false,
          verifiedEvents,
          totalEvents: this.events.length,
          failedAtPosition: index + 1,
          message: "An audit record is missing from the chain.",
        };
      }

      const expectedPosition = index + 1;

      if (record.integrity.chainPosition !== expectedPosition) {
        return {
          valid: false,
          verifiedEvents,
          totalEvents: this.events.length,
          failedAtPosition: expectedPosition,
          message: "Audit chain position does not match its expected position.",
        };
      }

      if (
        record.integrity.previousEventHash !== previousEventHash
      ) {
        return {
          valid: false,
          verifiedEvents,
          totalEvents: this.events.length,
          failedAtPosition: expectedPosition,
          message: "Previous-event hash does not match the audit chain.",
        };
      }

      const {
        integrity: _integrity,
        ...event
      } = record;

      const expectedHash = calculateHash(event, previousEventHash);

      if (record.integrity.eventHash !== expectedHash) {
        return {
          valid: false,
          verifiedEvents,
          totalEvents: this.events.length,
          failedAtPosition: expectedPosition,
          message: "Audit event hash verification failed.",
        };
      }

      previousEventHash = record.integrity.eventHash;
      verifiedEvents += 1;
    }

    return {
      valid: true,
      verifiedEvents,
      totalEvents: this.events.length,
      message: "All available audit records passed integrity verification.",
    };
  }

  public getEventCount(): number {
    return this.events.length;
  }

  /**
   * Clears the in-memory chain.
   *
   * Restricted to test and development workflows. Do not expose
   * this method through a production API.
   */
  public clearForTesting(): void {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "Audit records cannot be cleared in production.",
      );
    }

    this.events.length = 0;
  }
}

export const auditService = new AuditService();
