import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, isAdminSessionValid } from "@/lib/admin-auth";
import { getApplyConfig, saveApplyConfig, type ApplyConfig } from "@/lib/apply-store";

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export async function GET() {
  const cookieStore = await cookies();
  if (!isAdminSessionValid(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return unauthorized();
  }

  const config = await getApplyConfig();
  return NextResponse.json({ config });
}

export async function POST(request: Request) {
  const cookieStore = await cookies();
  if (!isAdminSessionValid(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return unauthorized();
  }

  const body = (await request.json()) as ApplyConfig;
  const config = await saveApplyConfig(body);

  revalidatePath("/apply");
  revalidatePath("/admin");

  return NextResponse.json({ config });
}

