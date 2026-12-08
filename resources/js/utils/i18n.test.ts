import { describe, expect, it } from 'vitest';
import { localizedText } from './i18n.ts';

describe('localizedText', () => {
  it('selects the requested language and falls back only when that translation is empty', () => {
    expect(localizedText('en', 'قرارداد', 'Contract')).toBe('Contract');
    expect(localizedText('en', 'قرارداد', '  ')).toBe('قرارداد');
    expect(localizedText('fa', 'قرارداد', 'Contract')).toBe('قرارداد');
  });
});
