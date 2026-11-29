"use client";

/**
 * Light/night switch for design draft 04. Mutates `data-theme` directly (no
 * React state — the button's look is CSS-driven via the `night:` variant)
 * and persists to localStorage. An inline script in the design page applies
 * the stored choice before first paint.
 */
export function NightToggle() {
  function flip() {
    const root = document.documentElement;
    const next = root.dataset.theme === "night" ? "light" : "night";
    root.dataset.theme = next;
    window.localStorage.setItem("micurso-draft-theme", next);
  }

  return (
    <button
      type="button"
      onClick={flip}
      aria-label="Toggle night theme"
      className="flex h-8 w-14 shrink-0 items-center rounded-full border border-[#7C2D3E]/40 bg-[#7C2D3E]/10 px-1 transition hover:border-[#7C2D3E]"
    >
      <span className="grid size-6 place-items-center rounded-full bg-[#7C2D3E] text-[11px] text-white transition-transform duration-300 night:translate-x-6 night:bg-[#D98BA0] night:text-[#171014]">
        <span className="night:hidden">☀</span>
        <span className="hidden night:inline">☾</span>
      </span>
    </button>
  );
}
