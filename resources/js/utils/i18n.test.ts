import { describe, expect, it } from 'vitest';
import { localizedText, specLabel } from './i18n.ts';

describe('localizedText', () => {
  it('selects the requested language and falls back only when that translation is empty', () => {
    expect(localizedText('en', 'قرارداد', 'Contract')).toBe('Contract');
    expect(localizedText('en', 'قرارداد', '  ')).toBe('قرارداد');
    expect(localizedText('fa', 'قرارداد', 'Contract')).toBe('قرارداد');
  });

  describe('specLabel', () => {
    it('shows translated labels instead of technical field names', () => {
      expect(specLabel('fa', 'advantages_fa')).toBe('مزایا');
      expect(specLabel('en', 'advantages_en')).toBe('Advantages');
      expect(specLabel('fa', 'catalog_model')).toBe('مدل کاتالوگ');
      expect(specLabel('en', 'catalog_model')).toBe('Catalog model');
    });
  });
});
