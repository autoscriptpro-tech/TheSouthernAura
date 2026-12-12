import { NextRequest, NextResponse } from "next/server";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { approvedMembers, events, registrations } from "@/db/schema";
import { getAdminSession, isAdminAuthorizedForEvent } from "@/lib/auth";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return NextResponse.json({ error: "Invalid event ID." }, { status: 400 });
  }

  const authorized = await isAdminAuthorizedForEvent(admin, eventId);
  if (!authorized) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);

  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const [approvedStat] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(approvedMembers)
    .where(eq(approvedMembers.eventId, eventId));

  const [regStat] = await db
    .select({
      registeredCount: sql<number>`count(*)::int`,
      attendedCount: sql<number>`count(*) filter (where ${registrations.isAttended} = true)::int`,
    })
    .from(registrations)
    .where(eq(registrations.eventId, eventId));

  const isSuperAdmin = admin.role === "SUPER_ADMIN";

  const rows = await db
    .select({
      id: registrations.id,
      qrToken: registrations.qrToken,
      instaUsername: registrations.instaUsername,
      instaLink: registrations.instaLink,
      fullNameAadhaar: registrations.fullNameAadhaar,
      whatsappNumber: registrations.whatsappNumber,
      isAttended: registrations.isAttended,
      attendedAt: registrations.attendedAt,
      createdAt: registrations.createdAt,
      ...(isSuperAdmin
        ? {
            bankAccountNo: registrations.bankAccountNo,
            accountHolderName: registrations.accountHolderName,
            ifscCode: registrations.ifscCode,
            branchName: registrations.branchName,
          }
        : {}),
    })
    .from(registrations)
    .where(eq(registrations.eventId, eventId))
    .orderBy(desc(registrations.attendedAt), desc(registrations.createdAt));

  let notRegisteredUsernames: string[] = [];
  if (isSuperAdmin) {
    const approvedRows = await db
      .select({ instaUsername: approvedMembers.instaUsername })
      .from(approvedMembers)
      .where(eq(approvedMembers.eventId, eventId));
    const registeredSet = new Set(rows.map((r) => r.instaUsername));
    notRegisteredUsernames = approvedRows
      .map((a) => a.instaUsername)
      .filter((u) => !registeredSet.has(u));
  }

  return NextResponse.json({
    stats: {
      approvedCount: approvedStat?.count ?? 0,
      registeredCount: regStat?.registeredCount ?? 0,
      attendedCount: regStat?.attendedCount ?? 0,
      maxMembers: event.maxMembers,
    },
    registrations: rows,
    ...(isSuperAdmin ? { notRegisteredUsernames } : {}),
  });
}
