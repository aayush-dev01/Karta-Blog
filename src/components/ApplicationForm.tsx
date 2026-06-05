"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import type { ApplicationFieldErrors } from "@/lib/application-validation";
import type { ApplyConfig } from "@/lib/apply-store";

const inputClass =
  "w-full rounded-2xl border border-karta-primary/12 bg-[#fffdf9] px-4 py-3 text-karta-text shadow-sm outline-none transition focus:border-karta-primary focus:ring-2 focus:ring-karta-primary/15";

const labelClass = "mb-2 block text-sm font-medium text-karta-text";

type ApplicationFormProps = {
  config: ApplyConfig;
};

type FieldName = keyof ApplicationFieldErrors;

function FieldError({
  field,
  errors,
}: {
  field: FieldName;
  errors: ApplicationFieldErrors;
}) {
  const message = errors[field];

  if (!message) {
    return null;
  }

  return (
    <p id={`${field}-error`} className="mt-2 text-sm text-red-700">
      {message}
    </p>
  );
}

export function ApplicationForm({ config }: ApplicationFormProps) {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<ApplicationFieldErrors>({});
  const [referenceId, setReferenceId] = useState("");

  function clearFieldError(
    event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) {
    const fieldName = event.target.name as FieldName;

    setFieldErrors((current) => {
      if (!current[fieldName]) {
        return current;
      }

      return { ...current, [fieldName]: undefined };
    });
  }

  function getFieldProps(field: FieldName) {
    return {
      onChange: clearFieldError,
      "aria-invalid": Boolean(fieldErrors[field]),
      "aria-describedby": fieldErrors[field] ? `${field}-error` : undefined,
    };
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setFieldErrors({});
    setLoading(true);

    const form = e.currentTarget;
    const data = new FormData(form);

    try {
      const res = await fetch("/api/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(data.entries())),
      });

      const responseData = await res.json();

      if (!res.ok) {
        if (responseData.fieldErrors) {
          setFieldErrors(responseData.fieldErrors as ApplicationFieldErrors);
        }
        throw new Error(responseData.error || "Submission failed");
      }

      setReferenceId(responseData.referenceId || "");
      setSubmitted(true);
      form.reset();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "We could not submit your application. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-[1.75rem] border border-karta-primary/20 bg-[linear-gradient(180deg,#fff9ee_0%,#ffffff_100%)] p-8 text-center md:p-10">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-karta-primary text-2xl font-bold text-karta-text shadow-sm">
          ✓
        </div>
        <h3 className="text-2xl font-semibold text-karta-text">
          {config.submitSuccessHeading}
        </h3>
        <p className="mt-3 text-karta-muted">{config.submitSuccessBody}</p>
        {referenceId ? (
          <p className="mt-4 text-sm font-medium text-karta-text">
            Reference ID: {referenceId}
          </p>
        ) : null}
        <p className="mt-4 text-sm text-karta-muted">
          Questions? Email{" "}
          <a
            href={`mailto:${config.contactEmail}`}
            className="font-medium text-karta-primary hover:underline"
          >
            {config.contactEmail}
          </a>
        </p>
        <button
          type="button"
          onClick={() => {
            setSubmitted(false);
            setReferenceId("");
            setFieldErrors({});
          }}
          className="mt-6 text-sm font-semibold text-karta-primary hover:underline"
        >
          Submit another application
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {error ? (
        <p className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      ) : null}

      <fieldset className="rounded-[1.5rem] border border-karta-primary/10 bg-[#fffdf9] p-5 md:p-6">
        <legend className="px-2 text-sm font-semibold uppercase tracking-[0.24em] text-karta-primary">
          Personal details
        </legend>
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          <div>
            <label htmlFor="firstName" className={labelClass}>
              First name <span className="text-red-500">*</span>
            </label>
            <input
              id="firstName"
              name="firstName"
              required
              className={inputClass}
              placeholder="Your first name"
              {...getFieldProps("firstName")}
            />
            <FieldError field="firstName" errors={fieldErrors} />
          </div>
          <div>
            <label htmlFor="lastName" className={labelClass}>
              Last name <span className="text-red-500">*</span>
            </label>
            <input
              id="lastName"
              name="lastName"
              required
              className={inputClass}
              placeholder="Your last name"
              {...getFieldProps("lastName")}
            />
            <FieldError field="lastName" errors={fieldErrors} />
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label htmlFor="email" className={labelClass}>
              Email <span className="text-red-500">*</span>
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              className={inputClass}
              placeholder="you@example.com"
              {...getFieldProps("email")}
            />
            <FieldError field="email" errors={fieldErrors} />
          </div>
          <div>
            <label htmlFor="phone" className={labelClass}>
              Phone number <span className="text-red-500">*</span>
            </label>
            <input
              id="phone"
              name="phone"
              type="tel"
              required
              pattern="[0-9+\s()-]{10,15}"
              className={inputClass}
              placeholder="+91 XXXXX XXXXX"
              {...getFieldProps("phone")}
            />
            <FieldError field="phone" errors={fieldErrors} />
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label htmlFor="dateOfBirth" className={labelClass}>
              Date of birth <span className="text-red-500">*</span>
            </label>
            <input
              id="dateOfBirth"
              name="dateOfBirth"
              type="date"
              required
              className={inputClass}
              {...getFieldProps("dateOfBirth")}
            />
            <FieldError field="dateOfBirth" errors={fieldErrors} />
          </div>
          <div>
            <label htmlFor="gender" className={labelClass}>
              Gender <span className="text-red-500">*</span>
            </label>
            <select
              id="gender"
              name="gender"
              required
              className={inputClass}
              {...getFieldProps("gender")}
            >
              <option value="">Select</option>
              {config.genderOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <FieldError field="gender" errors={fieldErrors} />
          </div>
        </div>
      </fieldset>

      <fieldset className="rounded-[1.5rem] border border-karta-primary/10 bg-[#fffdf9] p-5 md:p-6">
        <legend className="px-2 text-sm font-semibold uppercase tracking-[0.24em] text-karta-primary">
          Academic details
        </legend>
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          <div>
            <label htmlFor="state" className={labelClass}>
              State <span className="text-red-500">*</span>
            </label>
            <select
              id="state"
              name="state"
              required
              className={inputClass}
              {...getFieldProps("state")}
            >
              <option value="">Select your state</option>
              {config.states.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <FieldError field="state" errors={fieldErrors} />
          </div>
          <div>
            <label htmlFor="district" className={labelClass}>
              District / City <span className="text-red-500">*</span>
            </label>
            <input
              id="district"
              name="district"
              required
              className={inputClass}
              placeholder="Your district or city"
              {...getFieldProps("district")}
            />
            <FieldError field="district" errors={fieldErrors} />
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label htmlFor="currentClass" className={labelClass}>
              Current class / year <span className="text-red-500">*</span>
            </label>
            <select
              id="currentClass"
              name="currentClass"
              required
              className={inputClass}
              {...getFieldProps("currentClass")}
            >
              <option value="">Select</option>
              {config.currentClassOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <FieldError field="currentClass" errors={fieldErrors} />
          </div>
          <div>
            <label htmlFor="schoolType" className={labelClass}>
              School type <span className="text-red-500">*</span>
            </label>
            <select
              id="schoolType"
              name="schoolType"
              required
              className={inputClass}
              {...getFieldProps("schoolType")}
            >
              <option value="">Select school type</option>
              {config.schoolTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            <FieldError field="schoolType" errors={fieldErrors} />
          </div>
        </div>

        <div>
          <label htmlFor="school" className={labelClass}>
            School / institution name <span className="text-red-500">*</span>
          </label>
          <input
            id="school"
            name="school"
            required
            className={inputClass}
            placeholder="e.g. Jawahar Navodaya Vidyalaya, Patna"
            {...getFieldProps("school")}
          />
          <FieldError field="school" errors={fieldErrors} />
        </div>

        <div>
          <label htmlFor="program" className={labelClass}>
            Program applying for <span className="text-red-500">*</span>
          </label>
          <select
            id="program"
            name="program"
            required
            className={inputClass}
            {...getFieldProps("program")}
          >
            <option value="">Select a program</option>
            {config.programOptions.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <FieldError field="program" errors={fieldErrors} />
        </div>
      </fieldset>

      <fieldset className="rounded-[1.5rem] border border-karta-primary/10 bg-[#fffdf9] p-5 md:p-6">
        <legend className="px-2 text-sm font-semibold uppercase tracking-[0.24em] text-karta-primary">
          About you
        </legend>
        <div className="mt-4">
          <label htmlFor="guardianName" className={labelClass}>
            Parent / guardian name
          </label>
          <input
            id="guardianName"
            name="guardianName"
            className={inputClass}
            placeholder="Optional"
            {...getFieldProps("guardianName")}
          />
        </div>
        <div className="mt-6">
          <label htmlFor="guardianPhone" className={labelClass}>
            Parent / guardian phone
          </label>
          <input
            id="guardianPhone"
            name="guardianPhone"
            type="tel"
            className={inputClass}
            placeholder="Optional"
            {...getFieldProps("guardianPhone")}
          />
          <FieldError field="guardianPhone" errors={fieldErrors} />
        </div>
        <div className="mt-6">
          <label htmlFor="message" className={labelClass}>
            Why do you want to join Karta? <span className="text-red-500">*</span>
          </label>
          <textarea
            id="message"
            name="message"
            required
            rows={5}
            minLength={50}
            className={`${inputClass} resize-y`}
            placeholder="Tell us about your background, academic goals, and how Karta can support your journey (minimum 50 characters)..."
            {...getFieldProps("message")}
          />
          <FieldError field="message" errors={fieldErrors} />
        </div>
      </fieldset>

      <div className="rounded-[1.5rem] border border-karta-primary/10 bg-[#fff8ed] p-5">
        <label className="flex items-start gap-3 text-sm leading-6 text-karta-muted">
          <input
            type="checkbox"
            name="consent"
            value="yes"
            required
            className="mt-1 h-4 w-4 rounded border-karta-gray accent-[#fd9a00]"
            {...getFieldProps("consent")}
          />
          <span>
            I understand that to become a Karta Scholar, I must first be an active member
            of the Karta Access Program. I confirm that the information provided is
            accurate.
          </span>
        </label>
        <FieldError field="consent" errors={fieldErrors} />
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <p className="text-sm leading-6 text-karta-muted">
          Your information is reviewed only by the Karta team for program evaluation and
          follow-up.
        </p>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center rounded-full bg-karta-primary px-8 py-4 text-base font-semibold text-karta-text shadow-[0_20px_40px_-25px_rgba(245,158,11,0.7)] transition-colors hover:bg-karta-primary-dark disabled:opacity-60 md:w-auto"
        >
          {loading ? "Submitting..." : "Submit application"}
        </button>
      </div>
    </form>
  );
}
