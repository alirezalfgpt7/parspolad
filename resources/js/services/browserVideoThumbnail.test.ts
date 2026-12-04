import { afterEach, describe, expect, it, vi } from 'vitest';
import { createVideoPosterInBrowser } from './browserVideoThumbnail.ts';

const mocks = vi.hoisted(() => ({
  ffmpegConstructor: vi.fn(),
}));

vi.mock('@ffmpeg/ffmpeg', () => ({
  FFmpeg: mocks.ffmpegConstructor,
}));

describe('browser video poster generation', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('uses native video decoding before loading FFmpeg', async () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:poster-source');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(function (this: HTMLMediaElement) {
      this.dispatchEvent(new Event('loadeddata'));
    });
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => undefined);
    vi.spyOn(HTMLVideoElement.prototype, 'videoWidth', 'get').mockReturnValue(320);
    vi.spyOn(HTMLVideoElement.prototype, 'videoHeight', 'get').mockReturnValue(180);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((callback) => {
      callback(new Blob(['poster'], { type: 'image/jpeg' }));
    });

    const poster = await createVideoPosterInBrowser(
      new File(['video'], 'sample.mp4', { type: 'video/mp4' }),
      vi.fn(),
    );

    expect(poster.type).toBe('image/jpeg');
    expect(poster.name).toBe('poster.jpg');
    expect(mocks.ffmpegConstructor).not.toHaveBeenCalled();
  });
});
