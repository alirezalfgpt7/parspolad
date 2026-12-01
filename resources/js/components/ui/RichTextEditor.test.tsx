import { render, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RichTextEditor } from './RichTextEditor.tsx';

describe('RichTextEditor', () => {
  it('sanitizes stored HTML before rendering it in the editor', () => {
    const { container } = render(
      <RichTextEditor
        value={'<p>Safe content</p><img src="x" onerror="alert(1)"><script>alert(2)</script>'}
        onChange={() => {}}
      />,
    );

    expect(container.textContent).toContain('Safe content');
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')?.hasAttribute('onerror')).toBe(false);
  });

  it('exposes professional formatting controls and follows external content changes', () => {
    const onChange = () => {};
    const { container, rerender } = render(
      <RichTextEditor label="متن درباره ما" value="<p>نسخه اول</p>" onChange={onChange} />,
    );
    const editor = within(container);

    expect(editor.getByRole('button', { name: 'افزودن جدول' })).toBeTruthy();
    expect(editor.getByRole('button', { name: 'افزودن تصویر' })).toBeTruthy();
    expect(editor.getByRole('combobox', { name: 'نوع پاراگراف' })).toBeTruthy();

    rerender(
      <RichTextEditor label="متن درباره ما" value="<h2>نسخه دوم</h2>" onChange={onChange} />,
    );

    expect(editor.getByRole('textbox', { name: 'متن درباره ما' }).innerHTML).toContain('<h2>نسخه دوم</h2>');
  });
});
