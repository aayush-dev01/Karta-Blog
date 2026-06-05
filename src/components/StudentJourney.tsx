const stages = [
  {
    title: "Discover potential early",
    detail:
      "Students from rural and low-income communities begin with exposure, aspiration-building, and tailored guidance in school.",
  },
  {
    title: "Build confidence and readiness",
    detail:
      "Karta supports academics, communication, applications, mentorship, and decision-making through the transition to university.",
  },
  {
    title: "Unlock scholarships and networks",
    detail:
      "Scholars access universities, funding pathways, internships, and community support that make belonging possible.",
  },
  {
    title: "Move from campus to career",
    detail:
      "Career-readiness support helps scholars enter workplaces, fellowships, and long-term professional opportunities with confidence.",
  },
];

export function StudentJourney() {
  return (
    <section className="relative overflow-hidden bg-[#fffdf8] py-18 md:py-24">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-karta-primary/30 to-transparent" />
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-karta-primary">
            Student Journey
          </p>
          <h2 className="mt-4 text-3xl font-semibold text-karta-text md:text-4xl">
            A longer pathway, not a one-time intervention
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-karta-muted">
            The strongest Karta story is not just admission. It is the full arc from
            school aspiration to university success to career mobility.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-4">
          {stages.map((stage, index) => (
            <div
              key={stage.title}
              className="rounded-[1.75rem] border border-karta-primary/10 bg-white p-6 shadow-[0_24px_60px_-48px_rgba(30,41,59,0.45)]"
            >
              <div className="flex items-center gap-3">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-karta-primary text-sm font-bold text-karta-text">
                  0{index + 1}
                </span>
                <div className="h-px flex-1 bg-karta-primary/20" />
              </div>
              <h3 className="mt-5 text-xl font-semibold text-karta-text">{stage.title}</h3>
              <p className="mt-3 text-sm leading-7 text-karta-muted">{stage.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

