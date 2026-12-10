import { existsSync, readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import manifest from "../../app/manifest";

const mockSendNotification = vi.fn();

const mockDb = {
  select: vi.fn(),
  insert: vi.fn(),
  delete: vi.fn(),
};

vi.mock("../../lib/database/client", () => ({
  getDatabase: () => mockDb,
}));

vi.mock("web-push", () => {
  const api = {
    generateVAPIDKeys: vi.fn(() => ({
      publicKey: "BTestPublicKey123",
      privateKey: "TestPrivateKey456",
    })),
    setVapidDetails: vi.fn(),
    sendNotification: (...args: unknown[]) => mockSendNotification(...args),
  };
  return { default: api, ...api };
});

import {
  getVapidConfig,
  savePushSubscription,
  sendWebPushToUser,
} from "./push.service";
import { createNotification } from "./notification.service";

describe("PWA manifest, service worker, and Web Push (STT 8)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("provides a Lighthouse-compliant PWA manifest with real icon files", () => {
    const mf = manifest();
    expect(mf.name).toContain("HManagers");
    expect(mf.short_name).toBe("HManagers");
    expect(mf.start_url).toBe("/");
    expect(mf.display).toBe("standalone");
    expect(mf.theme_color).toBeTruthy();
    expect(mf.background_color).toBeTruthy();
    expect(mf.icons?.some((i) => i.sizes === "192x192" && i.purpose === "any")).toBe(true);
    expect(mf.icons?.some((i) => i.sizes === "512x512" && i.purpose === "maskable")).toBe(true);

    expect(existsSync("public/icons/icon-192.png")).toBe(true);
    expect(existsSync("public/icons/icon-512.png")).toBe(true);
    expect(existsSync("public/icons/apple-touch-icon.png")).toBe(true);
  });

  it("contains service worker push, fetch, install, activate, and notificationclick handlers", () => {
    expect(existsSync("public/sw.js")).toBe(true);
    const sw = readFileSync("public/sw.js", "utf8");
    expect(sw).toContain('addEventListener("install"');
    expect(sw).toContain('addEventListener("activate"');
    expect(sw).toContain('addEventListener("fetch"');
    expect(sw).toContain('addEventListener("push"');
    expect(sw).toContain('addEventListener("notificationclick"');
  });

  it("generates VAPID keys and stores push subscriptions", async () => {
    const vapid = getVapidConfig();
    expect(vapid.publicKey).toBeTruthy();
    expect(vapid.privateKey).toBeTruthy();

    mockDb.insert.mockReturnValue({
      values: vi.fn().mockReturnValue({
        onConflictDoUpdate: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([
            { id: "sub-1", endpoint: "https://push.example/1" },
          ]),
        }),
      }),
    });

    const saved = await savePushSubscription(
      "user-1",
      {
        endpoint: "https://push.example/1",
        keys: { p256dh: "p256-key", auth: "auth-key" },
      },
      "Mobile Chrome",
    );

    expect(saved.endpoint).toBe("https://push.example/1");
  });

  it("dispatches Web Push notifications when a new invoice notification is created", async () => {
    mockDb.insert.mockReturnValue({
      values: vi.fn().mockReturnValue({
        returning: vi.fn().mockResolvedValue([
          {
            id: "notif-inv-1",
            userId: "tenant-user-1",
            title: "Hóa đơn tiền phòng mới",
            message: "Phòng 101 có hóa đơn tháng 12/2026: 3.500.000 đ",
            type: "invoice",
            link: "/#invoices",
            isRead: false,
            createdAt: new Date(),
          },
        ]),
      }),
    });

    mockDb.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([
          {
            id: "sub-tenant-1",
            endpoint: "https://fcm.googleapis.com/fcm/send/abc",
            p256dh: "key-p256",
            auth: "key-auth",
          },
        ]),
      }),
    });

    mockSendNotification.mockResolvedValue({ statusCode: 201 });

    await createNotification({
      userId: "tenant-user-1",
      title: "Hóa đơn tiền phòng mới",
      message: "Phòng 101 có hóa đơn tháng 12/2026: 3.500.000 đ",
      type: "invoice",
      link: "/#invoices",
    });

    expect(mockSendNotification).toHaveBeenCalledTimes(1);
    const [, rawPayload] = mockSendNotification.mock.calls[0];
    const parsed = JSON.parse(rawPayload as string);
    expect(parsed.title).toContain("Hóa đơn");
    expect(parsed.type).toBe("invoice");
  });

  it("cleans up expired 410 push subscriptions cleanly", async () => {
    mockDb.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue([
          {
            id: "sub-expired",
            endpoint: "https://push.example/expired",
            p256dh: "k1",
            auth: "a1",
          },
        ]),
      }),
    });
    mockSendNotification.mockRejectedValue({ statusCode: 410 });
    mockDb.delete.mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) });

    const res = await sendWebPushToUser("user-1", {
      title: "Test",
      body: "Body",
    });

    expect(res.sentCount).toBe(0);
    expect(res.failedCount).toBe(1);
    expect(mockDb.delete).toHaveBeenCalledTimes(1);
  });
});
