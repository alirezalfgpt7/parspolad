import React from 'react';
import { Palette } from 'lucide-react';
import { AdminPageHeader } from '../AdminPageHeader.tsx';
import { useAppStore } from '../../../store/useAppStore.ts';

export const ThemeStudioHero: React.FC = () => {
  const isEnglish = useAppStore((state) => state.language === 'en');
  return (
    <AdminPageHeader
      icon={Palette}
      eyebrow="Visual identity studio"
      title={isEnglish ? 'Visual identity studio' : 'استودیو هویت بصری'}
      description={isEnglish
        ? 'Customize public pages, the landing page, and the admin panel independently, with live preview and publishing.'
        : 'ظاهر صفحات عمومی، لندینگ و پنل مدیریت را مستقل طراحی کنید؛ تغییرات زنده پیش‌نمایش و ذخیره می‌شوند.'}
    />
  );
};
