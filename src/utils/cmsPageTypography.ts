import type { CSSProperties } from 'react';
import type {
  CmsPageTypographyOverrides,
  FontFamilyKey,
  PublicPageTitleSettings,
} from '../types/index.ts';
import { BUNDLED_FONTS, FONT_CSS_MAP } from './brandingDefaults.ts';

export interface ResolvedCmsPageTypography {
  title_color: string;
  title_font_size: number;
  title_font_family: FontFamilyKey | 'inherit';
  subtitle_color: string;
  subtitle_font_size: number;
  subtitle_font_family: FontFamilyKey | 'inherit';
  content_color: string;
  content_font_size: number;
  content_font_family: FontFamilyKey | 'inherit';
}

type CmsPageProseStyle = CSSProperties & {
  '--tw-prose-body': string;
  '--tw-prose-headings': string;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isHexColor = (value: unknown): value is string =>
  typeof value === 'string' && /^#[0-9A-Fa-f]{6}$/.test(value);

const isFontFamily = (value: unknown): value is FontFamilyKey | 'inherit' =>
  value === 'inherit'
  || (typeof value === 'string' && BUNDLED_FONTS.some((font) => font.key === value));

const boundedNumber = (value: unknown, min: number, max: number): number | undefined => {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return Math.min(max, Math.max(min, value));
};

export const readCmsPageTypography = (value: unknown): CmsPageTypographyOverrides => {
  if (!isRecord(value)) return {};

  const result: CmsPageTypographyOverrides = {};
  if (isHexColor(value.title_color)) result.title_color = value.title_color;
  if (isHexColor(value.subtitle_color)) result.subtitle_color = value.subtitle_color;
  if (isHexColor(value.content_color)) result.content_color = value.content_color;

  const titleSize = boundedNumber(value.title_font_size, 18, 56);
  const subtitleSize = boundedNumber(value.subtitle_font_size, 12, 28);
  const contentSize = boundedNumber(value.content_font_size, 12, 28);
  if (titleSize !== undefined) result.title_font_size = titleSize;
  if (subtitleSize !== undefined) result.subtitle_font_size = subtitleSize;
  if (contentSize !== undefined) result.content_font_size = contentSize;

  if (isFontFamily(value.title_font_family)) result.title_font_family = value.title_font_family;
  if (isFontFamily(value.subtitle_font_family)) result.subtitle_font_family = value.subtitle_font_family;
  if (isFontFamily(value.content_font_family)) result.content_font_family = value.content_font_family;

  return result;
};

export const resolveCmsPageTypography = (
  settings: PublicPageTitleSettings,
  overrides: CmsPageTypographyOverrides = {},
): ResolvedCmsPageTypography => {
  const validOverrides = readCmsPageTypography(overrides);

  return {
    title_color: validOverrides.title_color ?? settings.title_color,
    title_font_size: validOverrides.title_font_size ?? settings.title_font_size,
    title_font_family: validOverrides.title_font_family && validOverrides.title_font_family !== 'inherit'
      ? validOverrides.title_font_family
      : settings.title_font_family,
    subtitle_color: validOverrides.subtitle_color ?? settings.subtitle_color,
    subtitle_font_size: validOverrides.subtitle_font_size ?? settings.subtitle_font_size,
    subtitle_font_family: validOverrides.subtitle_font_family && validOverrides.subtitle_font_family !== 'inherit'
      ? validOverrides.subtitle_font_family
      : settings.subtitle_font_family,
    content_color: validOverrides.content_color ?? 'var(--theme-text-muted)',
    content_font_size: validOverrides.content_font_size ?? 14,
    content_font_family: validOverrides.content_font_family ?? 'inherit',
  };
};

export const cmsFontFamilyCss = (
  fontFamily: FontFamilyKey | 'inherit',
  inheritedVariable: '--font-heading' | '--font-active' = '--font-active',
): string => fontFamily === 'inherit'
  ? `var(${inheritedVariable})`
  : FONT_CSS_MAP[fontFamily];

export const cmsPageProseStyle = (typography: ResolvedCmsPageTypography): CmsPageProseStyle => ({
  color: typography.content_color,
  fontSize: `${typography.content_font_size}px`,
  fontFamily: cmsFontFamilyCss(typography.content_font_family),
  '--tw-prose-body': typography.content_color,
  '--tw-prose-headings': typography.content_color,
});
