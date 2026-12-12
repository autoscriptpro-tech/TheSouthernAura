import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { events, registrations } from "@/db/schema";
import { getAdminSession } from "@/lib/auth";

function csvCell(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (admin.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    return NextResponse.json({ error: "Invalid event ID." }, { status: 400 });
  }

  const [event] = await db
    .select()
    .from(events)
    .where(eq(events.id, eventId))
    .limit(1);

  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const scope = req.nextUrl.searchParams.get("scope");
  const whereClause =
    scope === "all"
      ? eq(registrations.eventId, eventId)
      : and(
          eq(registrations.eventId, eventId),
          eq(registrations.isAttended, true)
        );

  const rows = await db
    .select()
    .from(registrations)
    .where(whereClause)
    .orderBy(desc(registrations.attendedAt), desc(registrations.createdAt));

  const headers = [
    "Full Name (Aadhaar)",
    "Instagram Username",
    "Instagram Link",
    "WhatsApp Number",
    "Bank Account Number",
    "Account Holder Name",
    "IFSC Code",
    "Branch Name",
    "Attended",
    "Attended At",
    "Registered At",
  ];

  const lines = [
    headers.map(csvCell).join(","),
    ...rows.map((r) =>
      [
        r.fullNameAadhaar,
        `@${r.instaUsername}`,
        r.instaLink,
        r.whatsappNumber,
        r.bankAccountNo,
        r.accountHolderName,
        r.ifscCode,
        r.branchName,
        r.isAttended ? "YES" : "NO",
        r.attendedAt ? r.attendedAt.toISOString() : "",
        r.createdAt.toISOString(),
      ]
        .map(csvCell)
        .join(",")
    ),
  ];

  const filename = `${event.slug}-${scope === "all" ? "registered" : "attended"}-payouts.csv`;

  return new NextResponse(lines.join("\r\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
