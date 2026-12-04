import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AdminNotFoundPage } from './AdminNotFoundPage.tsx';

describe('AdminNotFoundPage', () => {
  it('shows an internal 404 and links back to the admin dashboard', () => {
    render(
      <MemoryRouter>
        <AdminNotFoundPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('404')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'صفحهٔ پنل مدیریت پیدا نشد' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /بازگشت به داشبورد/ }).getAttribute('href')).toBe('/admin');
  });
});
