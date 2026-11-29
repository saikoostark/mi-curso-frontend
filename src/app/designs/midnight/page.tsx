import { grotesk } from "@/lib/fonts";
import { getLandingData, priceLabel } from "@/lib/landing-data";

/**
 * Design 3 — Midnight.
 * Deep navy base (never flat black), Space Grotesk display, champagne-gold
 * accent, glass cards with glow. Premium-tech, calm, high contrast where it
 * counts.
 */
export default async function MidnightLanding() {
  const { courses, categories } = await getLandingData();

  return (
    <div
      className={`${grotesk.variable} min-h-svh bg-[#0B1220] text-slate-100`}
      style={{ fontFamily: "var(--font-inter)" }}
    >
      {/* Nav */}
      <header className="sticky top-0 z-20 border-b border-white/5 bg-[#0B1220]/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <a
            href="/designs/midnight"
            className="font-[family-name:var(--font-grotesk)] text-xl font-bold tracking-tight"
          >
            Mi<span className="text-[#D8B25C]">Curso</span>
          </a>
          <nav className="hidden gap-8 text-sm text-slate-400 md:flex">
            <a className="transition hover:text-[#D8B25C]" href="#courses">
              Courses
            </a>
            <a className="transition hover:text-[#D8B25C]" href="#categories">
              Categories
            </a>
            <a className="transition hover:text-[#D8B25C]" href="#how">
              Method
            </a>
          </nav>
          <div className="flex items-center gap-4">
            <a
              href="#"
              className="hidden text-sm text-slate-300 hover:text-white sm:block"
            >
              Sign in
            </a>
            <a
              href="#"
              className="rounded-lg border border-[#D8B25C]/60 bg-[#D8B25C]/10 px-5 py-2 text-sm font-semibold text-[#D8B25C] transition hover:bg-[#D8B25C] hover:text-[#0B1220]"
            >
              Start free
            </a>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 [background-image:linear-gradient(rgba(216,178,92,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(216,178,92,0.05)_1px,transparent_1px)] [background-size:56px_56px]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute top-[-140px] left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-[#D8B25C]/10 blur-[120px]"
        />
        <div className="relative mx-auto max-w-6xl px-6 pt-24 pb-20">
          <p className="text-xs font-semibold tracking-[0.35em] text-[#D8B25C] uppercase">
            Deep work, delivered
          </p>
          <h1 className="mt-6 max-w-3xl font-[family-name:var(--font-grotesk)] text-5xl leading-[1.08] font-bold tracking-tight sm:text-6xl">
            Master the stack beneath the stack.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-400">
            Engineering courses with the rigor of a good textbook and the pace
            of a late-night build session.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <a
              href="#courses"
              className="rounded-lg bg-[#D8B25C] px-7 py-3 text-sm font-bold text-[#0B1220] shadow-[0_0_40px_-8px_rgba(216,178,92,0.6)] transition hover:bg-[#e5c476]"
            >
              Browse catalogue
            </a>
            <a
              href="#how"
              className="rounded-lg border border-white/15 px-7 py-3 text-sm font-semibold text-slate-200 transition hover:border-[#D8B25C]/50 hover:text-[#D8B25C]"
            >
              The method
            </a>
          </div>
        </div>
      </section>

      {/* Courses */}
      <section id="courses" className="mx-auto max-w-6xl px-6 pb-20">
        <div className="flex items-end justify-between">
          <h2 className="font-[family-name:var(--font-grotesk)] text-3xl font-bold tracking-tight">
            <span className="mr-3 text-xs tracking-[0.3em] text-[#D8B25C] uppercase">
              Curriculum
            </span>
            Flagship courses
          </h2>
          <a
            href="#"
            className="text-sm text-slate-400 transition hover:text-[#D8B25C]"
          >
            Full index →
          </a>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <article
              key={course.id}
              className="group rounded-2xl border border-white/8 bg-white/[0.04] p-6 backdrop-blur transition hover:border-[#D8B25C]/40 hover:bg-white/[0.06]"
            >
              <div
                className={`mb-5 h-24 rounded-xl bg-gradient-to-br ${course.gradient} opacity-80 transition group-hover:opacity-100`}
              />
              <p className="text-[11px] tracking-[0.25em] text-slate-500 uppercase">
                {course.level} · {course.lessons} lessons
              </p>
              <h3 className="mt-2 font-[family-name:var(--font-grotesk)] text-lg font-semibold group-hover:text-[#D8B25C]">
                {course.title}
              </h3>
              <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-400">
                {course.blurb}
              </p>
              <footer className="mt-5 flex items-center justify-between text-sm">
                <span className="text-slate-500">{course.author}</span>
                <span className="font-semibold text-[#D8B25C]">
                  {priceLabel(course.priceCents)}
                </span>
              </footer>
            </article>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section
        id="categories"
        className="border-y border-white/5 bg-white/[0.02]"
      >
        <div className="mx-auto max-w-6xl px-6 py-14">
          <h2 className="font-[family-name:var(--font-grotesk)] text-2xl font-bold tracking-tight">
            Domains
          </h2>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <a
                key={category.name}
                href="#"
                className="flex items-center justify-between rounded-xl border border-white/8 bg-[#0E1729] px-5 py-4 text-sm font-medium transition hover:border-[#D8B25C]/40"
              >
                {category.name}
                <span className="text-xs text-slate-500">
                  {category.courses > 0 ? `${category.courses} courses` : "new"}
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* Method */}
      <section id="how" className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="font-[family-name:var(--font-grotesk)] text-3xl font-bold tracking-tight">
          Built like a system, not a playlist
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            [
              "Principles first",
              "Every module opens with the invariant you are protecting — code is the footnote.",
            ],
            [
              "Experiments included",
              "Runnable sandboxes turn each lecture into a lab. Break it on purpose.",
            ],
            [
              "Provenance",
              "Sources, errata and changelogs for every lesson. Trust, but read the diff.",
            ],
          ].map(([title, body]) => (
            <div
              key={title}
              className="rounded-2xl border-l-2 border-[#D8B25C]/60 bg-white/[0.03] p-6"
            >
              <h3 className="font-[family-name:var(--font-grotesk)] text-lg font-semibold">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                {body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Teach CTA */}
      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="relative overflow-hidden rounded-3xl border border-[#D8B25C]/30 bg-gradient-to-r from-[#101A2E] to-[#0B1220] px-10 py-14 text-center">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-24 top-0 h-px bg-gradient-to-r from-transparent via-[#D8B25C]/80 to-transparent"
          />
          <h2 className="mx-auto max-w-2xl font-[family-name:var(--font-grotesk)] text-3xl font-bold tracking-tight sm:text-4xl">
            Your expertise deserves a better medium
          </h2>
          <p className="mx-auto mt-4 max-w-md text-sm text-slate-400">
            Publishing is open to every account. Bring the knowledge; the
            studio, payments and audience are ours to carry.
          </p>
          <a
            href="#"
            className="mt-8 inline-block rounded-lg bg-[#D8B25C] px-8 py-3 text-sm font-bold text-[#0B1220] transition hover:bg-[#e5c476]"
          >
            Open a studio
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-10 text-sm text-slate-500">
          <span className="font-[family-name:var(--font-grotesk)] font-semibold text-slate-300">
            MiCurso
          </span>
          <div className="flex gap-6">
            <a href="#" className="hover:text-[#D8B25C]">
              Catalogue
            </a>
            <a href="#" className="hover:text-[#D8B25C]">
              Authors
            </a>
            <a href="#" className="hover:text-[#D8B25C]">
              Status
            </a>
          </div>
          <span>© 2026 — design draft 03</span>
        </div>
      </footer>
    </div>
  );
}
