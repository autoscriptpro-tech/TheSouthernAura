# THE SOUTHERN AURA — Influencer Event Registration & QR Attendance System

A production-ready QR-based Influencer Event Registration, Digital ID Card, and Live Attendance System built with **Next.js (App Router, TypeScript, Tailwind CSS)** and **Neon PostgreSQL (Drizzle ORM + `@neondatabase/serverless`)**.

## Default Seeded SuperAdmin Credentials
- **Email:** `lokesh@autoscriptpro.in`
- **Password:** `Autoscriptpro@2026`
- **Admin Portal URL:** `/admin`

> Change or override via `SEED_SUPERADMIN_EMAIL` and `SEED_SUPERADMIN_PASSWORD` in `.env.local` before running `npm run db:seed`.

## Setup & Commands
1. Push schema to Neon PostgreSQL:
   ```bash
   npm run db:push
   ```
2. Seed default SuperAdmin & sample event:
   ```bash
   npm run db:seed
   ```
3. Build & start:
   ```bash
   npm run build
   npm run start
   ```
