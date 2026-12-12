import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { admins, eventAdmins } from "@/db/schema";

export const ADMIN_COOKIE_NAME = "tsa_admin_session";

export type AdminRole = "SUPER_ADMIN" | "EVENT_ADMIN";

export interface AdminSession {
  id: number;
  name: string;
  email: string;
  role: AdminRole;
}

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET environment variable is not set.");
  }
  return new TextEncoder().encode(secret);
}

export async function signAdminToken(payload: AdminSession): Promise<string> {
  return new SignJWT({
    id: payload.id,
    name: payload.name,
    email: payload.email,
    role: payload.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifyAdminToken(
  token: string
): Promise<AdminSession | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      typeof payload.id !== "number" ||
      typeof payload.email !== "string" ||
      (payload.role !== "SUPER_ADMIN" && payload.role !== "EVENT_ADMIN")
    ) {
      return null;
    }
    return {
      id: payload.id,
      name: typeof payload.name === "string" ? payload.name : "",
      email: payload.email,
      role: payload.role,
    };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;

  const decoded = await verifyAdminToken(token);
  if (!decoded) return null;

  const [admin] = await db
    .select({
      id: admins.id,
      name: admins.name,
      email: admins.email,
      role: admins.role,
    })
    .from(admins)
    .where(eq(admins.id, decoded.id))
    .limit(1);

  if (!admin) return null;
  return admin;
}

export async function isAdminAuthorizedForEvent(
  admin: AdminSession,
  eventId: number
): Promise<boolean> {
  if (admin.role === "SUPER_ADMIN") return true;

  const [assignment] = await db
    .select({ id: eventAdmins.id })
    .from(eventAdmins)
    .where(
      and(
        eq(eventAdmins.adminId, admin.id),
        eq(eventAdmins.eventId, eventId)
      )
    )
    .limit(1);

  return Boolean(assignment);
}
