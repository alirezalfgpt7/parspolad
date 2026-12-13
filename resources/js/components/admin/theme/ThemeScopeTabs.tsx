import React from 'react';
import { Globe2, LayoutDashboard, PanelsTopLeft } from 'lucide-react';
import type { ThemeScope } from '../../../types/index.ts';
import { AnimatedTabsEffect } from '../../effects/AnimatedTabsEffect.tsx';
import { useAppStore } from '../../../store/useAppStore.ts';

const SCOPES: Array<{
  value: ThemeScope;
  label: string;
  description: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { value: 'site', label: 'صفحات عمومی', description: 'صفحات داخلی وب‌سایت', icon: Globe2 },
  { value: 'landing', label: 'لندینگ', description: 'صفحهٔ اصلی مستقل', icon: PanelsTopLeft },
  { value: 'admin', label: 'پنل مدیریت', description: 'داشبورد و ابزارهای مدیریتی', icon: LayoutDashboard },
];

interface ThemeScopeTabsProps {
  selected: ThemeScope;
  onSelect: (scope: ThemeScope) => void;
}

export const ThemeScopeTabs: React.FC<ThemeScopeTabsProps> = ({ selected, onSelect }) => {
  const isEnglish = useAppStore((state) => state.language === 'en');
  const englishCopy: Record<ThemeScope, { label: string; description: string }> = {
    site: { label: 'Public pages', description: 'Internal website pages' },
    landing: { label: 'Landing page', description: 'Independent home page' },
    admin: { label: 'Admin panel', description: 'Dashboard and admin tools' },
  };

  return (
    <AnimatedTabsEffect
      ariaLabel={isEnglish ? 'Theme settings scope' : 'محدودهٔ تنظیمات تم'}
      className="theme-aligned-tabs"
      activeId={selected}
      onChange={(value) => onSelect(value as ThemeScope)}
      items={SCOPES.map(({ value, label, description, icon: Icon }) => ({
        id: value,
        label: isEnglish ? englishCopy[value].label : label,
        description: isEnglish ? englishCopy[value].description : description,
        commandSearchId: `theme-scope-tab-${value}`,
        icon: <Icon className="h-4 w-4" />,
      }))}
    />
  );
};
