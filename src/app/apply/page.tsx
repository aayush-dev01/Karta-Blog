import type { Metadata } from "next";
import Link from "next/link";
import { ApplicationForm } from "@/components/ApplicationForm";
import { EligibilityQuiz } from "@/components/EligibilityQuiz";
import { getApplyConfig } from "@/lib/apply-store";

export const metadata: Metadata = {
  title: "Apply to Karta",
  description:
    "Apply to the Karta Access Program — mentorship and pathways to higher education for rural youth in India.",
};

export const dynamic = "force-dynamic";

const trustPoints = [
  "No application fee",
  "Review updates within 2-3 weeks",
  "Mentorship from school to university",
];

export default async function ApplyPage() {
  const config = await getApplyConfig();

  return (
    <>
      <section className="relative overflow-hidden bg-[linear-gradient(135deg,#fffaf2_0%,#fff4df_48%,#ffffff_100%)] py-18 md:py-24">
        <div className="absolute inset-0 opacity-70">
          <div className="absolute -left-16 top-8 h-52 w-52 rounded-full bg-karta-primary/10 blur-3xl" />
          <div className="absolute right-0 top-0 h-64 w-64 rounded-full bg-karta-primary/15 blur-3xl" />
          <div className="absolute bottom-0 left-1/3 h-40 w-40 rounded-full bg-white blur-2xl" />
        </div>
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 md:px-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)] lg:items-center">
          <div>
            <p className="inline-flex rounded-full border border-karta-primary/20 bg-white/85 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-karta-primary shadow-sm">
              Karta Initiative India Foundation
            </p>
            <h1 className="mt-6 max-w-3xl text-4xl font-semibold leading-tight text-karta-text md:text-5xl lg:text-6xl">
              {config.heroTitle}
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-8 text-karta-muted md:text-xl">
              {config.heroDescription}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              {trustPoints.map((point) => (
                <span
                  key={point}
                  className="rounded-full border border-karta-primary/15 bg-white/90 px-4 py-2 text-sm font-medium text-karta-text shadow-sm"
                >
                  {point}
                </span>
              ))}
            </div>
          </div>

          <div className="rounded-[2rem] border border-karta-primary/15 bg-white/95 p-6 shadow-[0_40px_90px_-55px_rgba(245,158,11,0.45)] backdrop-blur md:p-8">
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-karta-primary">
              What to expect
            </p>
            <div className="mt-6 grid gap-4">
              {config.applySteps.map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl border border-karta-primary/10 bg-[#fffaf1] p-5"
                >
                  <div className="flex items-start gap-4">
                    <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-karta-primary text-sm font-bold text-karta-text shadow-sm">
                      {item.step}
                    </span>
                    <div>
                      <h2 className="text-lg font-semibold text-karta-text">{item.title}</h2>
                      <p className="mt-1 text-sm leading-6 text-karta-muted">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-6 text-sm leading-6 text-karta-muted">
              We review every application with care and contact shortlisted students by
              email and phone.
            </p>
          </div>
        </div>
      </section>

      <section className="border-y border-karta-primary/10 bg-white py-16 md:py-20">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-[0.28em] text-karta-primary">
                Program Pathways
              </p>
              <h2 className="mt-3 text-3xl font-semibold text-karta-text md:text-4xl">
                Choose the pathway that best supports your journey
              </h2>
              <p className="mt-3 text-base leading-7 text-karta-muted">{config.introText}</p>
            </div>
            <p className="max-w-sm text-sm leading-6 text-karta-muted">
              Whether you are preparing for university, entering undergraduate study, or
              getting ready for careers, Karta is designed to support long-term growth.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {config.programs.map((program) => (
              <div
                key={program.id}
                className="group relative overflow-hidden rounded-[1.75rem] border border-karta-primary/10 bg-[linear-gradient(180deg,#ffffff_0%,#fffaf2_100%)] p-6 shadow-[0_24px_60px_-50px_rgba(23,32,51,0.6)] transition-transform duration-300 hover:-translate-y-1"
              >
                <div className="absolute right-0 top-0 h-28 w-28 rounded-full bg-karta-primary/10 blur-2xl transition-opacity duration-300 group-hover:opacity-100" />
                <p className="relative text-xs font-semibold uppercase tracking-[0.2em] text-karta-primary">
                  {program.for}
                </p>
                <h3 className="relative mt-3 text-xl font-semibold text-karta-text">
                  {program.name}
                </h3>
                <p className="relative mt-2 text-sm font-medium text-karta-text/75">
                  Duration: {program.duration}
                </p>
                <p className="relative mt-4 text-sm leading-7 text-karta-muted">
                  {program.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="application-form"
        className="scroll-mt-24 bg-[linear-gradient(180deg,#fffaf1_0%,#ffffff_26%,#fffdf8_100%)] py-16 md:py-20"
      >
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <div className="mb-10 max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-karta-primary">
              Apply Now
            </p>
            <h2 className="mt-3 text-3xl font-semibold text-karta-text md:text-4xl">
              Start your Karta application with confidence
            </h2>
            <p className="mt-3 text-base leading-7 text-karta-muted">
              We&apos;ve kept the process simple and transparent. Use the quiz if you want
              guidance first, then complete the form with your academic and personal
              details.
            </p>
          </div>

          <div className="grid gap-10 lg:grid-cols-[minmax(280px,0.9fr)_minmax(0,1.3fr)]">
            <aside className="space-y-8">
              <EligibilityQuiz />

              <div className="rounded-[1.75rem] border border-karta-primary/10 bg-white p-7 shadow-[0_24px_70px_-60px_rgba(23,32,51,0.65)]">
                <p className="text-sm font-semibold uppercase tracking-[0.28em] text-karta-primary">
                  Eligibility
                </p>
                <h3 className="mt-3 text-2xl font-semibold text-karta-text">
                  Who should apply?
                </h3>
                <ul className="mt-6 space-y-4">
                  {config.eligibility.map((item) => (
                    <li key={item} className="flex gap-3 text-sm leading-7 text-karta-muted">
                      <span className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-karta-primary/15 text-xs font-bold text-karta-primary">
                        ✓
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-8 rounded-2xl bg-[#fff9ef] p-5 ring-1 ring-karta-primary/10">
                  <h4 className="font-semibold text-karta-text">Prefer email?</h4>
                  <p className="mt-2 text-sm leading-6 text-karta-muted">
                    You can also apply by writing to us directly if you need help before
                    submitting the form.
                  </p>
                  <a
                    href={`mailto:${config.contactEmail}`}
                    className="mt-4 inline-block text-sm font-semibold text-karta-primary hover:underline"
                  >
                    {config.contactEmail}
                  </a>
                  <p className="mt-4 text-xs leading-5 text-karta-muted">
                    To become a Karta Scholar, one needs to be an active member of the
                    Karta Access Program first.
                  </p>
                </div>
              </div>
            </aside>

            <div className="overflow-hidden rounded-[2rem] border border-karta-primary/10 bg-white shadow-[0_35px_90px_-65px_rgba(23,32,51,0.6)]">
              <div className="bg-[linear-gradient(90deg,#f59e0b_0%,#ffd27f_100%)] px-6 py-5 md:px-8">
                <p className="text-sm font-semibold uppercase tracking-[0.28em] text-karta-text/75">
                  Application Form
                </p>
                <h3 className="mt-2 text-2xl font-semibold text-karta-text">
                  Tell us about your journey
                </h3>
                <p className="mt-2 text-sm leading-6 text-karta-text/75">
                  Fields marked with <span className="font-semibold">*</span> are required.
                  Thoughtful answers help our team understand how we can support you best.
                </p>
              </div>

              <div className="px-6 py-7 md:px-8 md:py-8">
                <ApplicationForm config={config} />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white py-16 md:py-20">
        <div className="mx-auto max-w-4xl px-4 md:px-6">
          <div className="text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.28em] text-karta-primary">
              Questions Answered
            </p>
            <h2 className="mt-3 text-3xl font-semibold text-karta-text md:text-4xl">
              Frequently asked questions
            </h2>
          </div>
          <dl className="mt-10 grid gap-5">
            {config.faqItems.map((item) => (
              <div
                key={item.question}
                className="rounded-[1.5rem] border border-karta-primary/10 bg-[linear-gradient(180deg,#ffffff_0%,#fffaf2_100%)] p-6 shadow-[0_18px_50px_-45px_rgba(23,32,51,0.65)]"
              >
                <dt className="text-lg font-semibold text-karta-text">{item.question}</dt>
                <dd className="mt-3 text-sm leading-7 text-karta-muted">{item.answer}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-10 text-center text-sm text-karta-muted">
            Read stories on our{" "}
            <Link href="/blog" className="font-semibold text-karta-primary hover:underline">
              blog
            </Link>{" "}
            or return to the{" "}
            <Link href="/" className="font-semibold text-karta-primary hover:underline">
              homepage
            </Link>
            .
          </p>
        </div>
      </section>
    </>
  );
}
