import { fraunces } from "@/lib/fonts";
import { getLandingData, priceLabel } from "@/lib/landing-data";
import { ThemeToggle, prePaintNight } from "@/components/landing/theme-toggle";

/**
 * Design 7 — Ink & Ember.
 * Dark-native editorial noir: warm charcoal, cream serif headlines, a single
 * ember-orange accent like a desk lamp at midnight. Fraunces display,
 * magazine-style rules. Toggles to a bright broadsheet.
 */
export default async function EmberLanding() {
  const { courses, categories } = await getLandingData();

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: prePaintNight }} />
      <div
        className={`${fraunces.variable} min-h-svh bg-[#FBF8F3] text-[#211A12] night:bg-[#15100B] night:text-[#F2E9DD]`}
        style={{ fontFamily: "var(--font-inter)" }}
      >
        {/* Nav */}
        <header className="border-b border-[#211A12]/15 night:border-[#F2E9DD]/15">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
            <a
              href="/designs/ember"
              className="font-[family-name:var(--font-fraunces)] text-2xl font-bold tracking-tight"
            >
              MiCurso
              <span className="text-[#C2410C] night:text-[#FB923C]">.</span>
            </a>
            <nav className="hidden items-center gap-8 text-xs font-semibold tracking-[0.18em] uppercase md:flex">
              <a
                className="hover:text-[#C2410C] night:hover:text-[#FB923C]"
                href="#courses"
              >
                Courses
              </a>
              <a
                className="hover:text-[#C2410C] night:hover:text-[#FB923C]"
                href="#categories"
              >
                Fields
              </a>
              <a
                className="hover:text-[#C2410C] night:hover:text-[#FB923C]"
                href="#how"
              >
                Method
              </a>
            </nav>
            <div className="flex items-center gap-4 text-sm">
              <ThemeToggle pageDefault="night" />
              <a
                href="#"
                className="font-[family-name:var(--font-fraunces)] text-lg italic text-[#211A12]/70 hover:text-[#C2410C] night:text-[#F2E9DD]/70 night:hover:text-[#FB923C]"
              >
                Sign in
              </a>
              <a
                href="#"
                className="bg-[#C2410C] px-5 py-2.5 text-xs font-bold tracking-[0.18em] text-[#FBF8F3] uppercase transition hover:bg-[#9a3409] night:bg-[#FB923C] night:text-[#15100B] night:hover:bg-[#f97f1a]"
              >
                Enroll
              </a>
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="mx-auto max-w-6xl px-6 pt-20 pb-16">
          <p className="text-xs font-semibold tracking-[0.3em] text-[#C2410C] uppercase night:text-[#FB923C]">
            The midnight edition
          </p>
          <div className="mt-6 grid items-end gap-10 lg:grid-cols-[1.4fr_1fr]">
            <h1 className="font-[family-name:var(--font-fraunces)] text-5xl leading-[1.02] font-bold tracking-tight sm:text-6xl lg:text-7xl">
              Study what you love,{" "}
              <em className="text-[#C2410C] not-italic night:text-[#FB923C]">
                by lamplight
              </em>
              .
            </h1>
            <p className="max-w-sm text-base leading-relaxed text-[#211A12]/65 night:text-[#F2E9DD]/65">
              Serious courses with a warm edge — written by practitioners,
              narrated in your language, priced once and kept forever.
            </p>
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-5">
            <a
              href="#courses"
              className="border-b-2 border-[#C2410C] pb-1 font-[family-name:var(--font-fraunces)] text-lg italic text-[#C2410C] transition hover:border-[#211A12] hover:text-[#211A12] night:border-[#FB923C] night:text-[#FB923C] night:hover:border-[#F2E9DD] night:hover:text-[#F2E9DD]"
            >
              Read the catalogue →
            </a>
            <span className="text-xs tracking-[0.2em] text-[#211A12]/50 uppercase night:text-[#F2E9DD]/50">
              120+ courses · 4.8 avg · 3 languages
            </span>
          </div>
        </section>

        {/* Courses */}
        <section id="courses" className="mx-auto max-w-6xl px-6 pb-20">
          <div className="border-y-2 border-[#211A12] py-3 night:border-[#F2E9DD]">
            <h2 className="font-[family-name:var(--font-fraunces)] text-xl font-bold">
              Front page — this season&rsquo;s courses
            </h2>
          </div>
          <div className="mt-2 divide-y divide-[#211A12]/10 night:divide-[#F2E9DD]/10">
            {courses.slice(0, 4).map((course, i) => (
              <article
                key={course.id}
                className="group grid gap-4 py-7 md:grid-cols-[auto_1fr_auto] md:items-baseline md:gap-8"
              >
                <span className="font-[family-name:var(--font-fraunces)] text-4xl font-bold text-[#C2410C]/70 night:text-[#FB923C]/70">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="font-[family-name:var(--font-fraunces)] text-2xl leading-snug font-semibold group-hover:text-[#C2410C] night:group-hover:text-[#FB923C]">
                    {course.title}
                  </h3>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#211A12]/60 italic night:text-[#F2E9DD]/60">
                    {course.blurb}
                  </p>
                  <p className="mt-2 text-[11px] font-semibold tracking-[0.18em] text-[#211A12]/45 uppercase night:text-[#F2E9DD]/45">
                    {course.author} — {course.hours} h — {course.lessons}{" "}
                    lessons — {course.level}
                  </p>
                </div>
                <span className="font-[family-name:var(--font-fraunces)] text-xl font-bold">
                  {priceLabel(course.priceCents)}
                </span>
              </article>
            ))}
          </div>
        </section>

        {/* Categories */}
        <section id="categories" className="bg-[#F3EDE2] night:bg-[#1B150E]">
          <div className="mx-auto max-w-6xl px-6 py-14">
            <h2 className="text-xs font-semibold tracking-[0.3em] text-[#211A12]/60 uppercase night:text-[#F2E9DD]/60">
              Departments
            </h2>
            <div className="mt-6 flex flex-wrap gap-x-8 gap-y-4">
              {categories.map((category) => (
                <a
                  key={category.name}
                  href="#"
                  className="font-[family-name:var(--font-fraunces)] text-xl italic transition hover:text-[#C2410C] night:hover:text-[#FB923C]"
                >
                  {category.name}
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="font-[family-name:var(--font-fraunces)] text-3xl font-bold tracking-tight">
            The house method
          </h2>
          <div className="mt-10 grid gap-px bg-[#211A12]/15 md:grid-cols-3 night:bg-[#F2E9DD]/15">
            {[
              [
                "One honest price",
                "Free or fair — never both tricks. Your wallet pays in a click and your transcript stays yours.",
              ],
              [
                "Written before filmed",
                "If the prose does not hold, the camera never rolls. Every lesson ends with work that runs.",
              ],
              [
                "Corrections, printed daily",
                "Errata are public; fixes reach your shelf the same day, with the new chapters you were promised.",
              ],
            ].map(([title, body], i) => (
              <div
                key={title}
                className="bg-[#FBF8F3] p-7 night:bg-[#15100B]"
              >
                <p className="text-xs font-bold tracking-[0.25em] text-[#C2410C] uppercase night:text-[#FB923C]">
                  Rule {String(i + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-4 font-[family-name:var(--font-fraunces)] text-xl font-semibold">
                  {title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#211A12]/65 night:text-[#F2E9DD]/65">
                  {body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Teach CTA */}
        <section className="mx-auto max-w-6xl px-6 pb-24">
          <div className="border-2 border-[#C2410C] px-10 py-12 text-center night:border-[#FB923C]">
            <p className="text-xs font-semibold tracking-[0.3em] text-[#C2410C] uppercase night:text-[#FB923C]">
              Copy desk open
            </p>
            <h2 className="mx-auto mt-3 max-w-xl font-[family-name:var(--font-fraunces)] text-3xl font-bold tracking-tight sm:text-4xl">
              Your course could lead the front page
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-[#211A12]/65 night:text-[#F2E9DD]/65">
              Every registered account can open a studio and publish — no
              application, no gatekeeper, 100% revenue.
            </p>
            <a
              href="#"
              className="mt-7 inline-block bg-[#C2410C] px-8 py-3 text-xs font-bold tracking-[0.18em] text-[#FBF8F3] uppercase transition hover:bg-[#9a3409] night:bg-[#FB923C] night:text-[#15100B] night:hover:bg-[#f97f1a]"
            >
              Start a course
            </a>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-[#211A12]/15 night:border-[#F2E9DD]/15">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-10 text-sm text-[#211A12]/60 night:text-[#F2E9DD]/60">
            <span className="font-[family-name:var(--font-fraunces)] text-lg font-bold text-[#211A12] night:text-[#F2E9DD]">
              MiCurso<span className="text-[#C2410C] night:text-[#FB923C]">.</span>
            </span>
            <div className="flex gap-6">
              <a href="#" className="hover:text-[#C2410C] night:hover:text-[#FB923C]">
                Catalogue
              </a>
              <a href="#" className="hover:text-[#C2410C] night:hover:text-[#FB923C]">
              For authors
              </a>
              <a href="#" className="hover:text-[#C2410C] night:hover:text-[#FB923C]">
                Support
              </a>
            </div>
            <span>© 2026 — design draft 07</span>
          </div>
        </footer>
      </div>
    </>
  );
}
