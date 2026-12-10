import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  type AnyPgColumn,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", ["owner", "manager", "tenant"]);
export const accountStatus = pgEnum("account_status", ["active", "disabled"]);
export const propertyMemberStatus = pgEnum("property_member_status", ["active", "revoked"]);
export const roomStatus = pgEnum("room_status", ["ready", "maintenance"]);
export const contractStatus = pgEnum("contract_status", ["draft", "active", "ended", "cancelled"]);
export const utilityType = pgEnum("utility_type", ["electricity", "water"]);
export const invoiceStatus = pgEnum("invoice_status", [
  "draft",
  "issued",
  "partially_paid",
  "paid",
  "cancelled",
]);
export const invoiceItemType = pgEnum("invoice_item_type", [
  "rent",
  "electricity",
  "water",
  "service",
  "adjustment",
]);
export const paymentMethod = pgEnum("payment_method", ["cash", "bank_transfer", "other"]);

export const maintenanceCategory = pgEnum("maintenance_category", [
  "electrical",
  "plumbing",
  "appliance",
  "internet",
  "structural",
  "other",
]);

export const maintenancePriority = pgEnum("maintenance_priority", [
  "low",
  "medium",
  "high",
  "urgent",
]);

export const maintenanceStatus = pgEnum("maintenance_status", [
  "pending",
  "in_progress",
  "resolved",
  "cancelled",
]);

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: userRole("role").notNull(),
    status: accountStatus("status").default("active").notNull(),
    fullName: text("full_name"),
    phone: text("phone"),
    avatarUrl: text("avatar_url"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("users_id_role_unique").on(table.id, table.role),
    unique("users_email_unique").on(table.email),
    check("users_email_normalized", sql`${table.email} = lower(btrim(${table.email}))`),
  ],
);

export const refreshTokens = pgTable(
  "refresh_tokens",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    replacedByTokenId: uuid("replaced_by_token_id").references((): AnyPgColumn => refreshTokens.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("refresh_tokens_token_hash_unique").on(table.tokenHash),
    check("refresh_tokens_expiry_after_creation", sql`${table.expiresAt} > ${table.createdAt}`),
    index("refresh_tokens_user_id_idx").on(table.userId),
  ],
);

export const properties = pgTable(
  "properties",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id").notNull(),
    ownerRole: userRole("owner_role").default("owner").notNull(),
    name: text("name").notNull(),
    address: text("address"),
    bankCode: text("bank_code"),
    bankAccount: text("bank_account"),
    accountHolder: text("account_holder"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    foreignKey({ name: "properties_owner_role_fk", columns: [table.ownerId, table.ownerRole], foreignColumns: [users.id, users.role] }).onDelete("restrict"),
    check("properties_owner_role_check", sql`${table.ownerRole} = 'owner'`),
    index("properties_owner_id_idx").on(table.ownerId),
  ],
);

export const propertyMembers = pgTable(
  "property_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull(),
    managerRole: userRole("manager_role").default("manager").notNull(),
    status: propertyMemberStatus("status").default("active").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    foreignKey({ name: "property_members_manager_role_fk", columns: [table.userId, table.managerRole], foreignColumns: [users.id, users.role] }).onDelete("cascade"),
    check("property_members_manager_role_check", sql`${table.managerRole} = 'manager'`),
    unique("property_members_property_user_unique").on(table.propertyId, table.userId),
    index("property_members_user_id_idx").on(table.userId),
  ],
);

export const tenants = pgTable(
  "tenants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id"),
    linkedUserRole: userRole("linked_user_role").default("tenant").notNull(),
    fullName: text("full_name").notNull(),
    nationalIdEncrypted: text("national_id_encrypted"),
    phone: text("phone"),
    birthDate: date("birth_date"),
    hometown: text("hometown"),
    vehicleNumber: text("vehicle_number"),
    emergencyContactName: text("emergency_contact_name"),
    emergencyContactPhone: text("emergency_contact_phone"),
    idCardFrontUrl: text("id_card_front_url"),
    idCardBackUrl: text("id_card_back_url"),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    foreignKey({ name: "tenants_linked_user_role_fk", columns: [table.userId, table.linkedUserRole], foreignColumns: [users.id, users.role] }).onDelete("restrict"),
    check("tenants_linked_user_role_check", sql`${table.linkedUserRole} = 'tenant'`),
    unique("tenants_user_id_unique").on(table.userId),
    index("tenants_full_name_idx").on(table.fullName),
    index("tenants_created_by_user_id_idx").on(table.createdByUserId),
  ],
);

export const rooms = pgTable(
  "rooms",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    roomNumber: text("room_number").notNull(),
    areaM2: numeric("area_m2", { precision: 8, scale: 2 }),
    monthlyRent: integer("monthly_rent").notNull(),
    status: roomStatus("status").default("ready").notNull(),
    isPublicListed: boolean("is_public_listed").default(false).notNull(),
    listingTitle: text("listing_title"),
    listingDescription: text("listing_description"),
    city: text("city"),
    district: text("district"),
    ward: text("ward"),
    address: text("address"),
    floor: integer("floor"),
    maxOccupants: integer("max_occupants").default(2),
    isArchived: boolean("is_archived").default(false).notNull(),
    furnitureList: text("furniture_list").array(),
    furnishing: text("furnishing"),
    amenities: text("amenities").array(),
    imageUrls: text("image_urls").array(),
    contactPhone: text("contact_phone"),
    contactZalo: text("contact_zalo"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("rooms_property_room_number_unique").on(table.propertyId, table.roomNumber),
    unique("rooms_id_property_id_unique").on(table.id, table.propertyId),
    check("rooms_monthly_rent_nonnegative", sql`${table.monthlyRent} >= 0`),
    check("rooms_area_positive", sql`${table.areaM2} IS NULL OR ${table.areaM2} > 0`),
    index("rooms_property_id_idx").on(table.propertyId),
    index("rooms_public_listing_idx").on(table.isPublicListed, table.city, table.district),
    index("rooms_public_rent_idx").on(table.isPublicListed, table.monthlyRent),
    index("rooms_public_created_idx").on(table.isPublicListed, table.createdAt),
  ],
);

export const contracts = pgTable(
  "contracts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    roomId: uuid("room_id")
      .notNull()
      .references(() => rooms.id, { onDelete: "restrict" }),
    startDate: date("start_date").notNull(),
    endDate: date("end_date"),
    status: contractStatus("status").default("draft").notNull(),
    monthlyRentSnapshot: integer("monthly_rent_snapshot").notNull(),
    depositSnapshot: integer("deposit_snapshot").notNull(),
    paymentCycleMonths: integer("payment_cycle_months").default(1).notNull(),
    handoverInventory: text("handover_inventory"),
    damageDeduction: integer("damage_deduction").default(0),
    utilityDeduction: integer("utility_deduction").default(0),
    depositRefundAmount: integer("deposit_refund_amount"),
    liquidationNotes: text("liquidation_notes"),
    liquidatedAt: timestamp("liquidated_at", { withTimezone: true }),
    version: integer("version").default(1).notNull(),
    contentHash: text("content_hash"),
    lastSignedAt: timestamp("last_signed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check(
      "contracts_date_range_valid",
      sql`${table.endDate} IS NULL OR ${table.endDate} > ${table.startDate}`,
    ),
    check("contracts_monthly_rent_nonnegative", sql`${table.monthlyRentSnapshot} >= 0`),
    check("contracts_deposit_nonnegative", sql`${table.depositSnapshot} >= 0`),
    uniqueIndex("contracts_one_active_per_room_unique")
      .on(table.roomId)
      .where(sql`${table.status} = 'active'`),
    index("contracts_room_id_idx").on(table.roomId),
  ],
);

export const contractTenants = pgTable(
  "contract_tenants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    contractId: uuid("contract_id")
      .notNull()
      .references(() => contracts.id, { onDelete: "cascade" }),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenants.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("contract_tenants_contract_tenant_unique").on(table.contractId, table.tenantId),
    index("contract_tenants_tenant_id_idx").on(table.tenantId),
  ],
);

export const utilityRates = pgTable(
  "utility_rates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "restrict" }),
    utilityType: utilityType("utility_type").notNull(),
    unitPrice: integer("unit_price").notNull(),
    effectiveFrom: date("effective_from").notNull(),
    effectiveTo: date("effective_to"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("utility_rates_id_property_type_unique").on(table.id, table.propertyId, table.utilityType),
    check("utility_rates_unit_price_nonnegative", sql`${table.unitPrice} >= 0`),
    check(
      "utility_rates_effective_range_valid",
      sql`${table.effectiveTo} IS NULL OR ${table.effectiveTo} > ${table.effectiveFrom}`,
    ),
    index("utility_rates_property_utility_idx").on(table.propertyId, table.utilityType),
  ],
);

export const meterReadings = pgTable(
  "meter_readings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    roomId: uuid("room_id")
      .notNull(),
    propertyId: uuid("property_id").notNull(),
    utilityType: utilityType("utility_type").notNull(),
    billingPeriod: date("billing_period").notNull(),
    previousValue: numeric("previous_value", { precision: 12, scale: 3 }).notNull(),
    currentValue: numeric("current_value", { precision: 12, scale: 3 }).notNull(),
    utilityRateId: uuid("utility_rate_id").notNull(),
    unitPriceSnapshot: integer("unit_price_snapshot").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    foreignKey({ name: "meter_readings_room_property_fk", columns: [table.roomId, table.propertyId], foreignColumns: [rooms.id, rooms.propertyId] }).onDelete("restrict"),
    foreignKey({ name: "meter_readings_rate_property_type_fk", columns: [table.utilityRateId, table.propertyId, table.utilityType], foreignColumns: [utilityRates.id, utilityRates.propertyId, utilityRates.utilityType] }).onDelete("restrict"),
    unique("meter_readings_room_utility_period_unique").on(
      table.roomId,
      table.utilityType,
      table.billingPeriod,
    ),
    check(
      "meter_readings_period_first_day",
      sql`EXTRACT(DAY FROM ${table.billingPeriod}) = 1`,
    ),
    check("meter_readings_previous_nonnegative", sql`${table.previousValue} >= 0`),
    check(
      "meter_readings_current_not_decreased",
      sql`${table.currentValue} >= ${table.previousValue}`,
    ),
    check("meter_readings_unit_price_nonnegative", sql`${table.unitPriceSnapshot} >= 0`),
    index("meter_readings_utility_rate_id_idx").on(table.utilityRateId),
  ],
);

export const invoices = pgTable(
  "invoices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    contractId: uuid("contract_id")
      .notNull()
      .references(() => contracts.id, { onDelete: "restrict" }),
    billingPeriodStart: date("billing_period_start").notNull(),
    issueDate: date("issue_date"),
    dueDate: date("due_date"),
    status: invoiceStatus("status").default("draft").notNull(),
    totalAmount: integer("total_amount").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("invoices_contract_period_unique").on(table.contractId, table.billingPeriodStart),
    check(
      "invoices_period_first_day",
      sql`EXTRACT(DAY FROM ${table.billingPeriodStart}) = 1`,
    ),
    check("invoices_total_nonnegative", sql`${table.totalAmount} >= 0`),
    check(
      "invoices_due_date_valid",
      sql`${table.dueDate} IS NULL OR ${table.issueDate} IS NULL OR ${table.dueDate} >= ${table.issueDate}`,
    ),
    index("invoices_contract_id_idx").on(table.contractId),
  ],
);

export const invoiceItems = pgTable(
  "invoice_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    invoiceId: uuid("invoice_id")
      .notNull()
      .references(() => invoices.id, { onDelete: "restrict" }),
    meterReadingId: uuid("meter_reading_id").references(() => meterReadings.id, {
      onDelete: "restrict",
    }),
    itemType: invoiceItemType("item_type").notNull(),
    description: text("description").notNull(),
    quantity: numeric("quantity", { precision: 12, scale: 3 }).notNull(),
    unitPriceSnapshot: integer("unit_price_snapshot").notNull(),
    amount: integer("amount").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("invoice_items_meter_reading_id_unique").on(table.meterReadingId),
    check("invoice_items_quantity_nonnegative", sql`${table.quantity} >= 0`),
    check("invoice_items_unit_price_nonnegative", sql`${table.unitPriceSnapshot} >= 0`),
    check("invoice_items_amount_nonnegative", sql`${table.amount} >= 0`),
    index("invoice_items_invoice_id_idx").on(table.invoiceId),
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    invoiceId: uuid("invoice_id")
      .notNull()
      .references(() => invoices.id, { onDelete: "restrict" }),
    amount: integer("amount").notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }).notNull(),
    method: paymentMethod("method").notNull(),
    reference: text("reference"),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    check("payments_amount_positive", sql`${table.amount} > 0`),
    index("payments_invoice_id_idx").on(table.invoiceId),
  ],
);

export const maintenanceRequests = pgTable(
  "maintenance_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    roomId: uuid("room_id")
      .notNull()
      .references(() => rooms.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    tenantId: uuid("tenant_id")
      .references(() => tenants.id, { onDelete: "set null" }),
    title: text("title").notNull(),
    category: maintenanceCategory("category").default("other").notNull(),
    priority: maintenancePriority("priority").default("medium").notNull(),
    description: text("description").notNull(),
    status: maintenanceStatus("status").default("pending").notNull(),
    cost: integer("cost").default(0),
    payer: text("payer").default("owner"),
    contractorName: text("contractor_name"),
    contractorPhone: text("contractor_phone"),
    photoUrl: text("photo_url"),
    resolutionNotes: text("resolution_notes"),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("maintenance_requests_room_id_idx").on(table.roomId),
    index("maintenance_requests_property_id_idx").on(table.propertyId),
    index("maintenance_requests_status_idx").on(table.status),
  ],
);

export const notificationType = pgEnum("notification_type", [
  "invoice",
  "maintenance",
  "payment",
  "system",
]);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    message: text("message").notNull(),
    type: notificationType("type").default("system").notNull(),
    link: text("link"),
    isRead: boolean("is_read").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("notifications_user_id_idx").on(table.userId),
    index("notifications_user_is_read_idx").on(table.userId, table.isRead),
  ],
);

export const contractSignatures = pgTable(
  "contract_signatures",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    contractId: uuid("contract_id")
      .notNull()
      .references(() => contracts.id, { onDelete: "cascade" }),
    contractVersion: integer("contract_version").default(1).notNull(),
    signerRole: text("signer_role").notNull(),
    signerUserId: uuid("signer_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    signerName: text("signer_name").notNull(),
    signerContact: text("signer_contact").notNull(),
    otpChannel: text("otp_channel").default("email").notNull(),
    signatureDataUrl: text("signature_data_url").notNull(),
    contractHash: text("contract_hash").notNull(),
    otpVerified: boolean("otp_verified").default(true).notNull(),
    ipAddress: text("ip_address").notNull(),
    userAgent: text("user_agent"),
    signedAt: timestamp("signed_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("contract_signatures_contract_role_version_unique").on(
      table.contractId,
      table.signerRole,
      table.contractVersion,
    ),
    index("contract_signatures_contract_id_idx").on(table.contractId),
  ],
);

export const contractSigningOtps = pgTable(
  "contract_signing_otps",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    contractId: uuid("contract_id")
      .notNull()
      .references(() => contracts.id, { onDelete: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    signerRole: text("signer_role").notNull(),
    channel: text("channel").notNull(),
    destination: text("destination").notNull(),
    otpHash: text("otp_hash").notNull(),
    attempts: integer("attempts").default(0).notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    ipAddress: text("ip_address").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("contract_signing_otps_lookup_idx").on(table.contractId, table.userId, table.signerRole),
  ],
);

export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    userAgent: text("user_agent"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("push_subscriptions_endpoint_unique").on(table.endpoint),
    index("push_subscriptions_user_id_idx").on(table.userId),
  ],
);

export const viewingAppointments = pgTable(
  "viewing_appointments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    roomId: uuid("room_id")
      .notNull()
      .references(() => rooms.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    applicantName: text("applicant_name").notNull(),
    applicantPhone: text("applicant_phone").notNull(),
    applicantEmail: text("applicant_email"),
    preferredDate: timestamp("preferred_date", { withTimezone: true }).notNull(),
    notes: text("notes"),
    status: text("status").default("pending").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("viewing_appointments_room_id_idx").on(table.roomId),
    index("viewing_appointments_property_id_idx").on(table.propertyId),
  ],
);

export const rentalApplications = pgTable(
  "rental_applications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    roomId: uuid("room_id")
      .notNull()
      .references(() => rooms.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => properties.id, { onDelete: "cascade" }),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    fullName: text("full_name").notNull(),
    phone: text("phone").notNull(),
    email: text("email"),
    nationalIdEncrypted: text("national_id_encrypted"),
    birthDate: date("birth_date"),
    permanentAddress: text("permanent_address"),
    desiredMoveInDate: date("desired_move_in_date").notNull(),
    desiredEndDate: date("desired_end_date"),
    occupantsCount: integer("occupants_count").default(1).notNull(),
    notes: text("notes"),
    qrScanned: boolean("qr_scanned").default(false).notNull(),
    status: text("status").default("pending").notNull(),
    reviewedByUserId: uuid("reviewed_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
    rejectionReason: text("rejection_reason"),
    convertedContractId: uuid("converted_contract_id").references(() => contracts.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("rental_applications_property_status_idx").on(table.propertyId, table.status),
    index("rental_applications_room_id_idx").on(table.roomId),
  ],
);

export const notificationPreferences = pgTable(
  "notification_preferences",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    emailEnabled: boolean("email_enabled").default(true).notNull(),
    zaloEnabled: boolean("zalo_enabled").default(false).notNull(),
    inAppEnabled: boolean("in_app_enabled").default(true).notNull(),
    zaloPhone: text("zalo_phone"),
    overdueDaysThreshold: integer("overdue_days_threshold").default(3).notNull(),
    contractExpiryDaysThreshold: integer("contract_expiry_days_threshold").default(30).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("notification_preferences_user_id_unique").on(table.userId),
  ],
);

export const reminderLogs = pgTable(
  "reminder_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    recipientUserId: uuid("recipient_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    recipientContact: text("recipient_contact").notNull(),
    reminderType: text("reminder_type").notNull(),
    channel: text("channel").notNull(),
    targetId: uuid("target_id").notNull(),
    status: text("status").notNull(),
    messagePreview: text("message_preview").notNull(),
    errorMessage: text("error_message"),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("reminder_logs_owner_created_idx").on(table.ownerId, table.createdAt),
    index("reminder_logs_target_type_idx").on(table.targetId, table.reminderType),
  ],
);

export const aiActionDrafts = pgTable(
  "ai_action_drafts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    userRole: text("user_role").notNull(),
    actionType: text("action_type").notNull(),
    prompt: text("prompt").notNull(),
    previewSummary: text("preview_summary").notNull(),
    previewPayload: jsonb("preview_payload").notNull(),
    status: text("status").default("pending_approval").notNull(),
    executionResult: jsonb("execution_result"),
    approvedByUserId: uuid("approved_by_user_id").references(() => users.id, {
      onDelete: "set null",
    }),
    approvedAt: timestamp("approved_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("ai_action_drafts_user_status_idx").on(table.userId, table.status),
    index("ai_action_drafts_created_idx").on(table.createdAt),
  ],
);

export const aiActionLogs = pgTable(
  "ai_action_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    draftId: uuid("draft_id").references(() => aiActionDrafts.id, {
      onDelete: "set null",
    }),
    actorUserId: uuid("actor_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    actionType: text("action_type").notNull(),
    event: text("event").notNull(),
    detail: text("detail").notNull(),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("ai_action_logs_actor_created_idx").on(table.actorUserId, table.createdAt),
    index("ai_action_logs_draft_idx").on(table.draftId),
  ],
);

export const taxConfigs = pgTable(
  "tax_configs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    taxYear: integer("tax_year").notNull(),
    annualThresholdVnd: integer("annual_threshold_vnd").default(500000000).notNull(),
    vatRatePercent: numeric("vat_rate_percent", { precision: 5, scale: 2 }).default("5.00").notNull(),
    pitRatePercent: numeric("pit_rate_percent", { precision: 5, scale: 2 }).default("5.00").notNull(),
    warningRatioPercent: integer("warning_ratio_percent").default(85).notNull(),
    declarationFormCode: text("declaration_form_code").default("01/BĐS").notNull(),
    policyNote: text("policy_note"),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("tax_configs_owner_year_unique").on(table.ownerId, table.taxYear),
  ],
);

export const ledgerEntries = pgTable(
  "ledger_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    propertyId: uuid("property_id").references(() => properties.id, {
      onDelete: "set null",
    }),
    entryDate: timestamp("entry_date", { withTimezone: true }).defaultNow().notNull(),
    entryType: text("entry_type").notNull(),
    referenceId: text("reference_id"),
    description: text("description").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    index("ledger_entries_owner_date_idx").on(table.ownerId, table.entryDate),
    index("ledger_entries_reference_idx").on(table.entryType, table.referenceId),
  ],
);

export const ledgerLines = pgTable(
  "ledger_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    entryId: uuid("entry_id")
      .notNull()
      .references(() => ledgerEntries.id, { onDelete: "cascade" }),
    accountCode: text("account_code").notNull(),
    accountName: text("account_name").notNull(),
    debit: integer("debit").default(0).notNull(),
    credit: integer("credit").default(0).notNull(),
    tenantId: uuid("tenant_id").references(() => tenants.id, {
      onDelete: "set null",
    }),
  },
  (table) => [
    index("ledger_lines_entry_idx").on(table.entryId),
    index("ledger_lines_account_idx").on(table.accountCode),
    check(
      "ledger_lines_amounts_valid",
      sql`${table.debit} >= 0 AND ${table.credit} >= 0 AND (${table.debit} > 0 OR ${table.credit} > 0)`,
    ),
  ],
);

export const bankWebhookLogs = pgTable(
  "bank_webhook_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    provider: text("provider").notNull(),
    transactionRef: text("transaction_ref").notNull(),
    transferAmount: integer("transfer_amount").notNull(),
    transferContent: text("transfer_content").notNull(),
    matchedInvoiceId: uuid("matched_invoice_id").references(() => invoices.id, {
      onDelete: "set null",
    }),
    status: text("status").notNull(),
    rawPayload: jsonb("raw_payload"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("bank_webhook_logs_provider_ref_unique").on(table.provider, table.transactionRef),
  ],
);

export const apiKeys = pgTable(
  "api_keys",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ownerId: uuid("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    keyPrefix: text("key_prefix").notNull(),
    keyHash: text("key_hash").notNull(),
    scopes: text("scopes").array().notNull(),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    revokedAt: timestamp("revoked_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [
    unique("api_keys_hash_unique").on(table.keyHash),
    index("api_keys_owner_created_idx").on(table.ownerId, table.createdAt),
  ],
);

