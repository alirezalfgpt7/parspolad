import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import type { Banner } from '../../../../../types/index.ts';
import { HomeBannersSection } from './HomeBannersSection.tsx';

const banner: Banner = {
  id: 1,
  title_fa: 'آزمون‌های دقیق',
  title_en: 'Precision testing',
  subtitle_fa: 'کنترل کیفیت تجهیزات',
  subtitle_en: 'Equipment quality control',
  cta_text_fa: 'مشاهدهٔ خدمات',
  cta_text_en: 'Explore services',
  cta_link: '/services',
  image_url: '/images/banners/home-testing.svg',
  placement: 'home_after_performance',
  height_preset: 'micro',
  margin_top_preset: 'tight',
  margin_bottom_preset: 'wide',
  is_active: true,
};

describe('HomeBannersSection', () => {
  afterEach(cleanup);

  it('applies the selected responsive height and independent vertical spacing presets', () => {
    const { container } = render(
      <MemoryRouter>
        <HomeBannersSection banners={[banner]} language="fa" />
      </MemoryRouter>,
    );
    const section = container.querySelector('.home-banner-section');
    const card = container.querySelector('.home-banner-card');

    expect(section?.getAttribute('data-margin-top-preset')).toBe('tight');
    expect(section?.getAttribute('data-margin-bottom-preset')).toBe('wide');
    expect(card?.getAttribute('data-height-preset')).toBe('micro');
    expect(screen.getByRole('heading', { name: 'آزمون‌های دقیق' })).toBeTruthy();
  });
});
