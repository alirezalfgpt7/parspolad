import React, { createContext, useContext, useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import type { AnimatedTabOption } from '../effects/index.ts';
import { AnimatedTabsEffect } from '../effects/index.ts';
import { Modal } from '../ui/Modal.tsx';

interface TabbedFormModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  tabs: AnimatedTabOption[];
  children: React.ReactNode;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  submitLabel: string;
  saving?: boolean;
  disabled?: boolean;
  loadingContent?: React.ReactNode;
}

const ActiveTabContext = createContext<string | null>(null);

export const TabbedFormPanel: React.FC<{
  id: string;
  children: React.ReactNode;
}> = ({ id, children }) => {
  const activeTab = useContext(ActiveTabContext);
  const active = activeTab === id;
  return (
    <fieldset disabled={!active} className={active ? 'contents' : 'hidden'}>
      {children}
    </fieldset>
  );
};

export const TabbedFormModal: React.FC<TabbedFormModalProps> = ({
  open,
  onClose,
  title,
  tabs,
  children,
  onSubmit,
  submitLabel,
  saving = false,
  disabled = false,
  loadingContent,
}) => {
  const [activeTab, setActiveTab] = useState(tabs[0]?.id ?? '');

  useEffect(() => {
    if (open) setActiveTab(tabs[0]?.id ?? '');
  }, [open]);

  const activeTabLabel = tabs.find((tab) => tab.id === activeTab)?.label ?? 'اطلاعات';
  const handleClose = () => {
    if (!saving) onClose();
  };

  return (
    <Modal open={open} onClose={handleClose} title={title} size="xl" fixedHeight mobileFullHeight>
      {loadingContent ? (
        loadingContent
      ) : (
        <form onSubmit={onSubmit} className="flex h-full min-h-0 flex-col gap-3">
          <div className="shrink-0 overflow-x-auto overflow-y-hidden">
            <AnimatedTabsEffect
              items={tabs}
              activeId={activeTab}
              onChange={setActiveTab}
              ariaLabel="بخش‌های فرم"
              className="shrink-0"
            />
          </div>
          <div
            role="tabpanel"
            aria-label={activeTabLabel}
            className="min-h-0 flex-1 overflow-y-auto pe-1"
          >
            <ActiveTabContext.Provider value={activeTab}>
              {children}
            </ActiveTabContext.Provider>
          </div>
          <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-(--theme-border) pt-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleClose}
              disabled={saving}
              className="w-full rounded-lg border border-(--theme-border) bg-(--theme-surface) px-4 py-2 text-xs font-semibold text-(--theme-text) hover:bg-(--theme-surface-muted) disabled:opacity-50 sm:w-auto"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={saving || disabled}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-(--theme-btn-bg) px-5 py-2 text-xs font-semibold text-(--theme-btn-text) hover:bg-(--theme-btn-hover) disabled:opacity-50 sm:w-auto"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'در حال ذخیره...' : submitLabel}</span>
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
};
