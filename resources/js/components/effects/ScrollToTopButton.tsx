import React, { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion.ts';
import { useAppStore } from '../../store/useAppStore.ts';

export const ScrollToTopButton: React.FC = () => {
  const [visible, setVisible] = useState(false);
  const shouldReduceMotion = usePrefersReducedMotion();
  const language = useAppStore((state) => state.language);

  useEffect(() => {
    const updateVisibility = () => setVisible(window.scrollY > 360);

    updateVisibility();
    window.addEventListener('scroll', updateVisibility, { passive: true });
    return () => window.removeEventListener('scroll', updateVisibility);
  }, []);

  const buttonClassName = 'grid h-12 w-12 place-items-center rounded-2xl border border-(--theme-border-strong) bg-(--theme-primary) text-(--theme-primary-foreground) shadow-lg shadow-slate-950/20 transition-colors hover:bg-(--theme-primary-hover) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-(--theme-primary) focus-visible:ring-offset-2 focus-visible:ring-offset-(--theme-bg)';

  if (!visible) return null;

  return (
    <button
      type="button"
      aria-label={language === 'fa' ? 'بازگشت به بالای صفحه' : 'Back to top'}
      title={language === 'fa' ? 'بازگشت به بالا' : 'Back to top'}
      onClick={() => window.scrollTo({ top: 0, left: 0, behavior: shouldReduceMotion ? 'auto' : 'smooth' })}
      className={`effect-scroll-top fixed bottom-6 left-5 z-40 ${buttonClassName}`}
    >
      <ArrowUp className="h-5 w-5" strokeWidth={2.2} />
    </button>
  );
};
