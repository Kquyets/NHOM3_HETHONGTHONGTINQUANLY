import { and, eq } from "drizzle-orm";
import * as webpush from "web-push";
import { AppError } from "../../errors/app-error";
import { getDatabase } from "../../lib/database/client";
import { pushSubscriptions } from "../../lib/database/schema";

export interface PushSubscriptionInput {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface WebPushPayload {
  title: string;
  body: string;
  url?: string;
  type?: string;
}

const globalForVapid = globalThis as unknown as {
  __hmanagersVapidKeys?: { publicKey: string; privateKey: string };
};

export function getVapidConfig(): {
  publicKey: string;
  privateKey: string;
  subject: string;
} {
  const envPublic = process.env.VAPID_PUBLIC_KEY?.trim();
  const envPrivate = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject = process.env.VAPID_SUBJECT?.trim() || "mailto:admin@hmanagers.local";

  if (envPublic && envPrivate) {
    return { publicKey: envPublic, privateKey: envPrivate, subject };
  }

  if (!globalForVapid.__hmanagersVapidKeys) {
    globalForVapid.__hmanagersVapidKeys = webpush.generateVAPIDKeys();
  }

  return {
    publicKey: globalForVapid.__hmanagersVapidKeys.publicKey,
    privateKey: globalForVapid.__hmanagersVapidKeys.privateKey,
    subject,
  };
}

export async function savePushSubscription(
  userId: string,
  subscription: PushSubscriptionInput,
  userAgent: string | null,
): Promise<{ id: string; endpoint: string }> {
  if (
    !subscription?.endpoint ||
    !subscription?.keys?.p256dh ||
    !subscription?.keys?.auth
  ) {
    throw new AppError("VALIDATION_ERROR", "Thông tin PushSubscription không hợp lệ.", []);
  }

  const db = getDatabase();
  const now = new Date();
  const [saved] = await db
    .insert(pushSubscriptions)
    .values({
      userId,
      endpoint: subscription.endpoint.trim(),
      p256dh: subscription.keys.p256dh.trim(),
      auth: subscription.keys.auth.trim(),
      userAgent,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [pushSubscriptions.endpoint],
      set: {
        userId,
        p256dh: subscription.keys.p256dh.trim(),
        auth: subscription.keys.auth.trim(),
        userAgent,
        updatedAt: now,
      },
    })
    .returning({
      id: pushSubscriptions.id,
      endpoint: pushSubscriptions.endpoint,
    });

  return saved;
}

export async function removePushSubscription(
  userId: string,
  endpoint: string,
): Promise<void> {
  const db = getDatabase();
  await db
    .delete(pushSubscriptions)
    .where(
      and(
        eq(pushSubscriptions.userId, userId),
        eq(pushSubscriptions.endpoint, endpoint),
      ),
    );
}

export async function sendWebPushToUser(
  userId: string,
  payload: WebPushPayload,
): Promise<{ sentCount: number; failedCount: number }> {
  const db = getDatabase();
  let subs: Array<{
    id: string;
    endpoint: string;
    p256dh: string;
    auth: string;
  }> = [];

  try {
    const rows = await db
      .select({
        id: pushSubscriptions.id,
        endpoint: pushSubscriptions.endpoint,
        p256dh: pushSubscriptions.p256dh,
        auth: pushSubscriptions.auth,
      })
      .from(pushSubscriptions)
      .where(eq(pushSubscriptions.userId, userId));
    subs = Array.isArray(rows) ? rows : [];
  } catch {
    return { sentCount: 0, failedCount: 0 };
  }

  if (subs.length === 0) {
    return { sentCount: 0, failedCount: 0 };
  }

  const vapid = getVapidConfig();
  webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);

  const messageJson = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url || "/",
    type: payload.type || "system",
  });

  let sentCount = 0;
  let failedCount = 0;

  for (const sub of subs) {
    try {
      await webpush.sendNotification(
        {
          endpoint: sub.endpoint,
          keys: { p256dh: sub.p256dh, auth: sub.auth },
        },
        messageJson,
      );
      sentCount += 1;
    } catch (err: unknown) {
      failedCount += 1;
      const statusCode =
        typeof err === "object" && err !== null && "statusCode" in err
          ? Number((err as { statusCode?: unknown }).statusCode)
          : 0;
      if (statusCode === 404 || statusCode === 410) {
        await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, sub.id));
      }
    }
  }

  return { sentCount, failedCount };
}
