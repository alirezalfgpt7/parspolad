import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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
  text_position: 'center',
  text_color: '#FFFFFF',
  button_color: '#B91C1C',
  overlay_gradient: '',
  duration_ms: 6000,
  transition_duration_ms: DEFAULT_SLIDE_TRANSITION_DURATION_MS,
  effect: 'fade',
  text_animation: 'fade-up',
  particles_enabled: false,
  sort_order: 1,
  is_active: true,
};

describe('HeroSlider responsive media', () => {
  beforeEach(() => {
    useAppStore.setState({ language: 'fa' });
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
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
    expect(container.querySelector('img')).toBeNull();
    expect(screen.queryByRole('button', { name: /پخش ویدئو/ })).toBeNull();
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
    expect(container.querySelector('img')).toBeNull();
  });

  it('uses the available mobile image as the poster for inactive desktop videos', () => {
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
    expect(inactiveVideo?.getAttribute('poster'))
      .toBe('https://api.example.test/storage/hero/second.webp');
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
    };
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });

    const { container } = render(
      <MemoryRouter>
        <HeroSlider slides={[imageSlide]} />
      </MemoryRouter>,
    );

    expect(container.querySelector('img')?.getAttribute('src'))
      .toBe('https://api.example.test/api/v1/media/42/preview');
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
    expect(screen.queryByRole('button', { name: /پخش ویدئو/ })).toBeNull();
    expect(container.querySelector('video')).toBeNull();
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
