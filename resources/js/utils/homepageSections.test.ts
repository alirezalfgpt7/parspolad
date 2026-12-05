import { describe, expect, it } from 'vitest';
import type { Banner } from '../types/index.ts';
import { bannersForHomepagePlacement } from './homepageSections.ts';

const banner = (id: number, placement: string): Banner => ({
  id,
  title_fa: `بنر ${id}`,
  title_en: `Banner ${id}`,
  subtitle_fa: '',
  subtitle_en: '',
  cta_text_fa: '',
  cta_text_en: '',
  cta_link: '/',
  image_url: '',
  placement,
  is_active: true,
});

describe('bannersForHomepagePlacement', () => {
  it('matches every specific homepage slot and keeps legacy homepage placements at the introduction', () => {
    const banners = [
      banner(1, 'home_after_performance'),
      banner(2, 'home_after_partners'),
      banner(3, 'landing_mid'),
      banner(4, 'home'),
      banner(5, 'projects_top'),
    ];

    expect(bannersForHomepagePlacement(banners, 'home_after_performance').map(({ id }) => id)).toEqual([1]);
    expect(bannersForHomepagePlacement(banners, 'home_after_partners').map(({ id }) => id)).toEqual([2]);
    expect(bannersForHomepagePlacement(banners, 'home_after_spotlight').map(({ id }) => id)).toEqual([3, 4]);
    expect(bannersForHomepagePlacement(banners, 'home_after_news')).toEqual([]);
  });
});
