import { getLandingData, priceLabel } from "@/lib/landing-data";
import { ThemeToggle, prePaintNight } from "@/components/landing/theme-toggle";

/**
 * Design 5 — Terminal.
 * Dark-native phosphor console for people who learn in a tiling WM. Monospace
 * everywhere, box-drawing rules, package-style categories. Toggles to a pale
 * "paper terminal" for daylight.
 */
export default async function TerminalLanding() {
  const { courses, categories } = await getLandingData();

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: prePaintNight }} />
      <div className="min-h-svh bg-[#F3F6F1] font-mono text-[#14211A] night:bg-[#0A0F0B] night:text-[#D7E5D8]">
        {/* Nav */}
        <header className="border-b border-[#14211A]/15 night:border-[#4ADE80]/20">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4 text-sm">
            <a href="/designs/terminal" className="font-bold">
              <span className="text-[#166534] night:text-[#4ADE80]">
                micurso:~$
              </span> <span className="hidden sm:inline">whoami</span>
            </a>
            <nav className="hidden gap-5 md:flex">
              <a
                className="text-[#14211A]/70 hover:text-[#166534] night:text-[#D7E5D8]/70 night:hover:text-[#4ADE80]"
                href="#courses"
              >
                ls courses/
              </a>
              <a
                className="text-[#14211A]/70 hover:text-[#166534] night:text-[#D7E5D8]/70 night:hover:text-[#4ADE80]"
                href="#categories"
              >
                ls fields/
              </a>
              <a
                className="text-[#14211A]/70 hover:text-[#166534] night:text-[#D7E5D8]/70 night:hover:text-[#4ADE80]"
                href="#how"
              >
                man how
              </a>
            </nav>
            <div className="flex items-center gap-4">
              <ThemeToggle pageDefault="night" />
              <a
                href="#"
                className="hidden text-[#14211A]/70 hover:text-[#166534] sm:block night:text-[#D7E5D8]/70 night:hover:text-[#4ADE80]"
              >
                [login]
              </a>
              <a
                href="#"
                className="border border-[#166534] px-3 py-1.5 font-bold text-[#166534] transition hover:bg-[#166534] hover:text-[#F3F6F1] night:border-[#4ADE80] night:text-[#4ADE80] night:hover:bg-[#4ADE80] night:hover:text-[#0A0F0B]"
              >
                ./start_learning
              </a>
            </div>
          </div>
        </header>

        {/* Hero */}
        <section className="mx-auto max-w-5xl px-5 pt-16 pb-14">
          <p className="text-xs tracking-widest text-[#166534] uppercase night:text-[#4ADE80]/80">
            {"// manual page — micurso(1)"}
          </p>
          <h1 className="mt-5 text-4xl leading-tight font-bold sm:text-5xl">
            <span className="text-[#166534] night:text-[#4ADE80]">&gt;</span>{" "}
            learn --with-purpose
            <span className="ml-1 inline-block h-8 w-4 translate-y-1 bg-[#166534] sm:h-10 sm:w-5 night:bg-[#4ADE80]" />
          </h1>
          <p className="mt-6 max-w-xl text-sm leading-relaxed text-[#14211A]/70 night:text-[#D7E5D8]/70">
            SYNOPSIS: courses written by people who ship. No filler, no
            upsells, no 40-hour video walls. Read the manual, run the lessons,
            keep the code.
          </p>
          <div className="mt-8 flex flex-wrap gap-4 text-sm">
            <a
              href="#courses"
              className="bg-[#166534] px-5 py-2.5 font-bold text-[#F3F6F1] transition hover:bg-[#14532D] night:bg-[#4ADE80] night:text-[#0A0F0B] night:hover:bg-[#38c46c]"
            >
              cat catalogue.txt
            </a>
            <a
              href="#how"
              className="border border-[#14211A]/30 px-5 py-2.5 font-bold transition hover:border-[#166534] hover:text-[#166534] night:border-[#D7E5D8]/25 night:hover:border-[#4ADE80] night:hover:text-[#4ADE80]"
            >
              man micurso
            </a>
          </div>
          <div className="mt-12 grid max-w-2xl grid-cols-3 gap-px overflow-hidden border border-[#14211A]/15 text-center night:border-[#4ADE80]/20">
            {[
              ["120+", "courses shipped"],
              ["4.8", "avg rating"],
              ["3", "languages"],
            ].map(([value, label]) => (
              <div key={label} className="bg-[#EAF0E8] px-3 py-4 night:bg-[#0F1610]">
                <p className="text-xl font-bold text-[#166534] night:text-[#4ADE80]">
                  {value}
                </p>
                <p className="mt-1 text-[11px] text-[#14211A]/60 night:text-[#D7E5D8]/60">
                  {label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Courses */}
        <section id="courses" className="mx-auto max-w-5xl px-5 pb-16">
          <h2 className="text-xs tracking-widest text-[#14211A]/60 uppercase night:text-[#D7E5D8]/60">
            ── featured ────────────────────────────────
          </h2>
          <ul className="mt-6 divide-y divide-[#14211A]/10 night:divide-[#D7E5D8]/10">
            {courses.slice(0, 5).map((course) => (
              <li
                key={course.id}
                className="group flex flex-wrap items-baseline gap-x-4 gap-y-1 py-4 text-sm"
              >
                <span className="text-[#166534] night:text-[#4ADE80]">$</span>
                <span className="font-bold group-hover:underline night:group-hover:decoration-[#4ADE80]">
                  {course.title}
                </span>
                <span className="text-[#14211A]/50 night:text-[#D7E5D8]/50">
                  --by={course.author} --hours={course.hours}
                  --lessons={course.lessons} --level={course.level}
                </span>
                <span className="ml-auto font-bold text-[#166534] night:text-[#4ADE80]">
                  {priceLabel(course.priceCents)}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Categories */}
        <section id="categories" className="border-y border-[#14211A]/15 bg-[#EAF0E8] night:border-[#4ADE80]/20 night:bg-[#0F1610]">
          <div className="mx-auto max-w-5xl px-5 py-12">
            <h2 className="text-xs tracking-widest text-[#14211A]/60 uppercase night:text-[#D7E5D8]/60">
              available packages
            </h2>
            <div className="mt-6 flex flex-wrap gap-3 text-sm">
              {categories.map((category) => (
                <a
                  key={category.name}
                  href="#"
                  className="border border-[#166534]/40 px-3 py-1.5 transition hover:bg-[#166534] hover:text-[#F3F6F1] night:border-[#4ADE80]/40 night:hover:bg-[#4ADE80] night:hover:text-[#0A0F0B]"
                >
                  pkg/{category.name.toLowerCase().replace(/\s+/g, "-")}
                </a>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="mx-auto max-w-5xl px-5 py-16">
          <h2 className="text-xs tracking-widest text-[#14211A]/60 uppercase night:text-[#D7E5D8]/60">
            ── how it works ────────────────────────────
          </h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {[
              [
                "$ enroll <course>",
                "One honest price per course — free or fair. Paid from your wallet in a single click.",
              ],
              [
                "$ make lesson",
                "Every lesson ends with something that compiles, runs and ships. Theory only when earned.",
              ],
              [
                "$ keep --forever",
                "Updates, corrections and new chapters land on your shelf automatically. No re-buying.",
              ],
            ].map(([cmd, body]) => (
              <div
                key={cmd}
                className="border border-[#14211A]/15 p-5 night:border-[#D7E5D8]/15"
              >
                <p className="text-sm font-bold text-[#166534] night:text-[#4ADE80]">
                  {cmd}
                </p>
                <p className="mt-3 text-sm leading-relaxed text-[#14211A]/65 night:text-[#D7E5D8]/65">
                  {body}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Teach CTA */}
        <section className="mx-auto max-w-5xl px-5 pb-20">
          <div className="border border-[#166534]/50 bg-[#166534]/[0.05] p-8 text-center night:border-[#4ADE80]/50 night:bg-[#4ADE80]/[0.05]">
            <p className="text-sm font-bold text-[#166534] night:text-[#4ADE80]">
              $ chmod +x your-course
            </p>
            <h2 className="mt-3 text-2xl font-bold">
              Any account can publish. No gatekeeper.
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#14211A]/65 night:text-[#D7E5D8]/65">
              Open a studio, upload your syllabus, ship. Keep 100% of what you
              teach.
            </p>
            <a
              href="#"
              className="mt-6 inline-block bg-[#166534] px-6 py-2.5 text-sm font-bold text-[#F3F6F1] transition hover:bg-[#14532D] night:bg-[#4ADE80] night:text-[#0A0F0B] night:hover:bg-[#38c46c]"
            >
              run publish.sh
            </a>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-[#14211A]/15 night:border-[#4ADE80]/20">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-8 text-xs text-[#14211A]/55 night:text-[#D7E5D8]/55">
            <span className="font-bold text-[#166534] night:text-[#4ADE80]">
              micurso:~$ exit 0
            </span>
            <div className="flex gap-5">
              <a href="#" className="hover:text-[#166534] night:hover:text-[#4ADE80]">
                /catalogue
              </a>
              <a href="#" className="hover:text-[#166534] night:hover:text-[#4ADE80]">
                /authors
              </a>
              <a href="#" className="hover:text-[#166534] night:hover:text-[#4ADE80]">
                /support
              </a>
            </div>
            <span>© 2026 — design draft 05</span>
          </div>
        </footer>
      </div>
    </>
  );
}
