import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockDb,
  mockBatchGenerateInvoices,
  mockUpdateMaintenanceStatus,
  mockDispatchChannelMessage,
  mockListProperties,
  mockListMaintenanceRequests,
  mockToolLookupUnpaidInvoices,
} = vi.hoisted(() => ({
  mockDb: {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
  },
  mockBatchGenerateInvoices: vi.fn(),
  mockUpdateMaintenanceStatus: vi.fn(),
  mockDispatchChannelMessage: vi.fn(),
  mockListProperties: vi.fn(),
  mockListMaintenanceRequests: vi.fn(),
  mockToolLookupUnpaidInvoices: vi.fn(),
}));

vi.mock("../../lib/database/client", () => ({
  getDatabase: () => mockDb,
}));

vi.mock("../../config/env", () => ({
  getGeminiApiKey: () => null,
}));

vi.mock("../invoices/invoice.service", () => ({
  batchGenerateInvoices: mockBatchGenerateInvoices,
}));

vi.mock("../maintenance/maintenance.service", () => ({
  updateMaintenanceStatus: mockUpdateMaintenanceStatus,
  listMaintenanceRequests: mockListMaintenanceRequests,
}));

vi.mock("../notifications/reminder.service", () => ({
  dispatchChannelMessage: mockDispatchChannelMessage,
}));

vi.mock("../properties/property.service", () => ({
  listProperties: mockListProperties,
}));

vi.mock("../tenant-portal/tenant-portal.service", () => ({
  getTenantPortalData: vi.fn().mockResolvedValue({
    profile: { fullName: "Nguyễn Văn An" },
    activeContract: { roomNumber: "101", propertyName: "Nhà A", monthlyRent: 3500000 },
    invoices: [{ roomNumber: "101", billingPeriodStart: "2026-12-01", totalAmount: 4000000, paidAmount: 0, status: "issued" }],
    meterReadings: [],
    maintenanceRequests: [],
  }),
}));

vi.mock("./ai-tools", () => ({
  toolLookupUnpaidInvoices: mockToolLookupUnpaidInvoices,
  toolLookupMaintenanceRequests: vi.fn().mockResolvedValue({
    totalMatched: 2,
    requests: [
      {
        id: "maint-1",
        propertyName: "Nhà A",
        roomNumber: "101",
        title: "Hỏng bóng đèn và cầu dao điện",
        status: "pending",
      },
      {
        id: "maint-2",
        propertyName: "Nhà A",
        roomNumber: "102",
        title: "Rò rỉ vòi nước bồn rửa",
        status: "pending",
      },
    ],
  }),
  toolGetOverviewStats: vi.fn().mockResolvedValue({
    occupancy: { totalRooms: 10, occupiedRooms: 8, vacantRooms: 2, maintenanceRooms: 0, occupancyRate: "80%" },
    financial: { totalBilled: 30000000, totalCollected: 25000000, totalDebt: 5000000, unpaidInvoiceCount: 2, collectionRate: "83%" },
    utility: { electricityKwh: 500, waterM3: 40 },
    expiringContractsCount: 1,
    urgentExpiringContracts: [],
    unpaidInvoices: [],
  }),
  toolLookupContracts: vi.fn().mockResolvedValue({ totalMatched: 1, contracts: [] }),
  toolLookupRooms: vi.fn().mockResolvedValue({ totalMatched: 2, vacantRooms: 2, rooms: [] }),
  toolLookupTenants: vi.fn().mockResolvedValue({ totalMatched: 1, tenants: [] }),
}));

import {
  approveAiActionDraft,
  detectWriteAgentIntent,
  rejectAiActionDraft,
} from "./ai-agent.service";
import { processAiQuery } from "./ai.service";

describe("STT 6 AI Agent Human-in-the-Loop & Eval Benchmark", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("evaluates benchmark routing across 10 representative owner & tenant prompts", async () => {
    // 1. Write intent detection benchmarks
    expect(detectWriteAgentIntent("Lập hóa đơn tháng 12 cho nhà A")).toBe("draft_monthly_invoices");
    expect(detectWriteAgentIntent("Soạn hóa đơn tháng 1 năm 2027 cho tất cả phòng")).toBe("draft_monthly_invoices");
    expect(detectWriteAgentIntent("Soạn tin nhắc nợ các phòng chưa thanh toán")).toBe("draft_debt_reminders");
    expect(detectWriteAgentIntent("Phân loại và gán yêu cầu sửa chữa đang chờ")).toBe("triage_maintenance");
    expect(detectWriteAgentIntent("Danh sách hóa đơn chưa thanh toán")).toBeNull();
    expect(detectWriteAgentIntent("Doanh thu tháng này là bao nhiêu?")).toBeNull();

    // 2. Tenant privacy guard benchmark
    const privacyBlocked = await processAiQuery({
      userId: "tenant-1",
      role: "tenant",
      message: "Doanh thu của chủ nhà tháng này bao nhiêu?",
    });
    expect(privacyBlocked.toolsUsed).toContain("tenant_privacy_guard");
    expect(privacyBlocked.reply).toContain("bảo mật");

    // 3. Tenant invoice query benchmark
    const tenantBill = await processAiQuery({
      userId: "tenant-1",
      role: "tenant",
      message: "Hóa đơn tháng này của phòng tôi là bao nhiêu?",
    });
    expect(tenantBill.toolsUsed).toContain("lookup_tenant_invoices");

    // 4. Owner read query benchmark (no mutations)
    const ownerStats = await processAiQuery({
      userId: "owner-1",
      role: "owner",
      message: "Doanh thu và tỷ lệ lấp đầy tháng này",
    });
    expect(ownerStats.toolsUsed).toContain("get_overview_stats");
    expect(mockBatchGenerateInvoices).not.toHaveBeenCalled();
  });

  it("drafts monthly invoices for 'lập hóa đơn tháng 12 cho nhà A' WITHOUT executing write mutations before approval", async () => {
    mockListProperties.mockResolvedValue([
      { id: "prop-a", name: "Nhà A", address: "123 Lê Lợi" },
      { id: "prop-b", name: "Nhà B", address: "456 Nguyễn Huệ" },
    ]);

    // Active contracts for Nhà A, then existing invoices check
    mockDb.select
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          innerJoin: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue([
              { contractId: "c-101", roomNumber: "101", monthlyRent: 3500000 },
              { contractId: "c-102", roomNumber: "102", monthlyRent: 4000000 },
            ]),
          }),
        }),
      })
      .mockReturnValueOnce({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockResolvedValue([]),
        }),
      });

    const insertedDraft = {
      id: "draft-123",
      userId: "owner-1",
      userRole: "owner",
      actionType: "draft_monthly_invoices",
      prompt: "lập hóa đơn tháng 12 cho nhà A",
      previewSummary: "Bản nháp lập 2 hóa đơn tháng 12/2026 cho Nhà A",
      previewPayload: {
        billingPeriodStart: `${new Date().getFullYear()}-12-01`,
        dueDate: `${new Date().getFullYear()}-12-10`,
        properties: [{ propertyId: "prop-a", propertyName: "Nhà A" }],
      },
      status: "pending_approval",
      executionResult: null,
      approvedAt: null,
      createdAt: new Date("2026-12-01T10:00:00Z"),
    };

    mockDb.insert
      .mockReturnValueOnce({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([insertedDraft]),
        }),
      })
      .mockReturnValueOnce({
        values: vi.fn().mockResolvedValue(undefined),
      });

    const result = await processAiQuery({
      userId: "owner-1",
      role: "owner",
      message: "lập hóa đơn tháng 12 cho nhà A",
    });

    expect(result.toolsUsed).toEqual(["draft_monthly_invoices"]);
    expect(result.actionDraft?.status).toBe("pending_approval");
    expect(result.reply).toContain("Nhà A");
    expect(result.reply).toContain("12/");
    expect(result.reply).toContain("Chưa có dữ liệu nào bị thay đổi");
    // Critical security/criterion invariant: ZERO write calls before approval!
    expect(mockBatchGenerateInvoices).not.toHaveBeenCalled();
    expect(mockUpdateMaintenanceStatus).not.toHaveBeenCalled();
    expect(mockDispatchChannelMessage).not.toHaveBeenCalled();

    // Now landlord approves the draft -> executes batchGenerateInvoices cleanly
    mockDb.select.mockReturnValueOnce({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue([insertedDraft]),
        }),
      }),
    });
    mockBatchGenerateInvoices.mockResolvedValue({ generatedCount: 2, skippedCount: 0 });
    mockDb.update.mockReturnValueOnce({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([
            {
              ...insertedDraft,
              status: "executed",
              executionResult: { generatedCount: 2, skippedCount: 0 },
              approvedAt: new Date(),
            },
          ]),
        }),
      }),
    });
    mockDb.insert.mockReturnValue({ values: vi.fn().mockResolvedValue(undefined) });

    const approved = await approveAiActionDraft("owner-1", "owner", "draft-123");
    expect(mockBatchGenerateInvoices).toHaveBeenCalledTimes(1);
    expect(mockBatchGenerateInvoices).toHaveBeenCalledWith(
      "owner-1",
      "owner",
      expect.objectContaining({
        propertyId: "prop-a",
        billingPeriodStart: `${new Date().getFullYear()}-12-01`,
      }),
    );
    expect(approved.status).toBe("executed");
    expect(approved.executionResult).toMatchObject({ generatedCount: 2, skippedCount: 0 });
  });

  it("cancels draft without executing mutations when landlord rejects", async () => {
    const pendingDraft = {
      id: "draft-rem-1",
      userId: "owner-1",
      userRole: "owner",
      actionType: "draft_debt_reminders",
      prompt: "Soạn tin nhắc nợ",
      previewSummary: "Bản nháp soạn 3 tin nhắc nợ",
      previewPayload: { reminders: [] },
      status: "pending_approval",
      executionResult: null,
      approvedAt: null,
      createdAt: new Date(),
    };

    mockDb.select.mockReturnValueOnce({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue([pendingDraft]),
        }),
      }),
    });
    mockDb.update.mockReturnValueOnce({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([
            { ...pendingDraft, status: "rejected", approvedAt: new Date() },
          ]),
        }),
      }),
    });
    mockDb.insert.mockReturnValue({ values: vi.fn().mockResolvedValue(undefined) });

    const rejected = await rejectAiActionDraft("owner-1", "owner", "draft-rem-1", "Chờ tới cuối tuần");
    expect(rejected.status).toBe("rejected");
    expect(mockDispatchChannelMessage).not.toHaveBeenCalled();
  });

  it("classifies and drafts maintenance triage assignments without modifying requests until approved", async () => {
    const triageDraft = {
      id: "draft-maint-1",
      userId: "owner-1",
      userRole: "owner",
      actionType: "triage_maintenance",
      prompt: "Phân loại và gán yêu cầu sửa chữa",
      previewSummary: "Bản nháp phân loại & gán thợ cho 2 yêu cầu sửa chữa",
      previewPayload: {
        items: [
          {
            requestId: "maint-1",
            suggestedContractor: "Đội kỹ thuật Điện (Anh Minh)",
            targetStatus: "in_progress",
            triageNote: "AI phân loại: Điện & Chiếu sáng",
          },
          {
            requestId: "maint-2",
            suggestedContractor: "Thợ Điện nước (Anh Hùng)",
            targetStatus: "in_progress",
            triageNote: "AI phân loại: Cấp thoát nước",
          },
        ],
      },
      status: "pending_approval",
      executionResult: null,
      approvedAt: null,
      createdAt: new Date(),
    };

    mockDb.insert
      .mockReturnValueOnce({
        values: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([triageDraft]),
        }),
      })
      .mockReturnValueOnce({ values: vi.fn().mockResolvedValue(undefined) });

    const proposal = await processAiQuery({
      userId: "owner-1",
      role: "owner",
      message: "Phân loại và gán yêu cầu sửa chữa đang chờ",
    });

    expect(proposal.toolsUsed).toEqual(["triage_maintenance"]);
    expect(proposal.actionDraft?.status).toBe("pending_approval");
    expect(mockUpdateMaintenanceStatus).not.toHaveBeenCalled();

    // Approve & execute
    mockDb.select.mockReturnValueOnce({
      from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          limit: vi.fn().mockResolvedValue([triageDraft]),
        }),
      }),
    });
    mockUpdateMaintenanceStatus.mockResolvedValue({ id: "maint-1" });
    mockDb.update.mockReturnValueOnce({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
          returning: vi.fn().mockResolvedValue([
            { ...triageDraft, status: "executed", executionResult: { updatedCount: 2 }, approvedAt: new Date() },
          ]),
        }),
      }),
    });
    mockDb.insert.mockReturnValue({ values: vi.fn().mockResolvedValue(undefined) });

    const approved = await approveAiActionDraft("owner-1", "owner", "draft-maint-1");
    expect(mockUpdateMaintenanceStatus).toHaveBeenCalledTimes(2);
    expect(approved.status).toBe("executed");
  });
});
