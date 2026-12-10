import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { mockRequireAuthContext, mockGetPrefs, mockUpsertPrefs, mockRunReminders, mockListLogs } =
  vi.hoisted(() => ({
    mockRequireAuthContext: vi.fn(),
    mockGetPrefs: vi.fn(),
    mockUpsertPrefs: vi.fn(),
    mockRunReminders: vi.fn(),
    mockListLogs: vi.fn(),
  }));

vi.mock("../../../../lib/auth/with-auth", () => ({
  requireAuthContext: mockRequireAuthContext,
}));

vi.mock("../../../../modules/notifications/reminder.service", () => ({
  getNotificationChannelPreferences: mockGetPrefs,
  upsertNotificationChannelPreferences: mockUpsertPrefs,
  runScheduledReminders: mockRunReminders,
  listReminderLogs: mockListLogs,
}));

import { GET as getPrefs, PUT as putPrefs } from "./route";
import { POST as postRunReminders } from "../../reminders/run/route";
import { GET as getReminderLogs } from "../../reminders/logs/route";

describe("/api/notifications/preferences & /api/reminders routes", () => {
  const origCronSecret = process.env.CRON_SECRET;

  beforeEach(() => {
    vi.clearAllMocks();
    delete process.env.CRON_SECRET;
    mockRequireAuthContext.mockResolvedValue({ userId: "owner-1", role: "owner" });
  });

  afterEach(() => {
    if (origCronSecret !== undefined) process.env.CRON_SECRET = origCronSecret;
    else delete process.env.CRON_SECRET;
  });

  it("reads and updates notification channel preferences", async () => {
    mockGetPrefs.mockResolvedValue({ emailEnabled: true, zaloEnabled: false, inAppEnabled: true });
    const getRes = await getPrefs(new NextRequest("http://localhost/api/notifications/preferences"));
    expect(getRes.status).toBe(200);

    mockUpsertPrefs.mockResolvedValue({ emailEnabled: true, zaloEnabled: true, zaloPhone: "0901234567" });
    const putRes = await putPrefs(
      new NextRequest("http://localhost/api/notifications/preferences", {
        method: "PUT",
        body: JSON.stringify({ zaloEnabled: true, zaloPhone: "0901234567", overdueDaysThreshold: 5 }),
      }),
    );
    expect(putRes.status).toBe(200);
    expect(mockUpsertPrefs).toHaveBeenCalledWith(
      "owner-1",
      expect.objectContaining({ zaloEnabled: true, zaloPhone: "0901234567", overdueDaysThreshold: 5 }),
    );
  });

  it("allows cron scheduler with valid x-cron-secret without user JWT", async () => {
    process.env.CRON_SECRET = "cron-xyz";
    mockRunReminders.mockResolvedValue({ sentCount: 4, failedCount: 0 });

    const res = await postRunReminders(
      new NextRequest("http://localhost/api/reminders/run", {
        method: "POST",
        headers: { "x-cron-secret": "cron-xyz" },
        body: JSON.stringify({ overdueDaysThreshold: 3, contractExpiryDaysThreshold: 30 }),
      }),
    );
    expect(res.status).toBe(200);
    expect(mockRequireAuthContext).not.toHaveBeenCalled();
    expect(mockRunReminders).toHaveBeenCalledWith(
      expect.objectContaining({ overdueDaysThreshold: 3, contractExpiryDaysThreshold: 30 }),
    );
  });

  it("blocks tenants from manual reminder sweep and fetches logs for staff", async () => {
    mockRequireAuthContext.mockResolvedValue({ userId: "tenant-1", role: "tenant" });
    const forbiddenRes = await postRunReminders(
      new NextRequest("http://localhost/api/reminders/run", { method: "POST" }),
    );
    expect(forbiddenRes.status).toBe(403);

    mockRequireAuthContext.mockResolvedValue({ userId: "owner-1", role: "owner" });
    mockListLogs.mockResolvedValue([{ id: "log-1", status: "sent" }]);
    const logsRes = await getReminderLogs(new NextRequest("http://localhost/api/reminders/logs"));
    expect(logsRes.status).toBe(200);
    expect((await logsRes.json()).data.logs).toHaveLength(1);
  });
});
