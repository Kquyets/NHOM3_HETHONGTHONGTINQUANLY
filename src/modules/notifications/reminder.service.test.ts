import { beforeEach, describe, expect, it, vi } from "vitest";

const mockDb = {
  select: vi.fn(),
  insert: vi.fn(),
};

vi.mock("../../lib/database/client", () => ({
  getDatabase: () => mockDb,
}));

import {
  dispatchChannelMessage,
  runScheduledReminders,
  upsertNotificationChannelPreferences,
} from "./reminder.service";

function chainSelect(rows: unknown[]) {
  return {
    from: vi.fn().mockReturnThis(),
    innerJoin: vi.fn().mockReturnThis(),
    leftJoin: vi.fn().mockReturnThis(),
    where: vi.fn().mockResolvedValue(rows),
    limit: vi.fn().mockResolvedValue(rows),
  };
}

describe("automated debt & contract expiry reminders (STT 3)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("allows tenant to choose notification channels and validates Zalo phone", async () => {
    await expect(
      upsertNotificationChannelPreferences("tenant-1", {
        zaloEnabled: true,
        zaloPhone: "123",
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    mockDb.select.mockReturnValueOnce({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue([]),
        }),
      }),
    });
    mockDb.insert.mockReturnValue({
      values: vi.fn().mockReturnValue({
        onConflictDoUpdate: vi.fn().mockResolvedValue(undefined),
      }),
    });

    const prefs = await upsertNotificationChannelPreferences("tenant-1", {
      emailEnabled: true,
      zaloEnabled: true,
      zaloPhone: "0912345678",
      inAppEnabled: true,
    });
    expect(prefs.zaloEnabled).toBe(true);
    expect(prefs.zaloPhone).toBe("0912345678");
  });

  it("flags failed status & error message when contact info is missing for channel", async () => {
    const emailMissing = await dispatchChannelMessage({
      channel: "email",
      contact: null,
      subject: "Test",
      message: "Body",
      recipientUserId: null,
      link: "/",
      type: "invoice",
    });
    expect(emailMissing).toEqual({
      ok: false,
      error: expect.stringContaining("email"),
    });

    const zaloMissing = await dispatchChannelMessage({
      channel: "zalo",
      contact: "",
      subject: "Test",
      message: "Body",
      recipientUserId: null,
      link: "/",
      type: "invoice",
    });
    expect(zaloMissing).toEqual({
      ok: false,
      error: expect.stringContaining("Zalo"),
    });
  });

  it("dispatches reminders for N-day overdue invoices and <=30-day expiring contracts and writes logs", async () => {
    const asOfDate = new Date("2026-12-10T00:00:00Z");

    // 1. Overdue invoice (dueDate 2026-12-05 -> 5 days past due >= 3 days threshold)
    // 2. Expiring contract (endDate 2026-12-25 -> 15 days remaining <= 30 days threshold)
    mockDb.select
      // Query 1: invoices
      .mockReturnValueOnce(
        chainSelect([
          {
            invoiceId: "inv-overdue-1",
            contractId: "ct-1",
            dueDate: "2026-12-05",
            totalAmount: 3_500_000,
            billingPeriodStart: "2026-12-01",
            status: "issued",
            roomNumber: "101",
            propertyName: "Nhà trọ A",
            ownerId: "owner-1",
          },
        ]),
      )
      // Query 2: payments for invoice
      .mockReturnValueOnce(chainSelect([]))
      // Query 3: contractTenants
      .mockReturnValueOnce(
        chainSelect([
          {
            fullName: "Trần Văn Khách",
            phone: "0912345678",
            userId: "tenant-u1",
            email: "khach@example.com",
          },
        ]),
      )
      // Query 4: tenant preferences (email + zalo enabled, no in-app)
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([
              {
                userId: "tenant-u1",
                emailEnabled: true,
                zaloEnabled: true,
                inAppEnabled: false,
                zaloPhone: "0912345678",
                overdueDaysThreshold: 3,
                contractExpiryDaysThreshold: 30,
              },
            ]),
          }),
        }),
      })
      // Query 5: active contracts
      .mockReturnValueOnce(
        chainSelect([
          {
            contractId: "ct-expiring-1",
            endDate: "2026-12-25",
            roomNumber: "102",
            propertyName: "Nhà trọ A",
            ownerId: "owner-1",
            ownerEmail: "owner@example.com",
            ownerPhone: "0988888888",
          },
        ]),
      )
      // Query 6: owner preferences
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([
              {
                userId: "owner-1",
                emailEnabled: true,
                zaloEnabled: false,
                inAppEnabled: false,
                zaloPhone: null,
                overdueDaysThreshold: 3,
                contractExpiryDaysThreshold: 30,
              },
            ]),
          }),
        }),
      });

    let seq = 0;
    mockDb.insert.mockImplementation(() => ({
      values: vi.fn((vals: Record<string, unknown>) => ({
        returning: vi.fn().mockResolvedValue([
          {
            id: `log-${++seq}`,
            ...vals,
            sentAt: vals.sentAt ?? null,
            createdAt: asOfDate,
          },
        ]),
      })),
    }));

    const summary = await runScheduledReminders({
      ownerId: "owner-1",
      overdueDaysThreshold: 3,
      contractExpiryDaysThreshold: 30,
      asOfDate,
    });

    expect(summary.overdueInvoicesMatched).toBe(1);
    expect(summary.expiringContractsMatched).toBe(1);
    expect(summary.sentCount).toBe(3); // email + zalo for tenant, email for owner
    expect(summary.failedCount).toBe(0);
    expect(summary.logs.map((l) => `${l.reminderType}:${l.channel}`)).toEqual([
      "overdue_invoice:email",
      "overdue_invoice:zalo",
      "contract_expiry:email",
    ]);
  });
});
