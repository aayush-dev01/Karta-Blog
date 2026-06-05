"use client";

import { useMemo, useState } from "react";

type Answers = {
  stage: string;
  background: string;
  goal: string;
};

const initialAnswers: Answers = {
  stage: "",
  background: "",
  goal: "",
};

const selectClass =
  "w-full rounded-2xl border border-karta-primary/10 bg-[#fffdf9] px-4 py-3 text-karta-text shadow-sm outline-none transition focus:border-karta-primary focus:ring-2 focus:ring-karta-primary/15";

export function EligibilityQuiz() {
  const [answers, setAnswers] = useState<Answers>(initialAnswers);

  const result = useMemo(() => {
    if (!answers.stage || !answers.background || !answers.goal) {
      return null;
    }

    if (answers.stage === "xi-xii") {
      return {
        title: "Best fit: Karta Access Program",
        detail:
          "You appear aligned with the school-to-university pathway for Class XI and XII students who need mentorship, guidance, and university readiness support.",
      };
    }

    if (answers.stage === "university" && answers.goal === "funding") {
      return {
        title: "Best fit: Scholarship Support",
        detail:
          "You may be a fit for scholarship-linked support, particularly if you are already transitioning into undergraduate study.",
      };
    }

    return {
      title: "Best fit: Career Readiness Program",
      detail:
        "You may benefit most from career preparation, mentorship, and internship guidance as you approach workplace transition.",
    };
  }, [answers]);

  return (
    <div className="overflow-hidden rounded-[1.75rem] border border-karta-primary/10 bg-white shadow-[0_24px_70px_-60px_rgba(23,32,51,0.65)]">
      <div className="bg-[linear-gradient(90deg,#fff6e5_0%,#ffffff_100%)] px-6 py-5 md:px-8">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-karta-primary">
          Eligibility Quiz
        </p>
        <h3 className="mt-3 text-2xl font-semibold text-karta-text">
          Not sure where you fit?
        </h3>
        <p className="mt-2 text-sm leading-6 text-karta-muted">
          Answer three quick questions and we&apos;ll point you toward the most relevant
          Karta pathway.
        </p>
      </div>

      <div className="px-6 py-6 md:px-8 md:py-7">
        <div className="grid gap-5">
          <label className="text-sm text-karta-text">
            <span className="mb-2 block font-medium">What stage are you in?</span>
            <select
              value={answers.stage}
              onChange={(e) => setAnswers((prev) => ({ ...prev, stage: e.target.value }))}
              className={selectClass}
            >
              <option value="">Select one</option>
              <option value="xi-xii">Class XI or XII</option>
              <option value="university">Already entering university</option>
              <option value="senior">Final-year undergraduate student</option>
            </select>
          </label>

          <label className="text-sm text-karta-text">
            <span className="mb-2 block font-medium">Which description feels closest?</span>
            <select
              value={answers.background}
              onChange={(e) =>
                setAnswers((prev) => ({ ...prev, background: e.target.value }))
              }
              className={selectClass}
            >
              <option value="">Select one</option>
              <option value="rural">Rural or low-income background</option>
              <option value="first-gen">First-generation learner</option>
              <option value="marginalized">Marginalized or underrepresented community</option>
            </select>
          </label>

          <label className="text-sm text-karta-text">
            <span className="mb-2 block font-medium">What support do you need most?</span>
            <select
              value={answers.goal}
              onChange={(e) => setAnswers((prev) => ({ ...prev, goal: e.target.value }))}
              className={selectClass}
            >
              <option value="">Select one</option>
              <option value="guidance">Mentorship and application guidance</option>
              <option value="funding">Scholarship or financial support</option>
              <option value="career">Internship and career readiness</option>
            </select>
          </label>
        </div>

        {result ? (
          <div className="mt-6 rounded-2xl border border-karta-primary/10 bg-[#fff8ec] p-5">
            <p className="text-sm font-semibold text-karta-primary">{result.title}</p>
            <p className="mt-2 text-sm leading-6 text-karta-muted">{result.detail}</p>
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-karta-primary/15 bg-karta-light/60 p-5 text-sm leading-6 text-karta-muted">
            Complete all three fields to see the Karta pathway that may suit you best.
          </div>
        )}
      </div>
    </div>
  );
}
