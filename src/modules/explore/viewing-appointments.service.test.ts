import { beforeEach, describe, expect, it, vi } from "vitest";

const { mockDb, mockCreateNotification } = vi.hoisted(() => ({
  mockDb: {
    select: vi.fn(),
    insert: vi.fn(),
    update: vi.fn(),
  },
  mockCreateNotification: vi.fn(),
}));

vi.mock("../../lib/database/client", () => ({
  getDatabase: () => mockDb,
}));

vi.mock("../notifications/notification.service", () => ({
  createNotification: mockCreateNotification,
}));

import { DEMO_EXPLORE_LISTINGS } from "./explore-demo-data";
import {
  createViewingAppointment,
  listViewingAppointments,
  updateViewingAppointmentStatus,
} from "./viewing-appointments.service";

describe("Viewing Appointments Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("validates applicant name, phone, and preferred date", async () => {
    await expect(
      createViewingAppointment({
        roomId: "r-1",
        applicantName: "A",
        applicantPhone: "0901234567",
        preferredDate: "2026-12-20T09:00:00Z",
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    await expect(
      createViewingAppointment({
        roomId: "r-1",
        applicantName: "Nguyễn Văn An",
        applicantPhone: "123",
        preferredDate: "2026-12-20T09:00:00Z",
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

    await expect(
      createViewingAppointment({
        roomId: "r-1",
        applicantName: "Nguyễn Văn An",
        applicantPhone: "0901234567",
        preferredDate: "not-a-date",
      }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("handles demo room fallback cleanly and rejects unknown room ID", async () => {
    mockDb.select.mockReturnValue({
      from: vi.fn().mockReturnValue({
        innerJoin: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue([]),
          }),
        }),
      }),
    });

    const demoRoom = DEMO_EXPLORE_LISTINGS[0];
    const appt = await createViewingAppointment({
      roomId: demoRoom.id,
      applicantName: "Trần Thị Bình",
      applicantPhone: "0908887777",
      preferredDate: "2026-12-22T14:00:00Z",
    });
    expect(appt.status).toBe("pending");
    expect(appt.roomId).toBe(demoRoom.id);

    await expect(
      createViewingAppointment({
        roomId: "non-existent-room-id",
        applicantName: "Trần Thị Bình",
        applicantPhone: "0908887777",
        preferredDate: "2026-12-22T14:00:00Z",
      }),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("blocks tenants from listing and updates appointment status for owner", async () => {
    await expect(listViewingAppointments("tenant-1", "tenant")).rejects.toMatchObject({
      code: "FORBIDDEN",
    });

    const mockRows = [
      {
        id: "appt-1",
        roomId: "r-1",
        propertyId: "p-1",
        roomNumber: "101",
        propertyName: "Nhà A",
        applicantName: "Khách A",
        applicantPhone: "0901234567",
        applicantEmail: null,
        preferredDate: new Date("2026-12-20T10:00:00Z"),
        notes: null,
        status: "pending",
        createdAt: new Date("2026-12-10T10:00:00Z"),
      },
    ];
    mockDb.select.mockReturnValueOnce({
      from: vi.fn().mockReturnValue({
        innerJoin: vi.fn().mockReturnValue({
          innerJoin: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
              orderBy: vi.fn().mockResolvedValue(mockRows),
            }),
          }),
        }),
      }),
    });
    mockDb.update.mockReturnValueOnce({
      set: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue(undefined),
      }),
    });

    const updated = await updateViewingAppointmentStatus("owner-1", "owner", "appt-1", "confirmed");
    expect(updated.status).toBe("confirmed");
  });
});
