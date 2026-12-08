import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NotificationEventsPanel } from './NotificationEventsPanel.tsx';
import { useAppStore } from '../../store/useAppStore.ts';

const mocks = vi.hoisted(() => ({ apiRequest: vi.fn(), addToast: vi.fn() }));

vi.mock('../../services/api.ts', () => ({ apiRequest: mocks.apiRequest }));
vi.mock('../../components/ui/RichTextEditor.tsx', () => ({
  RichTextEditor: () => <textarea aria-label="قالب ایمیل" />,
}));

describe('NotificationEventsPanel', () => {
  afterEach(() => {
    cleanup();
    vi.clearAllMocks();
    useAppStore.setState({ language: 'fa' });
  });

  it('searches large recipient lists and preserves selected contacts between searches', async () => {
    const recipients: Array<{
      id: number;
      name: string;
      email: string | null;
      phone: string | null;
      group_id: number | null;
      group: null;
      is_active: boolean;
    }> = Array.from({ length: 100 }, (_, index) => ({
      id: index + 1,
      name: `مخاطب ${index + 1}`,
      email: `person${index + 1}@example.test`,
      phone: null,
      group_id: null,
      group: null,
      is_active: true,
    }));
    recipients.push({
      id: 101,
      name: 'مخاطب ویژه',
      email: 'special@example.test',
      phone: '02155555555',
      group_id: null,
      group: null,
      is_active: true,
    });
    const event = {
      key: 'message.created',
      label_fa: 'ثبت پیام',
      label_en: 'Message created',
      description_fa: 'هنگام ثبت پیام اعلان ارسال شود.',
      description_en: 'Send a notification when a message is created.',
      variables: [],
      default_email_subject: '',
      default_email_body: '',
      rule: {
        email_enabled: false,
        sms_enabled: true,
        email_subject: '',
        email_body: '',
        sms_body: '',
        recipient_ids: [],
      },
    };
    mocks.apiRequest.mockResolvedValue({
      events: [event],
      recipients,
      channels: { email_ready: true, sms_ready: true },
    });

    render(<NotificationEventsPanel addToast={mocks.addToast} />);

    const recipientGroup = await screen.findByRole('group', { name: 'انتخاب مخاطبان رویداد' });
    expect(within(recipientGroup).queryByLabelText('مخاطب مخاطب ویژه')).toBeNull();
    expect(screen.queryByRole('tablist')).toBeNull();

    const search = screen.getByRole('searchbox', { name: 'جست‌وجوی مخاطبان رویداد' });
    fireEvent.change(search, { target: { value: 'special@example.test' } });
    const specialRecipient = await within(recipientGroup).findByLabelText('مخاطب مخاطب ویژه');
    fireEvent.click(specialRecipient);
    expect(screen.getByText('1 انتخاب‌شده')).toBeTruthy();

    fireEvent.change(search, { target: { value: 'مخاطب 1' } });
    await waitFor(() => expect(within(recipientGroup).queryByLabelText('مخاطب مخاطب ویژه')).toBeNull());
    expect(screen.getByText('1 انتخاب‌شده')).toBeTruthy();
  });

  it('renders event and recipient controls in English when English is active', async () => {
    useAppStore.setState({ language: 'en' });
    mocks.apiRequest.mockResolvedValue({
      events: [{
        key: 'message.created',
        label_fa: 'ثبت پیام',
        label_en: 'Message created',
        description_fa: 'هنگام ثبت پیام اعلان ارسال شود.',
        description_en: 'Send a notification when a message is created.',
        variables: [],
        default_email_subject: '',
        default_email_body: '',
        rule: {
          email_enabled: false,
          sms_enabled: true,
          email_subject: '',
          email_body: '',
          sms_body: '',
          recipient_ids: [],
        },
      }],
      recipients: [],
      channels: { email_ready: true, sms_ready: true },
    });
    render(<NotificationEventsPanel addToast={mocks.addToast} />);

    expect(await screen.findByRole('group', { name: 'Select event recipients' })).toBeTruthy();
    expect(screen.getByText('Event notification rules')).toBeTruthy();
    expect(screen.getAllByText('Message created').length).toBeGreaterThan(0);
  });
});
