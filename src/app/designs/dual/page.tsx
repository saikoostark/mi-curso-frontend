import { sora } from "@/lib/fonts";
import { getLandingData, priceLabel } from "@/lib/landing-data";
import { NightToggle } from "@/components/landing/night-toggle";

/**
 * Design 4 — Atelier.
 * Bone-white by day, plum-black by night (toggle in the nav). Sora display,
 * burgundy accent, sharp geometry, strong grid lines. Restrained but warm.
 */
export default async function DualLanding() {
  const { courses, categories } = await getLandingData();

  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `try{var t=localStorage.getItem('micurso-draft-theme');document.documentElement.dataset.theme=t==='night'?'night':'light';}catch(e){}`,
        }}
      />
      <div
        className={`${sora.variable} min-h-svh bg-[#FBF7F4] text-[#241A1D] transition-colors duration-300 night:bg-[#171014] night:text-[#EFE7EA]`}
        style={{ fontFamily: "var(--font-inter)" }}
      >
        {/* Nav */}
        <header className="border-b border-[#241A1D]/10 night:border-[#EFE7EA]/10">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
            <a
              href="/designs/dual"
              className="font-[family-name:var(--font-sora)] text-xl font-extrabold tracking-tight"
            >
              MiCurso
              <span className="text-[#7C2D3E] night:text-[#D98BA0]">.</span>
            </a>
            <nav className="hidden gap-8 text-sm font-medium text-[#241A1D]/70 md:flex night:text-[#EFE7EA]/70">
              <a
                className="hover:text-[#7C2D3E] night:hover:text-[#D98BA0]"
                href="#courses"
              >
                Courses
              </a>
              <a
                className="hover:text-[#7C2D3E] night:hover:text-[#D98BA0]"
                href="#categories"
              >
                Categories
              </a>
              <a
                className="hover:text-[#7C2D3E] night:hover:text-[#D98BA0]"
                href="#how"
              >
                Approach
              </a>
            </nav>
            <div className="flex items-center gap-4">
              <NightToggle />
              <a
                href="#"
                className="hidden text-sm font-medium text-[#241A1D]/70 sm:block night:text-[#EFE7EA]/70"
              >
                Sign in
              </a>
              <a
                href="#"
                className="rounded-md bg-[#7C2D3E] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#672533] night:bg-[#D98BA0] night:text-[#171014] night:hover:bg-[#E5A5B6]"
              >
                Join free
              </a>
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="mx-auto max-w-6xl px-6 pt-20 pb-16">
          <div className="grid items-end gap-10 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <h1 className="font-[family-name:var(--font-sora)] text-5xl leading-[1.06] font-extrabold tracking-tight sm:text-6xl">
                A quiet place for loud skills.
              </h1>
              <p className="mt-6 max-w-lg text-lg leading-relaxed text-[#241A1D]/65 night:text-[#EFE7EA]/65">
                MiCurso pairs rigorous engineering content with an interface
                that respects your attention. Buy once, own forever.
              </p>
              <div className="mt-8 flex flex-wrap gap-4">
                <a
                  href="#courses"
                  className="rounded-md bg-[#7C2D3E] px-7 py-3 text-sm font-semibold text-white transition hover:bg-[#672533] night:bg-[#D98BA0] night:text-[#171014] night:hover:bg-[#E5A5B6]"
                >
                  Browse courses
                </a>
                <a
                  href="#how"
                  className="rounded-md border border-[#241A1D]/25 px-7 py-3 text-sm font-semibold transition hover:border-[#7C2D3E] hover:text-[#7C2D3E] night:border-[#EFE7EA]/25 night:hover:border-[#D98BA0] night:hover:text-[#D98BA0]"
                >
                  The approach
                </a>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-[#241A1D]/10 bg-[#241A1D]/10 night:border-[#EFE7EA]/10 night:bg-[#EFE7EA]/10">
              {[
                ["6 h", "median time to first project"],
                ["∞", "access after purchase"],
                ["0", "subscriptions, ever"],
                ["100%", "author revenue share today"],
              ].map(([big, small]) => (
                <div
                  key={small}
                  className="bg-[#FBF7F4] p-6 night:bg-[#171014]"
                >
                  <p className="font-[family-name:var(--font-sora)] text-2xl font-extrabold text-[#7C2D3E] night:text-[#D98BA0]">
                    {big}
                  </p>
                  <p className="mt-1 text-xs leading-snug text-[#241A1D]/60 night:text-[#EFE7EA]/60">
                    {small}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Courses */}
        <section id="courses" className="mx-auto max-w-6xl px-6 pb-20">
          <h2 className="font-[family-name:var(--font-sora)] text-2xl font-bold tracking-tight">
            Course shelf
          </h2>
          <div className="mt-6 border-t border-[#241A1D]/10 night:border-[#EFE7EA]/10">
            {courses.slice(0, 5).map((course) => (
              <a
                key={course.id}
                href="#"
                className="group grid grid-cols-[8rem_1fr_auto] items-center gap-6 border-b border-[#241A1D]/10 py-5 night:border-[#EFE7EA]/10"
              >
                <div
                  className={`hidden h-20 rounded-md bg-gradient-to-br sm:block ${course.gradient}`}
                />
                <div>
                  <h3 className="font-[family-name:var(--font-sora)] text-lg font-semibold group-hover:text-[#7C2D3E] night:group-hover:text-[#D98BA0]">
                    {course.title}
                  </h3>
                  <p className="mt-1 text-sm text-[#241A1D]/60 night:text-[#EFE7EA]/60">
                    {course.author} · {course.hours} h · {course.lessons}{" "}
                    lessons
                  </p>
                </div>
                <span className="rounded-md border border-[#241A1D]/20 px-4 py-1.5 text-sm font-semibold night:border-[#EFE7EA]/20">
                  {priceLabel(course.priceCents)}
                </span>
              </a>
            ))}
          </div>
        </section>

        {/* Categories */}
        <section
          id="categories"
          className="border-y border-[#241A1D]/10 bg-[#F4EDE7] night:border-[#EFE7EA]/10 night:bg-[#1D1418]"
        >
          <div className="mx-auto grid max-w-6xl gap-px px-6 py-14 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <a
                key={category.name}
                href="#"
                className="group flex items-center justify-between border-b border-[#241A1D]/10 py-4 pr-2 night:border-[#EFE7EA]/10"
              >
                <span className="font-[family-name:var(--font-sora)] font-semibold group-hover:text-[#7C2D3E] night:group-hover:text-[#D98BA0]">
                  {category.name}
                </span>
                <span className="text-sm text-[#241A1D]/50 night:text-[#EFE7EA]/50">
                  {category.courses > 0 ? category.courses : "+"} →
                </span>
              </a>
            ))}
          </div>
        </section>

        {/* Approach */}
        <section id="how" className="mx-auto max-w-6xl px-6 py-20">
          <h2 className="font-[family-name:var(--font-sora)] text-2xl font-bold tracking-tight">
            The approach
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              [
                "Fewer, better lessons",
                "No 40-video courses you will abandon. Tight chapters, one outcome each.",
              ],
              [
                "Written, then filmed",
                "Every course starts as a document. If the prose fails, the camera never rolls.",
              ],
              [
                "Open correction policy",
                "Errata are public, fixes ship to your shelf the same day.",
              ],
            ].map(([title, body], i) => (
              <div
                key={title}
                className="rounded-lg border border-[#241A1D]/10 p-6 night:border-[#EFE7EA]/10"
              >
                <p className="font-[family-name:var(--font-sora)] text-sm font-bold text-[#7C2D3E] night:text-[#D98BA0]">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-3 font-[family-name:var(--font-sora)] text-lg font-semibold">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#241A1D]/60 night:text-[#EFE7EA]/60">
                  {body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Teach CTA */}
        <section className="mx-auto max-w-6xl px-6 pb-24">
          <div className="flex flex-wrap items-center justify-between gap-6 rounded-lg bg-[#7C2D3E] px-10 py-12 text-white night:bg-[#2A151B] night:ring-1 night:ring-[#D98BA0]/40">
            <div>
              <h2 className="font-[family-name:var(--font-sora)] text-2xl font-extrabold tracking-tight">
                Authors publish with one click.
              </h2>
              <a
                href="#"
                className="mt-4 inline-block rounded-md bg-white px-6 py-2.5 text-sm font-bold text-[#7C2D3E] transition hover:bg-[#F4EDE7] night:bg-[#D98BA0] night:text-[#171014]"
              >
                Open your studio
              </a>
            </div>
            <p className="max-w-xs text-sm leading-relaxed text-white/80">
              No application queue, no capability flags — any registered account
              can create and sell a course today.
            </p>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-[#241A1D]/10 night:border-[#EFE7EA]/10">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-10 text-sm text-[#241A1D]/60 night:text-[#EFE7EA]/60">
            <span className="font-[family-name:var(--font-sora)] font-bold text-[#241A1D] night:text-[#EFE7EA]">
              MiCurso.
            </span>
            <div className="flex gap-6">
              <a
                href="#"
                className="hover:text-[#7C2D3E] night:hover:text-[#D98BA0]"
              >
                Catalogue
              </a>
              <a
                href="#"
                className="hover:text-[#7C2D3E] night:hover:text-[#D98BA0]"
              >
                Authors
              </a>
              <a
                href="#"
                className="hover:text-[#7C2D3E] night:hover:text-[#D98BA0]"
              >
                Contact
              </a>
            </div>
            <span>© 2026 — design draft 04</span>
          </div>
        </footer>
      </div>
    </>
  );
}
