import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePWAInstall } from './usePWAInstall.ts';

const navigatorDescriptors = new Map(
  ['userAgent', 'platform', 'maxTouchPoints'].map((key) => [
    key,
    Object.getOwnPropertyDescriptor(window.navigator, key),
  ]),
);

describe('usePWAInstall', () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    for (const [key, descriptor] of navigatorDescriptors) {
      if (descriptor) Object.defineProperty(window.navigator, key, descriptor);
      else Reflect.deleteProperty(window.navigator, key);
    }
  });

  beforeEach(() => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches: false })));
  });

  it('recognizes iPadOS when Safari reports a desktop Mac user agent', () => {
    Object.defineProperty(window.navigator, 'userAgent', {
      configurable: true,
      value: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 Safari/605.1.15',
    });
    Object.defineProperty(window.navigator, 'platform', { configurable: true, value: 'MacIntel' });
    Object.defineProperty(window.navigator, 'maxTouchPoints', { configurable: true, value: 5 });

    const { result } = renderHook(() => usePWAInstall());

    expect(result.current.isIOS).toBe(true);
  });

  it('hides installation controls after install without treating a browser tab as standalone', () => {
    const { result } = renderHook(() => usePWAInstall());

    act(() => {
      window.dispatchEvent(new Event('appinstalled'));
    });

    expect(result.current.isInstalled).toBe(true);
    expect(result.current.isPWA).toBe(false);
  });

  it('discards the one-use install prompt after dismissal', async () => {
    const beforeInstallEvent = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt: vi.fn().mockResolvedValue(undefined),
      userChoice: Promise.resolve({ outcome: 'dismissed' as const, platform: 'web' }),
    });
    const { result } = renderHook(() => usePWAInstall());

    act(() => {
      window.dispatchEvent(beforeInstallEvent);
    });
    expect(result.current.isInstallable).toBe(true);

    await act(async () => {
      await result.current.install();
    });

    expect(result.current.isInstallable).toBe(false);
    expect(result.current.isInstalled).toBe(false);
  });
});
