import { grotesk } from "@/lib/fonts";
import { getLandingData, priceLabel } from "@/lib/landing-data";
import { ThemeToggle, prePaintNight } from "@/components/landing/theme-toggle";

/**
 * Design 8 — Neon Edge.
 * Dark-native violet-noir with hard 1px rules, zero radius and electric
 * violet/cyan glows. Space Grotesk, uppercase micro-labels, cyber-studio
 * energy. Toggles to a crisp daylight version of the same grid.
 */
export default async function NeonLanding() {
  const { courses, categories } = await getLandingData();

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: prePaintNight }} />
      <div
        className={`${grotesk.variable} min-h-svh bg-white text-slate-900 night:bg-[#0B0912] night:text-slate-100`}
        style={{ fontFamily: "var(--font-inter)" }}
      >
        {/* Nav */}
        <header className="border-b border-slate-900/10 night:border-violet-400/20">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
            <a
              href="/designs/neon"
              className="font-[family-name:var(--font-grotesk)] text-lg font-bold tracking-[0.08em] uppercase"
            >
              Mi<span className="text-violet-600 night:text-violet-400 night:[text-shadow:0_0_18px_rgba(167,139,250,0.8)]">Curso</span>
            </a>
            <nav className="hidden items-center gap-7 text-[11px] font-semibold tracking-[0.22em] uppercase md:flex">
              <a
                className="text-slate-500 hover:text-violet-600 night:text-slate-400 night:hover:text-cyan-300"
                href="#courses"
              >
                Courses
              </a>
              <a
                className="text-slate-500 hover:text-violet-600 night:text-slate-400 night:hover:text-cyan-300"
                href="#categories"
              >
                Fields
              </a>
              <a
                className="text-slate-500 hover:text-violet-600 night:text-slate-400 night:hover:text-cyan-300"
                href="#how"
              >
                Protocol
              </a>
            </nav>
            <div className="flex items-center gap-4 text-sm">
              <ThemeToggle pageDefault="night" />
              <a
                href="#"
                className="hidden text-[11px] font-semibold tracking-[0.22em] text-slate-500 uppercase hover:text-violet-600 sm:block night:text-slate-400 night:hover:text-cyan-300"
              >
                Log in
              </a>
              <a
                href="#"
                className="border border-violet-600 px-4 py-2 text-[11px] font-bold tracking-[0.22em] text-violet-600 uppercase transition hover:bg-violet-600 hover:text-white night:border-cyan-300 night:text-cyan-300 night:hover:bg-cyan-300 night:hover:text-[#0B0912] night:hover:shadow-[0_0_24px_rgba(103,232,249,0.5)]"
              >
                Enroll
              </a>
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="relative mx-auto max-w-6xl px-6 pt-24 pb-20">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 -top-10 mx-auto h-64 max-w-3xl bg-violet-500/20 blur-[110px] night:bg-violet-600/25"
          />
          <p className="relative text-[11px] font-semibold tracking-[0.3em] text-cyan-600 uppercase night:text-cyan-300">
            [ signal // not noise ]
          </p>
          <h1 className="relative mt-5 max-w-4xl font-[family-name:var(--font-grotesk)] text-5xl leading-[1.04] font-bold tracking-tight uppercase sm:text-6xl lg:text-7xl">
            Ship skills at{" "}
            <span className="text-violet-600 night:text-violet-400 night:[text-shadow:0_0_28px_rgba(167,139,250,0.7)]">
              full voltage
            </span>
          </h1>
          <p className="relative mt-6 max-w-xl text-base leading-relaxed text-slate-500 night:text-slate-400">
            Engineering courses with neon clarity: real projects, honest
            prices, playback that never buffers your momentum.
          </p>
          <div className="relative mt-10 flex flex-wrap gap-4">
            <a
              href="#courses"
              className="bg-violet-600 px-7 py-3 text-[11px] font-bold tracking-[0.22em] text-white uppercase shadow-[0_0_30px_-6px_rgba(124,58,237,0.8)] transition hover:bg-violet-500 night:bg-violet-400 night:text-[#0B0912] night:hover:bg-violet-300"
            >
              Enter the grid
            </a>
            <a
              href="#how"
              className="border border-slate-900/25 px-7 py-3 text-[11px] font-bold tracking-[0.22em] uppercase transition hover:border-cyan-500 hover:text-cyan-600 night:border-slate-100/25 night:hover:border-cyan-300 night:hover:text-cyan-300"
            >
              Read the protocol
            </a>
          </div>
        </section>

        {/* Courses */}
        <section id="courses" className="border-t border-slate-900/10 night:border-violet-400/20">
          <div className="mx-auto max-w-6xl px-6 py-16">
            <div className="flex items-end justify-between">
              <h2 className="font-[family-name:var(--font-grotesk)] text-2xl font-bold tracking-[0.06em] uppercase">
                Live transmissions
              </h2>
              <a
                href="#"
                className="text-[11px] font-semibold tracking-[0.22em] text-slate-500 uppercase hover:text-violet-600 night:text-slate-400 night:hover:text-cyan-300"
              >
                All channels →
              </a>
            </div>
            <div className="mt-8 grid gap-px bg-slate-900/10 sm:grid-cols-2 lg:grid-cols-3 night:bg-violet-400/20">
              {courses.map((course) => (
                <article
                  key={course.id}
                  className="group bg-white p-6 transition hover:bg-violet-50 night:bg-[#0B0912] night:group-hover:bg-[#131022]"
                >
                  <div className="flex items-center justify-between text-[10px] font-semibold tracking-[0.22em] uppercase">
                    <span className="text-cyan-600 night:text-cyan-300">
                      {course.level}
                    </span>
                    <span className="text-slate-400 night:text-slate-500">
                      {course.hours}h / {course.lessons}u
                    </span>
                  </div>
                  <h3 className="mt-4 font-[family-name:var(--font-grotesk)] text-lg leading-snug font-bold group-hover:text-violet-600 night:group-hover:text-violet-400">
                    {course.title}
                  </h3>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-500 night:text-slate-400">
                    {course.blurb}
                  </p>
                  <div className="mt-5 flex items-center justify-between border-t border-slate-900/10 pt-4 text-sm night:border-violet-400/20">
                    <span className="text-xs text-slate-400 night:text-slate-500">
                      {course.author}
                    </span>
                    <span className="font-[family-name:var(--font-grotesk)] font-bold text-violet-600 night:text-cyan-300">
                      {priceLabel(course.priceCents)}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Categories */}
        <section id="categories" className="border-t border-slate-900/10 bg-slate-50 night:border-violet-400/20 night:bg-[#0E0B18]">
          <div className="mx-auto max-w-6xl px-6 py-14">
            <h2 className="text-[11px] font-semibold tracking-[0.3em] text-slate-500 uppercase night:text-slate-400">
              {"// frequency bands"}
            </h2>
            <div className="mt-6 flex flex-wrap gap-3">
              {categories.map((category) => (
                <a
                  key={category.name}
                  href="#"
                  className="border border-slate-900/20 px-4 py-2 text-xs font-semibold tracking-[0.14em] uppercase transition hover:border-violet-600 hover:text-violet-600 night:border-slate-100/20 night:hover:border-violet-400 night:hover:text-violet-400 night:hover:shadow-[0_0_18px_-4px_rgba(167,139,250,0.7)]"
                >
                  {category.name}
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="font-[family-name:var(--font-grotesk)] text-2xl font-bold tracking-[0.06em] uppercase">
            The protocol
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              [
                "01 // ENROLL",
                "One price, paid from your wallet, owned forever. No subscription static.",
              ],
              [
                "02 // STREAM",
                "Adaptive HLS with your subtitles. The player is a tool, not a trap.",
              ],
              [
                "03 // SHIP",
                "Every unit ends in running code. Corrections broadcast the day they land.",
              ],
            ].map(([label, body]) => (
              <div
                key={label}
                className="border-l-2 border-violet-600 pl-5 night:border-cyan-300"
              >
                <p className="text-[11px] font-bold tracking-[0.22em] text-violet-600 uppercase night:text-cyan-300">
                  {label}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-slate-500 night:text-slate-400">
                  {body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Teach CTA */}
        <section className="mx-auto max-w-6xl px-6 pb-24">
          <div className="border border-violet-600/60 bg-violet-600/[0.06] px-10 py-12 text-center night:border-violet-400/50 night:bg-violet-400/[0.06] night:shadow-[0_0_60px_-20px_rgba(167,139,250,0.6)]">
            <p className="text-[11px] font-semibold tracking-[0.3em] text-cyan-600 uppercase night:text-cyan-300">
              [ broadcast open // no license required ]
            </p>
            <h2 className="mx-auto mt-4 max-w-xl font-[family-name:var(--font-grotesk)] text-3xl font-bold tracking-tight uppercase sm:text-4xl">
              Go live: publish your course
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-slate-500 night:text-slate-400">
              Any registered account gets a studio. No application queue —
              transmit to your learners and keep 100%.
            </p>
            <a
              href="#"
              className="mt-7 inline-block bg-cyan-500 px-8 py-3 text-[11px] font-bold tracking-[0.22em] text-[#0B0912] uppercase shadow-[0_0_30px_-6px_rgba(34,211,238,0.8)] transition hover:bg-cyan-400 night:bg-cyan-300 night:hover:bg-cyan-200"
            >
              Open studio
            </a>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-slate-900/10 night:border-violet-400/20">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-10 text-[11px] font-semibold tracking-[0.22em] text-slate-500 uppercase night:text-slate-400">
            <span className="font-[family-name:var(--font-grotesk)] text-sm text-slate-900 uppercase night:text-slate-100">
              MiCurso
            </span>
            <div className="flex gap-6">
              <a href="#" className="hover:text-violet-600 night:hover:text-cyan-300">
                Catalogue
              </a>
              <a href="#" className="hover:text-violet-600 night:hover:text-cyan-300">
                Authors
              </a>
              <a href="#" className="hover:text-violet-600 night:hover:text-cyan-300">
                Support
              </a>
            </div>
            <span>© 2026 — design draft 08</span>
          </div>
        </footer>
      </div>
    </>
  );
}
