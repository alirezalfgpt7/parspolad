import { describe, expect, it } from 'vitest';
import { normalizePublicPageTitleSettings } from './themeSettings.ts';

describe('normalizePublicPageTitleSettings', () => {
  it('preserves object settings', () => {
    const settings = { title_color: '#FFFFFF' };

    expect(normalizePublicPageTitleSettings(settings)).toBe(settings);
  });

  it('decodes JSON-serialized settings', () => {
    expect(normalizePublicPageTitleSettings('{"title_color":"#FFFFFF"}')).toEqual({
      title_color: '#FFFFFF',
    });
  });

  it.each([null, 12, ['#FFFFFF'], '{invalid json'])('rejects invalid settings values: %s', (value) => {
    expect(() => normalizePublicPageTitleSettings(value)).toThrow();
  });
});
