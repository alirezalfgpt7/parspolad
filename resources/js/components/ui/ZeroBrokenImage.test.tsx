import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ZeroBrokenImage } from './ZeroBrokenImage.tsx';

describe('ZeroBrokenImage', () => {
  it('retries a new source after the previous image failed', () => {
    const { rerender } = render(<ZeroBrokenImage src="/first.jpg" alt="First image" />);

    fireEvent.error(screen.getByRole('img', { name: 'First image' }));
    expect(screen.getByRole('img', { name: 'First image' }).getAttribute('src')).toBe('/storage/hero/hero-rig.jpg');

    fireEvent.error(screen.getByRole('img', { name: 'First image' }));
    expect(screen.queryByRole('img', { name: 'First image' })).toBeNull();
    expect(screen.getByText('First image')).toBeTruthy();

    rerender(<ZeroBrokenImage src="/second.jpg" alt="Second image" />);
    expect(screen.getByRole('img', { name: 'Second image' }).getAttribute('src')).toBe('/second.jpg');
  });

  it('falls back from a failed thumbnail to its original before the site default', () => {
    render(
      <ZeroBrokenImage
        src="/storage/photos/thumb.webp"
        fallbackSrc="/storage/photos/original.jpg"
        alt="Album photo"
      />,
    );

    fireEvent.error(screen.getByRole('img', { name: 'Album photo' }));
    expect(screen.getByRole('img', { name: 'Album photo' }).getAttribute('src')).toBe('/storage/photos/original.jpg');

    fireEvent.error(screen.getByRole('img', { name: 'Album photo' }));
    expect(screen.getByRole('img', { name: 'Album photo' }).getAttribute('src')).toBe('/storage/hero/hero-rig.jpg');
  });
});
