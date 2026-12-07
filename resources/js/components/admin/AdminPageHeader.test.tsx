import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { Settings2 } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore.ts';
import { AdminPageHeader } from './AdminPageHeader.tsx';

const initialLanguage = useAppStore.getState().language;

describe('AdminPageHeader', () => {
  afterEach(() => {
    cleanup();
    useAppStore.setState({ language: initialLanguage });
  });

  it('localizes page title cards and descriptions when English is selected', () => {
    useAppStore.setState({ language: 'en' });

    render(
      <AdminPageHeader
        icon={Settings2}
        title="مدیریت محصولات"
        description="اطلاعات محصول، گالری تصاویر، ویدئوها و مستندات قابل دانلود را مدیریت کنید."
      />,
    );

    expect(screen.getByRole('heading', { name: 'Products' })).toBeTruthy();
    expect(screen.getByText('Manage product details, image galleries, videos, and downloadable documents.')).toBeTruthy();
  });
});
