import { jakarta } from "@/lib/fonts";
import { getLandingData, priceLabel } from "@/lib/landing-data";
import { ThemeToggle, prePaintLight } from "@/components/landing/theme-toggle";

/**
 * Design 2 — Vibrant Consumer.
 * White canvas by day, indigo-black by night; violet→sky gradients stay the
 * hero in both. Huge rounded cards, playful energy (Duolingo meets Notion).
 */
export default async function VibrantLanding() {
  const { courses, categories } = await getLandingData();

  const categoryStyles = [
    "bg-white text-violet-700 ring-1 ring-violet-100 night:bg-white/5 night:text-violet-300 night:ring-white/10",
    "bg-violet-600 text-white",
    "bg-white text-sky-700 ring-1 ring-sky-100 night:bg-white/5 night:text-sky-300 night:ring-white/10",
    "bg-sky-500 text-white",
    "bg-white text-emerald-700 ring-1 ring-emerald-100 night:bg-white/5 night:text-emerald-300 night:ring-white/10",
    "bg-emerald-500 text-white",
  ];

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: prePaintLight }} />
      <div
        className={`${jakarta.variable} min-h-svh bg-white text-slate-900 night:bg-[#0B0A12] night:text-slate-100`}
        style={{ fontFamily: "var(--font-jakarta)" }}
      >
        {/* Nav */}
        <header className="sticky top-0 z-20 border-b border-slate-100 bg-white/80 backdrop-blur night:border-white/10 night:bg-[#0B0A12]/80">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
            <a href="/designs/vibrant" className="flex items-center gap-2">
              <span className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-sky-500 text-sm font-extrabold text-white">
                M
              </span>
              <span className="text-lg font-extrabold tracking-tight">
                MiCurso
              </span>
            </a>
            <nav className="hidden gap-7 text-sm font-semibold text-slate-500 md:flex night:text-slate-400">
              <a
                className="hover:text-violet-600 night:hover:text-violet-400"
                href="#courses"
              >
                Courses
              </a>
              <a
                className="hover:text-violet-600 night:hover:text-violet-400"
                href="#categories"
              >
                Categories
              </a>
              <a
                className="hover:text-violet-600 night:hover:text-violet-400"
                href="#how"
              >
                How it works
              </a>
            </nav>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <a
                href="#"
                className="hidden text-sm font-semibold text-slate-500 hover:text-slate-900 sm:block night:text-slate-400 night:hover:text-white"
              >
                Log in
              </a>
              <a
                href="#"
                className="rounded-full bg-gradient-to-r from-violet-600 to-sky-500 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-violet-500/30 transition hover:shadow-violet-500/50"
              >
                Get started free
              </a>
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none absolute -top-32 -left-32 size-96 rounded-full bg-violet-300/40 blur-3xl night:bg-violet-600/25"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -right-24 top-16 size-80 rounded-full bg-sky-300/40 blur-3xl night:bg-sky-600/25"
          />
          <div className="relative mx-auto max-w-6xl px-6 pt-20 pb-16 text-center">
            <span className="inline-flex items-center gap-2 rounded-full bg-violet-50 px-4 py-1.5 text-xs font-bold text-violet-700 ring-1 ring-violet-200 night:bg-violet-500/15 night:text-violet-300 night:ring-violet-400/30">
              ✨ New: Arabic & Spanish subtitles on every course
            </span>
            <h1 className="mx-auto mt-6 max-w-3xl text-5xl leading-[1.05] font-extrabold tracking-tight sm:text-6xl">
              Skills that stick,{" "}
              <span className="bg-gradient-to-r from-violet-600 via-fuchsia-500 to-sky-500 bg-clip-text text-transparent night:from-violet-400 night:via-fuchsia-400 night:to-sky-400">
                lessons you finish
              </span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-lg text-slate-500 night:text-slate-400">
              Bite-sized courses built by working engineers and designers.
              Practice first, theory when it earns its place.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <a
                href="#courses"
                className="rounded-full bg-gradient-to-r from-violet-600 to-sky-500 px-8 py-3.5 text-sm font-bold text-white shadow-xl shadow-violet-500/30 transition hover:scale-[1.02]"
              >
                Explore courses
              </a>
              <a
                href="#how"
                className="rounded-full border-2 border-slate-200 px-8 py-3 text-sm font-bold text-slate-700 transition hover:border-violet-300 hover:text-violet-700 night:border-white/15 night:text-slate-200 night:hover:border-violet-400/60 night:hover:text-violet-300"
              >
                See how it works
              </a>
            </div>
            <div className="mt-10 flex items-center justify-center gap-3 text-sm font-semibold text-slate-400 night:text-slate-500">
              <span className="flex -space-x-2">
                {[
                  "bg-amber-400",
                  "bg-rose-400",
                  "bg-sky-400",
                  "bg-emerald-400",
                ].map((color) => (
                  <span
                    key={color}
                    className={`size-7 rounded-full ring-2 ring-white night:ring-[#0B0A12] ${color}`}
                  />
                ))}
              </span>
              12,480 learners joined this month
            </div>
          </div>
        </section>

        {/* Courses */}
        <section id="courses" className="mx-auto max-w-6xl px-6 py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-3xl font-extrabold tracking-tight">
              Trending right now 🔥
            </h2>
            <a
              href="#"
              className="rounded-full bg-slate-100 px-5 py-2 text-sm font-bold text-slate-600 hover:bg-violet-100 hover:text-violet-700 night:bg-white/10 night:text-slate-300 night:hover:bg-violet-500/20 night:hover:text-violet-300"
            >
              View all →
            </a>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <article
                key={course.id}
                className="group overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-100 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-violet-500/10 night:bg-[#14121D] night:ring-white/10"
              >
                <div
                  className={`relative h-36 bg-gradient-to-br ${course.gradient}`}
                >
                  <span className="absolute top-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-slate-700 night:bg-black/60 night:text-slate-200">
                    {course.level}
                  </span>
                  <span className="absolute right-3 bottom-3 rounded-full bg-slate-900/70 px-3 py-1 text-xs font-bold text-white backdrop-blur">
                    {course.hours} h
                  </span>
                </div>
                <div className="p-5">
                  <h3 className="text-lg leading-snug font-extrabold group-hover:text-violet-700 night:group-hover:text-violet-400">
                    {course.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-sm text-slate-500 night:text-slate-400">
                    {course.blurb}
                  </p>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-400 night:text-slate-500">
                      {course.author}
                    </span>
                    <span className="rounded-full bg-emerald-50 px-3 py-1 text-sm font-extrabold text-emerald-600 ring-1 ring-emerald-200 night:bg-emerald-500/15 night:text-emerald-400 night:ring-emerald-400/25">
                      {priceLabel(course.priceCents)}
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Categories */}
        <section id="categories" className="bg-slate-50 night:bg-[#101019]">
          <div className="mx-auto max-w-6xl px-6 py-16">
            <h2 className="text-center text-3xl font-extrabold tracking-tight">
              What do you want to master?
            </h2>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {categories.map((category, i) => (
                <a
                  key={category.name}
                  href="#"
                  className={`rounded-2xl px-6 py-3 text-sm font-bold shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${categoryStyles[i % 6]}`}
                >
                  {category.name}
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="text-center text-3xl font-extrabold tracking-tight">
            Three steps. Zero fluff.
          </h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              [
                "🎯",
                "Pick a track",
                "Every course is a path with a destination — ship a real project by the end.",
              ],
              [
                "⚡",
                "Practice daily",
                "15-minute lessons with instant feedback. Streaks keep you honest.",
              ],
              [
                "🏆",
                "Get certified",
                "Finish with a portfolio piece and a certificate worth showing.",
              ],
            ].map(([icon, title, body]) => (
              <div
                key={title}
                className="rounded-3xl bg-gradient-to-b from-slate-50 to-white p-8 ring-1 ring-slate-100 night:from-white/[0.06] night:to-white/[0.02] night:ring-white/10"
              >
                <span className="text-3xl">{icon}</span>
                <h3 className="mt-4 text-xl font-extrabold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500 night:text-slate-400">
                  {body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Teach CTA */}
        <section className="mx-auto max-w-6xl px-6 pb-24">
          <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-r from-violet-600 via-fuchsia-600 to-sky-500 px-10 py-14 text-center text-white">
            <h2 className="mx-auto max-w-xl text-3xl font-extrabold tracking-tight sm:text-4xl">
              Turn what you know into your first course
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-white/80">
              Any account can publish — the studio is open to everyone. Keep
              100% of what you teach.
            </p>
            <a
              href="#"
              className="mt-8 inline-block rounded-full bg-white px-8 py-3.5 text-sm font-extrabold text-violet-700 shadow-xl transition hover:scale-[1.03]"
            >
              Become an instructor
            </a>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-slate-100 night:border-white/10">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-10 text-sm font-semibold text-slate-400 night:text-slate-500">
            <span className="text-slate-700 night:text-slate-300">MiCurso</span>
            <div className="flex gap-6">
              <a
                href="#"
                className="hover:text-violet-600 night:hover:text-violet-400"
              >
                Catalogue
              </a>
              <a
                href="#"
                className="hover:text-violet-600 night:hover:text-violet-400"
              >
                Instructors
              </a>
              <a
                href="#"
                className="hover:text-violet-600 night:hover:text-violet-400"
              >
                Help
              </a>
            </div>
            <span>© 2026 — design draft 02</span>
          </div>
        </footer>
      </div>
    </>
  );
}
