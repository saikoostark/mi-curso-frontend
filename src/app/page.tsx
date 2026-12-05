import Link from "next/link";
import { getLandingData, priceLabel } from "@/lib/landing-data";
import { ThemeSwitcher } from "@/components/theme-switcher";

/**
 * Public landing page. Every course, field and number on it is read from the
 * public API, and every link leads to a page an anonymous visitor can open.
 */
export default async function Landing() {
  const { courses, categories, stats } = await getLandingData();
  const number = new Intl.NumberFormat("en-US");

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
            <Link className="hover:text-[var(--accent)]" href="/courses">
              Courses
            </Link>
            <Link className="hover:text-[var(--accent)]" href="/catalogs">
              Fields
            </Link>
            <a className="hover:text-[var(--accent)]" href="#how">
              How it works
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <ThemeSwitcher />
            <Link
              href="/login"
              className="hidden text-sm font-semibold text-[var(--muted)] hover:text-[var(--text)] sm:block"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-full bg-[var(--accent)] px-5 py-2 text-sm font-bold text-[var(--on-accent)] shadow-lg shadow-[var(--glow-a)] transition hover:brightness-110"
            >
              Get started
            </Link>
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
          <h1 className="mx-auto max-w-3xl font-[family-name:var(--font-display)] text-5xl leading-[1.05] font-extrabold tracking-tight sm:text-6xl">
            Learn the skills you{" "}
            <span className="bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)] bg-clip-text text-transparent">
              actually ship
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-[var(--muted)]">
            Browse every published course before you sign up: read the
            curriculum, compare prices, filter by field — then pay once from
            your wallet and keep it.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/courses"
              className="rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)] px-8 py-3.5 text-sm font-bold text-[var(--on-accent)] shadow-xl shadow-[var(--glow-a)] transition hover:brightness-110"
            >
              Explore the catalogue
            </Link>
            <Link
              href="/catalogs"
              className="rounded-full border border-[var(--line)] px-8 py-3 text-sm font-bold text-[var(--text)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              Browse fields
            </Link>
          </div>
          {stats.courses > 0 ? (
            <dl className="mt-10 flex flex-wrap items-center justify-center gap-x-10 gap-y-3 text-sm font-semibold text-[var(--muted)]">
              <div className="flex items-baseline gap-2">
                <dt className="order-2">published courses</dt>
                <dd className="order-1 font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                  {number.format(stats.courses)}
                </dd>
              </div>
              <div className="flex items-baseline gap-2">
                <dt className="order-2">instructors</dt>
                <dd className="order-1 font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                  {number.format(stats.instructors)}
                </dd>
              </div>
              <div className="flex items-baseline gap-2">
                <dt className="order-2">enrollments</dt>
                <dd className="order-1 font-[family-name:var(--font-display)] text-xl font-extrabold text-[var(--text)]">
                  {number.format(stats.enrollments)}
                </dd>
              </div>
            </dl>
          ) : null}
        </div>
      </section>

      {/* Trending courses */}
      <section id="courses" className="mx-auto max-w-6xl px-6 py-16">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
              Trending right now
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              The most-enrolled published courses on the platform.
            </p>
          </div>
          <Link
            href="/courses"
            className="rounded-full border border-[var(--line)] px-5 py-2 text-sm font-bold text-[var(--muted)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            View all →
          </Link>
        </div>

        {courses.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-[var(--line)] bg-[var(--card)] px-8 py-14 text-center">
            <p className="font-[family-name:var(--font-display)] text-lg font-bold">
              The catalogue is just opening
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm text-[var(--muted)]">
              No course has been published yet. Every account can publish one
              from the studio, and the first course will show up here.
            </p>
            <Link
              href="/register"
              className="mt-6 inline-block rounded-full bg-[var(--accent)] px-6 py-2.5 text-sm font-bold text-[var(--on-accent)]"
            >
              Create an account
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {courses.map((course) => (
              <Link
                key={course.id}
                href={`/courses/${course.id}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--card)] backdrop-blur transition hover:-translate-y-1 hover:border-[var(--accent)]/50 hover:shadow-xl hover:shadow-[var(--glow-a)]"
              >
                <div
                  className={`relative h-32 bg-gradient-to-br ${course.gradient}`}
                >
                  <span className="absolute top-3 left-3 rounded-full bg-black/25 px-3 py-1 text-xs font-bold text-white backdrop-blur">
                    {course.level}
                  </span>
                  <span className="absolute right-3 bottom-3 rounded-full bg-black/25 px-3 py-1 text-xs font-bold text-white backdrop-blur">
                    {priceLabel(course.priceCents)}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <h3 className="font-[family-name:var(--font-display)] text-lg leading-snug font-bold group-hover:text-[var(--accent)]">
                    {course.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 flex-1 text-sm leading-relaxed text-[var(--muted)]">
                    {course.blurb}
                  </p>
                  <div className="mt-4 flex items-center justify-between gap-3 text-sm">
                    <span className="flex min-w-0 items-center gap-2 font-semibold text-[var(--muted)]">
                      {course.authorAvatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={course.authorAvatar}
                          alt=""
                          className="size-6 rounded-full object-cover"
                        />
                      ) : (
                        <span className="grid size-6 place-items-center rounded-full bg-[var(--accent)]/15 text-xs font-bold text-[var(--accent)]">
                          {course.author.slice(0, 1).toUpperCase()}
                        </span>
                      )}
                      <span className="truncate">{course.author}</span>
                    </span>
                    <span className="shrink-0 text-xs font-semibold text-[var(--muted)]">
                      {course.lessons > 0
                        ? `${course.lessons} lessons`
                        : `${course.enrollmentCount} enrolled`}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Categories */}
      {categories.length > 0 ? (
        <section
          id="categories"
          className="border-y border-[var(--line)] bg-[var(--bg-band)]"
        >
          <div className="mx-auto max-w-6xl px-6 py-16">
            <h2 className="text-center font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
              What do you want to master?
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-center text-sm text-[var(--muted)]">
              Each field opens the catalogue filtered to its courses.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              {categories.map((category) => (
                <Link
                  key={category.id}
                  href={`/courses?catalogId=${category.id}`}
                  className="flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--card)] px-6 py-3 text-sm font-bold text-[var(--text)] transition hover:-translate-y-0.5 hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  {category.name}
                  <span className="rounded-full bg-[var(--accent)]/15 px-2 py-0.5 text-xs font-bold text-[var(--accent)]">
                    {category.courses}
                  </span>
                </Link>
              ))}
            </div>
            <p className="mt-6 text-center text-sm">
              <Link
                href="/catalogs"
                className="font-bold text-[var(--accent)] hover:underline"
              >
                See every field →
              </Link>
            </p>
          </div>
        </section>
      ) : null}

      {/* How it works */}
      <section id="how" className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="text-center font-[family-name:var(--font-display)] text-3xl font-extrabold tracking-tight">
          Three steps. Zero fluff.
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            [
              "Browse before you commit",
              "Every published course is public: read the outline, check the price and filter by field without an account.",
            ],
            [
              "Pay once, from your wallet",
              "No subscription. Top up your wallet, buy the course outright, and a refund lands back on the same balance.",
            ],
            [
              "Keep it for good",
              "Purchased courses live in My Learning, with new lessons and corrections showing up on your shelf.",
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
        <p className="mt-10 text-center">
          <Link
            href="/courses"
            className="inline-block rounded-full bg-[var(--accent)] px-8 py-3.5 text-sm font-bold text-[var(--on-accent)] shadow-lg shadow-[var(--glow-a)] transition hover:brightness-110"
          >
            Start with the catalogue
          </Link>
        </p>
      </section>

      {/* Footer */}
      <footer className="border-t border-[var(--line)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-10 text-sm font-semibold text-[var(--muted)]">
          <span className="font-[family-name:var(--font-display)] text-base font-bold text-[var(--text)]">
            MiCurso
          </span>
          <nav className="flex flex-wrap gap-6">
            <Link href="/courses" className="hover:text-[var(--accent)]">
              Catalogue
            </Link>
            <Link href="/catalogs" className="hover:text-[var(--accent)]">
              Fields of study
            </Link>
            <a href="#how" className="hover:text-[var(--accent)]">
              How it works
            </a>
            <Link href="/designs" className="hover:text-[var(--accent)]">
              Design drafts
            </Link>
          </nav>
          <span>© 2026 MiCurso</span>
        </div>
      </footer>
    </div>
  );
}
