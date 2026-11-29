import { inter } from "@/lib/fonts";
import { getLandingData, priceLabel } from "@/lib/landing-data";
import { ThemeToggle, prePaintNight } from "@/components/landing/theme-toggle";

/**
 * Design 6 — Aurora Glass.
 * Dark-native near-black canvas with drifting emerald→cyan→violet aurora
 * light, frosted-glass cards and soft, roomy type. Feels like a quiet
 * observatory at 2 a.m. Toggles to a pale day-glass variant.
 */
export default async function AuroraLanding() {
  const { courses, categories } = await getLandingData();

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: prePaintNight }} />
      <div
        className={`${inter.variable} relative min-h-svh bg-[#EEF2F6] text-slate-800 night:bg-[#06070D] night:text-slate-200`}
        style={{ fontFamily: "var(--font-inter)" }}
      >
        {/* Aurora field */}
        <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -top-40 left-1/4 size-[34rem] rounded-full bg-emerald-400/25 blur-[120px] night:bg-emerald-500/20" />
          <div className="absolute top-1/3 -right-40 size-[30rem] rounded-full bg-sky-400/25 blur-[120px] night:bg-cyan-400/15" />
          <div className="absolute -bottom-48 left-1/3 size-[32rem] rounded-full bg-violet-400/20 blur-[130px] night:bg-violet-600/20" />
        </div>

        <div className="relative">
          {/* Nav */}
          <header className="sticky top-0 z-20 border-b border-slate-900/5 bg-white/50 backdrop-blur-xl night:border-white/5 night:bg-[#06070D]/50">
            <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
              <a href="/designs/aurora" className="flex items-center gap-2.5">
                <span className="size-3 rounded-full bg-gradient-to-br from-emerald-400 to-cyan-400 shadow-[0_0_16px_rgba(52,211,153,0.9)]" />
                <span className="text-[15px] font-semibold tracking-tight">
                  MiCurso
                </span>
              </a>
              <nav className="hidden items-center gap-7 text-sm font-medium text-slate-500 md:flex night:text-slate-400">
                <a className="hover:text-slate-900 night:hover:text-white" href="#courses">
                  Courses
                </a>
                <a className="hover:text-slate-900 night:hover:text-white" href="#categories">
                  Fields
                </a>
                <a className="hover:text-slate-900 night:hover:text-white" href="#how">
                  Method
                </a>
              </nav>
              <div className="flex items-center gap-3 text-sm">
                <ThemeToggle pageDefault="night" />
                <a
                  href="#"
                  className="hidden font-medium text-slate-500 hover:text-slate-900 sm:block night:text-slate-400 night:hover:text-white"
                >
                  Sign in
                </a>
                <a
                  href="#"
                  className="rounded-full bg-slate-900 px-5 py-2 font-semibold text-white shadow-[0_0_24px_rgba(52,211,153,0.35)] transition hover:bg-slate-700 night:bg-white night:text-slate-900 night:hover:bg-slate-200"
                >
                  Enroll free
                </a>
              </div>
            </div>
          </header>

          {/* Hero */}
          <section className="mx-auto max-w-6xl px-6 pt-24 pb-20 text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-white/50 px-4 py-1.5 text-xs font-medium text-emerald-700 backdrop-blur night:bg-white/5 night:text-emerald-300">
              <span className="size-1.5 animate-pulse rounded-full bg-emerald-500" />
              Live catalogue, streaming-ready player
            </span>
            <h1 className="mx-auto mt-7 max-w-3xl text-5xl leading-[1.08] font-semibold tracking-tight sm:text-6xl">
              Knowledge that glows{" "}
              <span className="bg-gradient-to-r from-emerald-400 via-cyan-400 to-violet-400 bg-clip-text text-transparent">
                in the dark
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-slate-500 night:text-slate-400">
              Courses built for deep evenings: honest prices, practitioner
              authors, and a player that stays out of your way.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
              <a
                href="#courses"
                className="rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 px-7 py-3 text-sm font-semibold text-white shadow-[0_12px_40px_-8px_rgba(45,212,191,0.6)] transition hover:brightness-110"
              >
                Browse the catalogue
              </a>
              <a
                href="#how"
                className="rounded-full border border-slate-900/15 bg-white/40 px-7 py-3 text-sm font-semibold text-slate-700 backdrop-blur transition hover:bg-white/70 night:border-white/15 night:bg-white/5 night:text-slate-200 night:hover:bg-white/10"
              >
                The method
              </a>
            </div>
          </section>

          {/* Courses */}
          <section id="courses" className="mx-auto max-w-6xl px-6 pb-20">
            <div className="flex items-end justify-between">
              <h2 className="text-2xl font-semibold tracking-tight">
                Featured courses
              </h2>
              <a
                href="#"
                className="text-sm font-medium text-slate-500 hover:text-slate-900 night:text-slate-400 night:hover:text-white"
              >
                View all →
              </a>
            </div>
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((course) => (
                <article
                  key={course.id}
                  className="group rounded-2xl border border-slate-900/10 bg-white/55 p-6 backdrop-blur-xl transition hover:-translate-y-1 hover:border-emerald-400/50 hover:shadow-[0_16px_50px_-20px_rgba(45,212,191,0.45)] night:border-white/10 night:bg-white/[0.05] night:hover:border-emerald-400/40"
                >
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-emerald-700 night:text-emerald-300">
                      {course.level}
                    </span>
                    <span className="text-slate-400 night:text-slate-500">
                      {course.hours} h · {course.lessons} lessons
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg leading-snug font-semibold group-hover:text-emerald-700 night:group-hover:text-emerald-300">
                    {course.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-500 night:text-slate-400">
                    {course.blurb}
                  </p>
                  <div className="mt-5 flex items-center justify-between border-t border-slate-900/10 pt-4 text-sm night:border-white/10">
                    <span className="text-slate-500 night:text-slate-400">
                      {course.author}
                    </span>
                    <span className="font-semibold text-emerald-700 night:text-emerald-300">
                      {priceLabel(course.priceCents)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Categories */}
          <section id="categories" className="mx-auto max-w-6xl px-6 pb-20">
            <div className="rounded-3xl border border-slate-900/10 bg-white/40 px-8 py-10 backdrop-blur-xl night:border-white/10 night:bg-white/[0.04]">
              <h2 className="text-center text-2xl font-semibold tracking-tight">
                Pick a field
              </h2>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                {categories.map((category) => (
                  <a
                    key={category.name}
                    href="#"
                    className="rounded-full border border-slate-900/15 px-5 py-2 text-sm font-medium transition hover:border-cyan-500 hover:text-cyan-700 night:border-white/15 night:hover:border-cyan-300 night:hover:text-cyan-300"
                  >
                    {category.name}
                  </a>
                ))}
              </div>
            </div>
          </section>

          {/* How it works */}
          <section id="how" className="mx-auto max-w-6xl px-6 pb-20">
            <h2 className="text-center text-2xl font-semibold tracking-tight">
              The method
            </h2>
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {[
                [
                  "01",
                  "Enroll honestly",
                  "One clear price per course, paid from your wallet. No subscription traps, no countdown banners.",
                ],
                [
                  "02",
                  "Watch deeply",
                  "Adaptive HLS playback with your subtitles — Arabic, Spanish, English — one voice throughout.",
                ],
                [
                  "03",
                  "Keep forever",
                  "Corrections and new chapters arrive on your shelf automatically, for as long as you keep learning.",
                ],
              ].map(([no, title, body]) => (
                <div
                  key={title}
                  className="rounded-2xl border border-slate-900/10 bg-white/50 p-6 backdrop-blur-xl night:border-white/10 night:bg-white/[0.04]"
                >
                  <p className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-sm font-semibold text-transparent">
                    {no}
                  </p>
                  <h3 className="mt-3 text-lg font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500 night:text-slate-400">
                    {body}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Teach CTA */}
          <section className="mx-auto max-w-6xl px-6 pb-24">
            <div className="relative overflow-hidden rounded-3xl border border-emerald-400/30 bg-gradient-to-r from-emerald-500/10 via-cyan-500/10 to-violet-500/10 px-10 py-14 text-center backdrop-blur-xl">
              <h2 className="mx-auto max-w-xl text-3xl font-semibold tracking-tight">
                Teach the thing you do best
              </h2>
              <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-500 night:text-slate-400">
                The studio is open to every account — no application, no
                gatekeeping. Keep 100% of your first-year revenue.
              </p>
              <a
                href="#"
                className="mt-8 inline-block rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500 px-8 py-3.5 text-sm font-semibold text-white shadow-[0_12px_40px_-8px_rgba(45,212,191,0.6)] transition hover:brightness-110"
              >
                Open your studio
              </a>
            </div>
          </section>

          {/* Footer */}
          <footer className="border-t border-slate-900/10 night:border-white/10">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-10 text-sm text-slate-500 night:text-slate-400">
              <span className="flex items-center gap-2 font-semibold text-slate-800 night:text-slate-200">
                <span className="size-2.5 rounded-full bg-gradient-to-br from-emerald-400 to-cyan-400" />
                MiCurso
              </span>
              <div className="flex gap-6">
                <a href="#" className="hover:text-slate-900 night:hover:text-white">
                  Catalogue
                </a>
                <a href="#" className="hover:text-slate-900 night:hover:text-white">
                  Authors
                </a>
                <a href="#" className="hover:text-slate-900 night:hover:text-white">
                  Support
                </a>
              </div>
              <span>© 2026 — design draft 06</span>
            </div>
          </footer>
        </div>
      </div>
    </>
  );
}
