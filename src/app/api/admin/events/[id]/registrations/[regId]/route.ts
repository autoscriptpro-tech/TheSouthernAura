import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { registrations } from "@/db/schema";
import { getAdminSession } from "@/lib/auth";
import {
  isValidInstagramUsername,
  normalizeInstagramUsername,
  toInstagramProfileUrl,
} from "@/lib/instagram";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string; regId: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (admin.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id, regId } = await context.params;
  const eventId = Number(id);
  const registrationId = Number(regId);

  if (
    !Number.isInteger(eventId) ||
    eventId <= 0 ||
    !Number.isInteger(registrationId) ||
    registrationId <= 0
  ) {
    return NextResponse.json({ error: "Invalid IDs." }, { status: 400 });
  }

  try {
    const body = await req.json();
    const updates: Partial<typeof registrations.$inferInsert> = {};

    if (typeof body.fullNameAadhaar === "string" && body.fullNameAadhaar.trim()) {
      updates.fullNameAadhaar = body.fullNameAadhaar.trim();
    }
    if (typeof body.whatsappNumber === "string" && body.whatsappNumber.trim()) {
      updates.whatsappNumber = body.whatsappNumber.trim();
    }
    if (typeof body.bankAccountNo === "string" && body.bankAccountNo.trim()) {
      updates.bankAccountNo = body.bankAccountNo.trim();
    }
    if (typeof body.accountHolderName === "string" && body.accountHolderName.trim()) {
      updates.accountHolderName = body.accountHolderName.trim();
    }
    if (typeof body.ifscCode === "string" && body.ifscCode.trim()) {
      updates.ifscCode = body.ifscCode.trim().toUpperCase();
    }
    if (typeof body.branchName === "string" && body.branchName.trim()) {
      updates.branchName = body.branchName.trim();
    }

    if (typeof body.instaLink === "string" && body.instaLink.trim()) {
      const normalized = normalizeInstagramUsername(body.instaLink);
      if (!isValidInstagramUsername(normalized)) {
        return NextResponse.json(
          { error: "Invalid Instagram username or link." },
          { status: 400 }
        );
      }
      updates.instaUsername = normalized;
      updates.instaLink = toInstagramProfileUrl(normalized);
    }

    if (typeof body.isAttended === "boolean") {
      updates.isAttended = body.isAttended;
      if (body.isAttended) {
        updates.attendedAt = new Date();
        updates.scannedBy = admin.id;
      } else {
        updates.attendedAt = null;
        updates.scannedBy = null;
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No valid fields to update." },
        { status: 400 }
      );
    }

    const [updated] = await db
      .update(registrations)
      .set(updates)
      .where(
        and(
          eq(registrations.id, registrationId),
          eq(registrations.eventId, eventId)
        )
      )
      .returning();

    if (!updated) {
      return NextResponse.json(
        { error: "Registration not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ registration: updated });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("registrations_event_insta_idx")) {
      return NextResponse.json(
        { error: "Another registration already uses that Instagram handle." },
        { status: 409 }
      );
    }
    console.error("Update registration error:", err);
    return NextResponse.json(
      { error: "Failed to update member details." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string; regId: string }> }
) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (admin.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id, regId } = await context.params;
  const eventId = Number(id);
  const registrationId = Number(regId);

  if (
    !Number.isInteger(eventId) ||
    eventId <= 0 ||
    !Number.isInteger(registrationId) ||
    registrationId <= 0
  ) {
    return NextResponse.json({ error: "Invalid IDs." }, { status: 400 });
  }

  const [deleted] = await db
    .delete(registrations)
    .where(
      and(
        eq(registrations.id, registrationId),
        eq(registrations.eventId, eventId)
      )
    )
    .returning({ id: registrations.id });

  if (!deleted) {
    return NextResponse.json(
      { error: "Registration not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true });
}
