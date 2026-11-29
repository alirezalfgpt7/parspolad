import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  void navigator.serviceWorker.getRegistrations()
    .then(async (registrations) => {
      if (registrations.length === 0) return;

      const unregistered = await Promise.all(
        registrations.map((registration) => registration.unregister()),
      );
      if (unregistered.some(Boolean) && navigator.serviceWorker.controller) {
        window.location.reload();
      }
    })
    .catch((error: unknown) => {
      console.error('Failed to clear stale development service workers.', error);
    });
}

createRoot(document.getElementById('root')!).render(<App />);
