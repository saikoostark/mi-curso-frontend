import { fraunces } from "@/lib/fonts";
import { getLandingData, priceLabel } from "@/lib/landing-data";
import { ThemeToggle, prePaintLight } from "@/components/landing/theme-toggle";

/**
 * Design 1 — Warm Editorial.
 * Cream paper by day, candle-lit charcoal by night. Fraunces serif, ink text,
 * deep-teal accent. Reads like a university brochure redesigned by a magazine
 * studio.
 */
export default async function EditorialLanding() {
  const { courses, categories } = await getLandingData();

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: prePaintLight }} />
      <div
        className={`${fraunces.variable} min-h-svh bg-[#FAF6EF] text-[#22201C] night:bg-[#16130F] night:text-[#EDE7DB]`}
        style={{ fontFamily: "var(--font-inter)" }}
      >
        {/* Nav */}
        <header className="border-b border-[#22201C]/10 night:border-[#EDE7DB]/10">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
            <a
              href="/designs/editorial"
              className="font-[family-name:var(--font-fraunces)] text-2xl font-semibold tracking-tight"
            >
              Mi<span className="text-[#2F7F73] night:text-[#5FB3A3]">Curso</span>
            </a>
            <nav className="hidden items-center gap-8 text-sm md:flex">
              <a
                className="hover:text-[#2F7F73] night:hover:text-[#5FB3A3]"
                href="#courses"
              >
                Courses
              </a>
              <a
                className="hover:text-[#2F7F73] night:hover:text-[#5FB3A3]"
                href="#categories"
              >
                Categories
              </a>
              <a
                className="hover:text-[#2F7F73] night:hover:text-[#5FB3A3]"
                href="#how"
              >
                How it works
              </a>
              <a
                className="hover:text-[#2F7F73] night:hover:text-[#5FB3A3]"
                href="#teach"
              >
                Teach
              </a>
            </nav>
            <div className="flex items-center gap-4 text-sm">
              <ThemeToggle />
              <a
                className="hidden text-[#22201C]/70 hover:text-[#2F7F73] sm:block night:text-[#EDE7DB]/70 night:hover:text-[#5FB3A3]"
                href="#"
              >
                Sign in
              </a>
              <a
                className="rounded-full border border-[#22201C] px-5 py-2 font-medium transition hover:bg-[#22201C] hover:text-[#FAF6EF] night:border-[#EDE7DB] night:hover:bg-[#EDE7DB] night:hover:text-[#16130F]"
                href="#"
              >
                Start learning
              </a>
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="mx-auto max-w-6xl px-6 pt-20 pb-16">
          <p className="text-xs font-semibold tracking-[0.28em] text-[#2F7F73] uppercase night:text-[#5FB3A3]">
            Est. for curious minds
          </p>
          <h1 className="mt-6 max-w-3xl font-[family-name:var(--font-fraunces)] text-5xl leading-[1.05] font-semibold tracking-tight sm:text-6xl lg:text-7xl">
            Learn a craft the way it deserves to be taught.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#22201C]/70 night:text-[#EDE7DB]/70">
            Short, honest courses written by practitioners — in your language,
            at your pace, with notes you will actually reread.
          </p>
          <div className="mt-10 flex flex-wrap items-center gap-4">
            <a
              href="#courses"
              className="rounded-full bg-[#2F7F73] px-7 py-3 text-sm font-semibold text-[#FAF6EF] shadow-[0_10px_30px_-12px_rgba(47,127,115,0.7)] transition hover:bg-[#276b60] night:bg-[#5FB3A3] night:text-[#16130F] night:hover:bg-[#4f9d8f]"
            >
              Browse the catalogue
            </a>
            <a
              href="#how"
              className="text-sm font-medium text-[#22201C]/70 underline decoration-[#2F7F73]/40 underline-offset-8 transition hover:text-[#2F7F73] night:text-[#EDE7DB]/70 night:decoration-[#5FB3A3]/40 night:hover:text-[#5FB3A3]"
            >
              Why MiCurso?
            </a>
          </div>
          <dl className="mt-16 grid max-w-2xl grid-cols-3 gap-8 border-t border-[#22201C]/10 pt-8 night:border-[#EDE7DB]/10">
            {[
              ["120+", "courses shipped"],
              ["4.8", "average rating"],
              ["3", "languages, one voice"],
            ].map(([value, label]) => (
              <div key={label}>
                <dt className="font-[family-name:var(--font-fraunces)] text-3xl font-semibold">
                  {value}
                </dt>
                <dd className="mt-1 text-xs tracking-wide text-[#22201C]/60 uppercase night:text-[#EDE7DB]/60">
                  {label}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Courses — an index, not a grid */}
        <section id="courses" className="mx-auto max-w-6xl px-6 pb-20">
          <div className="flex items-end justify-between border-b border-[#22201C]/10 pb-4 night:border-[#EDE7DB]/10">
            <h2 className="font-[family-name:var(--font-fraunces)] text-3xl font-semibold tracking-tight">
              <span className="mr-3 align-middle text-sm text-[#2F7F73] night:text-[#5FB3A3]">
                01
              </span>
              Featured this season
            </h2>
            <a
              href="#"
              className="text-sm text-[#22201C]/60 hover:text-[#2F7F73] night:text-[#EDE7DB]/60 night:hover:text-[#5FB3A3]"
            >
              All courses →
            </a>
          </div>
          <ol>
            {courses.slice(0, 5).map((course, i) => (
              <li
                key={course.id}
                className="group grid grid-cols-[2rem_1fr_auto] items-baseline gap-6 border-b border-[#22201C]/10 py-6 night:border-[#EDE7DB]/10"
              >
                <span className="font-[family-name:var(--font-fraunces)] text-lg text-[#22201C]/40 night:text-[#EDE7DB]/40">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="font-[family-name:var(--font-fraunces)] text-xl font-medium group-hover:text-[#2F7F73] night:group-hover:text-[#5FB3A3]">
                    {course.title}
                  </h3>
                  <p className="mt-1 max-w-xl text-sm text-[#22201C]/60 night:text-[#EDE7DB]/60">
                    {course.blurb}
                  </p>
                  <p className="mt-2 text-xs tracking-wide text-[#22201C]/50 uppercase night:text-[#EDE7DB]/50">
                    {course.author} · {course.hours} h · {course.lessons}{" "}
                    lessons · {course.level}
                  </p>
                </div>
                <span className="font-[family-name:var(--font-fraunces)] text-lg">
                  {priceLabel(course.priceCents)}
                </span>
              </li>
            ))}
          </ol>
        </section>

        {/* Categories */}
        <section id="categories" className="bg-[#F1EADC] night:bg-[#1E1A14]">
          <div className="mx-auto max-w-6xl px-6 py-16">
            <h2 className="font-[family-name:var(--font-fraunces)] text-3xl font-semibold tracking-tight">
              <span className="mr-3 align-middle text-sm text-[#2F7F73] night:text-[#5FB3A3]">
                02
              </span>
              Fields of study
            </h2>
            <div className="mt-8 flex flex-wrap gap-3">
              {categories.map((category) => (
                <a
                  key={category.name}
                  href="#"
                  className="rounded-full border border-[#22201C]/20 bg-[#FAF6EF] px-5 py-2 text-sm transition hover:border-[#2F7F73] hover:text-[#2F7F73] night:border-[#EDE7DB]/20 night:bg-[#16130F] night:hover:border-[#5FB3A3] night:hover:text-[#5FB3A3]"
                >
                  {category.name}
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="font-[family-name:var(--font-fraunces)] text-3xl font-semibold tracking-tight">
            <span className="mr-3 align-middle text-sm text-[#2F7F73] night:text-[#5FB3A3]">
              03
            </span>
            How MiCurso works
          </h2>
          <div className="mt-10 grid gap-10 md:grid-cols-3">
            {[
              [
                "Enroll in one click",
                "Every course belongs to one clear price — free or a fair one. Your wallet, your transcript, no dark patterns.",
              ],
              [
                "Learn by building",
                "Each lesson ends with something that runs. Notes, code and a community that reviews it.",
              ],
              [
                "Keep it forever",
                "Enrolled means enrolled. Updates, new chapters and corrections arrive on your shelf automatically.",
              ],
            ].map(([title, body], i) => (
              <article key={title}>
                <p className="font-[family-name:var(--font-fraunces)] text-4xl text-[#2F7F73]/60 night:text-[#5FB3A3]/60">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-4 font-[family-name:var(--font-fraunces)] text-xl font-medium">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#22201C]/65 night:text-[#EDE7DB]/65">
                  {body}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Teach CTA */}
        <section id="teach" className="mx-auto max-w-6xl px-6 pb-24">
          <div className="flex flex-wrap items-center justify-between gap-6 rounded-sm border border-[#2F7F73]/30 bg-[#2F7F73]/[0.06] px-10 py-12 night:border-[#5FB3A3]/30 night:bg-[#5FB3A3]/[0.06]">
            <div>
              <h2 className="font-[family-name:var(--font-fraunces)] text-3xl font-semibold tracking-tight">
                Have a craft worth teaching?
              </h2>
              <p className="mt-2 max-w-md text-sm text-[#22201C]/65 night:text-[#EDE7DB]/65">
                Any account can open a studio and publish. No application, no
                gatekeeper — just your syllabus and your voice.
              </p>
            </div>
            <a
              href="#"
              className="rounded-full bg-[#22201C] px-7 py-3 text-sm font-semibold text-[#FAF6EF] transition hover:bg-[#2F7F73] night:bg-[#EDE7DB] night:text-[#16130F] night:hover:bg-[#5FB3A3]"
            >
              Start a course
            </a>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-[#22201C]/10 night:border-[#EDE7DB]/10">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-10 text-sm text-[#22201C]/60 night:text-[#EDE7DB]/60">
            <span className="font-[family-name:var(--font-fraunces)] text-lg font-medium text-[#22201C] night:text-[#EDE7DB]">
              MiCurso
            </span>
            <div className="flex gap-6">
              <a href="#" className="hover:text-[#2F7F73] night:hover:text-[#5FB3A3]">
                Catalogue
              </a>
              <a href="#" className="hover:text-[#2F7F73] night:hover:text-[#5FB3A3]">
                For authors
              </a>
              <a href="#" className="hover:text-[#2F7F73] night:hover:text-[#5FB3A3]">
                Support
              </a>
            </div>
            <span>© 2026 — design draft 01</span>
          </div>
        </footer>
      </div>
    </>
  );
}
