import React, { useState } from 'react';
import { Globe, LogOut, Moon, Search, Sun } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore.ts';
import { ExpandingSearchEffect } from '../effects/index.ts';
import { DynamicLucideIcon } from '../ui/LucideIconMap.tsx';
import { PersianClockBadge } from '../common/PersianClockBadge.tsx';
import { usePWAInstall } from '../../hooks/usePWAInstall.ts';
import { PublicSocialLinks } from '../common/PublicSocialLinks.tsx';
import { ConfirmDialog } from '../ui/ConfirmDialog.tsx';
import {
  DEFAULT_INFO_BAR_ICON_COLOR,
  DEFAULT_INFO_BAR_ICON_HOVER_COLOR,
} from '../../utils/brandingDefaults.ts';

function getIconColorStyle(
  syncWithTheme: boolean | undefined,
  iconColor: string | undefined,
  hoverColor: string | undefined,
): React.CSSProperties {
  const isValidColor = (color: string | undefined): color is string =>
    Boolean(color && /^#[\da-f]{6}$/i.test(color));
  return {
    '--info-bar-icon-color': syncWithTheme !== false
      ? 'var(--theme-header-ink)'
      : isValidColor(iconColor) ? iconColor : DEFAULT_INFO_BAR_ICON_COLOR,
    '--info-bar-icon-hover-color': syncWithTheme !== false
      ? 'var(--theme-primary-ink)'
      : isValidColor(hoverColor) ? hoverColor : DEFAULT_INFO_BAR_ICON_HOVER_COLOR,
  } as React.CSSProperties;
}

interface PublicInfoBarProps {
  mobileOnly?: boolean;
}

export const PublicInfoBar: React.FC<PublicInfoBarProps> = ({ mobileOnly = false }) => {
  const { bootstrap, language, colorMode, previewMode, toggleColorMode, setLanguage, setSearchOpen, addToast } = useAppStore();
  const { isPWA, exitApp } = usePWAInstall();
  const [confirmExit, setConfirmExit] = useState(false);
  const effectiveColorMode = previewMode || colorMode;
  const company = bootstrap?.company;
  const site = bootstrap?.site;
  const showContactInfo = site?.info_bar_enabled !== false;

  const phone = showContactInfo && site?.info_bar_phone_enabled !== false
    ? site?.info_bar_phone?.trim()
      || company?.commercial_phone?.trim()
      || company?.office_phone?.trim()
      || company?.factory_phone?.trim()
      || ''
    : '';
  const phoneHref = phone.replace(/[^\d+]/g, '');
  return (
    <>
    <div
      className={`public-info-bar${mobileOnly ? ' public-info-bar--mobile-only' : ''}`}
      dir={language === 'fa' ? 'rtl' : 'ltr'}
      style={{ color: 'var(--theme-header-text)' }}
    >
      <div className="mx-auto flex min-h-9 max-w-7xl flex-wrap items-center justify-end gap-x-3 gap-y-1 px-4 py-1 md:justify-between sm:px-6 lg:px-8">
        <div className="public-info-contact hidden min-w-0 items-center gap-2 text-[11px] md:flex">
          {phoneHref && (
            <a
              href={`tel:${phoneHref}`}
              className="public-info-phone inline-flex items-center gap-1.5 whitespace-nowrap opacity-95 transition-opacity hover:opacity-100"
              aria-label={language === 'fa' ? `تماس با ${phone}` : `Call ${phone}`}
              style={getIconColorStyle(
                site?.info_bar_phone_sync_with_theme,
                site?.info_bar_phone_icon_color,
                site?.info_bar_phone_hover_color,
              )}
            >
              <DynamicLucideIcon name={site?.info_bar_phone_icon || 'Phone'} fallback="Phone" className="h-3 w-3" />
              <span dir="ltr">{phone}</span>
            </a>
          )}
          <PublicSocialLinks variant="header" className="shrink-0" />
        </div>
        <div className="flex min-w-0 max-w-full items-center justify-end gap-2 md:flex-none">
          <div className="flex min-w-0 items-center gap-1.5">
            <PersianClockBadge className="home-public-clock text-(--theme-header-text)" language={language} />
            <div className="hidden lg:block">
              <ExpandingSearchEffect
                placeholder={language === 'fa' ? 'جستجو در سایت...' : 'Search site...'}
                onTriggerSearch={(initialQuery) => setSearchOpen(true, initialQuery)}
              />
            </div>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="effect-navbar-control inline-flex h-7 min-w-7 items-center justify-center lg:hidden"
              aria-label={language === 'fa' ? 'جستجو' : 'Search'}
            >
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={toggleColorMode}
              className="effect-navbar-control effect-theme-toggle hidden h-8 w-8 items-center justify-center md:inline-flex"
              title="تغییر تم"
              aria-label="تغییر تم روشن و تیره"
            >
              {effectiveColorMode === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
            {isPWA && (
              <button
                type="button"
                onClick={() => setConfirmExit(true)}
                className="effect-navbar-control inline-flex h-8 w-8 items-center justify-center md:hidden"
                aria-label={language === 'fa' ? 'خروج از برنامه' : 'Exit app'}
                title={language === 'fa' ? 'خروج از برنامه' : 'Exit app'}
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setLanguage(language === 'fa' ? 'en' : 'fa')}
              className="effect-navbar-control inline-flex h-8 w-8 items-center justify-center"
              aria-label={language === 'fa' ? 'Switch to English' : 'Change language to Persian'}
            >
              <Globe className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
    <ConfirmDialog
      open={confirmExit}
      onClose={() => setConfirmExit(false)}
      onConfirm={() => {
        setConfirmExit(false);
        exitApp(() => addToast(
          'info',
          language === 'fa'
            ? 'مرورگر اجازهٔ بستن خودکار پنجره را نداد؛ برنامه را از کنترل‌های سیستم ببندید.'
            : 'The browser blocked automatic closing. Close the app using your device controls.',
        ));
      }}
      title={language === 'fa' ? 'خروج از برنامه' : 'Exit app'}
      message={language === 'fa' ? 'آیا می‌خواهید برنامه را ببندید؟' : 'Do you want to close the app?'}
      confirmLabel={language === 'fa' ? 'بستن برنامه' : 'Close app'}
      cancelLabel={language === 'fa' ? 'ادامهٔ استفاده' : 'Stay'}
    />
    </>
  );
};
