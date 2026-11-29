"use client";

import { useEffect, useRef } from "react";
import Hls from "hls.js";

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
}

export type HlsEngineFactory = () => HlsEngine;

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
 * Themed HLS video player. SeaweedFS URLs are plain http(s) so <video> src is
 * fine — no next/image involved (see AGENTS.md media notes).
 *
 * `createEngine` is a composition seam: callers keep the default hls.js engine,
 * while tests (or a future source type) can inject another implementation.
 */
export function HlsPlayer({
  src,
  title,
  createEngine = createHlsEngine,
}: {
  src: string;
  title?: string;
  createEngine?: HlsEngineFactory;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    if (playsHlsNatively(video)) {
      video.src = src;
      return;
    }
    const engine = createEngine();
    engine.attachMedia(video);
    engine.loadSource(src);
    return () => {
      engine.destroy();
    };
  }, [src, createEngine]);

  return (
    <video
      ref={videoRef}
      controls
      playsInline
      aria-label={title}
      className="aspect-video w-full rounded-xl bg-black"
    />
  );
}
