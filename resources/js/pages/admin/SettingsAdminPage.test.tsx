import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SiteSettings } from '../../types/index.ts';
import { SettingsAdminPage } from './SettingsAdminPage.tsx';

const mocks = vi.hoisted(() => ({
  language: 'fa' as 'fa' | 'en',
  addToast: vi.fn(),
  fetchBootstrap: vi.fn(),
  logout: vi.fn(),
  token: 'test-token',
  user: { role: 'super-admin', permissions: ['settings.manage'] },
  apiRequest: vi.fn(),
}));

const siteSettings: SiteSettings = {
  company: {
    name_fa: 'شرکت نمونه',
    name_en: 'Example Company',
    slogan_fa: 'شعار',
    slogan_en: 'Slogan',
    logo_url: '',
    logo_small_url: '',
    factory_address_fa: 'آدرس کارخانه',
    factory_address_en: '',
    factory_phone: '',
    factory_email: '',
    office_address_fa: 'آدرس دفتر',
    office_address_en: '',
    office_phone: '',
    office_email: '',
    commercial_phone: '',
    work_hours_fa: '',
    work_hours_en: '',
    linkedin_url: '',
    instagram_url: '',
    aparat_url: '',
    footer_note_fa: '',
    footer_note_en: '',
    last_updated_fa: '',
    last_updated_en: '',
    standards_fa: '',
    standards_en: '',
  },
  map: {
    factory_lat: 0,
    factory_lng: 0,
    office_lat: 0,
    office_lng: 0,
    zoom: 10,
  },
  seo: {
    site_title: '',
    meta_description: '',
    keywords: '',
    site_title_en: '',
    meta_description_en: '',
    keywords_en: '',
    meta_image: '',
    robots: 'index,follow',
  },
  email: {
    smtp_host: '',
    smtp_port: 587,
    smtp_user: '',
    smtp_password_enc: '',
    from_address: '',
    from_name: '',
  },
  sms: {
    provider: 'kavenegar',
    api_key_enc: '',
    sender_line: '',
    enabled: false,
  },
  site: {
    maintenance_mode: false,
    maintenance_message_fa: '',
    maintenance_message_en: '',
    allow_registration: false,
    header_cta_text_fa: '',
    header_cta_text_en: '',
    header_cta_url: '',
    social_links: [],
  },
};

vi.mock('../../services/api.ts', () => ({
  apiBlob: vi.fn(),
  apiMultipartRequest: vi.fn(),
  apiRequest: mocks.apiRequest,
  fileToBase64: vi.fn(),
  mediaUrl: (path: string) => path,
}));

vi.mock('../../store/useAppStore.ts', () => ({
  useAppStore: (selector?: (state: typeof mocks) => unknown) => selector ? selector(mocks) : mocks,
}));

describe('SettingsAdminPage', () => {
  beforeEach(() => {
    mocks.language = 'fa';
    mocks.apiRequest.mockImplementation((path: string) => {
      if (path === '/admin/settings') return Promise.resolve({ data: structuredClone(siteSettings) });
      if (path === '/admin/backup/tables') {
        return Promise.resolve({
          data: [{ name: 'users', label_fa: 'کاربران', label_en: 'Users', sensitive: true }],
        });
      }
      return Promise.resolve({});
    });
  });

  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
  });

  it('localizes settings tabs, forms, and backup table labels in English', async () => {
    mocks.language = 'en';
    render(<SettingsAdminPage />);

    expect(await screen.findByRole('heading', { name: 'Settings center' })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Company & branding/ })).toBeTruthy();
    expect(screen.getByText('Company name (Persian)')).toBeTruthy();
    expect(screen.getByText('Company name (English)')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Contact & social links/ }));
    expect(screen.getByText('Show the contact and social links bar in the site header')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Add social network' })).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Email \(SMTP\)/ }));
    expect(screen.getByPlaceholderText('New SMTP password (encrypted with AES-256)')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Send test email' })).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /SMS provider/ }));
    expect(screen.getByText('Enable SMS delivery')).toBeTruthy();
    expect(screen.getByText('Sender line')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Map, SEO & maintenance/ }));
    expect(screen.getByText('Search engine indexing policy')).toBeTruthy();
    expect(screen.getByPlaceholderText('Site SEO title (Persian)')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Database backup/ }));
    expect(await screen.findByText('Backup files contain sensitive information')).toBeTruthy();
    await waitFor(() => expect(screen.getByText('Users')).toBeTruthy());
  });
});
