import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useAppStore } from '../../store/useAppStore.ts';
import type { Slide } from '../../types/index.ts';
import { HeroSlider } from './HeroSlider.tsx';
import { DEFAULT_SLIDE_TRANSITION_DURATION_MS } from '../../utils/brandingDefaults.ts';

vi.mock('../../services/api.ts', () => ({
  mediaUrl: (path: string) => (
    path.startsWith('/storage/') || path.startsWith('/api/v1/')
      ? `https://api.example.test${path}`
      : path
  ),
}));

const videoSlide: Slide = {
  id: 2,
  slider_id: 1,
  title_fa: 'اسلاید ویدیویی',
  title_en: 'Video slide',
  subtitle_fa: '',
  subtitle_en: '',
  cta_text_fa: '',
  cta_text_en: '',
  cta_link: '',
  media_type: 'video',
  desktop_media: '/storage/videos/desktop.mp4',
  mobile_media: '/storage/hero/mobile-poster.jpg',
  mobile_media_type: 'image',
  media_fit: 'cover',
  media_position: 'center',
  mobile_media_fit: 'cover',
  mobile_media_position: 'center',
  text_position: 'center',
  text_color: '#FFFFFF',
  subtitle_color: null,
  text_border_enabled: false,
  text_border_color: '#FFFFFF',
  text_border_width: 1,
  button_color: '#B91C1C',
  button_text_color: null,
  overlay_gradient: '',
  duration_ms: 6000,
  transition_duration_ms: DEFAULT_SLIDE_TRANSITION_DURATION_MS,
  effect: 'fade',
  text_animation: 'fade-up',
  particles_enabled: false,
  particles_position: 'over',
  sort_order: 1,
  is_active: true,
};

describe('HeroSlider responsive media', () => {
  beforeEach(() => {
    useAppStore.setState({ language: 'fa' });
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
  });

  it('automatically plays the desktop video without using the mobile image', () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
    const { container } = render(
      <MemoryRouter>
        <HeroSlider slides={[videoSlide]} />
      </MemoryRouter>,
    );

    const video = container.querySelector('video');
    expect(video?.getAttribute('src')).toBe('https://api.example.test/storage/videos/desktop.mp4');
    expect(video?.hasAttribute('autoplay')).toBe(true);
    expect(video?.style.objectFit).toBe('cover');
    expect(video?.style.objectPosition).toBe('center center');
    expect(video?.hasAttribute('poster')).toBe(false);
    expect(container.querySelector('img')).toBeNull();
    expect(screen.queryByRole('button', { name: /پخش ویدئو/ })).toBeNull();
  });

  it('autoplays MP4 media even when the stored media type is stale', () => {
    const mp4Slide: Slide = {
      ...videoSlide,
      media_type: 'image',
      desktop_media: '/storage/hero/campaign.mp4',
      mobile_media: '',
    };
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });

    const { container } = render(
      <MemoryRouter>
        <HeroSlider slides={[mp4Slide]} />
      </MemoryRouter>,
    );

    const video = container.querySelector('video');
    expect(video?.getAttribute('src')).toBe('https://api.example.test/storage/hero/campaign.mp4');
    expect(video?.hasAttribute('autoplay')).toBe(true);
    expect(video?.muted).toBe(true);
    expect(video?.hasAttribute('loop')).toBe(true);
  });

  it('plays non-looping video once and holds its final frame until slide duration ends', () => {
    vi.useFakeTimers();
    const nextSlide: Slide = {
      ...videoSlide,
      id: 3,
      media_type: 'image',
      desktop_media: '/storage/hero/next.jpg',
      mobile_media: '',
      sort_order: 2,
      duration_ms: 3000,
    };
    const nonLoopingSlide = { ...videoSlide, media_loop: false, duration_ms: 3000 };
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });

    try {
      const { container } = render(
        <MemoryRouter>
          <HeroSlider slides={[nonLoopingSlide, nextSlide]} pauseOnHover={false} />
        </MemoryRouter>,
      );
      const video = container.querySelector('video');
      expect(video?.loop).toBe(false);

      if (video) fireEvent.ended(video);
      expect(container.querySelectorAll('.effect-hero-slide')[0]?.getAttribute('data-active')).toBe('true');

      act(() => vi.advanceTimersByTime(3000));
      expect(container.querySelectorAll('.effect-hero-slide')[1]?.getAttribute('data-active')).toBe('true');
    } finally {
      vi.useRealTimers();
    }
  });

  it('places the star effect behind the media when configured', () => {
    const imageSlide: Slide = {
      ...videoSlide,
      media_type: 'image',
      desktop_media: '/storage/hero/stars.webp',
      mobile_media: '',
      particles_enabled: true,
      particles_position: 'under',
    };
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
    const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

    const { container } = render(
      <MemoryRouter>
        <HeroSlider slides={[imageSlide]} />
      </MemoryRouter>,
    );

    expect(container.querySelector('.effect-hero-media')?.className).toContain('z-0');
    expect(container.querySelector('canvas')?.className).toContain('z-[-1]');
    getContext.mockRestore();
  });

  it('does not apply the overlay veil when the star effect is disabled', () => {
    const imageSlide: Slide = {
      ...videoSlide,
      media_type: 'image',
      desktop_media: '/storage/hero/clear.jpg',
      mobile_media: '',
      particles_enabled: false,
      overlay_gradient: 'linear-gradient(90deg, rgba(10,15,28,0.5), transparent)',
    };

    const { container } = render(
      <MemoryRouter>
        <HeroSlider slides={[imageSlide]} />
      </MemoryRouter>,
    );

    const overlay = container.querySelector('.effect-hero-slide > .absolute.inset-0.z-10');
    expect(overlay?.getAttribute('style')).toBeNull();
  });

  it('uses the configured text border, subtitle color, and CTA colors', () => {
    const customizedSlide: Slide = {
      ...videoSlide,
      media_type: 'image',
      desktop_media: '/storage/hero/custom.jpg',
      mobile_media: '',
      cta_text_fa: 'جزئیات',
      subtitle_fa: 'زیرعنوان رنگی',
      subtitle_color: '#123456',
      text_border_enabled: true,
      text_border_color: '#00FFAA',
      text_border_width: 4,
      button_color: '#654321',
      button_text_color: '#ABCDEF',
    };

    const { container } = render(
      <MemoryRouter>
        <HeroSlider slides={[customizedSlide]} />
      </MemoryRouter>,
    );

    const heading = container.querySelector('.effect-hero-title') as HTMLElement;
    const textBox = container.querySelector('.effect-hero-copy') as HTMLElement;
    const subtitle = screen.getByText('زیرعنوان رنگی') as HTMLElement;
    const cta = screen.getByRole('link', { name: /جزئیات/ }) as HTMLAnchorElement;
    expect(heading.style.webkitTextStroke).toBe('4px rgb(0, 255, 170)');
    expect(textBox.style.borderWidth).toBe('');
    expect(subtitle.style.color).toBe('rgb(18, 52, 86)');
    expect(cta.style.backgroundColor).toBe('rgb(101, 67, 33)');
    expect(cta.style.color).toBe('rgb(171, 205, 239)');
  });

  it('continues cycling when the configured slider does not pause on hover', () => {
    vi.useFakeTimers();
    const nextSlide: Slide = {
      ...videoSlide,
      id: 3,
      media_type: 'image',
      desktop_media: '/storage/hero/next.jpg',
      mobile_media: '',
      sort_order: 2,
      duration_ms: 3000,
    };
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });

    try {
      const { container } = render(
        <MemoryRouter>
          <HeroSlider slides={[{ ...videoSlide, duration_ms: 3000 }, nextSlide]} pauseOnHover={false} />
        </MemoryRouter>,
      );

      fireEvent.pointerEnter(container.querySelector('section') as HTMLElement);
      act(() => vi.advanceTimersByTime(3000));

      expect(container.querySelectorAll('.effect-hero-slide')[0]?.getAttribute('data-active')).toBe('false');
      expect(container.querySelectorAll('.effect-hero-slide')[1]?.getAttribute('data-active')).toBe('true');
    } finally {
      vi.useRealTimers();
    }
  });

  it('starts an MP4 video when its inactive slide becomes active', () => {
    vi.useFakeTimers();
    const playSpy = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    playSpy.mockClear();
    const mp4Slide: Slide = {
      ...videoSlide,
      id: 3,
      media_type: 'image',
      desktop_media: '/storage/hero/second.mp4',
      mobile_media: '',
      sort_order: 2,
      duration_ms: 3000,
    };
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });

    try {
      const { container } = render(
        <MemoryRouter>
          <HeroSlider slides={[{ ...videoSlide, duration_ms: 3000 }, mp4Slide]} pauseOnHover={false} />
        </MemoryRouter>,
      );
      const videos = container.querySelectorAll('video');
      expect(videos[1]?.autoplay).toBe(false);

      act(() => vi.advanceTimersByTime(3000));

      expect(videos[1]?.autoplay).toBe(true);
      expect(playSpy).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('recognizes extensionless API video previews marked with #video', () => {
    const libraryVideoSlide: Slide = {
      ...videoSlide,
      desktop_media: '/api/v1/media/42/preview#video',
    };
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });

    const { container } = render(
      <MemoryRouter>
        <HeroSlider slides={[libraryVideoSlide]} />
      </MemoryRouter>,
    );

    expect(container.querySelector('video')?.getAttribute('src'))
      .toBe('https://api.example.test/api/v1/media/42/preview#video');
    expect(container.querySelector('video')?.hasAttribute('poster')).toBe(false);
    expect(container.querySelector('img')).toBeNull();
  });

  it('does not use an unrelated site or mobile image as a desktop video poster', () => {
    const secondVideoSlide: Slide = {
      ...videoSlide,
      id: 3,
      desktop_media: '/storage/videos/second.mp4',
      mobile_media: '/storage/hero/second.webp',
      sort_order: 2,
    };
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });

    const { container } = render(
      <MemoryRouter>
        <HeroSlider slides={[videoSlide, secondVideoSlide]} />
      </MemoryRouter>,
    );

    const inactiveVideo = container.querySelectorAll('.effect-hero-slide')[1]?.querySelector('video');
    expect(inactiveVideo?.hasAttribute('poster')).toBe(false);
    expect(inactiveVideo?.hasAttribute('autoplay')).toBe(false);
    expect(container.querySelectorAll('.effect-hero-slide')[1]?.querySelector('img')).toBeNull();
  });

  it('keeps a desktop video layer during its slide-out transition', () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
    const nextSlide: Slide = {
      ...videoSlide,
      id: 3,
      media_type: 'image',
      desktop_media: '/storage/hero/next.jpg',
      mobile_media: '/storage/hero/next.jpg',
      sort_order: 2,
    };
    const { container } = render(
      <MemoryRouter>
        <HeroSlider slides={[videoSlide, nextSlide]} />
      </MemoryRouter>,
    );

    const nextButton = container.querySelector('button[aria-label="اسلاید بعد"]');
    expect(nextButton).not.toBeNull();
    if (nextButton) fireEvent.click(nextButton);

    const outgoingSlide = container.querySelectorAll('.effect-hero-slide')[0];
    expect(outgoingSlide?.getAttribute('data-active')).toBe('false');
    expect(outgoingSlide?.querySelector('video')?.getAttribute('src'))
      .toBe('https://api.example.test/storage/videos/desktop.mp4');
    expect(outgoingSlide?.querySelector('img')).toBeNull();
  });

  it('resolves extensionless media-library previews against the API origin', () => {
    const imageSlide: Slide = {
      ...videoSlide,
      media_type: 'image',
      desktop_media: '/api/v1/media/42/preview',
      mobile_media: '',
      media_fit: 'contain',
      media_position: 'top',
    };
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });

    const { container } = render(
      <MemoryRouter>
        <HeroSlider slides={[imageSlide]} />
      </MemoryRouter>,
    );

    const image = container.querySelector('img');
    expect(image?.getAttribute('src'))
      .toBe('https://api.example.test/api/v1/media/42/preview');
    expect(image?.style.objectFit).toBe('contain');
    expect(image?.style.objectPosition).toBe('center top');
  });

  it('uses the mobile asset only at mobile viewport widths', async () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    const { container } = render(
      <MemoryRouter>
        <HeroSlider slides={[videoSlide]} />
      </MemoryRouter>,
    );
    fireEvent.resize(window);

    await waitFor(() => {
      expect(container.querySelector('img')?.getAttribute('src'))
        .toBe('https://api.example.test/storage/hero/mobile-poster.jpg');
    });
    expect(container.querySelector('img')?.style.objectFit).toBe('cover');
    expect(container.querySelector('img')?.style.objectPosition).toBe('center center');
    expect(screen.queryByRole('button', { name: /پخش ویدئو/ })).toBeNull();
    expect(container.querySelector('video')).toBeNull();
  });

  it('uses independent mobile video type, fit, and position without a default poster', () => {
    const responsiveSlide: Slide = {
      ...videoSlide,
      media_type: 'image',
      desktop_media: '/storage/hero/desktop.jpg',
      media_fit: 'contain',
      media_position: 'top',
      mobile_media: '/api/v1/media/42/preview#video',
      mobile_media_type: 'video',
      mobile_media_fit: 'cover',
      mobile_media_position: 'bottom',
    };
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });

    const { container } = render(
      <MemoryRouter>
        <HeroSlider slides={[responsiveSlide]} />
      </MemoryRouter>,
    );

    const video = container.querySelector('video');
    expect(video?.getAttribute('src')).toBe('https://api.example.test/api/v1/media/42/preview#video');
    expect(video?.hasAttribute('poster')).toBe(false);
    expect(video?.style.objectFit).toBe('cover');
    expect(video?.style.objectPosition).toBe('center bottom');
  });

  it('inherits desktop source and display settings when the optional mobile source is empty', () => {
    const responsiveSlide: Slide = {
      ...videoSlide,
      media_type: 'image',
      desktop_media: '/storage/hero/desktop.jpg',
      media_fit: 'contain',
      media_position: 'left',
      mobile_media: '',
      mobile_media_fit: 'fill',
      mobile_media_position: 'top',
    };
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });

    const { container } = render(
      <MemoryRouter>
        <HeroSlider slides={[responsiveSlide]} />
      </MemoryRouter>,
    );

    const image = container.querySelector('img');
    expect(image?.getAttribute('src')).toBe('https://api.example.test/storage/hero/desktop.jpg');
    expect(image?.style.objectFit).toBe('contain');
    expect(image?.style.objectPosition).toBe('left center');
  });

  it('fills the viewport area below the measured sticky header', async () => {
    const header = document.createElement('div');
    header.className = 'public-header-shell';
    vi.spyOn(header, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 1440, 104));
    document.body.append(header);

    const { container } = render(
      <MemoryRouter>
        <HeroSlider slides={[videoSlide]} />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(container.querySelector('section')?.getAttribute('style')).toBe('height: calc(100dvh - 104px);');
    });
    header.remove();
  });

  it('uses the configured transition duration for slide and media effects', () => {
    const slide: Slide = {
      ...videoSlide,
      media_type: 'image',
      desktop_media: '/storage/hero/slide.jpg',
      transition_duration_ms: 2400,
    };
    const { container } = render(
      <MemoryRouter>
        <HeroSlider slides={[slide]} />
      </MemoryRouter>,
    );

    expect(container.querySelector('.effect-hero-slide')?.getAttribute('style')).toContain('transition-duration: 2400ms');
    expect(container.querySelector('.effect-hero-media')?.getAttribute('style')).toContain('transition-duration: 2400ms');
  });
});
