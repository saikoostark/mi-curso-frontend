import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AUTO_LEVEL, HlsPlayer, type HlsEngine, type HlsLevel } from './hls-player';

function fakeEngine() {
  const engine: HlsEngine = {
    loadSource: vi.fn(),
    attachMedia: vi.fn(),
    destroy: vi.fn(),
  };
  return engine;
}

/** Fake engine that exposes the ladder and can fire hls.js events. */
function emittingEngine(levels: HlsLevel[]) {
  const listeners = new Map<string, Array<() => void>>();
  const engine: HlsEngine = {
    loadSource: vi.fn(),
    attachMedia: vi.fn(),
    destroy: vi.fn(),
    levels,
    currentLevel: AUTO_LEVEL,
    on: (event, listener) => {
      listeners.set(event, [...(listeners.get(event) ?? []), listener]);
    },
  };
  const emit = (event: string) => {
    (listeners.get(event) ?? []).forEach((listener) => listener());
  };
  return { engine, emit };
}

/** Gives the window a MediaSource, as every Chromium/Firefox has. */
function withMediaSource(run: () => void) {
  const original = Object.getOwnPropertyDescriptor(window, 'MediaSource');
  Object.defineProperty(window, 'MediaSource', {
    value: function MediaSource() {},
    configurable: true,
    writable: true,
  });
  try {
    run();
  } finally {
    if (original) {
      Object.defineProperty(window, 'MediaSource', original);
    } else {
      delete (window as unknown as Record<string, unknown>).MediaSource;
    }
  }
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('HlsPlayer', () => {
  it('uses the native player when the browser supports HLS', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('probably');
    const createEngine = vi.fn();

    render(
      <HlsPlayer
        src="https://cdn.example/lesson.m3u8"
        title="Lesson 1"
        createEngine={createEngine}
      />,
    );

    const video = screen.getByLabelText('Lesson 1') as HTMLVideoElement;
    expect(video.src).toBe('https://cdn.example/lesson.m3u8');
    expect(createEngine).not.toHaveBeenCalled();
  });

  it('uses the engine when Media Source Extensions exist, even if canPlayType claims HLS', () => {
    withMediaSource(() => {
      vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('maybe');
      const engine = fakeEngine();
      const createEngine = vi.fn(() => engine);

      render(
        <HlsPlayer
          src="https://cdn.example/lesson/master.m3u8"
          title="Lesson 1"
          createEngine={createEngine}
        />,
      );

      expect(createEngine).toHaveBeenCalledOnce();
      expect(engine.loadSource).toHaveBeenCalledWith(
        'https://cdn.example/lesson/master.m3u8',
      );
    });
  });

  it('hands the source and element to the injected engine when HLS is unsupported', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('');
    const engine = fakeEngine();
    const createEngine = vi.fn(() => engine);

    render(
      <HlsPlayer
        src="https://cdn.example/lesson.m3u8"
        title="Lesson 1"
        createEngine={createEngine}
      />,
    );

    const video = screen.getByLabelText('Lesson 1');
    expect(createEngine).toHaveBeenCalledOnce();
    expect(engine.attachMedia).toHaveBeenCalledWith(video);
    expect(engine.loadSource).toHaveBeenCalledWith(
      'https://cdn.example/lesson.m3u8',
    );
  });

  it('plays a non-HLS file (mp4) with the native element instead of hls.js', () => {
    withMediaSource(() => {
      vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('maybe');
      const createEngine = vi.fn();

      render(
        <HlsPlayer
          src="https://cdn.example/lesson.mp4"
          title="Lesson 1"
          createEngine={createEngine}
        />,
      );

      const video = screen.getByLabelText('Lesson 1') as HTMLVideoElement;
      expect(video.src).toBe('https://cdn.example/lesson.mp4');
      expect(createEngine).not.toHaveBeenCalled();
    });
  });

  it('draws its own controls instead of the native video controls', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('');
    const play = vi
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockResolvedValue(undefined);

    render(<HlsPlayer src="/v/master.m3u8" createEngine={() => fakeEngine()} />);

    expect(document.querySelector('video')?.controls).toBe(false);

    fireEvent.click(screen.getByLabelText('Play'));
    expect(play).toHaveBeenCalledOnce();

    expect(screen.getByLabelText('Seek')).toBeTruthy();
    expect(screen.getByLabelText('Volume')).toBeTruthy();
    expect(screen.getByLabelText('Full screen')).toBeTruthy();
  });

  it('enters fullscreen on the player container', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('');
    const requestFullscreen = vi.fn(() => Promise.resolve());
    const original = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      'requestFullscreen',
    );
    Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', {
      value: requestFullscreen,
      configurable: true,
      writable: true,
    });

    try {
      render(<HlsPlayer src="/v.m3u8" createEngine={() => fakeEngine()} />);
      fireEvent.click(screen.getByLabelText('Full screen'));
      expect(requestFullscreen).toHaveBeenCalledOnce();
      expect(requestFullscreen.mock.instances[0]).toBe(
        screen.getByLabelText('Video player'),
      );
    } finally {
      if (original) {
        Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', original);
      } else {
        delete (HTMLElement.prototype as unknown as Record<string, unknown>)
          .requestFullscreen;
      }
    }
  });

  it('lists the rendition ladder in a themed menu and switches level', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('');
    const { engine, emit } = emittingEngine([
      { height: 720, bitrate: 2500000 },
      { height: 480, bitrate: 1200000 },
      { height: 144, bitrate: 200000 },
    ]);

    render(<HlsPlayer src="/v/master.m3u8" createEngine={() => engine} />);
    expect(screen.queryByLabelText('Video quality')).toBeNull();

    act(() => emit('hlsManifestParsed'));

    const trigger = screen.getByLabelText('Video quality');
    expect(trigger.textContent).toBe('Auto');

    fireEvent.click(trigger);
    expect(
      screen.getAllByRole('menuitemradio').map((item) => item.textContent),
    ).toEqual(['Auto✓', '720p', '480p', '144p']);

    fireEvent.click(screen.getByRole('menuitemradio', { name: '720p' }));
    expect(engine.currentLevel).toBe(0);
    expect(trigger.textContent).toBe('720p');

    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('menuitemradio', { name: /Auto/ }));
    expect(engine.currentLevel).toBe(AUTO_LEVEL);
    expect(trigger.textContent).toBe('Auto');
  });

  it('hides the quality menu when the ladder has a single rendition', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('');
    const { engine, emit } = emittingEngine([{ height: 360 }]);

    render(<HlsPlayer src="/v/master.m3u8" createEngine={() => engine} />);
    act(() => emit('hlsManifestParsed'));

    expect(screen.queryByLabelText('Video quality')).toBeNull();
  });

  it('seeks when the seek bar changes', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('');

    render(<HlsPlayer src="/v.m3u8" createEngine={() => fakeEngine()} />);
    const element = document.querySelector('video') as HTMLVideoElement;

    Object.defineProperty(element, 'duration', { value: 100, configurable: true });
    fireEvent.loadedMetadata(element);
    fireEvent.change(screen.getByLabelText('Seek'), { target: { value: '42' } });

    expect(element.currentTime).toBe(42);
  });

  it('destroys the engine on unmount', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('');
    const engine = fakeEngine();

    const { unmount } = render(
      <HlsPlayer src="/a.m3u8" createEngine={() => engine} />,
    );
    unmount();

    expect(engine.destroy).toHaveBeenCalledOnce();
  });

  it('tears down the old engine and starts a new one when the source changes', () => {
    vi.spyOn(HTMLMediaElement.prototype, 'canPlayType').mockReturnValue('');
    const first = fakeEngine();
    const second = fakeEngine();
    const engines = [first, second];
    const createEngine = vi.fn(() => engines.shift() ?? fakeEngine());

    const { rerender } = render(
      <HlsPlayer src="/one.m3u8" createEngine={createEngine} />,
    );
    rerender(<HlsPlayer src="/two.m3u8" createEngine={createEngine} />);

    expect(first.destroy).toHaveBeenCalledOnce();
    expect(first.loadSource).toHaveBeenCalledWith('/one.m3u8');
    expect(second.loadSource).toHaveBeenCalledWith('/two.m3u8');
  });
});
