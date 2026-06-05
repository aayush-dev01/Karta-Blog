import { NextResponse } from "next/server";
import { saveApplication, type ApplicationPayload } from "@/lib/applications";
import { validateApplicationInput } from "@/lib/application-validation";

type ApplyRouteErrorResponse = {
  error: string;
  fieldErrors?: ReturnType<typeof validateApplicationInput> extends
    | { ok: false; fieldErrors: infer T }
    | { ok: true }
    ? T
    : never;
};

function jsonError(
  error: string,
  status: number,
  fieldErrors?: ApplyRouteErrorResponse["fieldErrors"]
) {
  return NextResponse.json<ApplyRouteErrorResponse>({ error, fieldErrors }, { status });
}

async function parseApplicationBody(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";

  if (!contentType.toLowerCase().includes("application/json")) {
    return {
      ok: false as const,
      response: jsonError("Send the application as JSON.", 415),
    };
  }

  try {
    const body = (await request.json()) as Partial<ApplicationPayload>;
    return { ok: true as const, body };
  } catch {
    return {
      ok: false as const,
      response: jsonError("The application payload is not valid JSON.", 400),
    };
  }
}

export async function POST(request: Request) {
  const parsed = await parseApplicationBody(request);

  if (!parsed.ok) {
    return parsed.response;
  }

  try {
    const validation = validateApplicationInput(parsed.body);

    if (!validation.ok) {
      return jsonError(validation.error, 400, validation.fieldErrors);
    }

    const result = await saveApplication(validation.payload);

    return NextResponse.json({ success: true, referenceId: result.referenceId });
  } catch {
    return jsonError("We could not store this application right now. Please try again.", 500);
  }
}
