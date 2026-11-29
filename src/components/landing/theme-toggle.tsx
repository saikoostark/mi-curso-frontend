"use client";

const STORAGE_KEY = "micurso-draft-theme";

/**
 * Light/dark switch shared by the design drafts. Mutates `data-theme` on the
 * root element directly (no React state — the look is CSS-driven via the
 * `night:` variant) and persists the choice. Each page's pre-paint script
 * applies the stored value, falling back to its own `pageDefault`.
 */
export function ThemeToggle({
  pageDefault = "light",
}: {
  pageDefault?: "light" | "night";
}) {
  function flip() {
    const root = document.documentElement;
    const current = root.dataset.theme || pageDefault;
    const next = current === "night" ? "light" : "night";
    root.dataset.theme = next;
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* private mode — keep the session-only choice */
    }
  }

  return (
    <button
      type="button"
      onClick={flip}
      aria-label="Toggle dark mode"
      className="flex h-8 w-14 shrink-0 items-center rounded-full border border-current/30 px-1 opacity-75 transition hover:opacity-100"
    >
      <span className="grid size-6 place-items-center rounded-full bg-current text-[11px] text-white transition-transform duration-300 night:translate-x-6 night:text-black">
        <span className="night:hidden">☀</span>
        <span className="hidden night:inline">☾</span>
      </span>
    </button>
  );
}

/** Inline pre-paint scripts, one per page default. */
export const prePaintLight = `try{var t=localStorage.getItem('micurso-draft-theme');document.documentElement.dataset.theme=t==='night'?'night':'light';}catch(e){}`;
export const prePaintNight = `try{var t=localStorage.getItem('micurso-draft-theme');document.documentElement.dataset.theme=t==='light'?'light':'night';}catch(e){}`;
