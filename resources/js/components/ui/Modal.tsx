import React, { useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../../utils/i18n.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import '../effects/ExplosionModal.css';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  closeLabel?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  fixedHeight?: boolean;
  mobileFullHeight?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  closeLabel,
  children,
  size = 'lg',
  fixedHeight = false,
  mobileFullHeight = false,
}) => {
  const titleId = useId();
  const language = useAppStore((state) => state.language);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (open) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const sizeMap = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-3xl',
    xl: 'max-w-5xl',
  };

  return createPortal(
    <div className={cn(
      'effect-modal-backdrop fixed inset-0 z-100 flex items-center justify-center bg-slate-950/35 p-4 backdrop-blur-[2px]',
      mobileFullHeight && 'max-sm:p-2',
    )}>
      <div
        className={cn(
          'theme-solid-surface effect-modal-panel flex w-full flex-col overflow-hidden rounded-2xl border border-(--theme-border) bg-(--theme-surface) text-(--theme-text) shadow-2xl',
          fixedHeight ? 'h-[63vh] max-h-[63vh]' : 'max-h-[90vh]',
          mobileFullHeight && 'max-sm:h-[90dvh] max-sm:max-h-[90dvh]',
          sizeMap[size]
        )}
        style={{ backgroundColor: 'var(--theme-surface)', backdropFilter: 'none' }}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        <div className={cn(
          'flex shrink-0 items-center justify-between border-b border-(--theme-border)',
          fixedHeight ? 'px-4 py-2' : 'px-5 py-4',
        )}>
          <h3 id={titleId} className={cn(
            'font-bold text-(--theme-text)',
            fixedHeight ? 'text-sm' : 'text-base',
          )}>{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className={cn(
              'rounded-lg text-(--theme-text-muted) transition-colors hover:bg-(--theme-surface-muted) hover:text-(--theme-text)',
              fixedHeight ? 'p-1' : 'p-1.5',
            )}
            aria-label={closeLabel ?? (language === 'fa' ? 'بستن' : 'Close')}
          >
            <X className={fixedHeight ? 'h-4 w-4' : 'h-5 w-5'} />
          </button>
        </div>
        <div className={fixedHeight ? 'min-h-0 flex-1 overflow-hidden p-3' : 'overflow-y-auto p-5'}>{children}</div>
      </div>
    </div>,
    document.body,
  );
};
