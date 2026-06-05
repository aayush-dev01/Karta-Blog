import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { neon } from "@neondatabase/serverless";
import { Resend } from "resend";
import { siteConfig } from "@/lib/site";

export type ApplicationPayload = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  state: string;
  district: string;
  currentClass: string;
  schoolType: string;
  school: string;
  program: string;
  guardianName?: string;
  guardianPhone?: string;
  message: string;
  consent: string;
};

export type ApplicationStatus =
  | "submitted"
  | "reviewing"
  | "shortlisted"
  | "contacted"
  | "closed";

export type ApplicationRecord = {
  id: string;
  status: ApplicationStatus;
  adminNotes?: string;
  submittedAt: string;
  payload: ApplicationPayload;
};

const LOCAL_APPLICATIONS_DIR = path.join(
  process.cwd(),
  ".local-storage",
  "applications"
);

let tableReady = false;

function devSafeModeEnabled() {
  const override = process.env.APPLICATION_DEV_SAFE_MODE?.trim().toLowerCase();

  if (override === "true") {
    return true;
  }

  if (override === "false") {
    return false;
  }

  return process.env.NODE_ENV !== "production";
}

function databaseEnabled() {
  return Boolean(process.env.DATABASE_URL);
}

function getSqlClient() {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    return null;
  }
  return neon(databaseUrl);
}

async function ensureApplicationsTable() {
  if (tableReady || !databaseEnabled()) {
    return;
  }

  const sql = getSqlClient();
  if (!sql) {
    return;
  }

  await sql`
    CREATE TABLE IF NOT EXISTS karta_applications (
      id TEXT PRIMARY KEY,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      program TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'submitted',
      admin_notes TEXT,
      payload TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `;

  await sql`
    ALTER TABLE karta_applications
    ADD COLUMN IF NOT EXISTS admin_notes TEXT
  `;

  await sql`
    ALTER TABLE karta_applications
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  `;

  tableReady = true;
}

function createReferenceId() {
  return `KARTA-${Date.now().toString(36).toUpperCase()}`;
}

async function storeLocally(referenceId: string, payload: ApplicationPayload) {
  await mkdir(LOCAL_APPLICATIONS_DIR, { recursive: true });
  const targetPath = path.join(LOCAL_APPLICATIONS_DIR, `${referenceId}.json`);
  const contents = JSON.stringify(
    {
      id: referenceId,
      status: "submitted",
      submittedAt: new Date().toISOString(),
      adminNotes: "",
      payload,
    },
    null,
    2
  );
  await writeFile(targetPath, contents, "utf8");
}

async function notifyTeam(referenceId: string, payload: ApplicationPayload) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  const to = process.env.APPLICATION_NOTIFICATION_TO;

  if (!apiKey || !from || !to) {
    return;
  }

  const resend = new Resend(apiKey);
  await resend.emails.send({
    from,
    to: [to],
    replyTo: payload.email,
    subject: `New Karta application: ${payload.firstName} ${payload.lastName}`,
    text: [
      `Reference ID: ${referenceId}`,
      `Program: ${payload.program}`,
      `Applicant: ${payload.firstName} ${payload.lastName}`,
      `Email: ${payload.email}`,
      `Phone: ${payload.phone}`,
      `State: ${payload.state}`,
      `School: ${payload.school}`,
      "",
      payload.message,
    ].join("\n"),
  });
}

export async function saveApplication(payload: ApplicationPayload) {
  const referenceId = createReferenceId();

  if (devSafeModeEnabled()) {
    await storeLocally(referenceId, payload);
    return {
      referenceId,
      email: siteConfig.email,
      devSafeMode: true,
    };
  }

  if (databaseEnabled()) {
    await ensureApplicationsTable();
    const sql = getSqlClient();

    if (!sql) {
      throw new Error("Database client unavailable");
    }

    await sql`
      INSERT INTO karta_applications (
        id,
        first_name,
        last_name,
        email,
        phone,
        program,
        payload
      ) VALUES (
        ${referenceId},
        ${payload.firstName},
        ${payload.lastName},
        ${payload.email},
        ${payload.phone},
        ${payload.program},
        ${JSON.stringify(payload)}
      )
    `;
  } else {
    await storeLocally(referenceId, payload);
  }

  await notifyTeam(referenceId, payload);
  return {
    referenceId,
    email: siteConfig.email,
    devSafeMode: false,
  };
}

function normalizeStatus(value: string): ApplicationStatus {
  if (
    value === "reviewing" ||
    value === "shortlisted" ||
    value === "contacted" ||
    value === "closed"
  ) {
    return value;
  }
  return "submitted";
}

export async function listApplications(): Promise<ApplicationRecord[]> {
  if (databaseEnabled()) {
    await ensureApplicationsTable();
    const sql = getSqlClient();

    if (!sql) {
      throw new Error("Database client unavailable");
    }

    const rows = (await sql`
      SELECT id, status, admin_notes, payload, created_at
      FROM karta_applications
      ORDER BY created_at DESC
    `) as Array<{
      id: string;
      status: string;
      admin_notes: string | null;
      payload: string;
      created_at: string;
    }>;

    return rows.map((row) => ({
      id: row.id,
      status: normalizeStatus(row.status),
      adminNotes: row.admin_notes ?? "",
      submittedAt: row.created_at,
      payload: JSON.parse(row.payload) as ApplicationPayload,
    }));
  }

  try {
    const entries = await readdir(LOCAL_APPLICATIONS_DIR);
    const files = entries.filter((entry) => entry.endsWith(".json"));
    const records = await Promise.all(
      files.map(async (entry) => {
        const contents = await readFile(path.join(LOCAL_APPLICATIONS_DIR, entry), "utf8");
        return JSON.parse(contents) as ApplicationRecord;
      })
    );

    return records.sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
  } catch {
    return [];
  }
}

export async function updateApplication(
  id: string,
  status: ApplicationStatus,
  adminNotes: string
) {
  if (databaseEnabled()) {
    await ensureApplicationsTable();
    const sql = getSqlClient();

    if (!sql) {
      throw new Error("Database client unavailable");
    }

    await sql`
      UPDATE karta_applications
      SET
        status = ${status},
        admin_notes = ${adminNotes},
        updated_at = NOW()
      WHERE id = ${id}
    `;
  } else {
    const targetPath = path.join(LOCAL_APPLICATIONS_DIR, `${id}.json`);
    const contents = await readFile(targetPath, "utf8");
    const record = JSON.parse(contents) as ApplicationRecord;
    record.status = status;
    record.adminNotes = adminNotes;
    await writeFile(targetPath, JSON.stringify(record, null, 2), "utf8");
  }

  return { success: true };
}
