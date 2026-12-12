import {
  pgTable,
  serial,
  text,
  integer,
  boolean,
  timestamp,
  uuid,
  uniqueIndex,
  pgEnum,
} from "drizzle-orm/pg-core";

export const adminRoleEnum = pgEnum("admin_role", ["SUPER_ADMIN", "EVENT_ADMIN"]);

export const admins = pgTable("admins", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: adminRoleEnum("role").notNull().default("EVENT_ADMIN"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const events = pgTable("events", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  date: text("date").notNull(),
  time: text("time").notNull(),
  venue: text("venue").notNull(),
  location: text("location").notNull(),
  gmapLink: text("gmap_link").notNull().default(""),
  description: text("description").notNull().default(""),
  maxMembers: integer("max_members").notNull().default(300),
  registrationOpen: boolean("registration_open").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const eventAdmins = pgTable(
  "event_admins",
  {
    id: serial("id").primaryKey(),
    adminId: integer("admin_id")
      .notNull()
      .references(() => admins.id, { onDelete: "cascade" }),
    eventId: integer("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
  },
  (table) => [
    uniqueIndex("event_admins_admin_event_idx").on(table.adminId, table.eventId),
  ]
);

export const approvedMembers = pgTable(
  "approved_members",
  {
    id: serial("id").primaryKey(),
    eventId: integer("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    instaUsername: text("insta_username").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("approved_members_event_insta_idx").on(
      table.eventId,
      table.instaUsername
    ),
  ]
);

export const registrations = pgTable(
  "registrations",
  {
    id: serial("id").primaryKey(),
    eventId: integer("event_id")
      .notNull()
      .references(() => events.id, { onDelete: "cascade" }),
    qrToken: uuid("qr_token").notNull().defaultRandom().unique(),
    instaUsername: text("insta_username").notNull(),
    instaLink: text("insta_link").notNull(),
    fullNameAadhaar: text("full_name_aadhaar").notNull(),
    whatsappNumber: text("whatsapp_number").notNull(),
    bankAccountNo: text("bank_account_no").notNull(),
    accountHolderName: text("account_holder_name").notNull(),
    ifscCode: text("ifsc_code").notNull(),
    branchName: text("branch_name").notNull(),
    isAttended: boolean("is_attended").notNull().default(false),
    attendedAt: timestamp("attended_at", { withTimezone: true }),
    scannedBy: integer("scanned_by").references(() => admins.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("registrations_event_insta_idx").on(
      table.eventId,
      table.instaUsername
    ),
  ]
);

export type Admin = typeof admins.$inferSelect;
export type EventRow = typeof events.$inferSelect;
export type ApprovedMember = typeof approvedMembers.$inferSelect;
export type Registration = typeof registrations.$inferSelect;
