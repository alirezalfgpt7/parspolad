import { describe, expect, it } from 'vitest';
import { DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS } from './brandingDefaults.ts';
import {
  readCmsPageTypography,
  resolveCmsPageTypography,
} from './cmsPageTypography.ts';

describe('CMS page typography settings', () => {
  it('inherits global page-title styles unless a page override is provided', () => {
    const resolved = resolveCmsPageTypography(DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS, {
      title_font_size: 42,
      content_color: '#334455',
    });

    expect(resolved.title_color).toBe(DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS.title_color);
    expect(resolved.title_font_size).toBe(42);
    expect(resolved.title_font_family).toBe(DEFAULT_PUBLIC_PAGE_TITLE_SETTINGS.title_font_family);
    expect(resolved.content_color).toBe('#334455');
    expect(resolved.content_font_size).toBe(14);
  });

  it('ignores malformed metadata and bounds stored font sizes', () => {
    const overrides = readCmsPageTypography({
      title_color: 'not-a-color',
      title_font_size: 100,
      subtitle_font_family: 'external-font',
      content_font_size: 8,
    });

    expect(overrides).toEqual({
      title_font_size: 56,
      content_font_size: 12,
    });
  });
});
