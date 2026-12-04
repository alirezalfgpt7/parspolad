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
    expect(document.body.style.overflow).toBe('hidden');
    fireEvent.click(await screen.findByText('سوالات متداول'));

    expect(await screen.findByText('چه اطلاعاتی برای استعلام لازم است؟')).toBeTruthy();
    expect(screen.getByText('نوع تجهیز، فشار کاری و تعداد را ارسال کنید.')).toBeTruthy();
    expect(apiRequest).toHaveBeenCalledWith('/faqs?live_chat=1&per_page=8');
    fireEvent.click(screen.getByRole('button', { name: 'بستن گفتگو' }));
    expect(document.body.style.overflow).toBe('');
  });

  it('animates the launcher icons while preserving its expanded state', () => {
    render(<LiveChatWidget />);

    const launcher = screen.getByRole('button', { name: 'باز کردن پشتیبانی آنلاین' });
    expect(launcher.getAttribute('aria-expanded')).toBe('false');
    expect(launcher.querySelector('svg.lucide-message-circle')?.getAttribute('class')).toContain('opacity-100');

    fireEvent.click(launcher);

    const closeLauncher = screen.getByRole('button', { name: 'بستن پشتیبانی آنلاین' });
    expect(closeLauncher.getAttribute('aria-expanded')).toBe('true');
    expect(closeLauncher.querySelector('svg.lucide-x')?.getAttribute('class')).toContain('opacity-100');
    expect(closeLauncher.querySelector('svg.lucide-message-circle')?.getAttribute('class')).toContain('opacity-0');
  });
});
