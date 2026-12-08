import React from 'react';
import { Check, GlassWater, Square } from 'lucide-react';
import { ColorPicker } from '../../ui/ColorPicker.tsx';
import type { LandingHeaderSettings, ThemePalette } from '../../../types/index.ts';
import { ensureContrastAgainst } from '../../../utils/themeContrast.ts';
import { WaveHeroEffect } from '../../effects/WaveHeroEffect.tsx';
import { CollapsibleThemeCard } from './CollapsibleThemeCard.tsx';
import { useAppStore } from '../../../store/useAppStore.ts';

interface LandingHeaderSettingsEditorProps {
  settings: LandingHeaderSettings;
  palette: ThemePalette;
  onChange: (settings: LandingHeaderSettings) => void;
  onPaletteChange: (palette: ThemePalette) => void;
}

export const LandingHeaderSettingsEditor: React.FC<LandingHeaderSettingsEditorProps> = ({
  settings,
  palette,
  onChange,
  onPaletteChange,
}) => {
  const isEnglish = useAppStore((state) => state.language === 'en');
  const text = (fa: string, en: string) => isEnglish ? en : fa;
  const isCustomColor = settings.color_source === 'custom';
  const infoBarBackground = isCustomColor ? settings.info_bar_background_color : 'var(--landing-header-bg)';
  const menuBarBackground = isCustomColor ? settings.menu_bar_background_color : 'var(--landing-header-bg)';
  const infoBarText = isCustomColor
    ? ensureContrastAgainst(settings.info_bar_text_color, [infoBarBackground], 4.5)
    : 'var(--landing-header-text)';
  const menuBarText = isCustomColor
    ? ensureContrastAgainst(settings.menu_bar_text_color, [menuBarBackground], 4.5)
    : 'var(--landing-header-text)';
  const previewBackground = (color: string) => settings.mode === 'glass'
    ? `color-mix(in srgb, ${color} 88%, transparent)`
    : color;

  const update = (patch: Partial<LandingHeaderSettings>) => {
    onChange({ ...settings, ...patch });
  };

  return (
    <CollapsibleThemeCard
      title={text('تنظیمات هدر صفحهٔ اصلی', 'Home page header settings')}
      description={text('ظاهر نوار اطلاعات و منوی بالای لندینگ مستقل از رنگ‌های پنل و صفحات داخلی تنظیم می‌شود.', 'The landing page information and menu bars are styled independently from the admin panel and internal pages.')}
      className="space-y-5"
    >
      <fieldset className="space-y-3">
        <legend className="text-xs font-semibold text-(--theme-text)">{text('منبع رنگ نوارها', 'Bar color source')}</legend>
        <p className="text-xs leading-5 text-(--theme-text-muted)">
          {text('در حالت همگام، هر دو نوار از رنگ‌های هدر پالت لندینگ و حالت روشن/تیرهٔ تم استفاده می‌کنند. حالت دستی فقط همین دو نوار را تغییر می‌دهد و پالت تم را دست‌نخورده نگه می‌دارد. برای خوانایی، کنتراست رنگ نوشته در صورت نیاز خودکار اصلاح می‌شود.', 'In synced mode, both bars use the landing palette header colors and the theme light/dark mode. Custom mode changes only these bars and leaves the theme palette unchanged. Text contrast is adjusted automatically when needed for readability.')}
        </p>
        <div className="grid grid-cols-2 gap-2">
          {([
            { value: 'theme', label: text('همگام با تم', 'Synced with theme') },
            { value: 'custom', label: text('دستی', 'Custom') },
          ] as const).map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={settings.color_source === value}
              onClick={() => update({ color_source: value })}
              className="theme-style-option rounded-xl border border-(--theme-border) bg-(--theme-surface) px-3 py-2.5 text-xs font-semibold text-(--theme-text)"
            >
              <span className="inline-flex items-center gap-2">
                {label}
                {settings.color_source === value && <Check className="h-4 w-4 text-(--theme-primary-ink)" />}
              </span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {isCustomColor ? (
          <>
            <ColorPicker
              label={text('پس‌زمینه نوار اطلاعات', 'Info bar background')}
              value={settings.info_bar_background_color}
              onChange={(info_bar_background_color) => update({ info_bar_background_color })}
            />
            <ColorPicker
              label={text('نوشته نوار اطلاعات', 'Info bar text')}
              value={settings.info_bar_text_color}
              onChange={(info_bar_text_color) => update({ info_bar_text_color })}
            />
            <ColorPicker
              label={text('پس‌زمینه نوار منو', 'Menu bar background')}
              value={settings.menu_bar_background_color}
              onChange={(menu_bar_background_color) => update({ menu_bar_background_color })}
            />
            <ColorPicker
              label={text('نوشته نوار منو', 'Menu bar text')}
              value={settings.menu_bar_text_color}
              onChange={(menu_bar_text_color) => update({ menu_bar_text_color })}
            />
          </>
        ) : (
          <>
            <ColorPicker
              label={text('پس‌زمینه هدر پالت لندینگ', 'Landing palette header background')}
              value={palette.headerBg}
              onChange={(headerBg) => onPaletteChange({ ...palette, headerBg })}
            />
            <ColorPicker
              label={text('نوشته هدر پالت لندینگ', 'Landing palette header text')}
              value={palette.headerText}
              onChange={(headerText) => onPaletteChange({ ...palette, headerText })}
            />
          </>
        )}
        <ColorPicker
          label={text('رنگ حاشیه', 'Border color')}
          value={settings.border_color}
          onChange={(border_color) => update({ border_color })}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <fieldset>
          <legend className="mb-2 text-xs font-semibold text-(--theme-text)">{text('حالت نمایش', 'Display mode')}</legend>
          <div className="grid grid-cols-2 gap-2">
            {([
              { value: 'glass', label: text('شیشه‌ای', 'Glass'), Icon: GlassWater },
              { value: 'solid', label: text('یکپارچه', 'Solid'), Icon: Square },
            ] as const).map(({ value, label, Icon }) => (
              <button
                key={value}
                type="button"
                aria-pressed={settings.mode === value}
                onClick={() => update({ mode: value })}
                className="theme-style-option flex items-center justify-between gap-2 rounded-xl border border-(--theme-border) bg-(--theme-surface) px-3 py-2.5 text-xs font-semibold text-(--theme-text)"
              >
                <span className="inline-flex items-center gap-2">
                  <Icon className="h-4 w-4 text-(--theme-primary-ink)" />
                  {label}
                </span>
                {settings.mode === value && <Check className="h-4 w-4 text-(--theme-primary-ink)" />}
              </button>
            ))}
          </div>
        </fieldset>

        <label className="text-xs font-semibold text-(--theme-text)">
          <span className="mb-2 flex items-center justify-between">
            <span>{text('گردی گوشه‌های هدر', 'Header corner radius')}</span>
            <span className="font-mono text-(--theme-text-muted)" dir="ltr">{settings.radius}px</span>
          </span>
          <input
            type="range"
            min="0"
            max="36"
            step="1"
            value={settings.radius}
            onChange={(event) => update({ radius: Number(event.target.value) })}
            className="w-full accent-(--theme-primary)"
            aria-label={text('گردی گوشه‌های هدر', 'Header corner radius')}
          />
        </label>

        {settings.mode === 'glass' && (
          <label className="text-xs font-semibold text-(--theme-text) lg:col-span-2">
            <span className="mb-2 flex items-center justify-between">
              <span>{text('شدت محوشدگی شیشه', 'Glass blur strength')}</span>
              <span className="font-mono text-(--theme-text-muted)" dir="ltr">{settings.blur}px</span>
            </span>
            <input
              type="range"
              min="0"
              max="32"
              step="1"
              value={settings.blur}
              onChange={(event) => update({ blur: Number(event.target.value) })}
              className="w-full accent-(--theme-primary)"
              aria-label={text('شدت محوشدگی هدر', 'Header blur strength')}
            />
          </label>
        )}
      </div>

      <div className="space-y-3">
        <h4 className="text-xs font-bold text-(--theme-text)">{text('رنگ موج زیر اسلایدر صفحهٔ اصلی', 'Home page slider wave colors')}</h4>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {([
            { index: 0, label: text('رنگ موج اول', 'Wave color 1') },
            { index: 1, label: text('رنگ موج دوم', 'Wave color 2') },
            { index: 2, label: text('رنگ موج سوم', 'Wave color 3') },
          ] as const).map(({ index, label }) => (
            <ColorPicker
              key={index}
              label={label}
              value={settings.wave_colors[index]}
              onChange={(color) => {
                const wave_colors: [string, string, string] = [...settings.wave_colors];
                wave_colors[index] = color;
                update({ wave_colors });
              }}
            />
          ))}
          <ColorPicker
            label={text('رنگ موج پایه', 'Base wave color')}
            value={settings.wave_bottom_color}
            onChange={(wave_bottom_color) => update({ wave_bottom_color })}
          />
        </div>
      </div>

      <div
        className="relative overflow-hidden rounded-xl border border-(--theme-border) p-4 sm:p-6"
        style={{
          backgroundImage: `linear-gradient(120deg, ${palette.primary} 0%, ${palette.secondary} 54%, ${palette.accent} 100%)`,
        }}
      >
        <div className="space-y-2" aria-label={text('پیش‌نمایش هدر صفحه اصلی', 'Home page header preview')}>
          <div
            className="flex min-h-9 items-center justify-between gap-4 border px-4 py-2 text-[10px] font-semibold"
            style={{
              color: infoBarText,
              backgroundColor: previewBackground(infoBarBackground),
              borderColor: settings.border_color,
              borderRadius: `${settings.radius}px ${settings.radius}px 0 0`,
            }}
          >
            <span>{text('نوار اطلاعات و راه‌های ارتباطی', 'Information and contact bar')}</span>
            <span>۰۲۱-۱۲۳۴۵۶۷۸</span>
          </div>
          <div
            className="flex min-h-14 items-center justify-between gap-4 border px-4 py-3 shadow-lg"
            style={{
              color: menuBarText,
              backgroundColor: previewBackground(menuBarBackground),
              borderColor: settings.border_color,
              borderRadius: `0 0 ${settings.radius}px ${settings.radius}px`,
              backdropFilter: settings.mode === 'glass' ? `blur(${settings.blur}px)` : 'none',
              WebkitBackdropFilter: settings.mode === 'glass' ? `blur(${settings.blur}px)` : 'none',
            }}
          >
            <span className="truncate text-xs font-extrabold">{isEnglish ? 'Pars Poolad Aghaee' : 'پارس پولاد آقایی'}</span>
            <span className="hidden items-center gap-4 text-[10px] font-semibold sm:flex">
              <span>{text('خانه', 'Home')}</span>
              <span>{text('پروژه‌ها', 'Projects')}</span>
              <span>{text('خدمات', 'Services')}</span>
            </span>
            <span
              className="shrink-0 rounded-lg px-3 py-2 text-[10px] font-bold"
              style={{ backgroundColor: palette.buttonBg, color: palette.buttonText }}
            >
              {text('درخواست همکاری', 'Work with us')}
            </span>
          </div>
        </div>
      </div>
      <div
        className="relative h-24 overflow-hidden rounded-xl border border-(--theme-border) bg-slate-950"
        aria-label={text('پیش‌نمایش موج زیر اسلایدر صفحه اصلی', 'Home page slider wave preview')}
      >
        <div className="absolute inset-x-0 bottom-0">
          <WaveHeroEffect
            waveColors={settings.wave_colors}
            waveBottomColor={settings.wave_bottom_color}
          />
        </div>
      </div>
    </CollapsibleThemeCard>
  );
};
