import React from 'react';
import { DEFAULT_INFO_BAR_ICON_COLOR, DEFAULT_INFO_BAR_ICON_HOVER_COLOR } from '../../utils/brandingDefaults.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import type { SocialLinkSetting } from '../../types/index.ts';
import { DynamicLucideIcon } from '../ui/LucideIconMap.tsx';

const socialNetworks = [
  { key: 'instagram_url', name: 'Instagram', icon: 'Instagram' },
  { key: 'linkedin_url', name: 'LinkedIn', icon: 'Linkedin' },
  { key: 'aparat_url', name: 'Aparat', icon: 'Clapperboard' },
  { key: 'telegram_url', name: 'Telegram', icon: 'Send' },
  { key: 'whatsapp_url', name: 'WhatsApp', icon: 'WhatsApp' },
] as const;

interface PublicSocialLinksProps {
  variant: 'header' | 'footer';
  className?: string;
}

function safeSocialUrl(value: string | undefined): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

function getIconColorStyle(
  variant: 'header' | 'footer',
  syncWithTheme: boolean | undefined,
  iconColor: string | undefined,
  hoverColor: string | undefined,
): React.CSSProperties {
  const isValidColor = (color: string | undefined): color is string =>
    Boolean(color && /^#[\da-f]{6}$/i.test(color));
  if (syncWithTheme === false) {
    return {
      '--info-bar-icon-color': isValidColor(iconColor) ? iconColor : DEFAULT_INFO_BAR_ICON_COLOR,
      '--info-bar-icon-hover-color': isValidColor(hoverColor) ? hoverColor : DEFAULT_INFO_BAR_ICON_HOVER_COLOR,
    } as React.CSSProperties;
  }

  return variant === 'header'
    ? {
        '--info-bar-icon-color': 'var(--theme-primary-foreground)',
        '--info-bar-icon-hover-color': 'var(--theme-primary-foreground)',
      } as React.CSSProperties
    : {
        '--info-bar-icon-color': 'var(--theme-footer-text)',
        '--info-bar-icon-hover-color': 'var(--theme-footer-accent)',
      } as React.CSSProperties;
}

export const PublicSocialLinks: React.FC<PublicSocialLinksProps> = ({ variant, className = '' }) => {
  const { bootstrap, language } = useAppStore();
  const company = bootstrap?.company;
  const site = bootstrap?.site;
  if (site?.info_bar_enabled === false) return null;

  const legacyLinks: SocialLinkSetting[] = socialNetworks.flatMap(({ key, ...network }, index) => {
    const url = company?.[key];
    return url ? [{ id: index + 1, ...network, url, is_active: true }] : [];
  });
  const configuredLinks = site?.social_links?.length ? site.social_links : legacyLinks;
  const links = configuredLinks.flatMap((network) => {
    const href = safeSocialUrl(network.url);
    return network.is_active && href ? [{ ...network, href }] : [];
  });

  if (links.length === 0) return null;

  return (
    <nav
      className={`flex items-center gap-1 ${className}`.trim()}
      aria-label={language === 'fa' ? 'شبکه‌های اجتماعی' : 'Social networks'}
    >
      {links.map(({ id, name, icon, href, sync_with_theme, icon_color, hover_color }) => (
        <a
          key={id}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={name}
          title={name}
          className={`${variant === 'header' ? 'public-info-social' : 'public-footer-social'} inline-flex h-9 w-9 items-center justify-center rounded-full shadow-sm transition-all hover:scale-105`}
          style={getIconColorStyle(variant, sync_with_theme, icon_color, hover_color)}
        >
          <DynamicLucideIcon name={icon} fallback="Globe" className="h-4 w-4" />
        </a>
      ))}
    </nav>
  );
};
