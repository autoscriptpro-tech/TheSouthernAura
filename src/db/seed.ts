import { config } from "dotenv";
config({ path: ".env.local" });

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, pool } from "./index";
import { admins, events, approvedMembers } from "./schema";

async function seed() {
  console.log("Seeding THE SOUTHERN AURA database...");

  const defaultEmail =
    process.env.SEED_SUPERADMIN_EMAIL || "lokesh@autoscriptpro.in";
  const defaultPassword =
    process.env.SEED_SUPERADMIN_PASSWORD || "Autoscriptpro@2026";
  const defaultName = "Lokesh (SuperAdmin)";

  const existingAdmin = await db
    .select()
    .from(admins)
    .where(eq(admins.email, defaultEmail))
    .limit(1);

  if (existingAdmin.length === 0) {
    const passwordHash = await bcrypt.hash(defaultPassword, 12);
    await db.insert(admins).values({
      name: defaultName,
      email: defaultEmail,
      passwordHash,
      role: "SUPER_ADMIN",
    });
    console.log("========================================");
    console.log("Default SUPER_ADMIN seeded:");
    console.log(`  Email:    ${defaultEmail}`);
    console.log(`  Password: ${defaultPassword}`);
    console.log("========================================");
  } else {
    console.log(`SUPER_ADMIN already exists (${defaultEmail}).`);
  }

  const defaultSlug = "southern-aura-creators-meetup-2026";
  const existingEvent = await db
    .select()
    .from(events)
    .where(eq(events.slug, defaultSlug))
    .limit(1);

  if (existingEvent.length === 0) {
    const [createdEvent] = await db
      .insert(events)
      .values({
        slug: defaultSlug,
        name: "THE SOUTHERN AURA — Creators Meetup 2026",
        date: "2026-12-20",
        time: "12:00 PM IST",
        venue: "The Grand Aura Lounge",
        location: "Banjara Hills, Hyderabad",
        gmapLink: "https://maps.google.com/?q=Banjara+Hills+Hyderabad",
        description:
          "Exclusive invite-only influencer meetup for THE SOUTHERN AURA creators. Please carry your digital QR ID Card for seamless check-in at the venue.",
        maxMembers: 300,
        registrationOpen: true,
      })
      .returning();

    const sampleApproved = ["_surya._003", "thesouthernaura", "aura_creator_demo"];
    await db
      .insert(approvedMembers)
      .values(
        sampleApproved.map((username) => ({
          eventId: createdEvent.id,
          instaUsername: username,
        }))
      )
      .onConflictDoNothing();

    console.log(`Seeded sample event: /event/${createdEvent.slug}`);
  } else {
    console.log(`Sample event already exists (/event/${defaultSlug}).`);
  }

  await pool.end();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
