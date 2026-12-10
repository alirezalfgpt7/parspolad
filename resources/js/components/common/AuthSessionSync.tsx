import { useEffect } from 'react';
import { useAppStore } from '../../store/useAppStore.ts';
import { AUTH_SESSION_EXPIRED_EVENT } from '../../services/api.ts';

export const AuthSessionSync: React.FC = () => {
  const setAuth = useAppStore((state) => state.setAuth);

  useEffect(() => {
    const clearSession = () => setAuth(null, null);
    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'ppa_token' && event.newValue === null) clearSession();
    };

    window.addEventListener(AUTH_SESSION_EXPIRED_EVENT, clearSession);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(AUTH_SESSION_EXPIRED_EVENT, clearSession);
      window.removeEventListener('storage', handleStorage);
    };
  }, [setAuth]);

  return null;
};
