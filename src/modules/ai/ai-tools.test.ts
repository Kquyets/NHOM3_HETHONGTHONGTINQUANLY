import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  mockGetDashboardSummary,
  mockListProperties,
  mockListRooms,
  mockListContracts,
  mockListInvoices,
  mockListMaintenanceRequests,
  mockListTenants,
} = vi.hoisted(() => ({
  mockGetDashboardSummary: vi.fn(),
  mockListProperties: vi.fn(),
  mockListRooms: vi.fn(),
  mockListContracts: vi.fn(),
  mockListInvoices: vi.fn(),
  mockListMaintenanceRequests: vi.fn(),
  mockListTenants: vi.fn(),
}));

vi.mock("../dashboard/dashboard.service", () => ({
  getDashboardSummary: mockGetDashboardSummary,
}));
vi.mock("../properties/property.service", () => ({
  listProperties: mockListProperties,
}));
vi.mock("../rooms/room.service", () => ({
  listRooms: mockListRooms,
}));
vi.mock("../contracts/contract.service", () => ({
  listContracts: mockListContracts,
}));
vi.mock("../invoices/invoice.service", () => ({
  listInvoices: mockListInvoices,
}));
vi.mock("../maintenance/maintenance.service", () => ({
  listMaintenanceRequests: mockListMaintenanceRequests,
}));
vi.mock("../tenants/tenant.service", () => ({
  listTenants: mockListTenants,
}));

import {
  toolGetOverviewStats,
  toolLookupContracts,
  toolLookupMaintenanceRequests,
  toolLookupRooms,
  toolLookupTenants,
  toolLookupUnpaidInvoices,
} from "./ai-tools";

const ctx = { userId: "owner-1", role: "owner" };

describe("AI Read-Only Tools (ai-tools)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("summarizes overview stats with occupancy and financial rates", async () => {
    mockGetDashboardSummary.mockResolvedValue({
      occupancy: { totalRooms: 5, occupiedRooms: 4, vacantRooms: 1, maintenanceRooms: 0, occupancyRate: 80 },
      financials: { totalBilled: 10_000_000, totalCollected: 8_000_000, totalDebt: 2_000_000, unpaidInvoiceCount: 1, collectionRate: 80 },
      utilities: { electricityKwh: 300, waterM3: 25 },
      expiringContracts: [{ id: "c-1", isUrgent: true }],
      unpaidInvoices: [{ id: "inv-1" }],
    });

    const res = await toolGetOverviewStats(ctx, { month: 12, year: 2026 });
    expect(res.occupancy.occupancyRate).toBe("80%");
    expect(res.financial.collectionRate).toBe("80%");
    expect(res.urgentExpiringContracts).toHaveLength(1);
  });

  it("looks up rooms, contracts, unpaid invoices, maintenance, and tenants", async () => {
    mockListProperties.mockResolvedValue([{ id: "p-1", name: "Nhà A" }]);
    mockListRooms.mockResolvedValue([
      { id: "r-1", roomNumber: "101", monthlyRent: 3500000, areaM2: "25", status: "ready" },
      { id: "r-2", roomNumber: "102", monthlyRent: 4000000, areaM2: "30", status: "maintenance" },
    ]);
    mockListContracts.mockResolvedValue([
      {
        id: "c-1",
        roomId: "r-1",
        roomNumber: "101",
        propertyName: "Nhà A",
        status: "active",
        startDate: "2026-01-01",
        endDate: new Date(Date.now() + 10 * 86400_000).toISOString().slice(0, 10),
        monthlyRentSnapshot: 3500000,
        depositSnapshot: 3500000,
        tenants: [{ id: "t-1", fullName: "Nguyễn An", phone: "0901112222" }],
      },
    ]);
    mockListInvoices.mockResolvedValue([
      {
        id: "inv-1",
        propertyName: "Nhà A",
        roomNumber: "101",
        tenantName: "Nguyễn An",
        tenantPhone: "0901112222",
        billingPeriodStart: "2026-12-01",
        dueDate: "2026-12-10",
        status: "issued",
        totalAmount: 4000000,
        paidAmount: 1000000,
      },
      {
        id: "inv-paid",
        propertyName: "Nhà A",
        roomNumber: "102",
        status: "paid",
        totalAmount: 3000000,
        paidAmount: 3000000,
      },
    ]);
    mockListMaintenanceRequests.mockResolvedValue([
      {
        id: "m-1",
        propertyName: "Nhà A",
        roomNumber: "101",
        tenantName: "Nguyễn An",
        tenantPhone: "0901112222",
        title: "Hỏng vòi nước",
        category: "plumbing",
        priority: "high",
        status: "pending",
        createdAt: "2026-12-09",
      },
    ]);
    mockListTenants.mockResolvedValue([
      { id: "t-1", fullName: "Nguyễn An", phone: "0901112222", birthDate: "1998-01-01" },
    ]);

    const roomsRes = await toolLookupRooms(ctx, { status: "ready" });
    expect(roomsRes.rooms).toHaveLength(1);
    expect(roomsRes.rooms[0].isOccupied).toBe(true);

    const contractsRes = await toolLookupContracts(ctx, { expiringWithinDays: 30 });
    expect(contractsRes.totalMatched).toBe(1);

    const unpaidRes = await toolLookupUnpaidInvoices(ctx);
    expect(unpaidRes.totalUnpaidInvoices).toBe(1);
    expect(unpaidRes.totalDebtAmount).toBe(3000000);

    const maintRes = await toolLookupMaintenanceRequests(ctx, { status: "pending" });
    expect(maintRes.totalMatched).toBe(1);

    const tenantsRes = await toolLookupTenants(ctx, { search: "Nguyễn" });
    expect(tenantsRes.tenants[0].currentRoom).toBe("101");
  });
});
