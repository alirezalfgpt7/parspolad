import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Modal } from './Modal.tsx';
import { ToastContainer } from './ToastContainer.tsx';
import { useAppStore } from '../../store/useAppStore.ts';

describe('ToastContainer', () => {
  beforeEach(() => {
    useAppStore.setState({
      toasts: [{ id: 'save-error', type: 'error', text: 'ذخیره اطلاعات ناموفق بود.' }],
      removeToast: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
    useAppStore.setState({ toasts: [] });
  });

  it('renders modal errors above the modal backdrop in a body portal', () => {
    render(
      <>
        <Modal open onClose={vi.fn()} title="ویرایش اطلاعات">
          فرم
        </Modal>
        <ToastContainer />
      </>,
    );

    const alert = screen.getByRole('alert');
    const backdrop = document.body.querySelector('.effect-modal-backdrop');

    expect(alert.textContent).toContain('ذخیره اطلاعات ناموفق بود.');
    expect(alert.parentElement?.parentElement).toBe(document.body);
    expect(alert.parentElement?.className).toContain('z-[120]');
    expect(backdrop?.parentElement).toBe(document.body);
    expect(backdrop?.className).toContain('z-100');
  });
});
