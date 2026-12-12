import { getAdminSession } from "@/lib/auth";
import AdminPortalClient from "@/components/AdminPortalClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const admin = await getAdminSession();
  return <AdminPortalClient initialAdmin={admin} />;
}
