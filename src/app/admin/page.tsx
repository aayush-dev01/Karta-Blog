import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AdminDashboard } from "@/components/AdminDashboard";
import { ADMIN_SESSION_COOKIE, isAdminSessionValid } from "@/lib/admin-auth";
import { getApplyConfig } from "@/lib/apply-store";
import { listApplications } from "@/lib/applications";
import { listAdminPosts } from "@/lib/blog-store";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const cookieStore = await cookies();
  const session = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;

  if (!isAdminSessionValid(session)) {
    redirect("/admin/login");
  }

  const posts = await listAdminPosts();
  const applications = await listApplications();
  const applyConfig = await getApplyConfig();

  return (
    <AdminDashboard
      initialPosts={posts}
      initialApplications={applications}
      initialApplyConfig={applyConfig}
    />
  );
}
