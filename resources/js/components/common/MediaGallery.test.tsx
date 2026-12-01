import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MediaGallery } from './MediaGallery.tsx';

const rect = (left: number, top: number, width: number, height: number): DOMRect => ({
  x: left,
  y: top,
  left,
  top,
  right: left + width,
  bottom: top + height,
  width,
  height,
  toJSON: () => ({}),
});

describe('MediaGallery', () => {
  it('shows a square magnifier with a cropped, enlarged image while hovered', () => {
    const { container } = render(<MediaGallery coverImage="/products/main.jpg" alt="Product image" />);
    const image = screen.getByRole('img', { name: 'Product image' });
    const frame = image.parentElement;
    if (!frame) throw new Error('Image frame was not rendered.');

    Object.defineProperty(image, 'naturalWidth', { configurable: true, value: 800 });
    Object.defineProperty(image, 'naturalHeight', { configurable: true, value: 600 });
    vi.spyOn(frame, 'getBoundingClientRect').mockReturnValue(rect(0, 0, 400, 300));
    vi.spyOn(image, 'getBoundingClientRect').mockReturnValue(rect(0, 0, 400, 300));

    fireEvent.pointerMove(frame, { pointerType: 'mouse', clientX: 200, clientY: 150 });

    const lens = container.querySelector('.image-magnifier-lens');
    expect(lens).toBeTruthy();
    expect(lens?.getAttribute('style')).toContain('width: 140px');
    expect(lens?.getAttribute('style')).toContain('height: 140px');
    expect(lens?.querySelector('img')?.getAttribute('style')).toContain('width: 1000px');

    fireEvent.pointerLeave(frame);
    expect(container.querySelector('.image-magnifier-lens')).toBeNull();
  });
});
