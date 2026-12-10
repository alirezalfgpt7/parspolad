import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { useT } from '../../utils/i18n.ts';

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const language = useAppStore((s) => s.language);
  const addToast = useAppStore((s) => s.addToast);
  const t = useT(language);

  if (isInstalled) return null;

  const isPersian = language === 'fa';
  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (isInstallable) {
            void install().catch((error: unknown) => {
              addToast(
                'error',
                error instanceof Error
                  ? error.message
                  : isPersian ? 'شروع نصب وب‌اپلیکیشن ناموفق بود.' : 'Could not start installing the web app.',
              );
            });
          } else {
            setShowInstallGuide(true);
          }
        }}
        style={{
          borderColor: 'var(--theme-footer-border)',
          backgroundColor: 'var(--theme-footer-surface)',
          color: 'var(--theme-footer-text)',
        }}
        className="inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-medium transition-opacity hover:opacity-85 whitespace-nowrap"
      >
        <Download className="h-3.5 w-3.5" />
        <span>{t.installApp}</span>
      </button>
      {showInstallGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pwa-install-guide-title"
            className="theme-solid-surface w-full max-w-sm rounded-xl border border-(--theme-border) bg-(--theme-surface) p-6 text-(--theme-text) shadow-2xl"
          >
            <h3 id="pwa-install-guide-title" className="text-base font-bold">
              {isPersian ? 'نصب وب‌اپلیکیشن' : 'Install the web app'}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-(--theme-text-muted)">
              {isIOS
                ? isPersian
                  ? <>۱. دکمه <strong>Share</strong> را در مرورگر Safari لمس کنید.<br />۲. گزینه <strong>Add to Home Screen</strong> را انتخاب کنید.</>
                  : <>1. Tap <strong>Share</strong> in Safari.<br />2. Choose <strong>Add to Home Screen</strong>.</>
                : isPersian
                  ? <>منوی مرورگر را باز کنید و گزینهٔ <strong>نصب برنامه</strong> یا <strong>افزودن به صفحهٔ اصلی</strong> را انتخاب کنید.</>
                  : <>Open the browser menu and choose <strong>Install app</strong> or <strong>Add to Home Screen</strong>.</>}
            </p>
            <button
              type="button"
              onClick={() => setShowInstallGuide(false)}
              className="mt-4 w-full rounded-lg bg-(--theme-primary) py-2 text-sm font-medium text-(--theme-primary-foreground)"
            >
              {isPersian ? 'متوجه شدم' : 'Got it'}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
