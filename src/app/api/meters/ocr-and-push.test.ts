import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { mockRequireAuthContext, mockReadMeterPhoto, mockDetectAnomaly, mockGetVapid, mockSendPush, mockCreateNotif } =
  vi.hoisted(() => ({
    mockRequireAuthContext: vi.fn(),
    mockReadMeterPhoto: vi.fn(),
    mockDetectAnomaly: vi.fn(),
    mockGetVapid: vi.fn(),
    mockSendPush: vi.fn(),
    mockCreateNotif: vi.fn(),
  }));

vi.mock("../../../lib/auth/with-auth", () => ({
  requireAuthContext: mockRequireAuthContext,
}));

vi.mock("../../../modules/meters/meter-ocr.service", () => ({
  readMeterFromPhoto: mockReadMeterPhoto,
  detectMeterAnomaly: mockDetectAnomaly,
}));

vi.mock("../../../modules/notifications/push.service", () => ({
  getVapidConfig: () => ({ publicKey: mockGetVapid() }),
  sendWebPushToUser: mockSendPush,
  savePushSubscription: vi.fn(),
  deletePushSubscription: vi.fn(),
}));

vi.mock("../../../modules/notifications/notification.service", () => ({
  createNotification: mockCreateNotif,
}));

import { POST as ocrPost } from "./ocr/route";
import { GET as vapidGet } from "../push/vapid-public-key/route";
import { POST as pushTestPost } from "../push/test/route";

describe("/api/meters/ocr & /api/push/* routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAuthContext.mockResolvedValue({ userId: "owner-1", role: "owner" });
  });

  it("extracts meter reading from photo base64 via OCR route", async () => {
    mockReadMeterPhoto.mockResolvedValue({ reading: 1450, confidence: 0.96, anomaly: null });
    const res = await ocrPost(
      new NextRequest("http://localhost/api/meters/ocr", {
        method: "POST",
        body: JSON.stringify({
          imageBase64: "data:image/jpeg;base64,/9j/4AAQ",
          utilityType: "electricity",
          previousValue: 1400,
        }),
      }),
    );
    expect(res.status).toBe(200);
    expect((await res.json()).data.reading).toBe(1450);
  });

  it("serves VAPID public key and triggers test push notification", async () => {
    mockGetVapid.mockReturnValue("BPublicVapidKey123");
    const keyRes = await vapidGet();
    expect(keyRes.status).toBe(200);
    expect((await keyRes.json()).data.publicKey).toBe("BPublicVapidKey123");

    mockCreateNotif.mockResolvedValue(undefined);
    mockSendPush.mockResolvedValue({ sent: 1, failed: 0 });
    const pushRes = await pushTestPost(new NextRequest("http://localhost/api/push/test", { method: "POST" }));
    expect(pushRes.status).toBe(200);
    expect(mockSendPush).toHaveBeenCalledWith("owner-1", expect.objectContaining({ type: "invoice" }));
  });
});
