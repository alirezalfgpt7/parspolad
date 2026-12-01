import {createRoot} from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import '../css/app.css';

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

if (import.meta.env.PROD) {
  registerSW({ immediate: true });
}

createRoot(document.getElementById('root')!).render(<App />);
