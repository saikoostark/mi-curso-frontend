"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Hls from "hls.js";

/** A rendition in the transcoded ladder. */
export interface HlsLevel {
  height?: number;
  bitrate?: number;
}

/**
 * The narrow surface of hls.js this player needs. Declaring it as an interface
 * keeps the component free of the concrete library: tests inject a fake and a
 * future engine (or a server-side strategy) can be swapped in without touching
 * the component.
 */
export interface HlsEngine {
  loadSource(src: string): void;
  attachMedia(video: HTMLVideoElement): void;
  destroy(): void;
  /** Optional: lets the player read the ladder and drive quality selection. */
  on?(event: string, listener: () => void): void;
  levels?: readonly HlsLevel[];
  currentLevel?: number;
}

export type HlsEngineFactory = () => HlsEngine;

/** `currentLevel = AUTO_LEVEL` hands control back to the adaptive logic. */
export const AUTO_LEVEL = -1;

/** localStorage key holding the viewer's sound and resolution preferences. */
export const PLAYER_PREFS_KEY = "micurso-player-prefs";

/** Viewer preferences shared by every player instance on the site. */
export interface PlayerPrefs {
  /** Linear volume between 0 and 1. */
  volume: number;
  muted: boolean;
  /** Preferred rendition height in pixels; null keeps adaptive auto. */
  quality: number | null;
}

const DEFAULT_PREFS: PlayerPrefs = { volume: 1, muted: false, quality: null };

/**
 * Reads the persisted preferences, tolerating storage being unavailable
 * (private mode, disabled cookies) or holding a stale/garbled value.
 */
export function readPlayerPrefs(): PlayerPrefs {
  if (typeof window === "undefined") {
    return DEFAULT_PREFS;
  }
  try {
    const raw = window.localStorage.getItem(PLAYER_PREFS_KEY);
    if (!raw) {
      return DEFAULT_PREFS;
    }
    const parsed = JSON.parse(raw) as Partial<PlayerPrefs>;
    const volume = Number(parsed.volume);
    const quality = Number(parsed.quality);
    return {
      volume: Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : 1,
      muted: parsed.muted === true,
      quality:
        parsed.quality !== null && Number.isFinite(quality) && quality > 0
          ? quality
          : null,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

/** Merges a preference patch into storage; failures are non-fatal. */
export function writePlayerPrefs(patch: Partial<PlayerPrefs>): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    const next = { ...readPlayerPrefs(), ...patch };
    window.localStorage.setItem(PLAYER_PREFS_KEY, JSON.stringify(next));
  } catch {
    /* storage full/blocked: playback still works, it just is not remembered */
  }
}

/** Default engine: the real hls.js, worker enabled. */
export function createHlsEngine(): HlsEngine {
  return new Hls({ enableWorker: true });
}

/**
 * Safari/iOS (and some TVs) play m3u8 natively, so hls.js is not needed there.
 */
export function playsHlsNatively(video: HTMLVideoElement): boolean {
  return Boolean(video.canPlayType("application/vnd.apple.mpegurl"));
}

/**
 * Whether hls.js can run here: it streams through Media Source Extensions.
 *
 * iOS Safari has no MSE and is the one browser that genuinely needs the native
 * HLS engine instead.
 */
export function supportsMse(): boolean {
  return typeof window !== "undefined" && "MediaSource" in window;
}

/**
 * Chooses between the native player and hls.js.
 *
 * `canPlayType` alone is not trustworthy: Chromium answers `"maybe"` for
 * `application/vnd.apple.mpegurl` without demuxing HLS, so a positive answer
 * made the player point `<video>` at the master playlist and never touch the
 * transcoded ladder. Whenever MSE exists the engine wins, which is what keeps
 * the adaptive renditions (and quality switching) in use.
 */
export function shouldPlayNatively(video: HTMLVideoElement): boolean {
  return !supportsMse() && playsHlsNatively(video);
}

/**
 * Whether the source is an HLS playlist. External lessons can carry a plain
 * mp4/flv URL; hls.js cannot play those and would show an empty player, so
 * they go to the <video> element directly.
 */
export function isHlsSource(src: string): boolean {
  try {
    return new URL(src, "http://localhost").pathname.toLowerCase().endsWith(".m3u8");
  } catch {
    return false;
  }
}

export interface QualityOption {
  level: number;
  label: string;
}

function levelLabel(level: HlsLevel, index: number): string {
  if (level.height && level.height > 0) {
    return `${level.height}p`;
  }
  if (level.bitrate && level.bitrate > 0) {
    return `${Math.round(level.bitrate / 1000)} kbps`;
  }
  return `Level ${index + 1}`;
}

/**
 * Turns the engine ladder into menu entries, highest quality first. Two
 * renditions of the same height collapse into one entry so the menu stays
 * short (the first one of that height is used).
 */
export function qualityOptions(levels: readonly HlsLevel[]): QualityOption[] {
  const seen = new Set<string>();
  const options: QualityOption[] = [];
  levels.forEach((level, index) => {
    const label = levelLabel(level, index);
    if (seen.has(label)) {
      return;
    }
    seen.add(label);
    options.push({ level: index, label });
  });
  return options.sort((a, b) => {
    const heightA = levels[a.level]?.height ?? 0;
    const heightB = levels[b.level]?.height ?? 0;
    if (heightA !== heightB) {
      return heightB - heightA;
    }
    return b.level - a.level;
  });
}

/** `65` -> `1:05`, `3725` -> `1:02:05`. */
export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) {
    return "0:00";
  }
  const total = Math.floor(seconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = total % 60;
  const mm = hours > 0 ? String(minutes).padStart(2, "0") : String(minutes);
  return `${hours > 0 ? `${hours}:` : ""}${mm}:${String(rest).padStart(2, "0")}`;
}

/**
 * Video size chosen by the page: `normal` keeps the page grid, `theater`
 * stretches the player across the page and pushes the list below it.
 */
export type HlsPlayerMode = "normal" | "theater";

/** Imperative hooks the page can use (note timestamps seek back here). */
export interface HlsPlayerHandle {
  seekTo(seconds: number): void;
}

const PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 2];

/** Playback rate bounds and step for the continuous speed control. */
export const RATE_MIN = 0.25;
export const RATE_MAX = 4;
export const RATE_STEP = 0.05;

/** Snaps a playback rate into range and to the two decimals the UI shows. */
export function clampRate(value: number): number {
  const clamped = Math.min(RATE_MAX, Math.max(RATE_MIN, value));
  return Math.round(clamped * 100) / 100;
}

const HIDE_DELAY_MS = 2800;

/* ----------------------------------------------------------------- icons */

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-5">
      <path d="M8 5.14v13.72a1 1 0 0 0 1.54.84l10.3-6.86a1 1 0 0 0 0-1.68L9.54 4.3A1 1 0 0 0 8 5.14Z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-5">
      <rect x="6" y="4.5" width="4" height="15" rx="1.2" />
      <rect x="14" y="4.5" width="4" height="15" rx="1.2" />
    </svg>
  );
}

function BackIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="size-5">
      <path d="M3 12a9 9 0 1 0 3-6.7" strokeLinecap="round" />
      <path d="M3 4.5V10h5.5" strokeLinecap="round" strokeLinejoin="round" />
      <text x="12" y="15.5" textAnchor="middle" fontSize="7" fill="currentColor" stroke="none">10</text>
    </svg>
  );
}

function ForwardIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="size-5">
      <path d="M21 12a9 9 0 1 1-3-6.7" strokeLinecap="round" />
      <path d="M21 4.5V10h-5.5" strokeLinecap="round" strokeLinejoin="round" />
      <text x="12" y="15.5" textAnchor="middle" fontSize="7" fill="currentColor" stroke="none">10</text>
    </svg>
  );
}

function VolumeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="size-5">
      <path d="M11 5 6.5 8.5H3.5v7h3L11 19V5Z" strokeLinejoin="round" fill="currentColor" />
      <path d="M15 9.2a4 4 0 0 1 0 5.6" strokeLinecap="round" />
      <path d="M17.8 6.5a8 8 0 0 1 0 11" strokeLinecap="round" />
    </svg>
  );
}

function MutedIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="size-5">
      <path d="M11 5 6.5 8.5H3.5v7h3L11 19V5Z" strokeLinejoin="round" fill="currentColor" />
      <path d="m15 9.5 4.5 5m0-5-4.5 5" strokeLinecap="round" />
    </svg>
  );
}

function ExpandIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="size-5">
      <path d="M9 4H4v5M15 4h5v5M15 20h5v-5M9 20H4v-5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ShrinkIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="size-5">
      <path d="M4 9h5V4M20 9h-5V4M20 15h-5v5M4 15h5v5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Theater mode: the video takes the full page width. */
function TheaterIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="size-5">
      <rect x="2" y="6" width="20" height="12" rx="2" />
    </svg>
  );
}

/** Normal mode: the video shares the page with the playlist. */
function NormalIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="size-5">
      <rect x="3" y="5" width="12" height="14" rx="2" />
      <path d="M19 7.5v9" strokeLinecap="round" />
    </svg>
  );
}

function PiPIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true" className="size-5">
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <rect x="12" y="11" width="6.5" height="5.5" rx="1.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

/* --------------------------------------------------------- control pieces */

const controlButton =
  "grid size-9 place-items-center rounded-lg text-white/90 transition hover:bg-white/15 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70";

/** Small popup menu that opens above a control button, themed like the app. */
function ControlMenu({
  label,
  value,
  options,
  onSelect,
  onOpenChange,
}: {
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onSelect: (value: string) => void;
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const onOpenChangeRef = useRef(onOpenChange);

  // Keep the latest callback without re-running the notify effect on every
  // parent render (an unstable callback would otherwise count the menu twice).
  useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  });

  useEffect(() => {
    onOpenChangeRef.current?.(open);
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onDocDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={`${controlButton} w-auto px-2 text-xs font-bold`}
      >
        {value}
      </button>
      {open && (
        <div
          role="menu"
          aria-label={label}
          className="absolute right-0 bottom-full z-30 mb-2 w-36 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-1 shadow-2xl shadow-black/40"
        >
          {options.map((option) => {
            // `value` is the visible label ("Auto", "720p", "1×"), so compare
            // both the label and the raw value.
            const active = option.label === value || option.value === value;
            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                onClick={() => {
                  onSelect(option.value);
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold transition hover:bg-[var(--accent)]/10 ${
                  active ? "text-[var(--accent)]" : "text-[var(--text)]"
                }`}
              >
                <span>{option.label}</span>
                {active ? <span aria-hidden="true">✓</span> : null}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Playback-speed popover: preset snap points plus a continuous range that
 * moves in 0.05 steps, with matching −/+ buttons beside the value.
 */
function SpeedControl({
  rate,
  onChange,
  onOpenChange,
}: {
  rate: number;
  onChange: (next: number) => void;
  onOpenChange?: (open: boolean) => void;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const onOpenChangeRef = useRef(onOpenChange);

  useEffect(() => {
    onOpenChangeRef.current = onOpenChange;
  });

  useEffect(() => {
    onOpenChangeRef.current?.(open);
  }, [open]);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onDocDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDocDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        aria-label="Playback speed"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className={`${controlButton} w-auto px-2 text-xs font-bold`}
      >
        {rate}×
      </button>
      {open ? (
        <div
          role="dialog"
          aria-label="Playback speed"
          className="absolute right-0 bottom-full z-30 mb-2 w-64 rounded-xl border border-[var(--line)] bg-[var(--bg)] p-3 shadow-2xl shadow-black/40"
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              aria-label="Slower"
              onClick={() => onChange(clampRate(rate - RATE_STEP))}
              className="grid size-7 place-items-center rounded-lg border border-[var(--line)] text-sm font-bold text-[var(--text)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              −
            </button>
            <span className="text-sm font-extrabold tabular-nums text-[var(--text)]">
              {rate}×
            </span>
            <button
              type="button"
              aria-label="Faster"
              onClick={() => onChange(clampRate(rate + RATE_STEP))}
              className="grid size-7 place-items-center rounded-lg border border-[var(--line)] text-sm font-bold text-[var(--text)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              +
            </button>
          </div>
          <input
            type="range"
            aria-label="Playback speed range"
            min={RATE_MIN}
            max={RATE_MAX}
            step={RATE_STEP}
            value={rate}
            onChange={(event) => onChange(clampRate(Number(event.target.value)))}
            className="mt-3 h-4 w-full cursor-pointer accent-[var(--accent)]"
          />
          <div className="mt-1 flex justify-between text-[10px] text-[var(--muted)]">
            <span>{RATE_MIN}×</span>
            <span>{RATE_MAX}×</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {PLAYBACK_RATES.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => onChange(clampRate(value))}
                className={`rounded-md px-2 py-1 text-[11px] font-bold transition ${
                  rate === value
                    ? "bg-[var(--accent)] text-[var(--on-accent)]"
                    : "bg-[var(--accent)]/10 text-[var(--text)] hover:bg-[var(--accent)]/20"
                }`}
              >
                {value}×
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* ----------------------------------------------------------------- player */

/**
 * Themed HLS video player with fully custom controls.
 *
 * The <video> element carries no `controls` attribute: play/pause, seek,
 * volume, speed, quality, picture-in-picture and fullscreen are all drawn by
 * this component from the app theme tokens (--accent, --line, --bg). SeaweedFS
 * URLs are plain http(s) so <video> src is fine — no next/image involved (see
 * AGENTS.md media notes).
 *
 * `createEngine` is a composition seam: callers keep the default hls.js engine,
 * while tests (or a future source type) can inject another implementation.
 */
export function HlsPlayer({
  src,
  title,
  poster,
  mode = "normal",
  onToggleMode,
  onProgress,
  onReady,
  createEngine = createHlsEngine,
}: {
  src: string;
  title?: string;
  /** Shown before playback; pass only when the lesson really has one. */
  poster?: string | null;
  /** Current video size mode, mirrored by the mode button when it is shown. */
  mode?: HlsPlayerMode;
  /** When set, the control bar draws the normal/theater toggle. */
  onToggleMode?: () => void;
  /** Reports playback position and duration as the video plays. */
  onProgress?: (currentTime: number, duration: number) => void;
  /** Receives a seek handle (and `null` on unmount); keep it stable. */
  onReady?: (handle: HlsPlayerHandle | null) => void;
  createEngine?: HlsEngineFactory;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const engineRef = useRef<HlsEngine | null>(null);

  const [levels, setLevels] = useState<readonly HlsLevel[]>([]);
  const [selectedLevel, setSelectedLevel] = useState<number>(AUTO_LEVEL);

  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const prefsApplied = useRef(false);
  const [rate, setRate] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);
  const [pipSupported, setPipSupported] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [openMenus, setOpenMenus] = useState(0);

  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdControls = useRef(false);

  useEffect(() => {
    holdControls.current = openMenus > 0;
  }, [openMenus]);

  const scheduleHide = useCallback(() => {
    if (hideTimer.current) {
      clearTimeout(hideTimer.current);
    }
    hideTimer.current = setTimeout(() => {
      const video = videoRef.current;
      if (holdControls.current || !video || video.paused) {
        return;
      }
      setControlsVisible(false);
    }, HIDE_DELAY_MS);
  }, []);

  const wake = useCallback(() => {
    setControlsVisible(true);
    scheduleHide();
  }, [scheduleHide]);

  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      setPipSupported(typeof video.requestPictureInPicture === "function");
    }
  }, []);

  /* ------------------------------------------------------ source + engine */

  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    engineRef.current = null;
    setLevels([]);
    setSelectedLevel(AUTO_LEVEL);
    setCurrentTime(0);
    setDuration(0);
    setBuffered(0);

    if (!isHlsSource(src) || shouldPlayNatively(video)) {
      video.src = src;
      return;
    }
    const engine = createEngine();
    engineRef.current = engine;
    engine.on?.(Hls.Events.MANIFEST_PARSED, () => {
      const ladder = engine.levels ? [...engine.levels] : [];
      setLevels(ladder);
      // Re-apply the saved rendition (matched by height, not by index, so a
      // changed ladder does not silently jump to another quality).
      const wanted = readPlayerPrefs().quality;
      const match = wanted
        ? ladder.findIndex((level) => level.height === wanted)
        : -1;
      if (match >= 0) {
        engine.currentLevel = match;
        setSelectedLevel(match);
      }
    });
    engine.attachMedia(video);
    engine.loadSource(src);
    return () => {
      engineRef.current = null;
      engine.destroy();
    };
  }, [src, createEngine]);

  /* --------------------------------------------------------- media events */

  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }

    const syncTime = () => {
      setCurrentTime(video.currentTime);
      if (Number.isFinite(video.duration)) {
        onProgress?.(video.currentTime, video.duration);
      }
    };
    const syncDuration = () => {
      if (Number.isFinite(video.duration)) {
        setDuration(video.duration);
        onProgress?.(video.currentTime, video.duration);
      }
    };
    const syncVolume = () => {
      setVolume(video.volume);
      setMuted(video.muted);
    };
    const syncProgress = () => {
      let end = 0;
      for (let index = 0; index < video.buffered.length; index += 1) {
        end = Math.max(end, video.buffered.end(index));
      }
      setBuffered(end);
    };
    const onPlay = () => {
      setPlaying(true);
      scheduleHide();
    };
    const onPause = () => {
      setPlaying(false);
      setWaiting(false);
      setControlsVisible(true);
    };
    const onWaiting = () => setWaiting(true);
    const onPlaying = () => setWaiting(false);
    const onRate = () => setRate(video.playbackRate);

    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("timeupdate", syncTime);
    video.addEventListener("durationchange", syncDuration);
    video.addEventListener("loadedmetadata", syncDuration);
    video.addEventListener("volumechange", syncVolume);
    video.addEventListener("progress", syncProgress);
    video.addEventListener("waiting", onWaiting);
    video.addEventListener("playing", onPlaying);
    video.addEventListener("seeked", syncProgress);
    video.addEventListener("ratechange", onRate);

    // Restore the viewer's saved sound once per mount. Assigning the element
    // (instead of setting state synchronously inside this effect) lets the
    // existing `volumechange` listener update the slider.
    if (!prefsApplied.current) {
      prefsApplied.current = true;
      const prefs = readPlayerPrefs();
      video.volume = prefs.volume;
      video.muted = prefs.muted;
    }

    return () => {
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("timeupdate", syncTime);
      video.removeEventListener("durationchange", syncDuration);
      video.removeEventListener("loadedmetadata", syncDuration);
      video.removeEventListener("volumechange", syncVolume);
      video.removeEventListener("progress", syncProgress);
      video.removeEventListener("waiting", onWaiting);
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("seeked", syncProgress);
      video.removeEventListener("ratechange", onRate);
    };
  }, [scheduleHide, onProgress]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  useEffect(() => {
    return () => {
      if (hideTimer.current) {
        clearTimeout(hideTimer.current);
      }
    };
  }, []);

  /* ------------------------------------------------------------ behaviour */

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    if (video.paused) {
      const started = video.play();
      if (started && typeof started.catch === "function") {
        started.catch(() => setPlaying(false));
      }
    } else {
      video.pause();
    }
    wake();
  }, [wake]);

  const seekBy = useCallback((delta: number) => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    const limit = Number.isFinite(video.duration) ? video.duration : video.currentTime + delta;
    video.currentTime = Math.min(Math.max(video.currentTime + delta, 0), limit);
    setCurrentTime(video.currentTime);
    wake();
  }, [wake]);

  const seekTo = useCallback((time: number) => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    video.currentTime = time;
    setCurrentTime(time);
  }, []);

  // Hand the page a stable way to jump the video (note timestamps).
  useEffect(() => {
    onReady?.({ seekTo });
    return () => onReady?.(null);
  }, [onReady, seekTo]);

  const changeVolume = useCallback((next: number) => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    video.volume = next;
    video.muted = next === 0;
    setVolume(next);
    setMuted(next === 0);
    writePlayerPrefs({ volume: next, muted: next === 0 });
  }, []);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    video.muted = !video.muted;
    if (!video.muted && video.volume === 0) {
      video.volume = 0.5;
      setVolume(0.5);
    }
    setMuted(video.muted);
    writePlayerPrefs({ muted: video.muted, volume: video.volume });
    wake();
  }, [wake]);

  const chooseLevel = useCallback((level: number) => {
    const engine = engineRef.current;
    setSelectedLevel(level);
    if (engine) {
      engine.currentLevel = level;
    }
    const height = level === AUTO_LEVEL ? null : (levels[level]?.height ?? null);
    writePlayerPrefs({ quality: height });
  }, [levels]);

  const chooseRate = useCallback((next: number) => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    const bounded = clampRate(next);
    video.playbackRate = bounded;
    setRate(bounded);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const container = containerRef.current;
    if (!container) {
      return;
    }
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        return;
      }
      if (container.requestFullscreen) {
        await container.requestFullscreen();
        return;
      }
      // iPhone Safari has no element fullscreen; the video element is the only
      // player it can expand. Every other browser draws the themed container.
      const video = videoRef.current as
        | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
        | null;
      video?.webkitEnterFullscreen?.();
    } catch {
      /* the browser refused (permissions, iOS video element) — ignore */
    }
  }, []);

  const togglePip = useCallback(async () => {
    const video = videoRef.current;
    if (!video || typeof video.requestPictureInPicture !== "function") {
      return;
    }
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      /* ignore */
    }
  }, []);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) {
      return;
    }
    switch (event.key) {
      case " ":
      case "k":
        event.preventDefault();
        togglePlay();
        break;
      case "ArrowRight":
        event.preventDefault();
        seekBy(5);
        break;
      case "ArrowLeft":
        event.preventDefault();
        seekBy(-5);
        break;
      case "ArrowUp":
        event.preventDefault();
        changeVolume(Math.min(1, (videoRef.current?.volume ?? 1) + 0.1));
        wake();
        break;
      case "ArrowDown":
        event.preventDefault();
        changeVolume(Math.max(0, (videoRef.current?.volume ?? 1) - 0.1));
        wake();
        break;
      case "m":
        toggleMute();
        break;
      case "f":
        void toggleFullscreen();
        break;
      default:
        return;
    }
  };

  const options = qualityOptions(levels);
  const qualityValue =
    selectedLevel === AUTO_LEVEL
      ? "Auto"
      : options.find((option) => option.level === selectedLevel)?.label ?? "Auto";
  const activeVolume = muted ? 0 : volume;
  const playedPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const bufferedPercent = duration > 0 ? Math.min(100, (buffered / duration) * 100) : 0;

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="group"
      aria-label={title ? `${title} player` : "Video player"}
      onKeyDown={onKeyDown}
      onPointerMove={wake}
      onPointerLeave={() => {
        if (playing && openMenus === 0) {
          setControlsVisible(false);
        }
      }}
      onPointerDown={(event) => {
        event.currentTarget.focus({ preventScroll: true });
        wake();
      }}
      className="group relative aspect-video w-full overflow-hidden rounded-xl bg-black text-white outline-none select-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] [&:fullscreen]:aspect-auto [&:fullscreen]:rounded-none"
    >
      <video
        ref={videoRef}
        playsInline
        poster={poster ?? undefined}
        aria-label={title}
        onClick={togglePlay}
        onDoubleClick={() => void toggleFullscreen()}
        className="size-full cursor-pointer object-contain"
      />

      {/* Buffering spinner */}
      {waiting && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <span
            className="size-10 animate-spin rounded-full border-2 border-white/25 border-t-[var(--accent)]"
            aria-hidden="true"
          />
        </div>
      )}

      {/* Big play button when paused */}
      {!playing && !waiting && (
        <button
          type="button"
          aria-label="Play video"
          onClick={togglePlay}
          className="absolute inset-0 grid place-items-center focus:outline-none"
        >
          <span className="grid size-16 place-items-center rounded-full bg-gradient-to-br from-[var(--accent)] to-[var(--accent-2)] text-[var(--on-accent)] shadow-xl shadow-black/50 transition group-hover:scale-105">
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-7 translate-x-0.5">
              <path d="M8 5.14v13.72a1 1 0 0 0 1.54.84l10.3-6.86a1 1 0 0 0 0-1.68L9.54 4.3A1 1 0 0 0 8 5.14Z" />
            </svg>
          </span>
        </button>
      )}

      {/* Title strip */}
      {title ? (
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 z-10 bg-gradient-to-b from-black/80 to-transparent px-4 pt-3 pb-8 transition-opacity duration-300 ${
            controlsVisible ? "opacity-100" : "opacity-0"
          }`}
        >
          <p className="truncate text-sm font-semibold">{title}</p>
        </div>
      ) : null}

      {/* Control bar */}
      <div
        className={`absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-3 pt-10 pb-2 transition-opacity duration-300 ${
          controlsVisible ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        {/* Seek bar */}
        <div className="relative flex h-4 items-center">
          <div className="pointer-events-none absolute inset-x-0 h-1 overflow-hidden rounded-full bg-white/25">
            <div
              className="absolute inset-y-0 left-0 bg-white/35"
              style={{ width: `${bufferedPercent}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)]"
              style={{ width: `${playedPercent}%` }}
            />
          </div>
          <input
            type="range"
            aria-label="Seek"
            min={0}
            max={duration || 0}
            step={0.1}
            value={Math.min(currentTime, duration || 0)}
            onChange={(event) => seekTo(Number(event.target.value))}
            onPointerDown={wake}
            className="relative z-10 h-4 w-full cursor-pointer appearance-none bg-transparent [&::-moz-range-thumb]:size-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-white [&::-webkit-slider-runnable-track]:h-4 [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow"
          />
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label={playing ? "Pause" : "Play"}
            onClick={togglePlay}
            className={controlButton}
          >
            {playing ? <PauseIcon /> : <PlayIcon />}
          </button>
          <button
            type="button"
            aria-label="Back 10 seconds"
            onClick={() => seekBy(-10)}
            className={`${controlButton} hidden sm:grid`}
          >
            <BackIcon />
          </button>
          <button
            type="button"
            aria-label="Forward 10 seconds"
            onClick={() => seekBy(10)}
            className={`${controlButton} hidden sm:grid`}
          >
            <ForwardIcon />
          </button>

          <div className="group/volume flex items-center">
            <button
              type="button"
              aria-label={muted || volume === 0 ? "Unmute" : "Mute"}
              onClick={toggleMute}
              className={controlButton}
            >
              {muted || volume === 0 ? <MutedIcon /> : <VolumeIcon />}
            </button>
            <div className="relative flex h-4 w-0 items-center overflow-hidden transition-all duration-200 group-focus-within/volume:w-20 group-hover/volume:w-20">
              {/* Filled track: the accent gradient shows how loud the sound is. */}
              <div className="pointer-events-none absolute inset-x-1 h-1 rounded-full bg-white/25">
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[var(--accent)] to-[var(--accent-2)]"
                  style={{ width: `${activeVolume * 100}%` }}
                />
              </div>
              <input
                type="range"
                aria-label="Volume"
                min={0}
                max={1}
                step={0.05}
                value={activeVolume}
                onChange={(event) => changeVolume(Number(event.target.value))}
                className="relative z-10 h-4 w-full cursor-pointer appearance-none bg-transparent px-1 [&::-moz-range-thumb]:size-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-[var(--accent)] [&::-webkit-slider-runnable-track]:h-4 [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:size-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-[var(--accent)] [&::-webkit-slider-thumb]:shadow"
              />
            </div>
          </div>

          <span className="ml-1 text-xs font-semibold tabular-nums text-white/85">
            {formatTime(currentTime)}
            <span className="text-white/50"> / {formatTime(duration)}</span>
          </span>

          <div className="ml-auto flex items-center gap-1">
            <SpeedControl
              rate={rate}
              onChange={chooseRate}
              onOpenChange={(open) =>
                setOpenMenus((count) => Math.max(0, count + (open ? 1 : -1)))
              }
            />
            {options.length > 1 && (
              <ControlMenu
                label="Video quality"
                value={qualityValue}
                options={[
                  { value: String(AUTO_LEVEL), label: "Auto" },
                  ...options.map((option) => ({
                    value: String(option.level),
                    label: option.label,
                  })),
                ]}
                onSelect={(value) => chooseLevel(Number(value))}
                onOpenChange={(open) => setOpenMenus((count) => Math.max(0, count + (open ? 1 : -1)))}
              />
            )}
            {onToggleMode ? (
              <button
                type="button"
                aria-label={
                  mode === "theater" ? "Normal video size" : "Theater video size"
                }
                title={
                  mode === "theater"
                    ? "Use the normal video size"
                    : "Make the video full width"
                }
                onClick={onToggleMode}
                className={`${controlButton} hidden sm:grid`}
              >
                {mode === "theater" ? <NormalIcon /> : <TheaterIcon />}
              </button>
            ) : null}
            {pipSupported && (
              <button
                type="button"
                aria-label="Picture in picture"
                onClick={() => void togglePip()}
                className={`${controlButton} hidden sm:grid`}
              >
                <PiPIcon />
              </button>
            )}
            <button
              type="button"
              aria-label={fullscreen ? "Exit full screen" : "Full screen"}
              onClick={() => void toggleFullscreen()}
              className={controlButton}
            >
              {fullscreen ? <ShrinkIcon /> : <ExpandIcon />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
