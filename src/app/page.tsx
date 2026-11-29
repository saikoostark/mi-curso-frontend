import Link from "next/link";
import { getLandingData, priceLabel } from "@/lib/landing-data";
import { ThemeSwitcher } from "@/components/theme-switcher";

/**
 * Production landing page, fully theme-driven: every color and display font
 * comes from the CSS variables of the active `data-theme` (vibrant,
 * vibrant-dark, midnight, aurora, aurora-dark, neon, neon-dark — see
 * globals.css). The ThemeSwitcher in the nav is the setting.
 */
export default async function Landing() {
  const { courses, categories } = await getLandingData();

  return (
    <div className="min-h-svh bg-[var(--bg)] text-[var(--text)]">
      {/* Nav */}
      <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--bg)]/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-xl bg-gradient-to-br from-[var(--accent)] to-[var(--accent-2)] text-sm font-extrabold text-[var(--on-accent)]">
              M
            </span>
            <span className="font-[family-name:var(--font-display)] text-lg font-bold tracking-tight">
              MiCurso
            </span>
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-semibold text-[var(--muted)] md:flex">
            <a className="hover:text-[var(--accent)]" href="#courses">
              Courses
            </a>
            <a className="hover:text-[var(--accent)]" href="#categories">
              Fields
            </a>
            <a className="hover:text-[var(--accent)]" href="#how">
              How it works
            </a>
            <a className="hover:text-[var(--accent)]" href="#teach">
              Teach
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <ThemeSwitcher />
            <a
              href="/login"
              className="hidden text-sm font-semibold text-[var(--muted)] hover:text-[var(--text)] sm:block"
            >
              Sign in
            </a>
            <a
              href="/register"
              className="rounded-full bg-[var(--accent)] px-5 py-2 text-sm font-bold text-[var(--on-accent)] shadow-lg shadow-[var(--glow-a)] transition hover:brightness-110"
            >
              Get started
            </a>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-32 -left-32 size-96 rounded-full blur-3xl"
          style={{ background: "var(--glow-a)" }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 right-0 size-80 rounded-full blur-3xl"
          style={{ background: "var(--glow-b)" }}
        />
        <div className="relative mx-auto max-w-6xl px-6 pt-20 pb-16 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--card)] px-4 py-1.5 text-xs font-bold text-[var(--muted)]">
            <span className="size-1.5 rounded-full bg-[var(--accent)]" />
            Seven switchable themes · one live catalogue
          </span>
          <h1 className="mx-auto mt-6 max-w-3xl font-[family-name:var(--font-display)] text-5xl leading-[1.05] font-extrabold tracking-tight sm:text-6xl">
            Learn what you love,{" "}
            <span className="bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)] bg-clip-text text-transparent">
              in the look you choose
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-[var(--muted)]">
            Courses built by people who ship — honest prices, your languages,
            and an interface that adapts to you, not the other way around.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <a
              href="#courses"
              className="rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)] px-8 py-3.5 text-sm font-bold text-[var(--on-accent)] shadow-xl shadow-[var(--glow-a)] transition hover:brightness-110"
            >
              Explore courses
            </a>
            <a
              href="#how"
              className="rounded-full border border-[var(--line)] px-8 py-3 text-sm font-bold text-[var(--text)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              See how it works
            </a>
          </div>
          <div className="mt-10 flex items-center justify-center gap-3 text-sm font-semibold text-[var(--muted)]">
            <span className="flex -space-x-2">
              {[
                "bg-amber-400",
                "bg-rose-400",
                "bg-sky-400",
                "bg-emerald-400",
              ].map((color) => (
                <span
                  key={color}
                  className={`size-7 rounded-full ring-2 ring-[var(--bg)] ${color}`}
                />
              ))}
            </span>
            12,480 learners joined this month
          </div>
        </div>
      </section>

      {/* Trending courses */}
      <section id="courses" className="mx-auto max-w-6xl px-6 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
            Trending right now
          </h2>
          <a
            href="#"
            className="rounded-full border border-[var(--line)] px-5 py-2 text-sm font-bold text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            View all →
          </a>
        </div>
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <article
              key={course.id}
              className="group overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)] backdrop-blur transition hover:-translate-y-1 hover:border-[var(--accent)]/50 hover:shadow-xl hover:shadow-[var(--glow-a)]"
            >
              <div
                className="relative h-32"
                style={{
                  background:
                    "linear-gradient(135deg, var(--accent), var(--accent-2))",
                }}
              >
                <span className="absolute top-3 left-3 rounded-full bg-black/25 px-3 py-1 text-xs font-bold text-white backdrop-blur">
                  {course.level}
                </span>
                <span className="absolute right-3 bottom-3 rounded-full bg-black/25 px-3 py-1 text-xs font-bold text-white backdrop-blur">
                  {course.hours} h
                </span>
              </div>
              <div className="p-5">
                <h3 className="font-[family-name:var(--font-display)] text-lg leading-snug font-bold group-hover:text-[var(--accent)]">
                  {course.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-[var(--muted)]">
                  {course.blurb}
                </p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-sm font-semibold text-[var(--muted)]">
                    {course.author}
                  </span>
                  <span className="rounded-full border border-[var(--line)] px-3 py-1 text-sm font-extrabold text-[var(--accent)]">
                    {priceLabel(course.priceCents)}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section
        id="categories"
        className="border-y border-[var(--line)] bg-[var(--bg-band)]"
      >
        <div className="mx-auto max-w-6xl px-6 py-16">
          <h2 className="text-center font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
            What do you want to master?
          </h2>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            {categories.map((category) => (
              <a
                key={category.name}
                href="#"
                className="rounded-full border border-[var(--line)] bg-[var(--card)] px-6 py-3 text-sm font-bold text-[var(--text)] transition hover:-translate-y-0.5 hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                {category.name}
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-center font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
          Three steps. Zero fluff.
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            [
              "Pick a track",
              "Every course is a path with a destination — ship a real project by the end.",
            ],
            [
              "Learn in your language",
              "Arabic, Spanish, English subtitles on everything, with one consistent voice.",
            ],
            [
              "Keep it forever",
              "One honest price from your wallet. Updates and corrections land on your shelf automatically.",
            ],
          ].map(([title, body], i) => (
            <div
              key={title}
              className="rounded-2xl border border-[var(--line)] bg-[var(--card)] p-8 backdrop-blur"
            >
              <p className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[var(--accent)]">
                {String(i + 1).padStart(2, "0")}
              </p>
              <h3 className="mt-4 font-[family-name:var(--font-display)] text-xl font-bold">
                {title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
                {body}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Teach CTA */}
      <section id="teach" className="mx-auto max-w-6xl px-6 pb-24">
        <div
          className="rounded-[2rem] px-10 py-14 text-center text-[var(--on-accent)]"
          style={{
            background:
              "linear-gradient(120deg, var(--accent), var(--accent-2))",
          }}
        >
          <h2 className="mx-auto max-w-xl font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight sm:text-4xl">
            Turn what you know into your first course
          </h2>
          <p className="mx-auto mt-3 max-w-md text-sm opacity-85">
            The studio is open to every account — no application, no
            gatekeeper. Keep 100% of what you teach.
          </p>
          <a
            href="#"
            className="mt-8 inline-block rounded-full bg-[var(--bg)] px-8 py-3.5 text-sm font-extrabold text-[var(--text)] shadow-xl transition hover:scale-[1.03]"
          >
            Become an instructor
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--line)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-10 text-sm font-semibold text-[var(--muted)]">
          <span className="font-[family-name:var(--font-display)] text-base font-bold text-[var(--text)]">
            MiCurso
          </span>
          <div className="flex gap-6">
            <a href="#" className="hover:text-[var(--accent)]">
              Catalogue
            </a>
            <a href="#" className="hover:text-[var(--accent)]">
              Instructors
            </a>
            <a href="#" className="hover:text-[var(--accent)]">
              Help
            </a>
            <a href="/designs" className="hover:text-[var(--accent)]">
              Design drafts
            </a>
          </div>
          <span>© 2026 — themed landing v1</span>
        </div>
      </footer>
    </div>
  );
}
