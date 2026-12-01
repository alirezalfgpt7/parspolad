import React from 'react';
import { Globe2, LayoutDashboard, PanelsTopLeft } from 'lucide-react';
import type { ThemeScope } from '../../../types/index.ts';
import { AnimatedTabsEffect } from '../../effects/AnimatedTabsEffect.tsx';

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

export const ThemeScopeTabs: React.FC<ThemeScopeTabsProps> = ({ selected, onSelect }) => (
  <AnimatedTabsEffect
    ariaLabel="محدودهٔ تنظیمات تم"
    className="theme-aligned-tabs"
    activeId={selected}
    onChange={(value) => onSelect(value as ThemeScope)}
    items={SCOPES.map(({ value, label, description, icon: Icon }) => ({
      id: value,
      label,
      description,
      icon: <Icon className="h-4 w-4" />,
    }))}
  />
);
