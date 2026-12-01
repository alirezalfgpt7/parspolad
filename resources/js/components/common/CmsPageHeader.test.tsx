import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CmsPageHeader } from './CmsPageHeader.tsx';
import { DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS } from '../../utils/brandingDefaults.ts';

describe('CmsPageHeader', () => {
  it('previews the brand mark and the selected heading icon on opposite sides', () => {
    render(
      <CmsPageHeader
        title="عنوان نمونه"
        badge="معرفی"
        settings={DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS}
        showIconOnMobile
      />,
    );

    expect(screen.getByLabelText('عنوان نمونه')).not.toBeNull();
    expect(screen.getByRole('img', { name: 'آیکن سربرگ صفحات عمومی' })).not.toBeNull();
  });

  it('keeps brand and icon frame sizes independent from banner height and vertical padding', () => {
    const settings = {
      ...DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS,
      min_height: 240,
      brand_box_size: 64,
      icon_box_size: 104,
      icon_size: 48,
      padding_top: 12,
      padding_bottom: 28,
      content_alignment: 'center' as const,
    };
    const { container } = render(
      <CmsPageHeader title="عنوان نمونه" settings={settings} showIconOnMobile />,
    );
    const brandFrame = container.querySelector<HTMLElement>('[aria-label="لوگوی صفحه"]');
    const iconFrame = container.querySelector<HTMLElement>('[aria-label="آیکن سربرگ صفحات عمومی"]');
    const headerContent = brandFrame?.parentElement?.parentElement;

    expect(brandFrame?.style.width).toBe('64px');
    expect(iconFrame?.style.width).toBe('104px');
    expect(iconFrame?.querySelector('svg')?.getAttribute('style')).toContain('width: 48px');
    expect(headerContent?.style.minHeight).toBe('240px');
    expect(headerContent?.style.paddingTop).toBe('12px');
    expect(headerContent?.style.paddingBottom).toBe('28px');
    expect(brandFrame?.parentElement?.style.transform).toBe('translateY(8px)');
    expect(iconFrame?.style.transform).toBe('translateY(8px)');
  });

  it('omits disabled header elements so zero minimum height can shrink to the remaining layout', () => {
    const settings = {
      ...DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS,
      min_height: 0,
      padding_top: 0,
      padding_bottom: 0,
      show_brand_logo: false,
      show_title: false,
      show_subtitle: false,
      show_badge: false,
      show_icon: false,
      wave_enabled: false,
    };
    const { container } = render(
      <CmsPageHeader title="عنوان نمونه" subtitle="توضیح" badge="برچسب" settings={settings} showIconOnMobile />,
    );
    const content = container.firstElementChild?.firstElementChild as HTMLElement | null;

    expect(container.querySelector('[aria-label="لوگوی صفحه"]')).toBeNull();
    expect(container.querySelector('[aria-label="آیکن سربرگ صفحات عمومی"]')).toBeNull();
    expect(container.querySelector('h1')).toBeNull();
    expect(container.querySelector('p')).toBeNull();
    expect(container.querySelector('.effect-waves-wrapper')).toBeNull();
    expect(content?.style.minHeight).toBe('0px');
    expect(content?.style.paddingTop).toBe('0px');
    expect(content?.style.paddingBottom).toBe('0px');
  });

  it('uses the shared three-dimensional decoration in place of the selected icon', () => {
    const settings = {
      ...DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS,
      header_decoration: 'cube' as const,
    };
    const { container } = render(
      <CmsPageHeader
        title="درباره ما"
        settings={settings}
      />,
    );

    expect(container.querySelector('.effect-morph-cube-scene')).not.toBeNull();
    expect(container.querySelector('[aria-label="آیکن سربرگ صفحات عمومی"]')).toBeNull();
  });
});
