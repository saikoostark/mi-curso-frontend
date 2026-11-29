import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HlsPlayer, type HlsEngine } from './hls-player';

function fakeEngine() {
  const engine: HlsEngine = {
    loadSource: vi.fn(),
    attachMedia: vi.fn(),
    destroy: vi.fn(),
  };
  return engine;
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
