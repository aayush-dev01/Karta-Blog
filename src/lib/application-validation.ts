import type { ApplicationPayload } from "@/lib/applications";

export type ApplicationFieldName = keyof ApplicationPayload;

export type ApplicationFieldErrors = Partial<Record<ApplicationFieldName, string>>;

type ValidationResult =
  | {
      ok: true;
      payload: ApplicationPayload;
    }
  | {
      ok: false;
      error: string;
      fieldErrors: ApplicationFieldErrors;
    };

const requiredFields: Array<ApplicationFieldName> = [
  "firstName",
  "lastName",
  "email",
  "phone",
  "dateOfBirth",
  "gender",
  "state",
  "district",
  "currentClass",
  "schoolType",
  "school",
  "program",
  "message",
  "consent",
];

function getString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function isValidPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  return digits.length >= 10 && digits.length <= 15;
}

function isValidDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

export function validateApplicationInput(
  input: Partial<Record<ApplicationFieldName, unknown>>
): ValidationResult {
  const payload: ApplicationPayload = {
    firstName: getString(input.firstName),
    lastName: getString(input.lastName),
    email: getString(input.email),
    phone: getString(input.phone),
    dateOfBirth: getString(input.dateOfBirth),
    gender: getString(input.gender),
    state: getString(input.state),
    district: getString(input.district),
    currentClass: getString(input.currentClass),
    schoolType: getString(input.schoolType),
    school: getString(input.school),
    program: getString(input.program),
    guardianName: getString(input.guardianName),
    guardianPhone: getString(input.guardianPhone),
    message: getString(input.message),
    consent: getString(input.consent),
  };

  const fieldErrors: ApplicationFieldErrors = {};

  for (const field of requiredFields) {
    if (!payload[field]) {
      fieldErrors[field] = "This field is required.";
    }
  }

  if (payload.email && !isValidEmail(payload.email)) {
    fieldErrors.email = "Enter a valid email address.";
  }

  if (payload.phone && !isValidPhone(payload.phone)) {
    fieldErrors.phone = "Enter a valid phone number.";
  }

  if (payload.guardianPhone && !isValidPhone(payload.guardianPhone)) {
    fieldErrors.guardianPhone = "Enter a valid guardian phone number.";
  }

  if (payload.dateOfBirth && !isValidDate(payload.dateOfBirth)) {
    fieldErrors.dateOfBirth = "Enter a valid date of birth.";
  }

  if (payload.message && payload.message.length < 50) {
    fieldErrors.message = "Please write at least 50 characters.";
  }

  if (payload.consent && payload.consent !== "yes") {
    fieldErrors.consent = "Please confirm the declaration to continue.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      error: "Please review the highlighted fields and try again.",
      fieldErrors,
    };
  }

  return { ok: true, payload };
}
