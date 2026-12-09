import { and, desc, eq } from "drizzle-orm";
import { AppError } from "../../errors/app-error";
import { getDatabase } from "../../lib/database/client";
import {
  properties,
  propertyMembers,
  rooms,
  viewingAppointments,
} from "../../lib/database/schema";
import { createNotification } from "../notifications/notification.service";
import { DEMO_EXPLORE_LISTINGS } from "./explore-demo-data";

export type AppointmentStatus = "pending" | "confirmed" | "cancelled";

export interface ViewingAppointmentRow {
  id: string;
  roomId: string;
  propertyId: string;
  roomNumber?: string;
  propertyName?: string;
  applicantName: string;
  applicantPhone: string;
  applicantEmail: string | null;
  preferredDate: string;
  notes: string | null;
  status: AppointmentStatus;
  createdAt: string;
}

export async function createViewingAppointment(input: {
  roomId: string;
  applicantName: string;
  applicantPhone: string;
  applicantEmail?: string | null;
  preferredDate: string;
  notes?: string | null;
}): Promise<ViewingAppointmentRow> {
  const name = input.applicantName?.trim();
  const phone = input.applicantPhone?.trim();
  if (!name || name.length < 2) {
    throw new AppError("VALIDATION_ERROR", "Vui lòng nhập họ và tên người hẹn xem phòng.", []);
  }
  if (!phone || phone.replace(/[^0-9+]/g, "").length < 9) {
    throw new AppError("VALIDATION_ERROR", "Số điện thoại liên hệ không hợp lệ.", []);
  }
  const preferredAt = new Date(input.preferredDate);
  if (Number.isNaN(preferredAt.getTime())) {
    throw new AppError("VALIDATION_ERROR", "Thời gian hẹn xem phòng không hợp lệ.", []);
  }

  let roomInfo:
    | {
        roomId: string;
        roomNumber: string;
        propertyId: string;
        propertyName: string;
        ownerId: string;
      }
    | undefined;

  try {
    const db = getDatabase();
    const rows = await db
      .select({
        roomId: rooms.id,
        roomNumber: rooms.roomNumber,
        propertyId: rooms.propertyId,
        propertyName: properties.name,
        ownerId: properties.ownerId,
      })
      .from(rooms)
      .innerJoin(properties, eq(properties.id, rooms.propertyId))
      .where(and(eq(rooms.id, input.roomId), eq(rooms.isPublicListed, true)))
      .limit(1);
    roomInfo = rows[0];
  } catch {
    roomInfo = undefined;
  }

  if (!roomInfo) {
    const demoRoom = DEMO_EXPLORE_LISTINGS.find((r) => r.id === input.roomId);
    if (!demoRoom) {
      throw new AppError("NOT_FOUND", "Không tìm thấy phòng trọ đang đăng công khai.", []);
    }
    return {
      id: `demo-appt-${Date.now()}`,
      roomId: demoRoom.id,
      propertyId: demoRoom.propertyId,
      roomNumber: demoRoom.roomNumber,
      propertyName: demoRoom.propertyName,
      applicantName: name,
      applicantPhone: phone,
      applicantEmail: input.applicantEmail?.trim() || null,
      preferredDate: preferredAt.toISOString(),
      notes: input.notes?.trim() || null,
      status: "pending",
      createdAt: new Date().toISOString(),
    };
  }

  const db = getDatabase();
  const [created] = await db
    .insert(viewingAppointments)
    .values({
      roomId: roomInfo.roomId,
      propertyId: roomInfo.propertyId,
      applicantName: name,
      applicantPhone: phone,
      applicantEmail: input.applicantEmail?.trim() || null,
      preferredDate: preferredAt,
      notes: input.notes?.trim() || null,
      status: "pending",
    })
    .returning();

  try {
    await createNotification({
      userId: roomInfo.ownerId,
      title: `Lịch hẹn xem Phòng ${roomInfo.roomNumber}`,
      message: `${name} (${phone}) muốn hẹn xem Phòng ${roomInfo.roomNumber} — ${roomInfo.propertyName} vào lúc ${preferredAt.toLocaleString("vi-VN")}.`,
      type: "system",
      link: `/properties`,
    });
  } catch {
    // Non-blocking notification failure
  }

  return {
    id: created.id,
    roomId: created.roomId,
    propertyId: created.propertyId,
    roomNumber: roomInfo.roomNumber,
    propertyName: roomInfo.propertyName,
    applicantName: created.applicantName,
    applicantPhone: created.applicantPhone,
    applicantEmail: created.applicantEmail,
    preferredDate: created.preferredDate.toISOString(),
    notes: created.notes,
    status: created.status as AppointmentStatus,
    createdAt: created.createdAt.toISOString(),
  };
}

export async function listViewingAppointments(
  userId: string,
  role: string,
): Promise<ViewingAppointmentRow[]> {
  if (role !== "owner" && role !== "manager") {
    throw new AppError("FORBIDDEN", "Chỉ chủ nhà và quản lý mới có quyền xem lịch hẹn.", []);
  }

  const db = getDatabase();
  const baseQuery = db
    .select({
      id: viewingAppointments.id,
      roomId: viewingAppointments.roomId,
      propertyId: viewingAppointments.propertyId,
      roomNumber: rooms.roomNumber,
      propertyName: properties.name,
      applicantName: viewingAppointments.applicantName,
      applicantPhone: viewingAppointments.applicantPhone,
      applicantEmail: viewingAppointments.applicantEmail,
      preferredDate: viewingAppointments.preferredDate,
      notes: viewingAppointments.notes,
      status: viewingAppointments.status,
      createdAt: viewingAppointments.createdAt,
    })
    .from(viewingAppointments)
    .innerJoin(rooms, eq(rooms.id, viewingAppointments.roomId))
    .innerJoin(properties, eq(properties.id, viewingAppointments.propertyId));

  const rows =
    role === "owner"
      ? await baseQuery
          .where(eq(properties.ownerId, userId))
          .orderBy(desc(viewingAppointments.preferredDate))
      : await baseQuery
          .innerJoin(
            propertyMembers,
            and(
              eq(propertyMembers.propertyId, properties.id),
              eq(propertyMembers.userId, userId),
              eq(propertyMembers.status, "active"),
            ),
          )
          .orderBy(desc(viewingAppointments.preferredDate));

  return rows.map((r) => ({
    id: r.id,
    roomId: r.roomId,
    propertyId: r.propertyId,
    roomNumber: r.roomNumber,
    propertyName: r.propertyName,
    applicantName: r.applicantName,
    applicantPhone: r.applicantPhone,
    applicantEmail: r.applicantEmail,
    preferredDate: r.preferredDate.toISOString(),
    notes: r.notes,
    status: r.status as AppointmentStatus,
    createdAt: r.createdAt.toISOString(),
  }));
}

export async function updateViewingAppointmentStatus(
  userId: string,
  role: string,
  appointmentId: string,
  status: AppointmentStatus,
): Promise<ViewingAppointmentRow> {
  if (role !== "owner" && role !== "manager") {
    throw new AppError("FORBIDDEN", "Chỉ chủ nhà và quản lý mới có quyền cập nhật lịch hẹn.", []);
  }
  const db = getDatabase();
  const existing = await listViewingAppointments(userId, role);
  const found = existing.find((a) => a.id === appointmentId);
  if (!found) {
    throw new AppError("NOT_FOUND", "Không tìm thấy lịch hẹn xem phòng.", []);
  }

  await db
    .update(viewingAppointments)
    .set({ status, updatedAt: new Date() })
    .where(eq(viewingAppointments.id, appointmentId));

  return { ...found, status };
}
