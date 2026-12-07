import type { MobileQuickNavItem } from '../types/index.ts';

export const DEFAULT_MOBILE_QUICK_NAV: MobileQuickNavItem[] = [
  { id: 'home', label_fa: 'خانه', label_en: 'Home', icon: 'Home', href: '/', is_active: true, sort_order: 0 },
  { id: 'projects', label_fa: 'پروژه‌ها', label_en: 'Projects', icon: 'FolderKanban', href: '/projects', is_active: true, sort_order: 1 },
  { id: 'products', label_fa: 'تجهیزات', label_en: 'Equipment', icon: 'Boxes', href: '/machinery', is_active: true, sort_order: 2 },
  { id: 'organization', label_fa: 'ساختار', label_en: 'Organization', icon: 'Building2', href: '/org-chart', is_active: true, sort_order: 3 },
  { id: 'contact', label_fa: 'تماس', label_en: 'Contact', icon: 'Phone', href: '/contact', is_active: true, sort_order: 4 },
  { id: 'about', label_fa: 'درباره ما', label_en: 'About', icon: 'Eye', href: '/about', is_active: true, sort_order: 5 },
  { id: 'services', label_fa: 'خدمات', label_en: 'Services', icon: 'Wrench', href: '/services', is_active: true, sort_order: 6 },
  { id: 'news', label_fa: 'اخبار', label_en: 'News', icon: 'FileCheck2', href: '/news', is_active: true, sort_order: 7 },
];
