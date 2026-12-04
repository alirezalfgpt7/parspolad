import { afterEach, describe, expect, it } from 'vitest';
import { acquireBodyScrollLock } from './bodyScrollLock.ts';

afterEach(() => {
  document.body.style.overflow = '';
  document.body.style.overscrollBehavior = '';
});

describe('body scroll locks', () => {
  it('keeps scrolling locked until the last overlay releases its lock', () => {
    document.body.style.overflow = 'auto';
    document.body.style.overscrollBehavior = 'contain';
    const releaseFirst = acquireBodyScrollLock();
    const releaseSecond = acquireBodyScrollLock();

    expect(document.body.style.overflow).toBe('hidden');
    expect(document.body.style.overscrollBehavior).toBe('none');

    releaseFirst();
    expect(document.body.style.overflow).toBe('hidden');

    releaseSecond();
    expect(document.body.style.overflow).toBe('auto');
    expect(document.body.style.overscrollBehavior).toBe('contain');
  });
});
