import { act, cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { AuthSessionSync } from './AuthSessionSync.tsx';
import { useAppStore } from '../../store/useAppStore.ts';
import { AUTH_SESSION_EXPIRED_EVENT } from '../../services/api.ts';

const user = {
  id: 1,
  name: 'Admin',
  email: 'admin@example.com',
  role: 'super-admin',
  permissions: [],
  two_factor_enabled: false,
  is_active: true,
  created_at: '',
};

describe('AuthSessionSync', () => {
  afterEach(() => {
    cleanup();
    useAppStore.getState().setAuth(null, null);
  });

  it('clears the current tab when another tab removes the saved token', () => {
    useAppStore.getState().setAuth(user, 'active-token');
    render(<AuthSessionSync />);

    act(() => {
      window.dispatchEvent(new StorageEvent('storage', {
        key: 'ppa_token',
        oldValue: 'active-token',
        newValue: null,
        storageArea: window.localStorage,
      }));
    });

    expect(useAppStore.getState().token).toBeNull();
    expect(useAppStore.getState().user).toBeNull();
    expect(window.localStorage.getItem('ppa_token')).toBeNull();
  });

  it('clears the current tab when the API reports an expired session', () => {
    useAppStore.getState().setAuth(user, 'expired-token');
    render(<AuthSessionSync />);

    act(() => {
      window.dispatchEvent(new Event(AUTH_SESSION_EXPIRED_EVENT));
    });

    expect(useAppStore.getState().token).toBeNull();
    expect(useAppStore.getState().user).toBeNull();
  });
});
