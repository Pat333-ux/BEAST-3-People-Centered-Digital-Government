
import { randomUUID } from "node:crypto";

export type NotificationChannel = "email" | "sms" | "in_app";

export type NotificationPriority = "low" | "normal" | "high" | "urgent";

export type NotificationStatus =
  | "pending"
  | "sent"
  | "failed"
  | "cancelled";

export type NotificationCategory =
  | "application_update"
  | "referral_update"
  | "allocation_update"
  | "complaint_update"
  | "appeal_update"
  | "deadline_reminder"
  | "agency_alert"
  | "system_notice";

export interface NotificationRecipient {
  recipientId: string;
  email?: string;
  phone?: string;
  inAppEnabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
}

export interface NotificationRequest {
  recipientId: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  subject: string;
  message: string;
  channels: NotificationChannel[];
  relatedRecordId?: string;
  scheduledAt?: string;
  expiresAt?: string;
  idempotencyKey: string;
}

export interface NotificationRecord {
  id: string;
  recipientId: string;
  category: NotificationCategory;
  priority: NotificationPriority;
  subject: string;
  message: string;
  channels: NotificationChannel[];
  status: NotificationStatus;
  relatedRecordId?: string;
  createdAt: string;
  scheduledAt: string;
  expiresAt?: string;
  sentAt?: string;
  failureReason?: string;
  idempotencyKey: string;
}

export interface NotificationActor {
  actorId: string;
  permissions: string[];
}

export interface NotificationAuditEvent {
  id: string;
  actorId: string;
  action: string;
  notificationId: string;
  timestamp: string;
  details: Record<string, unknown>;
}

export interface NotificationRepository {
  findByIdempotencyKey(
    key: string
  ): Promise<NotificationRecord | null>;

  findById(
    id: string
  ): Promise<NotificationRecord | null>;

  create(
    record: NotificationRecord
  ): Promise<NotificationRecord>;

  update(
    record: NotificationRecord
  ): Promise<NotificationRecord>;

  getRecipient(
    recipientId: string
  ): Promise<NotificationRecipient | null>;

  appendAuditEvent(
    event: NotificationAuditEvent
  ): Promise<void>;
}

export interface NotificationDeliveryProvider {
  sendEmail(input: {
    recipient: string;
    subject: string;
    message: string;
  }): Promise<{ success: boolean; reason?: string }>;

  sendSms(input: {
    recipient: string;
    message: string;
  }): Promise<{ success: boolean; reason?: string }>;

  sendInApp(input: {
    recipientId: string;
    subject: string;
    message: string;
    notificationId: string;
  }): Promise<{ success: boolean; reason?: string }>;
}

const ALLOWED_CATEGORIES: NotificationCategory[] = [
  "application_update",
  "referral_update",
  "allocation_update",
  "complaint_update",
  "appeal_update",
  "deadline_reminder",
  "agency_alert",
  "system_notice"
];

const ALLOWED_PRIORITIES: NotificationPriority[] = [
  "low",
  "normal",
  "high",
  "urgent"
];

export class NotificationService {
  constructor(
    private readonly repository: NotificationRepository,
    private readonly delivery: NotificationDeliveryProvider
  ) {}

  async createNotification(
    actor: NotificationActor,
    request: NotificationRequest
  ): Promise<NotificationRecord> {
    this.requirePermission(actor, "notifications:create");
    this.validateRequest(request);

    const existing =
      await this.repository.findByIdempotencyKey(
        request.idempotencyKey
      );

    if (existing) {
      return existing;
    }

    const recipient = await this.repository.getRecipient(
      request.recipientId
    );

    if (!recipient) {
      throw new Error("Notification recipient was not found.");
    }

    const allowedChannels = this.getAllowedChannels(
      recipient,
      request.channels
    );

    if (allowedChannels.length === 0) {
      throw new Error(
        "Recipient has no enabled delivery channel for this notification."
      );
    }

    const now = new Date();
    const scheduledAt = request.scheduledAt
      ? new Date(request.scheduledAt)
      : now;

    if (scheduledAt.getTime() < now.getTime() - 60_000) {
      throw new Error(
        "Scheduled notification time cannot be in the past."
      );
    }

    const record: NotificationRecord = {
      id: randomUUID(),
      recipientId: request.recipientId,
      category: request.category,
      priority: request.priority,
      subject: request.subject.trim(),
      message: request.message.trim(),
      channels: allowedChannels,
      status: "pending",
      relatedRecordId: request.relatedRecordId,
      createdAt: now.toISOString(),
      scheduledAt: scheduledAt.toISOString(),
      expiresAt: request.expiresAt,
      idempotencyKey: request.idempotencyKey
    };

    const saved = await this.repository.create(record);

    await this.audit(
      actor.actorId,
      "notification.created",
      saved.id,
      {
        category: saved.category,
        priority: saved.priority,
        channels: saved.channels
      }
    );

    return saved;
  }

  async deliverNotification(
    actor: NotificationActor,
    notificationId: string
  ): Promise<NotificationRecord> {
    this.requirePermission(actor, "notifications:deliver");

    const notification = await this.repository.findById(
      notificationId
    );

    if (!notification) {
      throw new Error("Notification was not found.");
    }

    if (notification.status !== "pending") {
      throw new Error(
        `Notification cannot be delivered from status: ${notification.status}.`
      );
    }

    const now = new Date();

    if (new Date(notification.scheduledAt) > now) {
      throw new Error("Notification is not scheduled for delivery yet.");
    }

    if (
      notification.expiresAt &&
      new Date(notification.expiresAt) <= now
    ) {
      const expired: NotificationRecord = {
        ...notification,
        status: "cancelled",
        failureReason: "Notification expired before delivery."
      };

      const saved = await this.repository.update(expired);

      await this.audit(
        actor.actorId,
        "notification.expired",
        saved.id,
        {}
      );

      return saved;
    }

    const recipient = await this.repository.getRecipient(
      notification.recipientId
    );

    if (!recipient) {
      throw new Error("Notification recipient was not found.");
    }

    const results: Array<{
      channel: NotificationChannel;
      success: boolean;
      reason?: string;
    }> = [];

    for (const channel of notification.channels) {
      try {
        let result: { success: boolean; reason?: string };

        if (channel === "email") {
          if (!recipient.email || !recipient.emailEnabled) {
            result = {
              success: false,
              reason: "Email delivery is unavailable."
            };
          } else {
            result = await this.delivery.sendEmail({
              recipient: recipient.email,
              subject: notification.subject,
              message: notification.message
            });
          }
        } else if (channel === "sms") {
          if (!recipient.phone || !recipient.smsEnabled) {
            result = {
              success: false,
              reason: "SMS delivery is unavailable."
            };
          } else {
            result = await this.delivery.sendSms({
              recipient: recipient.phone,
              message: notification.message
            });
          }
        } else {
          if (!recipient.inAppEnabled) {
            result = {
              success: false,
              reason: "In-app delivery is unavailable."
            };
          } else {
            result = await this.delivery.sendInApp({
              recipientId: recipient.recipientId,
              subject: notification.subject,
              message: notification.message,
              notificationId: notification.id
            });
          }
        }

        results.push({
          channel,
          success: result.success,
          reason: result.reason
        });
      } catch (error) {
        results.push({
          channel,
          success: false,
          reason:
            error instanceof Error
              ? error.message
              : "Unknown delivery error."
        });
      }
    }

    const successful = results.some((result) => result.success);
    const failedReasons = results
      .filter((result) => !result.success)
      .map((result) => `${result.channel}: ${result.reason}`);

    const updated: NotificationRecord = {
      ...notification,
      status: successful ? "sent" : "failed",
      sentAt: successful ? new Date().toISOString() : undefined,
      failureReason:
        failedReasons.length > 0
          ? failedReasons.join("; ")
          : undefined
    };

    const saved = await this.repository.update(updated);

    await this.audit(
      actor.actorId,
      successful
        ? "notification.delivered"
        : "notification.delivery_failed",
      saved.id,
      {
        results
      }
    );

    return saved;
  }

  async cancelNotification(
    actor: NotificationActor,
    notificationId: string
  ): Promise<NotificationRecord> {
    this.requirePermission(actor, "notifications:cancel");

    const notification = await this.repository.findById(
      notificationId
    );

    if (!notification) {
      throw new Error("Notification was not found.");
    }

    if (notification.status !== "pending") {
      throw new Error(
        "Only pending notifications can be cancelled."
      );
    }

    const updated: NotificationRecord = {
      ...notification,
      status: "cancelled"
    };

    const saved = await this.repository.update(updated);

    await this.audit(
      actor.actorId,
      "notification.cancelled",
      saved.id,
      {}
    );

    return saved;
  }

  private getAllowedChannels(
    recipient: NotificationRecipient,
    requested: NotificationChannel[]
  ): NotificationChannel[] {
    return requested.filter((channel) => {
      if (channel === "email") {
        return recipient.emailEnabled && Boolean(recipient.email);
      }

      if (channel === "sms") {
        return recipient.smsEnabled && Boolean(recipient.phone);
      }

      return recipient.inAppEnabled;
    });
  }

  private validateRequest(
    request: NotificationRequest
  ): void {
    if (!request.recipientId?.trim()) {
      throw new Error("Recipient ID is required.");
    }

    if (!ALLOWED_CATEGORIES.includes(request.category)) {
      throw new Error("Invalid notification category.");
    }

    if (!ALLOWED_PRIORITIES.includes(request.priority)) {
      throw new Error("Invalid notification priority.");
    }

    if (!request.subject?.trim() || request.subject.length > 180) {
      throw new Error(
        "Subject is required and must not exceed 180 characters."
      );
    }

    if (!request.message?.trim() || request.message.length > 5000) {
      throw new Error(
        "Message is required and must not exceed 5,000 characters."
      );
    }

    if (
      !Array.isArray(request.channels) ||
      request.channels.length === 0
    ) {
      throw new Error("At least one delivery channel is required.");
    }

    const validChannels: NotificationChannel[] = [
      "email",
      "sms",
      "in_app"
    ];

    if (
      request.channels.some(
        (channel) => !validChannels.includes(channel)
      )
    ) {
      throw new Error("Invalid notification delivery channel.");
    }

    if (!request.idempotencyKey?.trim()) {
      throw new Error("An idempotency key is required.");
    }

    if (
      request.scheduledAt &&
      Number.isNaN(Date.parse(request.scheduledAt))
    ) {
      throw new Error("Invalid scheduled notification date.");
    }

    if (
      request.expiresAt &&
      Number.isNaN(Date.parse(request.expiresAt))
    ) {
      throw new Error("Invalid notification expiration date.");
    }

    if (
      request.scheduledAt &&
      request.expiresAt &&
      Date.parse(request.expiresAt) <= Date.parse(request.scheduledAt)
    ) {
      throw new Error(
        "Expiration must be later than the scheduled delivery time."
      );
    }
  }

  private requirePermission(
    actor: NotificationActor,
    permission: string
  ): void {
    if (
      !actor?.actorId ||
      !Array.isArray(actor.permissions) ||
      !actor.permissions.includes(permission)
    ) {
      throw new Error("Unauthorized notification operation.");
    }
  }

  private async audit(
    actorId: string,
    action: string,
    notificationId: string,
    details: Record<string, unknown>
  ): Promise<void> {
    await this.repository.appendAuditEvent({
      id: randomUUID(),
      actorId,
      action,
      notificationId,
      timestamp: new Date().toISOString(),
      details
    });
  }
}
