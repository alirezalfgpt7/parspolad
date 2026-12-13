import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup } from '@testing-library/react';
import { apiRequest } from '../../services/api.ts';
import { useAppStore } from '../../store/useAppStore.ts';
import { LiveChatWidget } from './LiveChatWidget.tsx';

vi.mock('../../services/api.ts', () => ({
  ApiError: class ApiError extends Error {
    status: number;
    constructor(status: number, message: string) {
      super(message);
      this.status = status;
    }
  },
  apiRequest: vi.fn(),
}));

describe('LiveChatWidget FAQs', () => {
  afterEach(() => cleanup());

  beforeEach(() => {
    localStorage.removeItem('ppa_live_chat_session');
    document.body.style.overflow = '';
    useAppStore.setState({ language: 'fa' });
    vi.mocked(apiRequest).mockResolvedValue({
      data: [{
        id: 1,
        question_fa: 'چه اطلاعاتی برای استعلام لازم است؟',
        question_en: 'What details are needed for an inquiry?',
        answer_fa: 'نوع تجهیز، فشار کاری و تعداد را ارسال کنید.',
        answer_en: 'Send the equipment type, working pressure and quantity.',
      }],
    });
  });

  it('displays selected frequently asked questions in the chat panel', async () => {
    render(<LiveChatWidget />);

    fireEvent.click(screen.getByRole('button', { name: 'باز کردن پشتیبانی آنلاین' }));
    expect(document.body.style.overflow).toBe('');
    fireEvent.click(await screen.findByText('سوالات متداول'));

    expect(await screen.findByText('چه اطلاعاتی برای استعلام لازم است؟')).toBeTruthy();
    expect(screen.getByText('نوع تجهیز، فشار کاری و تعداد را ارسال کنید.')).toBeTruthy();
    expect(apiRequest).toHaveBeenCalledWith('/faqs?live_chat=1&per_page=8');
    fireEvent.click(screen.getByRole('button', { name: 'بستن پشتیبانی آنلاین' }));
    expect(document.body.style.overflow).toBe('');
  });

  it('closes on Escape and restores focus to the launcher', () => {
    render(<LiveChatWidget />);

    const launcher = screen.getByRole('button', { name: 'باز کردن پشتیبانی آنلاین' });
    fireEvent.click(launcher);

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'بستن پنجرهٔ گفتگو' }));
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('region', { name: 'گفتگوی آنلاین' })).toBeNull();
    expect(document.activeElement).toBe(launcher);
    expect(document.body.style.overflow).toBe('');
  });

  it('moves the Persian desktop widget away from the right quick-navigation rail', () => {
    const { container, unmount } = render(<LiveChatWidget />);
    expect(container.querySelector('.public-live-chat-widget')?.className).toContain('lg:right-20');
    unmount();

    useAppStore.setState({ language: 'en' });
    const englishRender = render(<LiveChatWidget />);
    expect(englishRender.container.querySelector('.public-live-chat-widget')?.className).not.toContain('lg:right-20');
  });

  it('uses a compact visitor form layout for small screens', () => {
    const { container } = render(<LiveChatWidget />);

    fireEvent.click(screen.getByRole('button', { name: 'باز کردن پشتیبانی آنلاین' }));

    const form = document.querySelector('form');
    expect(form?.className).toContain('space-y-2.5');
    expect(form?.className).toContain('p-3');
    expect(screen.getByLabelText('نام شما *').className).toContain('py-2');
    expect(screen.getByLabelText('ایمیل یا شماره تلفن *')).toBeTruthy();
    expect(container.querySelectorAll('input')).toHaveLength(2);
    expect(screen.queryByText('پاسخ‌گویی از همین پنجره')).toBeNull();
    expect(screen.queryByText('پاسخ کارشناسان در همین پنجره نمایش داده می‌شود.')).toBeNull();
    expect(screen.queryByText(/برای ارتباط با کارشناسان/)).toBeNull();
  });

  it('loads earlier conversation messages in a separate page', async () => {
    localStorage.setItem('ppa_live_chat_session', JSON.stringify({
      conversation: { id: 21, customer_name: 'Visitor', status: 'open' },
      token: 'visitor-token',
    }));
    vi.mocked(apiRequest).mockImplementation((path) => {
      if (String(path).startsWith('/faqs')) return Promise.resolve({ data: [] });
      if (String(path).includes('before_id=2')) {
        return Promise.resolve({
          data: {
            conversation: { id: 21, customer_name: 'Visitor', status: 'open' },
            messages: [{ id: 1, sender_type: 'customer', sender_name: null, body: 'Earlier message', created_at: '2026-01-01T10:00:00Z' }],
            messages_meta: { has_more: false, before_id: null, before_created_at: null },
          },
        });
      }
      if (String(path).includes('/messages')) {
        return Promise.resolve({
          data: {
            conversation: { id: 21, customer_name: 'Visitor', status: 'open' },
            messages: [{ id: 2, sender_type: 'customer', sender_name: null, body: 'Recent message', created_at: '2026-01-01T10:01:00Z' }],
            messages_meta: { has_more: true, before_id: 2, before_created_at: '2026-01-01T10:01:00.000Z' },
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    render(<LiveChatWidget />);
    fireEvent.click(screen.getByRole('button', { name: 'باز کردن پشتیبانی آنلاین' }));
    expect(await screen.findByText('Recent message')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'پیام‌های قبلی' }));

    expect(await screen.findByText('Earlier message')).toBeTruthy();
    expect(screen.getByText('Recent message')).toBeTruthy();
    expect(apiRequest).toHaveBeenCalledWith(
      '/live-chat/conversations/21/messages?before_created_at=2026-01-01T10%3A01%3A00.000Z&before_id=2',
      expect.objectContaining({ headers: { 'X-Chat-Token': 'visitor-token' } }),
    );
  });

  it('closes the chat panel without ending the conversation and restores its history when reopened', async () => {
    localStorage.setItem('ppa_live_chat_session', JSON.stringify({
      conversation: { id: 21, customer_name: 'Visitor', status: 'open' },
      token: 'visitor-token',
    }));
    vi.mocked(apiRequest).mockImplementation((path) => {
      if (String(path).startsWith('/faqs')) return Promise.resolve({ data: [] });
      if (String(path).includes('/messages')) {
        return Promise.resolve({
          data: {
            conversation: { id: 21, customer_name: 'Visitor', status: 'open' },
            messages: [{
              id: 4,
              sender_type: 'customer',
              sender_name: null,
              body: 'Saved conversation message',
              created_at: '2026-01-01T10:00:00Z',
            }],
            messages_meta: { has_more: false, before_id: null, before_created_at: null },
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    render(<LiveChatWidget />);
    fireEvent.click(screen.getByRole('button', { name: 'باز کردن پشتیبانی آنلاین' }));
    expect(await screen.findByText('Saved conversation message')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'بستن پنجرهٔ گفتگو' }));
    expect(screen.queryByRole('region', { name: 'گفتگوی آنلاین' })).toBeNull();
    expect(JSON.parse(localStorage.getItem('ppa_live_chat_session') ?? '{}')).toMatchObject({
      conversation: { id: 21, status: 'open' },
      token: 'visitor-token',
    });

    fireEvent.click(screen.getByRole('button', { name: 'باز کردن پشتیبانی آنلاین' }));
    expect(await screen.findByText('Saved conversation message')).toBeTruthy();
    expect(vi.mocked(apiRequest).mock.calls.filter(([path]) => String(path).includes('/messages'))).toHaveLength(2);
  });

  it('rotates the same launcher between the chat icon and close icon', () => {
    render(<LiveChatWidget />);

    const launcher = screen.getByRole('button', { name: 'باز کردن پشتیبانی آنلاین' });
    const launcherContainer = launcher.parentElement;
    expect(launcher.getAttribute('aria-expanded')).toBe('false');
    expect(launcher.className).toContain('live-chat-toggle');
    expect(launcher.className).toContain('rounded-full');
    expect(launcher.querySelector('.live-chat-toggle-ring')).toBeTruthy();
    expect(launcher.querySelector('.live-chat-toggle-core')).toBeTruthy();
    expect(launcherContainer?.className).toContain('items-start');
    expect(launcher.querySelector('svg.lucide-message-circle')?.getAttribute('class')).toContain('opacity-100');

    fireEvent.click(launcher);

    const closeLauncher = screen.getByRole('button', { name: 'بستن پشتیبانی آنلاین' });
    expect(closeLauncher).toBe(launcher);
    expect(closeLauncher.parentElement).toBe(launcherContainer);
    expect(closeLauncher.getAttribute('aria-expanded')).toBe('true');
    expect(closeLauncher.getAttribute('data-open')).toBe('true');
    expect(closeLauncher.querySelector('svg.lucide-x')?.getAttribute('class')).toContain('opacity-100');
    expect(closeLauncher.querySelector('svg.lucide-message-circle')?.getAttribute('class')).toContain('opacity-0');
    expect(screen.queryByRole('button', { name: 'بستن گفتگو' })).toBeNull();

    fireEvent.click(closeLauncher);

    expect(screen.getByRole('button', { name: 'باز کردن پشتیبانی آنلاین' })).toBe(launcher);
    expect(launcher.getAttribute('aria-expanded')).toBe('false');
  });

  it('lets a visitor start a new conversation after the previous one is closed', async () => {
    localStorage.setItem('ppa_live_chat_session', JSON.stringify({
      conversation: { id: 8, customer_name: 'Visitor', status: 'closed' },
      token: 'private-token',
    }));
    vi.mocked(apiRequest).mockImplementation((path) => {
      if (String(path).startsWith('/faqs')) return Promise.resolve({ data: [] });
      if (String(path).includes('/messages')) {
        return Promise.resolve({
          data: {
            conversation: {
              id: 8,
              customer_name: 'Visitor',
              customer_email: null,
              customer_phone: '09120000000',
              status: 'closed',
            },
            messages: [],
          },
        });
      }
      if (path === '/live-chat/conversations') {
        return Promise.resolve({
          data: {
            conversation: {
              id: 9,
              customer_name: 'Visitor',
              customer_email: null,
              customer_phone: '09120000001',
              status: 'open',
            },
            visitor_token: 'new-private-token',
            messages: [],
          },
        });
      }
      if (String(path).includes('/messages')) {
        return Promise.resolve({
          data: {
            conversation: {
              id: 10,
              customer_name: 'Visitor',
              customer_email: 'visitor@example.test',
              customer_phone: null,
              status: 'open',
            },
            messages: [],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    render(<LiveChatWidget />);
    fireEvent.click(screen.getByRole('button', { name: 'باز کردن پشتیبانی آنلاین' }));
    fireEvent.click(await screen.findByRole('button', { name: 'شروع گفتگوی جدید' }));
    fireEvent.change(screen.getByLabelText('نام شما *'), { target: { value: 'Visitor' } });
    fireEvent.change(screen.getByLabelText('ایمیل یا شماره تلفن *'), { target: { value: '09120000001' } });
    fireEvent.click(screen.getByRole('button', { name: 'شروع گفتگو' }));

    expect(await screen.findByRole('textbox', { name: 'متن پیام' })).toBeTruthy();
    expect(apiRequest).toHaveBeenCalledWith('/live-chat/conversations', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({
        customer_name: 'Visitor',
        customer_email: null,
        customer_phone: '09120000001',
      }),
    }));
  });

  it('sends an email address through the single visitor contact field', async () => {
    vi.mocked(apiRequest).mockImplementation((path) => {
      if (String(path).startsWith('/faqs')) return Promise.resolve({ data: [] });
      if (path === '/live-chat/conversations') {
        return Promise.resolve({
          data: {
            conversation: {
              id: 10,
              customer_name: 'Visitor',
              customer_email: 'visitor@example.test',
              customer_phone: null,
              status: 'open',
            },
            visitor_token: 'email-session-token',
            messages: [],
          },
        });
      }
      if (String(path).includes('/messages')) {
        return Promise.resolve({
          data: {
            conversation: {
              id: 10,
              customer_name: 'Visitor',
              customer_email: 'visitor@example.test',
              customer_phone: null,
              status: 'open',
            },
            messages: [],
          },
        });
      }
      return Promise.resolve({ data: {} });
    });

    render(<LiveChatWidget />);
    fireEvent.click(screen.getByRole('button', { name: 'باز کردن پشتیبانی آنلاین' }));
    fireEvent.change(screen.getByLabelText('نام شما *'), { target: { value: 'Visitor' } });
    fireEvent.change(screen.getByLabelText('ایمیل یا شماره تلفن *'), { target: { value: 'visitor@example.test' } });
    fireEvent.click(screen.getByRole('button', { name: 'شروع گفتگو' }));

    expect(await screen.findByRole('textbox', { name: 'متن پیام' })).toBeTruthy();
    expect(apiRequest).toHaveBeenCalledWith('/live-chat/conversations', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({
        customer_name: 'Visitor',
        customer_email: 'visitor@example.test',
        customer_phone: null,
      }),
    }));
  });
});
