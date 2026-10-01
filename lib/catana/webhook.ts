import crypto from "crypto";
import { safeRemoteFetch } from "./safe-remote-fetch";

export interface CatalogueWebhookPayload<T = Record<string, unknown>> {
  event_id: string;
  event_type:
    | "catalogue.track.ingested"
    | "catalogue.recording.updated"
    | "catalogue.split_sheet.created"
    | "catalogue.split_sheet.sent"
    | "catalogue.asset.uploaded";
  occurred_at: string;
  schema_version: string;
  idempotency_key: string;
  data: T;
}

export interface WebhookDeliveryResult {
  success: boolean;
  statusCode?: number;
  error?: string;
  eventId: string;
  deliveryTimeMs: number;
}

/**
 * Sign payload using HMAC-SHA256
 */
export function signCatalogueWebhookPayload(payloadString: string, secret: string): string {
  const hmac = crypto.createHmac("sha256", secret);
  hmac.update(payloadString);
  return `v1=${hmac.digest("hex")}`;
}

/**
 * Dispatches an outbound webhook payload to an endpoint with retry and HMAC signature.
 */
export async function dispatchCatalogueWebhook<T = Record<string, unknown>>(options: {
  url: string;
  secret?: string;
  eventType: CatalogueWebhookPayload["event_type"];
  idempotencyKey?: string;
  data: T;
}): Promise<WebhookDeliveryResult> {
  const { url, secret = process.env.CATANA_WEBHOOK_SECRET, eventType, data } = options;
  const eventId = `evt_${Date.now()}_${crypto.randomBytes(6).toString("hex")}`;

  // Fail closed: a signature made with a shared public default proves nothing,
  // so receivers could be fed forged events. Refuse to send until configured.
  if (!secret) {
    console.error("[catana/webhook] CATANA_WEBHOOK_SECRET is not configured; delivery skipped");
    return { success: false, error: "Webhook signing is not configured", eventId, deliveryTimeMs: 0 };
  }
  const occurredAt = new Date().toISOString();
  const idempotencyKey = options.idempotencyKey || `wh:${eventType}:${eventId}`;

  const payload: CatalogueWebhookPayload<T> = {
    event_id: eventId,
    event_type: eventType,
    occurred_at: occurredAt,
    schema_version: "1.0",
    idempotency_key: idempotencyKey,
    data,
  };

  const bodyString = JSON.stringify(payload);
  const signature = signCatalogueWebhookPayload(bodyString, secret);

  const startTime = Date.now();
  let lastError: string | undefined;
  let lastStatus: number | undefined;

  // Attempt delivery (up to 2 attempts for transient errors)
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await safeRemoteFetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Catalogue-Event": eventType,
          "X-Catalogue-Event-ID": eventId,
          "X-Catalogue-Timestamp": occurredAt,
          "X-Catalogue-Signature": signature,
          "Idempotency-Key": idempotencyKey,
          "User-Agent": "Catana-Catalogue-Agent/1.0",
        },
        body: bodyString,
        maxBytes: 64 * 1024,
        maxRedirects: 0,
      });

      lastStatus = res.status;
      if (res.status >= 200 && res.status < 300) {
        return {
          success: true,
          statusCode: res.status,
          eventId,
          deliveryTimeMs: Date.now() - startTime,
        };
      }

      // 4xx client errors (except 429) shouldn't be retried
      if (res.status >= 400 && res.status < 500 && res.status !== 429) {
        return {
          success: false,
          statusCode: res.status,
          error: `Webhook destination returned ${res.status}`,
          eventId,
          deliveryTimeMs: Date.now() - startTime,
        };
      }

      lastError = `Status ${res.status}`;
    } catch (err) {
      lastError = err instanceof Error ? err.message : String(err);
    }

    if (attempt < 2) {
      await new Promise((resolve) => setTimeout(resolve, 800));
    }
  }

  return {
    success: false,
    statusCode: lastStatus,
    error: lastError || "Webhook delivery failed after retry",
    eventId,
    deliveryTimeMs: Date.now() - startTime,
  };
}
