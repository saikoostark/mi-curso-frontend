import Link from "next/link";

/**
 * Design review index: the eight landing drafts that shaped the theme system,
 * each with its palette, type pairing and a live preview of its own page.
 * The production landing now lives at / with a theme switcher.
 */
export default function DesignsIndex() {
  const drafts = [
    {
      href: "/designs/editorial",
      no: "01",
      name: "Warm Editorial",
      mood: "Cream paper by day, candle-lit charcoal by night. Fraunces serif, deep-teal accent. Draft 01 — retired from the theme set.",
      swatches: ["#FAF6EF", "#2F7F73", "#16130F", "#5FB3A3"],
      font: "Fraunces + Inter",
    },
    {
      href: "/designs/vibrant",
      no: "02",
      name: "Vibrant Consumer",
      mood: "White or indigo-black canvas. Violet→sky gradients, oversized rounded cards, emoji energy. Now themes: Vibrant / Vibrant Dark.",
      swatches: ["#FFFFFF", "#7C3AED", "#0B0A12", "#38BDF8"],
      font: "Plus Jakarta Sans",
    },
    {
      href: "/designs/midnight",
      no: "03",
      name: "Midnight (rich dark)",
      mood: "Deep navy, champagne gold, glass cards with glow and a faint grid. Now theme: Midnight.",
      swatches: ["#0B1220", "#D8B25C", "#101A2E", "#94A3B8"],
      font: "Space Grotesk + Inter",
    },
    {
      href: "/designs/dual",
      no: "04",
      name: "Atelier (light + night)",
      mood: "Bone white by day, plum black by night. Sora display, burgundy accent, sharp geometry. Draft 04 — retired from the theme set.",
      swatches: ["#FBF7F4", "#7C2D3E", "#171014", "#D98BA0"],
      font: "Sora + Inter",
    },
    {
      href: "/designs/terminal",
      no: "05",
      name: "Terminal (dark-native)",
      mood: "Phosphor-green console: monospace, box rules, package-style categories. Draft 05 — retired from the theme set.",
      swatches: ["#0A0F0B", "#4ADE80", "#F3F6F1", "#166534"],
      font: "Mono console",
    },
    {
      href: "/designs/aurora",
      no: "06",
      name: "Aurora Glass (dark-native)",
      mood: "Near-black sky with drifting emerald→cyan→violet aurora and frosted glass cards. Now themes: Aurora / Aurora Dark.",
      swatches: ["#06070D", "#34D399", "#22D3EE", "#A78BFA"],
      font: "Inter",
    },
    {
      href: "/designs/ember",
      no: "07",
      name: "Ink & Ember (dark-native)",
      mood: "Editorial noir: warm charcoal, cream Fraunces headlines, ember-orange accent. Draft 07 — retired from the theme set.",
      swatches: ["#15100B", "#FB923C", "#F2E9DD", "#C2410C"],
      font: "Fraunces + Inter",
    },
    {
      href: "/designs/neon",
      no: "08",
      name: "Neon Edge (dark-native)",
      mood: "Violet-noir grid: zero radius, glowing uppercase Grotesk type, cyan buttons. Now themes: Neon / Neon Dark.",
      swatches: ["#0B0912", "#A78BFA", "#67E8F9", "#7C3AED"],
      font: "Space Grotesk + Inter",
    },
  ];

  return (
    <main className="min-h-svh bg-[#0F0E11] text-zinc-100">
      <div className="mx-auto max-w-6xl px-6 py-16">
        <p className="text-xs font-semibold tracking-[0.3em] text-zinc-400 uppercase">
          MiCurso · frontend design drafts
        </p>
        <h1 className="mt-4 max-w-2xl text-4xl font-bold tracking-tight">
          The eight drafts behind the theme system.
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-zinc-400">
          You picked Vibrant, Midnight, Aurora and Neon — they now live as
          switchable themes on the{" "}
          <Link href="/" className="text-zinc-100 underline">
            production landing
          </Link>
          . These pages remain as the original full-design references.
        </p>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {drafts.map((draft) => (
            <a
              key={draft.href}
              href={draft.href}
              target="_blank"
              rel="noreferrer"
              className="group overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/60 transition hover:border-zinc-600"
            >
              <div className="pointer-events-none relative h-64 overflow-hidden border-b border-zinc-800">
                <iframe
                  src={draft.href}
                  title={`${draft.name} preview`}
                  tabIndex={-1}
                  loading="lazy"
                  className="pointer-events-none absolute top-0 left-0 h-[1000px] w-full origin-top-left scale-[0.42]"
                />
                <span className="absolute right-3 bottom-3 rounded-md bg-black/60 px-2 py-1 text-[11px] font-semibold text-white opacity-0 backdrop-blur transition group-hover:opacity-100">
                  Open full page ↗
                </span>
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-semibold">
                    <span className="mr-2 text-xs text-zinc-500">
                      {draft.no}
                    </span>
                    {draft.name}
                  </h2>
                  <div className="flex gap-1">
                    {draft.swatches.map((color) => (
                      <span
                        key={color}
                        title={color}
                        className="size-4 rounded-full border border-white/20"
                        style={{ background: color }}
                      />
                    ))}
                  </div>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  {draft.mood}
                </p>
                <p className="mt-3 text-[11px] tracking-wide text-zinc-500 uppercase">
                  {draft.font}
                </p>
              </div>
            </a>
          ))}
        </div>

        <p className="mt-10 text-center text-xs text-zinc-500">
          Drafts keep their own light/dark toggles · themes for the real app
          are chosen on the landing page
        </p>
      </div>
    </main>
  );
}
