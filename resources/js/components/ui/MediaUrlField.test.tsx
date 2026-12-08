import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MediaUrlField } from './MediaUrlField.tsx';

const apiRequestMock = vi.hoisted(() => vi.fn());
const storeMocks = vi.hoisted(() => ({
  language: 'fa' as 'fa' | 'en',
  addToast: vi.fn(),
}));

vi.mock('../../services/api.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/api.ts')>();
  return { ...actual, apiRequest: apiRequestMock };
});

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector: (state: typeof storeMocks) => unknown) => selector(storeMocks),
}));

describe('MediaUrlField', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    storeMocks.language = 'fa';
  });

  it('selects the original video preview URL instead of its raw storage path', async () => {
    apiRequestMock.mockResolvedValue({
      data: [{
        id: 56,
        name: 'Rotating_red_glass_logo_9f2c7c41.mp4',
        url: '/storage/uploads/188b43a8-bb09-47fa-9fff-38f1d6027b77.mp4',
        mime_type: 'video/mp4',
        extension: 'mp4',
        size_bytes: 100,
        folder: 'preloaders',
        requires_auth: false,
        preview_url: '/api/v1/media/56/preview',

        thumbnail_url: '/api/v1/media/58/thumbnail',
      }],
      meta: { last_page: 1 },
    });
    const onChange = vi.fn();

    render(<MediaUrlField label="لوگوی متحرک" value="" onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'انتخاب از کتابخانه رسانه' }));
    fireEvent.click(await screen.findByRole('button', { name: /Rotating_red_glass_logo_9f2c7c41\.mp4/ }));

    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole('button', { name: 'استفاده از فایل انتخاب‌شده' })[0]);
    expect(onChange).toHaveBeenCalledWith('/api/v1/media/56/preview#video');
  });

  it('does not filter library media by visibility for public slide fields', () => {
    apiRequestMock.mockResolvedValue({ data: [], meta: { last_page: 1 } });

    render(<MediaUrlField label="رسانه اسلاید" value="" onChange={vi.fn()} publicOnly />);
    fireEvent.click(screen.getByRole('button', { name: 'انتخاب از کتابخانه رسانه' }));

    expect(apiRequestMock).toHaveBeenCalledWith('/admin/media?page=1&per_page=40&type=all');
  });

  it('localizes upload controls and built-in media presets in English', () => {
    storeMocks.language = 'en';

    render(
      <MediaUrlField
        label="Main company logo"
        value="/storage/videos/logo-3d.mp4"
        onChange={vi.fn()}
        showAnimatedPresets
      />,
    );

    expect(screen.getByText('Animated media')).toBeTruthy();
    expect(screen.getByRole('button', { name: '3D animated logo (MP4)' })).toBeTruthy();
    expect(screen.getByText('Upload image or video')).toBeTruthy();
  });
});
