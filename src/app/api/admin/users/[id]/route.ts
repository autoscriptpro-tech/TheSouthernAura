import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { admins, eventAdmins } from "@/db/schema";
import { getAdminSession } from "@/lib/auth";

export async function PATCH(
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
  const targetId = Number(id);
  if (!Number.isInteger(targetId) || targetId <= 0) {
    return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
  }

  try {
    const body = await req.json();
    const eventIds: number[] = Array.isArray(body?.eventIds)
      ? body.eventIds.map(Number).filter((n: number) => Number.isInteger(n) && n > 0)
      : [];

    const [target] = await db
      .select({ id: admins.id })
      .from(admins)
      .where(eq(admins.id, targetId))
      .limit(1);

    if (!target) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    await db.transaction(async (tx) => {
      await tx.delete(eventAdmins).where(eq(eventAdmins.adminId, targetId));
      if (eventIds.length > 0) {
        await tx
          .insert(eventAdmins)
          .values(
            eventIds.map((eventId) => ({
              adminId: targetId,
              eventId,
            }))
          )
          .onConflictDoNothing();
      }
    });

    return NextResponse.json({ assignedEventIds: eventIds });
  } catch (err) {
    console.error("Update admin assignments error:", err);
    return NextResponse.json(
      { error: "Failed to update assignments." },
      { status: 500 }
    );
  }
}
