'use client';

import { useEffect, useRef } from 'react';
import Hls from 'hls.js';

/**
 * Plays an HLS stream. Uses native HLS on Safari; hls.js elsewhere (Chrome,
 * Firefox). The source is a public SeaweedFS URL, fetched cross-origin with
 * CORS already enabled on the file server.
 */
export function VideoPlayer({ src }: { src: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = src;
      return;
    }

    if (Hls.isSupported()) {
      const hls = new Hls();
      hls.loadSource(src);
      hls.attachMedia(video);
      return () => hls.destroy();
    }

    video.src = src;
  }, [src]);

  return (
    <video
      ref={videoRef}
      controls
      playsInline
      className="aspect-video w-full rounded-lg bg-black"
    />
  );
}
