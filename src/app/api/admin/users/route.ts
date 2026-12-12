import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { admins, eventAdmins } from "@/db/schema";
import { getAdminSession } from "@/lib/auth";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (admin.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const adminRows = await db
    .select({
      id: admins.id,
      name: admins.name,
      email: admins.email,
      role: admins.role,
      createdAt: admins.createdAt,
    })
    .from(admins)
    .orderBy(desc(admins.createdAt));

  const assignments = await db.select().from(eventAdmins);
  const assignMap = new Map<number, number[]>();
  for (const a of assignments) {
    const arr = assignMap.get(a.adminId) ?? [];
    arr.push(a.eventId);
    assignMap.set(a.adminId, arr);
  }

  return NextResponse.json({
    users: adminRows.map((u) => ({
      ...u,
      assignedEventIds: assignMap.get(u.id) ?? [],
    })),
  });
}

export async function POST(req: NextRequest) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (admin.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await req.json();
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const email =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";
    const role = body?.role === "SUPER_ADMIN" ? "SUPER_ADMIN" : "EVENT_ADMIN";
    const eventIds: number[] = Array.isArray(body?.eventIds)
      ? body.eventIds.map(Number).filter((n: number) => Number.isInteger(n) && n > 0)
      : [];

    if (!name || !email || password.length < 6) {
      return NextResponse.json(
        { error: "Name, email, and password (min 6 chars) are required." },
        { status: 400 }
      );
    }

    const existing = await db
      .select({ id: admins.id })
      .from(admins)
      .where(eq(admins.email, email))
      .limit(1);

    if (existing.length > 0) {
      return NextResponse.json(
        { error: "An admin with this email already exists." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const created = await db.transaction(async (tx) => {
      const [newAdmin] = await tx
        .insert(admins)
        .values({
          name,
          email,
          passwordHash,
          role,
        })
        .returning({
          id: admins.id,
          name: admins.name,
          email: admins.email,
          role: admins.role,
          createdAt: admins.createdAt,
        });

      if (role === "EVENT_ADMIN" && eventIds.length > 0) {
        await tx
          .insert(eventAdmins)
          .values(
            eventIds.map((eventId) => ({
              adminId: newAdmin.id,
              eventId,
            }))
          )
          .onConflictDoNothing();
      }

      return newAdmin;
    });

    return NextResponse.json(
      { user: { ...created, assignedEventIds: eventIds } },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create admin error:", err);
    return NextResponse.json(
      { error: "Failed to create admin user." },
      { status: 500 }
    );
  }
}
