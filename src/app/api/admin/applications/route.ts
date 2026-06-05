import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, isAdminSessionValid } from "@/lib/admin-auth";
import {
  listApplications,
  updateApplication,
  type ApplicationStatus,
} from "@/lib/applications";

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export async function GET() {
  const cookieStore = await cookies();
  if (!isAdminSessionValid(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return unauthorized();
  }

  const applications = await listApplications();
  return NextResponse.json({ applications });
}

export async function PATCH(request: Request) {
  const cookieStore = await cookies();
  if (!isAdminSessionValid(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return unauthorized();
  }

  const body = (await request.json()) as {
    id?: string;
    status?: ApplicationStatus;
    adminNotes?: string;
  };

  if (!body.id || !body.status) {
    return NextResponse.json({ error: "Missing application details" }, { status: 400 });
  }

  await updateApplication(body.id, body.status, body.adminNotes ?? "");
  revalidatePath("/admin");

  return NextResponse.json({ success: true });
}
