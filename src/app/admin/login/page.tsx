import Link from "next/link";
import { hasAdminSessionSecret, isAdminConfigured } from "@/lib/admin-auth";

type PageProps = {
  searchParams: Promise<{ error?: string }>;
};

export default async function AdminLoginPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const error = params.error;
  const hasError = error === "1";
  const isRateLimited = error === "rate";
  const hasConfigError = error === "config";
  const configured = isAdminConfigured();
  const hasSecret = hasAdminSessionSecret();
  const needsSessionSecret = process.env.NODE_ENV === "production" && !hasSecret;

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-16">
      <div className="w-full rounded-[2rem] border border-karta-primary/10 bg-white p-8 shadow-[0_30px_80px_-60px_rgba(30,41,59,0.65)]">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-karta-primary">
          Admin Login
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-karta-text">
          Sign in to publish
        </h1>
        <p className="mt-3 text-sm leading-6 text-karta-muted">
          Use the admin password configured in your environment variables to access the
          content dashboard.
        </p>

        {!configured ? (
          <div className="mt-6 rounded-2xl bg-karta-light p-4 text-sm text-karta-text">
            Set `ADMIN_PASSWORD`
            {process.env.NODE_ENV === "production" ? " and `ADMIN_SESSION_SECRET`" : ""}
            {" "}in your local or Vercel environment before using the admin dashboard.
          </div>
        ) : null}

        {needsSessionSecret ? (
          <div className="mt-6 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">
            Production admin access requires `ADMIN_SESSION_SECRET` so sessions are not
            signed with the login password.
          </div>
        ) : null}

        {hasError ? (
          <div className="mt-6 rounded-2xl bg-red-50 p-4 text-sm text-red-700">
            Invalid password. Please try again.
          </div>
        ) : null}

        {hasConfigError ? (
          <div className="mt-6 rounded-2xl bg-red-50 p-4 text-sm text-red-700">
            Admin login is not fully configured for this environment yet.
          </div>
        ) : null}

        {isRateLimited ? (
          <div className="mt-6 rounded-2xl bg-red-50 p-4 text-sm text-red-700">
            Too many login attempts. Please wait a few minutes and try again.
          </div>
        ) : null}

        <form action="/api/admin/login" method="post" className="mt-8 space-y-4">
          <label className="block text-sm text-karta-text">
            <span className="mb-2 block font-medium">Password</span>
            <input
              type="password"
              name="password"
              required
              className="w-full rounded-xl border border-karta-gray px-4 py-3"
            />
          </label>
          <button
            type="submit"
            className="w-full rounded-full bg-karta-primary px-6 py-3 text-sm font-semibold text-karta-text"
          >
            Continue
          </button>
        </form>

        <Link href="/" className="mt-6 inline-block text-sm font-semibold text-karta-primary">
          Back to website
        </Link>
      </div>
    </div>
  );
}
