import React from 'react';
import { Check, MousePointer2, Palette, Sparkles } from 'lucide-react';
import type {
  ButtonShape,
  ThemeButtonEffect,
  ThemeDesignStyle,
  ThemePalette,
} from '../../../types/index.ts';
import { CollapsibleThemeCard } from './CollapsibleThemeCard.tsx';
import { ThemeButtonsPreview } from './ThemeButtonsPreview.tsx';
import { ThemePaletteEditor } from './ThemePaletteEditor.tsx';
import { useAppStore } from '../../../store/useAppStore.ts';

export interface ThemeScopeValues {
  palette: ThemePalette;
  designStyle: ThemeDesignStyle;
  buttonShape: ButtonShape;
  buttonEffect: ThemeButtonEffect;
}

interface ThemeScopeEditorProps {
  values: ThemeScopeValues;
  onChange: (update: Partial<ThemeScopeValues>) => void;
}

const DESIGN_STYLES: Array<{
  value: ThemeDesignStyle;
  label: string;
  description: string;
}> = [
  { value: 'industrial', label: 'صنعتی مهندسی', description: 'خطوط محکم، گوشه‌های جمع‌وجور و کنتراست بالا' },
  { value: 'modern', label: 'مدرن لایه‌ای', description: 'فضای بازتر، کارت‌های نرم و عمق بصری متعادل' },
  { value: 'glass', label: 'شیشه‌ای', description: 'سطوح نیمه‌شفاف، محوشدگی و لایه‌های شناور' },
];

const BUTTON_SHAPES: Array<{ value: ButtonShape; label: string; radius: string }> = [
  { value: 'rounded', label: 'گرد استاندارد', radius: '12px' },
  { value: 'pill', label: 'کپسولی', radius: '9999px' },
  { value: 'square', label: 'گوشه‌دار', radius: '3px' },
];

const BUTTON_EFFECTS: Array<{ value: ThemeButtonEffect; label: string; description: string }> = [
  { value: 'shimmer', label: 'درخشش عبوری', description: 'بازتاب نور هنگام اشاره' },
  { value: 'liquid', label: 'موج مایع', description: 'حرکت نرم لایه در پس‌زمینه' },
  { value: 'glow', label: 'هاله نور', description: 'درخشش ملایم پیرامون دکمه' },
  { value: 'plain', label: 'ساده و مینیمال', description: 'بدون انیمیشن دکمه' },
];

export const ThemeScopeEditor: React.FC<ThemeScopeEditorProps> = ({
  values,
  onChange,
}) => {
  const isEnglish = useAppStore((state) => state.language === 'en');
  const text = (fa: string, en: string) => isEnglish ? en : fa;
  return (
  <section className="theme-scope-editor space-y-6">
    <CollapsibleThemeCard
      title={text('زبان بصری', 'Visual style')}
      description={text('ساختار کارت‌ها، سطح‌ها و عمق طراحی این بخش', 'Cards, surfaces, and visual depth for this section')}
      icon={Palette}
    >
      <div className="grid gap-3 md:grid-cols-3">
        {DESIGN_STYLES.map((style) => (
          <button
            key={style.value}
            type="button"
            aria-pressed={values.designStyle === style.value}
            onClick={() => onChange({ designStyle: style.value })}
            className="theme-style-option rounded-2xl border border-(--theme-border) bg-(--theme-surface) p-3 text-start text-(--theme-text)"
          >
            <span className={`theme-style-preview theme-style-preview-${style.value}`} aria-hidden="true">
              <span className="theme-style-preview-header" />
              <span className="theme-style-preview-card"><i /><i /><b /></span>
            </span>
            <span className="mt-3 flex items-center justify-between gap-2 text-xs font-bold">
              {text(style.label, {
                industrial: 'Industrial engineering',
                modern: 'Layered modern',
                glass: 'Glass',
              }[style.value])}
              {values.designStyle === style.value && <Check className="h-4 w-4 text-(--theme-primary-ink)" />}
            </span>
            <span className="mt-1 block min-h-9 text-[10px] leading-5 text-(--theme-text-muted)">{text(style.description, {
              industrial: 'Strong lines, compact corners, and high contrast',
              modern: 'Open spacing, soft cards, and balanced depth',
              glass: 'Translucent surfaces, blur, and floating layers',
            }[style.value])}</span>
          </button>
        ))}
      </div>
    </CollapsibleThemeCard>

    <div className="grid gap-6 xl:grid-cols-2">
      <CollapsibleThemeCard
        title={text('فرم دکمه‌ها', 'Button shape')}
        description={text('شکل همهٔ اکشن‌های همین بخش', 'Shape of actions in this section')}
        icon={MousePointer2}
      >
        <div className="grid grid-cols-3 gap-2">
          {BUTTON_SHAPES.map((shape) => (
            <button
              key={shape.value}
              type="button"
              aria-pressed={values.buttonShape === shape.value}
              onClick={() => onChange({ buttonShape: shape.value })}
              className="theme-shape-option rounded-xl border border-(--theme-border) bg-(--theme-surface) p-3 text-center text-[11px] font-semibold text-(--theme-text)"
            >
              <span
                className="theme-shape-preview"
                style={{ borderRadius: shape.radius }}
                aria-hidden="true"
              />
              <span className="mt-2 block">{text(shape.label, {
                rounded: 'Rounded',
                pill: 'Pill',
                square: 'Square',
              }[shape.value])}</span>
            </button>
          ))}
        </div>
      </CollapsibleThemeCard>

      <CollapsibleThemeCard
        title={text('افکت دکمه', 'Button effect')}
        description={text('افکت‌های داخلی و بازنویسی‌شده، بدون CDN', 'Built-in effects with no CDN dependency')}
        icon={Sparkles}
      >
        <div className="grid grid-cols-2 gap-2">
          {BUTTON_EFFECTS.map((effect) => (
            <button
              key={effect.value}
              type="button"
              aria-pressed={values.buttonEffect === effect.value}
              onClick={() => onChange({ buttonEffect: effect.value })}
              className="theme-effect-option rounded-xl border border-(--theme-border) bg-(--theme-surface) p-3 text-start text-(--theme-text)"
            >
              <span className="block text-xs font-bold">{text(effect.label, {
                shimmer: 'Shimmer',
                liquid: 'Liquid wave',
                glow: 'Glow',
                plain: 'Minimal',
              }[effect.value])}</span>
              <span className="mt-1 block text-[10px] leading-5 text-(--theme-text-muted)">{text(effect.description, {
                shimmer: 'Light reflection on hover',
                liquid: 'Soft movement in the background layer',
                glow: 'Subtle glow around the button',
                plain: 'No button animation',
              }[effect.value])}</span>
            </button>
          ))}
        </div>
      </CollapsibleThemeCard>
    </div>

    <ThemeButtonsPreview palette={values.palette} selectedEffect={values.buttonEffect} />
    <ThemePaletteEditor
      palette={values.palette}
      onChange={(key, value) => onChange({ palette: { ...values.palette, [key]: value } })}
    />
  </section>
  );
};
