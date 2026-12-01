import { describe, expect, it } from 'vitest';
import { sanitizeHtml } from './sanitizeHtml.ts';

describe('sanitizeHtml', () => {
  it('keeps safe rich text while removing executable markup and attributes', () => {
    const result = sanitizeHtml(
      '<p onclick="alert(1)">Safe <strong>text</strong></p><script>alert(2)</script><a href="javascript:alert(3)">bad link</a>',
    );

    expect(result).toContain('<p>Safe <strong>text</strong></p>');
    expect(result).not.toContain('<script');
    expect(result).not.toContain('onclick');
    expect(result).not.toContain('javascript:');
  });

  it('keeps scoped safe CSS and removes unsafe selectors and declarations', () => {
    const result = sanitizeHtml(
      '<style>.cms-callout { color: #123456; position: fixed; background-image: url(https://example.com/image.png); } body { display: none; }</style>'
      + '<p class="cms-callout fixed" style="font-size: 18px; position: fixed">Callout</p>',
    );

    expect(result).toContain('.cms-rich-content .cms-callout');
    expect(result).toContain('color: #123456');
    expect(result).toContain('font-size: 18px');
    expect(result).not.toContain('background-image');
    expect(result).not.toContain('position: fixed');
    expect(result).not.toContain('body {');
    expect(result).toContain('class="cms-callout"');
  });
});
