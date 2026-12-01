import React from 'react';
import { Palette } from 'lucide-react';
import { AdminPageHeader } from '../AdminPageHeader.tsx';

export const ThemeStudioHero: React.FC = () => (
  <AdminPageHeader
    icon={Palette}
    eyebrow="Visual identity studio"
    title="استودیو هویت بصری"
    description="ظاهر صفحات عمومی، لندینگ و پنل مدیریت را مستقل طراحی کنید؛ تغییرات زنده پیش‌نمایش و ذخیره می‌شوند."
  />
);
